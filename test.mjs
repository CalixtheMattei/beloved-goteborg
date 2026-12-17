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
  time+=14999;assert.equal((await feed()).asOf,100000);assert.equal(reads,3);
  time++;assert.deepEqual((await feed()).positions,a.positions);assert.equal(reads,6);assert.equal(grants,1);
  time+=76000;await feed();assert.equal(grants,1);assert.equal(reads,9);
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
