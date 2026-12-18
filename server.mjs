// Optional local companion. Use Node 22+ and register for Planera Resa v4.
// Set VASTTRAFIK_CLIENT_ID and VASTTRAFIK_CLIENT_SECRET in the process environment.
// Run "node server.mjs", then visit http://127.0.0.1:8787/. No npm packages needed.
// Västtrafik returns operator estimates, not direct GPS readings. See §§6.2.3 and 9:
// https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md

import {POLL_SECONDS} from './dist/transit.js';
import {createHash} from 'node:crypto';
import {readFile,realpath} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const API='https://ext-api.vasttrafik.se';
const MODES=['tram','bus','ferry'];
const BOUNDS={lowerLeftLat:57.615,lowerLeftLong:11.805,upperRightLat:57.805,upperRightLong:12.123};
const MAX_RESULTS=200;
const CACHE_MS=POLL_SECONDS*1000;
const HERE=fileURLToPath(new URL('.',import.meta.url));
// Only modelled stop areas can be queried. No provider URLs, journey
// references, or arbitrary query parameters are accepted from the browser.
const areaIds=new Set(Object.values(JSON.parse(await readFile(resolve(HERE,'dist/network.json'),'utf8')).refs)
 .flatMap(rows=>rows.map(([area])=>area).filter(Boolean)));
const tripId=(type,ref)=>type+'-'+createHash('sha256').update(ref).digest('hex').slice(0,24);
const MIME={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
  '.bin':'application/octet-stream','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.png':'image/png','.avif':'image/avif','.svg':'image/svg+xml',
  '.txt':'text/plain; charset=utf-8','.ttf':'font/ttf','.woff2':'font/woff2',
  '.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav','.ico':'image/x-icon'
};

function text(value,limit){
  return typeof value==='string'?value.replace(/[\x00-\x1f\x7f<>]/g,'').trim().slice(0,limit):'';
}
function parsePosition(row,type){
  if(!row || !row.line || row.line.transportMode!==type)return null;
  const {latitude,longitude}=row;
  const line=text(row.line.name,36)||text(row.line.technicalLineNumber,36);
  if(!line || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
     latitude<BOUNDS.lowerLeftLat || latitude>BOUNDS.upperRightLat ||
     longitude<BOUNDS.lowerLeftLong || longitude>BOUNDS.upperRightLong)return null;
  const destination=text(row.directionDetails?.shortDirection,120)||text(row.direction,120)||text(row.directionDetails?.fullDirection,120);
  // Missing references cannot reliably identify the same trip between polls.
  const ref=text(row.detailsReference,8192)||JSON.stringify([line,destination,latitude,longitude]);
  const id=tripId(type,ref);
  // This flag describes a short-notice service. It does not certify fresh telemetry.
  const isRealtimeJourney=typeof row.line.isRealtimeJourney==='boolean'?row.line.isRealtimeJourney:null;
  return {id,line,type,destination,latitude,longitude,isRealtimeJourney};
}

export function createFeed({env=process.env,fetchImpl=globalThis.fetch,now=Date.now}={}){
  const client=env.VASTTRAFIK_CLIENT_ID?.trim(),secret=env.VASTTRAFIK_CLIENT_SECRET?.trim();
  const configured=!!(client && secret);
  let current=null,renewing=null,pending=null,cached=null,expires=0,retryAt=0;

  async function request(url,options){
    const res=await fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.timeout(8000)});
    if(res.status===429 || res.status===503){
      const h=res.headers.get('retry-after');
      const wait=h && /^\d+$/.test(h)?Number(h)*1000:Date.parse(h)-now();
      retryAt=Math.max(retryAt,now()+Math.max(15_000,Number.isFinite(wait)?wait:60_000));
    }
    return res;
  }
  async function token(){
    if(current && current.deadline>now())return current;
    if(!renewing)renewing=(async()=>{
      const res=await request(API+'/token',{
        method:'POST',headers:{Authorization:'Basic '+Buffer.from(client+':'+secret).toString('base64'),
        Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},
        body:'grant_type=client_credentials'
      });
      if(!res.ok)throw Error('Authentication unavailable');
      const body=await res.json(), lifetime=Number(body.expires_in);
      if(typeof body.access_token!=='string'||!body.access_token.trim()||/[\r\n]/.test(body.access_token))throw Error('Invalid OAuth response');
      // The operator asks clients to wait until expiry, rather than pre-emptively refreshing.
      const ttl=Number.isFinite(lifetime)&&lifetime>0?lifetime:86400;
      current={value:body.access_token,deadline:now()+1000*ttl};
      return current;
    })().finally(()=>{renewing=null});
    return renewing;
  }
  async function perMode(type,access){
    const url=new URL(API+'/pr/v4/positions');
    url.search=new URLSearchParams({...BOUNDS,transportModes:type,limit:MAX_RESULTS});
    for(let i=0;i<2;i++){
      const res=await request(url.href,{headers:{Authorization:'Bearer '+access.value,Accept:'application/json'}});
      if(res.status===401 && i===0){
        if(current===access)current=null;
        access=await token();
        continue;
      }
      if(!res.ok)throw Error('Position service unavailable');
      const rows=await res.json();
      if(!Array.isArray(rows))throw Error('Invalid position response');
      const positions=rows.slice(0,MAX_RESULTS).map(row=>parsePosition(row,type)).filter(Boolean);
      return {positions,truncated:rows.length>=MAX_RESULTS};
    }
  }
  const empty=error=>({configured,asOf:null,positions:[],unavailableModes:[...MODES],truncatedModes:[],error});
  async function refresh(){
    try{
      const access=await token();
      const asOf=now();
      const results=await Promise.allSettled(MODES.map(type=>perMode(type,access)));
      const seen=new Set(),positions=[],unavailableModes=[],truncatedModes=[];
      results.forEach((result,i)=>{
        if(result.status==='rejected'){unavailableModes.push(MODES[i]);return}
        if(result.value.truncated)truncatedModes.push(MODES[i]);
        for(const row of result.value.positions)if(!seen.has(row.id)){seen.add(row.id);positions.push(row)}
      });
      if(unavailableModes.length===MODES.length)return empty('provider_unavailable');
      return {configured,asOf,positions,unavailableModes,truncatedModes,hasArrivals:true};
    }catch{return empty('provider_unavailable')}
  }
  async function snapshot(){
    if(!configured)return empty('not_configured');
    if(cached && now()<expires)return cached;
    if(now()<retryAt)return empty('provider_unavailable');
    if(!pending)pending=refresh().then(out=>{
      if(cached?.asOf&&out.asOf>cached.asOf&&out.asOf-cached.asOf<=CACHE_MS*1.5){
        const previous=new Map(cached.positions.map(p=>[p.id,p]));
        out.previousAsOf=cached.asOf;
        out.previous=out.positions.flatMap(({id,type,line})=>{
          const p=previous.get(id);
          return p?.type===type&&p.line===line?[{id,latitude:p.latitude,longitude:p.longitude}]:[]
        });
      }
      // Measure from request start so provider latency is not added to every poll.
      cached=out;expires=out.error?now()+15_000:out.asOf+CACHE_MS;
      return out;
    }).finally(()=>{pending=null});
    return pending;
  }
  async function positions(){
    const data=await snapshot();
    // Visitors sharing the same snapshot can request the next one as soon
    // as it expires, even when they joined halfway through the interval.
    return data.error?data:{...data,refreshInMs:Math.max(0,expires-now())};
  }
  // On-demand timetable comparisons for a selected ride or watched stop.
  // Never infer trip identity from a public line number and direction.
  const boards=new Map();
  let nextBoard=0;
  positions.arrivals=async area=>{
    const time=now();
    if(!configured||!areaIds.has(area)||time<retryAt)return null;
    const prev=boards.get(area);
    if(prev&&prev.expires>time)return prev.promise;
    if(time<nextBoard)return null;
    nextBoard=time+3000;
    for(const [id,b] of boards)if(b.expires<=time)boards.delete(id);
    const promise=(async()=>{
      try{
        const access=await token();
        const response=await request(API+'/pr/v4/stop-areas/'+area+'/arrivals',{
          headers:{Authorization:'Bearer '+access.value,Accept:'application/json'}
        });
        if(!response.ok)return null;
        const body=await response.json();
        if(!Array.isArray(body.results))return null;
        const arrivals=[];
        for(const row of body.results.slice(0,200)){
          if(!row||row.isArrivalCancelled||row.isCancelled||row.isPartCancelled)continue;
          const ref=text(row.detailsReference,8192);
          const type=row.serviceJourney?.line?.transportMode;
          const planned=Date.parse(row.plannedTime),estimated=Date.parse(row.estimatedTime);
          if(!ref||!MODES.includes(type)||!Number.isFinite(planned)||!Number.isFinite(estimated))continue;
          const id=tripId(type,ref);
          if(!cached?.positions.some(v=>v.id===id))continue;
          const point=text(row.stopPoint?.gid,16);
          arrivals.push({id,planned,estimated,point:/^9022\d{12}$/.test(point)?point:null})
        }
        return {asOf:time,arrivals}
      }catch{return null}
    })();
    boards.set(area,{promise,expires:time+20000});
    return promise
  };
  return positions;
}

export function createHandler({dist=resolve(HERE,'dist'),feed=createFeed()}={}){
  return async(req,res)=>{
    const send=(code,body,mime='text/plain; charset=utf-8')=>{
      res.writeHead(code,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
        'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"frame-ancestors 'none'; base-uri 'self'; object-src 'none'"});
      res.end(req.method==='HEAD'?undefined:body);
    };
    try{
      // This local-only endpoint accepts no remote hosts, cookies, or provider parameters.
      const host=req.headers.host||'';
      if(!/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(host))return send(403,'Forbidden');
      if(req.method!=='GET'&&req.method!=='HEAD')return send(405,'Method not allowed');
      const raw=req.url.split('?',1)[0],path=decodeURIComponent(raw);
      if(!path.startsWith('/') || path.startsWith('//') || /[\0\\]/.test(path) ||
          path.split('/').some(piece=>piece.startsWith('.')))return send(404,'Not found');
      if(path==='/api/positions'||path==='/api/arrivals'){
        if(req.method!=='GET')return send(405,'Method not allowed');
        if((req.headers.origin && req.headers.origin!=='http://'+host) ||
           (req.headers['sec-fetch-site']&&!['none','same-origin'].includes(req.headers['sec-fetch-site'])))return send(403,'Forbidden');
        if(path==='/api/arrivals'){
          const area=new URL(req.url,'http://localhost').searchParams.get('area');
          if(!areaIds.has(area))return send(404,'Unknown stop area');
          const board=await feed.arrivals?.(area);
          return send(200,JSON.stringify(board??{asOf:null,arrivals:[]}),'application/json; charset=utf-8')
        }
        const result=await feed();
        return send(result.error?(result.configured?502:503):200,JSON.stringify(result),'application/json; charset=utf-8');
      }
      const file=path==='/'?'index.html':path.slice(1);
      const type=MIME[extname(file).toLowerCase()];
      if(!type || path.startsWith('/api/'))return send(404,'Not found');
      const root=await realpath(dist),full=await realpath(resolve(root,file));
      if(!full.startsWith(root+sep))return send(404,'Not found');
      return send(200,await readFile(full),type);
    }catch{return send(404,'Not found')}
  };
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||8787);
  if(!Number.isInteger(port)||port<1||port>65535)throw Error('Set PORT to 1–65535');
  const {localApp}=await import('./setup.mjs');
  const server=localApp({port,createFeed,createHandler,file:process.env.GBG_ENV_FILE||undefined});
  server.listen(port,'127.0.0.1',()=>console.log('Beloved Göteborg · http://127.0.0.1:'+port+'/'));
}
