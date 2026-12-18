// Run with "node --test test.mjs". No sockets, env credentials or upstream accounts used.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, symlink, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createFeed,createHandler} from './server.mjs';

const env={VASTTRAFIK_CLIENT_ID:'test-id',VASTTRAFIK_CLIENT_SECRET:'fixture-secret'};
const modes=['tram','bus','ferry'];
const provider='https://ext-api.vasttrafik.se';
const mode=url=>new URL(url).searchParams.get('transportModes');
const row=(type='tram',n=0)=>({detailsReference:'test-journey-'+n,line:{name:{tram:'10',bus:'16',ferry:'286'}[type],
 transportMode:type,isRealtimeJourney:type==='bus'},direction:'Lindholmen',latitude:57.7032,longitude:11.9281});
const token=(key='fixture-access')=>Response.json({access_token:key,expires_in:100,token_type:'Bearer'});
function request(handler,url='/api/positions',opts={}){
  const output={};
  return handler({method:opts.method||'GET',url,headers:{host:'127.0.0.1:8787',...opts.headers}},{
    writeHead(status,headers){output.status=status;output.headers=headers},end(body){output.body=body?.toString()}
  }).then(()=>output);
}

test('absent credentials never contact Västtrafik and leave the site usable',async()=>{
  let called=0;
  const h=createHandler({feed:createFeed({env:{},fetchImpl:()=>called++})});
  const result=await request(h);
  assert.equal(result.status,503);assert.equal(called,0);
  assert.deepEqual(JSON.parse(result.body),{configured:false,positions:[],asOf:null,error:'not_configured',unavailableModes:modes,truncatedModes:[]});
  const home=await request(h,'/');
  assert.equal(home.status,200);assert.match(home.body,/Göteborg/);
});
test('one cached OAuth grant and distinct transport queries, in-flight deduplication and TTL',async()=>{
  let time=100000,grants=0,reads=0;
  const feed=createFeed({env,now:()=>time,fetchImpl:async(url,options)=>{
    assert.equal(options.redirect,'error');
    if(url===provider+'/token'){
      grants++;assert.equal(options.method,'POST');
      assert.equal(options.headers.Authorization,'Basic '+Buffer.from('test-id:fixture-secret').toString('base64'));
      assert.equal(options.body,'grant_type=client_credentials');
      return token();
    }
    reads++;
    assert.equal(options.headers.Authorization,'Bearer fixture-access');
    const u=new URL(url);
    assert.equal(u.origin+u.pathname,provider+'/pr/v4/positions');
    assert.deepEqual(Object.fromEntries(u.searchParams),{lowerLeftLat:'57.615',lowerLeftLong:'11.805',upperRightLat:'57.805',upperRightLong:'12.123',transportModes:mode(url),limit:'200'});
    return Response.json([row(mode(url))]);
  }});
  const snapshots=await Promise.all(Array.from({length:10},()=>feed()));
  assert.equal(grants,1);assert.equal(reads,3);
  const a=snapshots[0];
  assert.equal(a.asOf,100000);assert.deepEqual(a.positions.map(p=>p.type),modes);
  assert.deepEqual(a.positions.map(p=>p.line),['10','16','286']);
  assert.deepEqual(a.positions.map(p=>p.isRealtimeJourney),[false,true,false]);
  assert.equal(new Set(a.positions.map(p=>p.id)).size,3);
  assert.doesNotMatch(JSON.stringify(a),/test-journey|test-id|fixture-secret|fixture-access/);
  assert.equal(a.refreshInMs,5000);
  time+=4999;const shared=await feed();
  assert.equal(shared.asOf,100000);assert.equal(shared.refreshInMs,1);assert.equal(reads,3);
  time++;const b=await feed();assert.deepEqual(b.positions,a.positions);
  assert.equal(b.previousAsOf,a.asOf);
  assert.deepEqual(b.previous,a.positions.map(({id,latitude,longitude})=>({id,latitude,longitude})));
  assert.equal(reads,6);assert.equal(grants,1);
  time+=86000;assert.equal((await feed()).previous,undefined);assert.equal(grants,1);assert.equal(reads,9);
  time+=15000;await feed();assert.equal(grants,2);assert.equal(reads,12);
});
test('filter invalid coordinates and modes, sanitize display text and retain anonymous records',async()=>{
  const feed=createFeed({env,fetchImpl:async url=>{
    if(url.endsWith('/token'))return token();
    if(mode(url)!=='tram')return Response.json([]);
    const regular=row();
    return Response.json([regular,regular,null,{...regular,latitude:null},{...regular,longitude:13},
      {...regular,latitude:'57.7'},row('bus'),{...regular,line:null},{...regular,detailsReference:null,direction:'<Göteborg>\n',line:{name:'10',transportMode:'tram'}}]);
  }});
  const positions=(await feed()).positions;
  assert.equal(positions.length,2);assert.equal(positions[1].destination,'Göteborg');assert.equal(positions[1].isRealtimeJourney,null);
});
test('partial outage and a capped result remain explicit',async()=>{
  const feed=createFeed({env,fetchImpl:async url=>{
    if(url.endsWith('/token'))return token();
    if(mode(url)==='bus')return Response.json(Array.from({length:200},(_,i)=>row('bus',i)));
    if(mode(url)==='tram')return Response.json([]);
    throw new Error('fixture-secret');
  }});
  const r=await request(createHandler({feed})),out=JSON.parse(r.body);
  assert.equal(r.status,200);assert.deepEqual(out.unavailableModes,['ferry']);assert.deepEqual(out.truncatedModes,['bus']);assert.equal(out.positions.length,200);
  assert.doesNotMatch(r.body,/fixture-secret/);
});
test('refresh rejected bearer once across all modes, and never leak a failed response',async()=>{
  let grants=0,reads=0;
  const feed=createFeed({env,fetchImpl:async(url,{headers})=>{
    if(url.endsWith('/token'))return token('grant-'+(++grants));
    reads++;
    if(headers.Authorization==='Bearer grant-1')return new Response('fixture-secret',{status:401});
    return Response.json([row(mode(url))])
  }});
  assert.equal((await feed()).positions.length,3);assert.equal(grants,2);assert.equal(reads,6);
  const h=createHandler({feed:createFeed({env,fetchImpl:async()=>new Response('fixture-secret',{status:403})})});
  const r=await request(h);assert.equal(r.status,502);
  assert.doesNotMatch(r.body,/fixture-secret/);assert.equal(JSON.parse(r.body).error,'provider_unavailable');
});
test('rate limit honours Retry-After without returning stale positions',async()=>{
  let t=1000,requests=0;
  const feed=createFeed({env,now:()=>t,fetchImpl:async url=>{
    if(url.endsWith('/token'))return token();
    requests++;return new Response('too busy',{status:429,headers:{'retry-after':'90'}});
  }});
  assert.equal((await feed()).asOf,null);assert.equal(requests,3);
  t+=80000;assert.equal((await feed()).error,'provider_unavailable');assert.equal(requests,3);
  t+=10001;await feed();assert.equal(requests,6);
});
test('a provider outage cannot be mistaken for an empty valid response',async()=>{
  const h=createHandler({feed:createFeed({env,fetchImpl:async url=>url.endsWith('/token')?token():Response.json([])})});
  const result=await request(h);assert.equal(result.status,200);assert.deepEqual(JSON.parse(result.body).positions,[]);
  const failed=createHandler({feed:createFeed({env,fetchImpl:async url=>url.endsWith('/token')?token():Response.json({error:'fixture-secret'})})});
  const r=await request(failed);assert.equal(r.status,502);assert.equal(JSON.parse(r.body).asOf,null);assert.doesNotMatch(r.body,/fixture-secret/);
});
test('serve only local files inside dist, no parent, dotfile, symlink, or untrusted origin access',async t=>{
  const root=await mkdtemp(join(tmpdir(),'gbg-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const dist=join(root,'dist');await mkdir(dist);await mkdir(join(dist,'media'));
  await writeFile(join(root,'outside.txt'),'private');await writeFile(join(dist,'index.html'),'home');
  await writeFile(join(dist,'media','a.jpg'),'asset');await symlink(join(root,'outside.txt'),join(dist,'outside.txt'));
  const h=createHandler({dist,feed:createFeed({env:{}})});
  const jpg=await request(h,'/media/a.jpg?version=1');assert.equal(jpg.status,200);assert.equal(jpg.headers['Content-Type'],'image/jpeg');
  assert.equal((await request(h,'/',{method:'HEAD'})).body,undefined);
  for(const path of ['/../outside.txt','/%2e%2e/outside.txt','/.env','/outside.txt','/%00','//outside.txt','/%GG','/server.mjs'])assert.equal((await request(h,path)).status,404);
  assert.equal((await request(h,'/',{headers:{host:'untrusted.example'}})).status,403);
  assert.equal((await request(h,'/api/positions',{headers:{origin:'https://untrusted.example'}})).status,403);
  assert.equal((await request(h,'/api/positions',{method:'POST'})).status,405);
});

import {localApp} from './setup.mjs';
import {Readable} from 'node:stream';
import {stat} from 'node:fs/promises';
const local='http://127.0.0.1:8787';
async function http(app,path,payload,extra={}){
 const req=Readable.from(payload?[JSON.stringify(payload)]:[]);
 Object.assign(req,{method:payload?'POST':'GET',url:path,socket:{remoteAddress:'127.0.0.1'},
  headers:{host:'127.0.0.1:8787',origin:local,'content-type':'application/json',...extra}});
 const result={};
 const res={setHeader(){},writeHead(s){result.status=s},end(body){result.body=body?.toString()}};
 await app.listeners('request')[0](req,res);
 return result
}
async function configFixture(t){
 const root=await mkdtemp(join(tmpdir(),'gbg-setup-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const file=join(root,'.env.vasttrafik');
 const start=(environment={})=>localApp({port:8787,environment,file,createHandler,
  createFeed:({env:pair})=>async()=>pair.VASTTRAFIK_CLIENT_ID===env.VASTTRAFIK_CLIENT_ID&&pair.VASTTRAFIK_CLIENT_SECRET===env.VASTTRAFIK_CLIENT_SECRET?
   {configured:true,positions:[{type:'tram'}],unavailableModes:[]}:{error:'provider_unavailable',configured:true}});
 const app=start();
 const page=await http(app,'/setup');
 assert.match(page.body,/Save and open map/);
 assert.match(page.body,/location.replace\('\/'\)/);
 const headers={'x-setup':page.body.match(/'X-Setup':'([a-f0-9]+)'/)[1]};
 return {app,file,start,headers}
}
const pair={client:env.VASTTRAFIK_CLIENT_ID,secret:env.VASTTRAFIK_CLIENT_SECRET};
test('setup saves owner-only settings, uses them immediately and restores them on restart',async t=>{
 const {app,file,start,headers}=await configFixture(t);
 const saved=await http(app,'/connect',pair,headers);
 assert.equal(saved.status,200);assert.deepEqual(JSON.parse(saved.body),{ok:true});
 assert.equal((await stat(file)).mode&0o777,0o600);
 for(const instance of [app,start()]){
  const config=await http(instance,'/api/config');
  assert.equal(JSON.parse(config.body).configured,true);
  assert.doesNotMatch(config.body,/test-id|fixture-secret/);
  const pos=await http(instance,'/api/positions');
  assert.equal(JSON.parse(pos.body).positions[0].type,'tram');
  assert.equal((await http(instance,'/.env.vasttrafik')).status,404)
 }
 assert.equal((await http(app,'/connect',pair,headers)).status,409);
 assert.equal((await http(app,'/connect',{...pair,secret:'bad',replace:true},headers)).status,502);
 assert.equal((await http(start(),'/api/positions')).status,200)
});
test('setup refuses foreign origins, missing proof, invalid credentials and environment overrides',async t=>{
 const {app,file,start,headers}=await configFixture(t);
 assert.equal((await http(app,'/connect',pair,{})).status,403);
 assert.equal((await http(app,'/connect',pair,{...headers,origin:'https://example.org'})).status,403);
 assert.equal((await http(app,'/connect',{...pair,secret:'invalid'},headers)).status,502);
 assert.equal((await http(app,'/connect',{...pair,secret:'bad\nvalue'},headers)).status,400);
 await assert.rejects(stat(file),{code:'ENOENT'});
 const fromEnv=start(env);
 assert.equal(JSON.parse((await http(fromEnv,'/api/config')).body).source,'environment');
 const page=await http(fromEnv,'/setup');
 const proof=page.body.match(/'X-Setup':'([a-f0-9]+)'/)[1];
 assert.equal((await http(fromEnv,'/connect',pair,{'x-setup':proof})).status,409);
 assert.doesNotMatch(page.body,/test-id|fixture-secret/)
});

import {readFile} from 'node:fs/promises';
import {measure,originIndex,stockholmTime,isNight,arrivals,nextStop,stopIndex,stepSimulation,setFix,stepFix,projectReport} from './dist/transit.js';
const routes=JSON.parse(await readFile(new URL('./dist/city.json',import.meta.url))).lines;
const network=JSON.parse(await readFile(new URL('./dist/network.json',import.meta.url)));
const line=n=>routes.find(l=>l.n===n);
test('Guldheden departs in the right direction at high and low frame rates and reaches every stop',()=>{
 for(const n of ['10','10H']){
  const l=measure(line(n)),i=originIndex(l,'GULDHEDEN');
  assert.equal(l.s[i][1],'Doktor Sydows Gata');
  assert.equal(originIndex(l,'Nowhere'),-1);assert.equal(originIndex(l,'Doktor'),-1);
  assert.equal(originIndex(l,'Doktor Sydows Gatb'),i);
  assert.equal(l.s.length,n==='10'?13:23);
  l.s.at(-1)[0]=l.len;
  for(const dt of [1/120,.2,2]){
   const v={l,dir:i===0?1:-1,d:l.s[i][0],stop:5,velocity:0,cruise:6.4,odometer:0};
   const seq=i===0?l.s.slice(1):l.s.slice(0,-1).reverse();
   assert.equal(nextStop(v)[1],'Doktor Fries Torg');
   let count=0;
   for(let j=0;j<3000/dt&&count<seq.length;j++){
    const was=v.stop;stepSimulation(v,dt);
    if(!was&&v.stop)assert.equal(v.station,seq[count++][1])
   }
   assert.equal(count,seq.length);
   assert.equal(v.dir,i===0?-1:1);
   assert(Math.abs(v.odometer-l.len)<.01)
  }
 }
 assert.equal(originIndex(line('10H'),'Gropegardsgatan'),15);
 assert.equal(originIndex(line('10'),'Gropegårdsgatan'),-1)
});
test('Stockholm clock and twilight respect winter and summer daylight',()=>{
 const winter=new Date('2026-12-18T20:00:00Z'),summer=new Date('2026-06-18T19:00:00Z');
 for(const t of [winter,summer])assert.equal(stockholmTime(t),21*3600);
 assert.equal(isNight(winter),true);assert.equal(isNight(summer),false);
 assert.equal(isNight(new Date('2026-12-18T11:00:00Z')),false)
});
test('extra routes stay in bounds and platform assignments are directional',()=>{
 const all=[...routes,...network.lines];
 assert.equal(new Set(all.map(l=>l.k+l.n)).size,all.length);
 for(const l of network.lines){
  measure(l);assert.equal(l.k,'bus');assert(l.s.length>=2);
  assert(l.p.every(([x,z])=>x>=-10200&&x<=9800&&z>=-11500&&z<=10500));
  assert(l.s.every(([d],i)=>i===0?d===0:d>l.s[i-1][0]));
  assert(Math.abs(l.s.at(-1)[0]-l.len)<.1)
 }
 for(const n of ['X1','X2','X3','X4','X5','X6','754'])assert(network.lines.some(l=>l.n===n));
 const {places}=stopIndex(all,network,(l,d)=>({x:d,z:0}));
 const p=places.find(p=>p.id==='9022014001760001');
 assert.equal(p.platform,'A1');assert.equal(p.name,'Brunnsparken');
 const l=line('10'),v={l,d:l.s[4][0]-110,dir:1,cruise:5,stop:0};
 const other={...v,dir:-1,d:l.s[4][0]+100};
 assert.equal(nextStop(other)[1],p.name);
 assert.deepEqual(arrivals([v,other,{...v,report:{},matched:false},{...v,d:10}],p),[{v,distance:110,seconds:22}]);
 assert.equal(l.places[4][-1].platform,'A2')
});
test('operator updates preserve pose, interpolate on the route and ignore stale duplicates',()=>{
 const row={latitude:57.706,longitude:11.966},origin=projectReport(row);
 const l=measure({p:[[origin.x,origin.z],[origin.x+1800,origin.z]],s:[]});
 const v={l,velocity:0,odometer:0,dir:1};
 const point=(l,d)=>({x:origin.x+d,z:origin.z});
 setFix(v,row,1000);
 for(let i=1;i<=3;i++){
  const before=v.x,t=1000+i*20000;
  setFix(v,{...row,longitude:row.longitude+.002*i},t);
  assert.equal(v.x,before);setFix(v,row,t-1);assert.equal(v.at,t);
  for(let j=0;j<1200;j++){
   const prev=v.x;stepFix(v,1/60,t+j*1000/60,point);
   assert(v.x>=prev&&v.x-prev<1)
  }
  assert(v.x>before+80);assert(v.velocity>0)
 }
 assert.equal(v.dir,1);assert.equal(v.matched,true)
});
test('arrival comparisons require the exact trip and omit cancelled, unknown and unscheduled records',async()=>{
 const area='9021014001760000',point='9022014001760001';let reads=0;
 const arrival={detailsReference:'test-journey-0',serviceJourney:{line:{transportMode:'tram'}},stopPoint:{gid:point},
  plannedTime:'2026-12-18T12:00:00+01:00',estimatedTime:'2026-12-18T12:01:05+01:00'};
 const feed=createFeed({env,fetchImpl:async url=>{
  if(url.endsWith('/token'))return token();
  if(url.includes('/positions'))return Response.json(mode(url)==='tram'?[row()]:[]);
  assert.equal(url,provider+'/pr/v4/stop-areas/'+area+'/arrivals');reads++;
  return Response.json({results:[arrival,{...arrival,isArrivalCancelled:true},{...arrival,estimatedTime:null},{...arrival,detailsReference:'another-trip'}]})
 }});
 const fleet=await feed(),handler=createHandler({feed});
 const path='/api/arrivals?area='+area;
 const responses=await Promise.all([request(handler,path),request(handler,path)]);
 assert.equal(reads,1);
 for(const r of responses){
  const a=JSON.parse(r.body).arrivals;assert.equal(a.length,1);
  assert.equal(a[0].id,fleet.positions[0].id);assert.equal(a[0].point,point);assert.equal(a[0].estimated-a[0].planned,65000);
  assert.doesNotMatch(r.body,/test-journey|fixture-secret|another-trip/)
 }
 assert.equal((await request(handler,path,{headers:{origin:'https://example.com'}})).status,403);
 assert.equal((await request(handler,'/api/arrivals?area=9021000000000000')).status,404);
 assert.equal(reads,1)
});
test('operator motion brakes at a repeated stop, rejects a bad fix and resumes without a jump',()=>{
 const row={latitude:57.706,longitude:11.966},origin=projectReport(row);
 const stop={...row,longitude:row.longitude+.002},end=projectReport(stop).x-origin.x;
 const l=measure({k:'tram',p:[[origin.x,origin.z],[origin.x+1800,origin.z]],s:[[end,'Stop']]});
 const point=(_,d)=>({x:origin.x+d,z:origin.z});
 for(const hz of [15,30,60]){
  const v={l,velocity:0,odometer:0,dir:-1};
  let at=1000,speed=0;
  setFix(v,row,at);
  for(const sample of [stop,stop,{...row,longitude:row.longitude+.004}]){
   at+=20000;
   const before=v.x;
   setFix(v,sample,at);
   assert.equal(v.dir,1);assert.equal(v.x,before);
   for(let j=1;j<=20*hz;j++){
    const prev=v.x;
    stepFix(v,1/hz,at+1000*j/hz,point);
    const current=(v.x-prev)*hz;
    if(j===1)assert(Math.abs(current-speed)<1);
    assert(current>=-1e-6&&current<16);
    if(sample===stop)assert(v.d<=end+1e-6);
    speed=current
   }
   if(at===41000){
    assert(Math.abs(v.x-origin.x-end)<.05);assert(v.velocity<.01);
    setFix(v,{...row,longitude:12.06},at+1000);
    assert.equal(v.at,at)
   }
  }
  assert(v.x-origin.x>end+80)
 }
});
test('rejoining a mapped line blends the lateral correction instead of snapping to it',()=>{
 const row={latitude:57.706,longitude:11.966},o=projectReport(row);
 const l=measure({k:'bus',p:[[o.x,o.z],[o.x+1800,o.z]],s:[]});
 const v={l,velocity:0,odometer:0,dir:1};
 setFix(v,{...row,latitude:row.latitude+.001},1000);assert(!v.matched);
 const z=v.z;
 setFix(v,{...row,longitude:row.longitude+.002},21000);
 assert(v.matched);assert.equal(v.z,z);
 for(let i=1;i<=750;i++){
  const prev=v.z;
  stepFix(v,1/30,21000+i*1000/30,(_,d)=>({x:o.x+d,z:o.z}));
  assert(Math.abs(v.z-prev)<.4)
 }
 assert(Math.abs(v.z-o.z)<.1)
});
test('five-second estimates maintain steady travel across refreshes and stop on a lost feed',()=>{
 const row={latitude:57.706,longitude:11.966},o=projectReport(row);
 const l=measure({k:'tram',p:[[o.x,o.z],[o.x+1800,o.z]],s:[]});
 const point=(_,d)=>({x:o.x+d,z:o.z});
 const step=.001,speed=(projectReport({...row,longitude:row.longitude+step}).x-o.x)/5;
 for(const hz of [15,30,60]){
  const v={l,velocity:0,odometer:0,dir:1};
  setFix(v,row,1000);
  for(let i=1;i<=6;i++){
   const before=v.x,t=1000+i*5000;
   setFix(v,{...row,longitude:row.longitude+i*step},t);
   assert.equal(v.x,before);
   for(let j=1;j<=hz*5;j++){
    const prev=v.x;
    stepFix(v,1/hz,t+1000*j/hz,point);
    if(i>2)assert(Math.abs((v.x-prev)*hz-speed)<.6)
   }
   assert(Math.abs(v.x-v.fix.x)<speed*1.1)
  }
  for(let j=1;j<=hz*10;j++)stepFix(v,1/hz,36000+1000*j/hz,point);
  assert(v.x<=v.fix.x+18.01);assert(v.velocity<.01)
 }
});
test('a new visitor joins the cached interval in progress',()=>{
 const row={latitude:57.706,longitude:11.966},o=projectReport(row);
 const l=measure({k:'tram',p:[[o.x,o.z],[o.x+1800,o.z]],s:[]});
 const v={l,velocity:0,odometer:0,dir:1};
 setFix(v,row,1000);
 setFix(v,{...row,longitude:11.967},6000,2000);
 assert(Math.abs(v.d/v.fix.d-.6)<.001);
 assert(v.fix.remaining>=2&&v.fix.remaining<2.5);
});
test('a single backwards correction cannot flip the camera on an established ride',()=>{
 const row={latitude:57.706,longitude:11.966},o=projectReport(row);
 const l=measure({k:'tram',p:[[o.x,o.z],[o.x+1800,o.z]],s:[]});
 const v={l,velocity:0,odometer:0,dir:-1};
 let t=1000;
 for(const [offset,expected] of [[0,-1],[1,1],[.3,1],[.8,1],[.6,1],[.4,-1]]){
  setFix(v,{...row,longitude:row.longitude+.001*offset},t);
  assert.equal(v.dir,expected);
  for(let i=1;i<=150;i++)stepFix(v,1/30,t+i*1000/30,(_,d)=>({x:o.x+d,z:o.z}));
  t+=5000
 }
});
