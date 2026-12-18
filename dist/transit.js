// Functions shared by the browser, data importer and offline tests.
export const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const rad=Math.PI/180;
export function projectReport({latitude,longitude}){
 const dl=(longitude-12)*rad,phi=latitude*rad;
 return {x:1967.35+dl*Math.cos(phi)*6378137/Math.sqrt(1-.00669438*Math.sin(phi)**2),z:6398538.89-(6367449.146*phi-16038.509*Math.sin(2*phi)+16.833*Math.sin(4*phi)-.022*Math.sin(6*phi)+3195500*Math.sin(phi)*Math.cos(phi)*dl*dl)}
}
export function measure(l){
 l.dist=[0];
 for(let j=1;j<l.p.length;j++){
  const [x,z]=l.p[j],[a,b]=l.p[j-1];
  l.dist.push(l.dist[j-1]+Math.hypot(x-a,z-b))
 }
 l.len=l.dist.at(-1);
 return l
}
export function projectLine(l,x,z){
 let closest=Infinity,d=0;
 for(let j=1;j<l.p.length;j++){
  const [a,b]=l.p[j-1],dx=l.p[j][0]-a,dz=l.p[j][1]-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1),r=Math.hypot(x-a-dx*t,z-b-dz*t);
  if(r<closest){closest=r;d=l.dist[j-1]+t*(l.dist[j]-l.dist[j-1])}
 }
 return {closest,d}
}
export function originIndex(l,from){
 let q=normal(from);
 if(!q)return -1;
 if(q==='guldheden'&&l.k==='tram'&&['10','10H'].includes(l.n))q='doktor sydows gata';
 const names=l.s.map(s=>normal(s[1])),exact=names.indexOf(q);
 if(exact>=0)return exact;
 // Accept an unambiguous prefix or a small spelling error. Never guess between stops.
 if(q.length<4||q.length>90)return -1;
 const matches=names.flatMap((name,i)=>name.startsWith(q)?[i]:[]);
 if(matches.length)return matches.length===1?matches[0]:-1;
 const costs=names.map(name=>{
  let row=Array.from({length:q.length+1},(_,i)=>i);
  for(const c of name){
   const prev=row;row=[prev[0]+1];
   for(let j=1;j<=q.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+Number(c!==q[j-1]))
  }
  return row.at(-1)
 });
 const min=Math.min(...costs);
 return min<=Math.min(2,Math.floor(q.length/5))&&costs.indexOf(min)===costs.lastIndexOf(min)?costs.indexOf(min):-1
}
export function stockholmTime(date){
 const [h,m,s]=date.toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm',hourCycle:'h23'}).split(':').map(Number);
 return 3600*h+60*m+s
}
// Approximate solar elevation at Göteborg (UTC avoids DST discontinuities).
export function isNight(date){
 const day=(date-Date.UTC(date.getUTCFullYear(),0,1))/86400000;
 const a=2*Math.PI*day/365.2422,lat=57.708*rad;
 const dec=.006918-.399912*Math.cos(a)+.070257*Math.sin(a)-.006758*Math.cos(2*a)+.000907*Math.sin(2*a)-.002697*Math.cos(3*a)+.00148*Math.sin(3*a);
 const correction=229.18*(.000075+.001868*Math.cos(a)-.032077*Math.sin(a)-.014615*Math.cos(2*a)-.040849*Math.sin(2*a));
 const angle=(date.getUTCHours()*15+(date.getUTCMinutes()+correction)/4+11.97-180)*rad;
 return Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(angle)<Math.sin(-.833*rad)
}
export function nextStop(v){
 if(v.report&&!v.matched)return;
 return v.dir===1?v.l.s.find(s=>s[0]>v.d):v.l.s.findLast(s=>s[0]<v.d)
}
export function arrivals(vehicles,p){
 return vehicles.filter(v=>{
  const n=nextStop(v);
  return n&&p.refs.some(r=>r.l===v.l&&v.l.s[r.i]===n&&(!r.dir||r.dir===v.dir))
 }).map(v=>{
  const distance=Math.abs(nextStop(v)[0]-v.d),speed=v.report?v.velocity:v.cruise;
  return {v,distance,seconds:speed>.3?v.stop+distance/speed:Infinity}
 }).sort((a,b)=>a.seconds-b.seconds||a.distance-b.distance)
}

// Display the interval between confirmed estimates. A warm server supplies
// the previous point, so opening the map needn't wait for the next poll.
export const POLL_SECONDS=5;
export function setFix(v,row,at,refreshInMs=POLL_SECONDS*1000){
 const last=v.fix,elapsed=last?(at-last.at)/1000:0;
 if(last&&elapsed<=0)return;
 const {x,z}=projectReport(row);
 const hit=projectLine(v.l,x,z);
 const matched=hit.closest<(last?.matched?85:80);
 const d=hit.d,linked=last?.matched&&matched;
 const direct=last?Math.hypot(x-last.x,z-last.z):0;
 const distance=linked?Math.abs(d-last.d):direct;
 const valid=elapsed>0&&elapsed<=60&&distance/elapsed<42;
 // Do not chase an isolated erroneous fix across town. Keep the last
 // accepted pose until the provider confirms a plausible location.
 if(last&&elapsed<=60&&direct>42*elapsed+10)return;
 // One backwards correction between stops need not mean a U-turn.
 // Accept the first measured direction immediately, then require a second
 // moving fix before turning an established ride around.
 if(linked&&valid&&distance>5){
  const dir=Math.sign(d-last.d);
  if(!v.directionKnown||dir===v.dir||dir===v.pendingDir){
   v.dir=dir;v.directionKnown=true;v.pendingDir=0
  }else v.pendingDir=dir
 }else if(!linked||!valid){v.directionKnown=false;v.pendingDir=0}
 const onRoute=matched&&(!linked||valid);
 if(!last)v.d=d;
 // Rejoin from our current position, even when the new fix lies far ahead.
 if(last&&!last.matched&&onRoute){
  const x=v.trackX??v.x,z=v.trackZ??v.z,start=projectLine(v.l,x,z);
  v.d=start.d;
  if(Math.abs(d-v.d)>12)v.dir=Math.sign(d-v.d);
  v.rejoin={x,z,d:v.d,elapsed:0}
 }
 if(!onRoute)v.rejoin=null;
 if(!last){v.x=x;v.z=z;v.pace=0}
 const speed=valid&&distance>2?distance/elapsed:0;
 const horizon=clamp(refreshInMs/1000,0,POLL_SECONDS);
 if(last&&v.trackX==null&&valid){
  // When joining a warm feed, begin partway through the cached pair.
  // Never reposition an already rendered vehicle at a refresh.
  const fraction=1-horizon/POLL_SECONDS;
  if(linked)v.d+=(d-v.d)*fraction;
  else if(!onRoute){v.x+=(x-v.x)*fraction;v.z+=(z-v.z)*fraction}
  v.pace=Math.min(32,speed)
 }
 const atStop=onRoute&&v.l.s.some(s=>Math.abs(s[0]-d)<12);
 v.fix={x,z,d,at,matched:onRoute,speed,hasSpeed:valid,remaining:horizon+.2,
  // A short braking margin bridges normal network jitter only. Never
  // forecast past a stop or keep driving for another poll on stale data.
  coast:atStop?0:Math.min(18,speed*1.5)};
 Object.assign(v,{report:row,matched:onRoute,at});
}

export function stepFix(v,dt,now,position){
 if(!(dt>0))return;
 const f=v.fix,oldX=v.x,oldZ=v.z;
 const sx=v.trackX??oldX,sz=v.trackZ??oldZ;
 const dx=f.x-sx,dz=f.z-sz;
 const remaining=v.matched?(f.d-v.d)*v.dir:Math.hypot(dx,dz);
 const deadline=Math.min(f.remaining,Math.max(0,60-(now-f.at)/1000));
 // Steer towards the measured endpoint over one display interval. Limit
 // acceleration and braking in metres/s², independent of display frequency.
 const brake=v.l.k==='ferry'?1.1:2.6,accel=v.l.k==='ferry'?.65:1.55;
 const coast=v.matched?Math.max(0,Math.min(f.coast,((nextStop(v)?.[0]??f.d)-f.d)*v.dir)):0;
 // A moving sample is a waypoint. Braking to a halt at every waypoint
 // produces a visible speed pulse, especially on faster lines.
 const stopping=f.coast===0||deadline===0||remaining<0;
 const target=Math.min(32,Math.max(0,remaining)/Math.max(.15,deadline),
  stopping?Math.sqrt(2*brake*Math.max(0,remaining+coast)):Infinity);
 const pace=v.pace+clamp(target-v.pace,-brake*dt,accel*dt);
 const travel=Math.min(Math.max(0,remaining+coast),(v.pace+pace)*.5*dt);
 v.pace=Math.min(pace,travel/dt);
 f.remaining=Math.max(0,f.remaining-dt);
 let x,z;
 if(v.matched){
  v.d=clamp(v.d+v.dir*travel,0,v.l.len);
  ({x,z}=position(v.l,v.d));
  if(v.rejoin){
   const r=v.rejoin,start=position(v.l,r.d);
   r.elapsed+=dt;
   // Lateral track corrections can cover a whole block, independent of poll rate.
   const t=Math.min(1,r.elapsed/20),weight=1-t*t*(3-2*t);
   x+=(r.x-start.x)*weight;z+=(r.z-start.z)*weight;
   if(t===1)v.rejoin=null
  }
 }else{
  const k=travel/(remaining||1);
  x=sx+dx*k;z=sz+dz*k
 }
 // Filter the rendered pose separately so a corrected endpoint, sharp bend
 // or reversal cannot change the visible velocity in a single frame.
 v.trackX=x;v.trackZ=z;
 const blend=1-Math.exp(-dt*2.7);
 v.smoothX=(v.smoothX??oldX)*(1-blend)+x*blend;
 v.smoothZ=(v.smoothZ??oldZ)*(1-blend)+z*blend;
 x=v.smoothX;z=v.smoothZ;
 const distance=Math.hypot(x-oldX,z-oldZ);
 const k=Math.min(blend,dt*32/(distance||1));
 v.x+=(x-oldX)*k;v.z+=(z-oldZ)*k;
 v.odometer+=distance*k;
 v.velocity+=(distance*k/dt-v.velocity)*(1-Math.exp(-dt*1.6))
}

export function stopIndex(lines,network,position){
 const byId=new Map(),legacy=[];
 function add(stop,ref){
  if(!byId.has(stop.id))byId.set(stop.id,{...stop,refs:[]});
  const p=byId.get(stop.id);
  if(ref)p.refs.push(ref);
  return p
 }
 for(const l of lines){
  l.places=[];
  for(const [i,[d,name]] of l.s.entries()){
   const {x,z}=position(l,d);
   const [area,forward,back]=network.refs[l.k+l.n][i];
   let old=legacy.find(p=>p.name===name&&Math.hypot(p.x-x,p.z-z)<105);
   if(!old){old={name,x,z,id:legacy.length};legacy.push(old)}
   const pair={};l.places.push(pair);
   for(const dir of [1,-1]){
    const point=dir===1?forward:back;
    const pole=network.points[point];
    const [px,pz]=Array.isArray(point)?point:[x,z];
    const towards=l.d[dir===1?0:1];
    const stop=pole?{...pole,id:point}:{name,x:px,z:pz,area,id:[normal(name),Math.round(px),Math.round(pz),normal(towards)].join('~')};
    const p=add(stop,{l,i,dir,towards});
    if(old.current==null){old.current=p.id;p.legacy=old.id}
    pair[dir]=p
   }
  }
 }
 for(const [id,p] of Object.entries(network.points))add({...p,id});
 return {places:[...byId.values()],legacy}
}

export function stepSimulation(v,t){
 const before=v.d;const {l}=v;v.stop=Math.max(0,v.stop-t);
 if(v.stop===0&&t>0){
  const n=nextStop(v),remaining=Math.abs((n?.[0]??v.d)-v.d);
  v.velocity=Math.min(v.cruise*(.97+.1*Math.sin(v.d/95)),Math.sqrt(2.4*remaining)+.35,v.velocity+1.6*t);
  const dist=v.d+v.velocity*t*v.dir;
  if(n&&(dist-n[0])*v.dir>=0){v.d=n[0];v.stop=8;v.station=n[1]}else v.d=dist;
  if((v.dir===1&&v.d>=l.len)||(v.dir===-1&&v.d<=0)){v.d=clamp(v.d,0,l.len);v.dir*=-1;v.stop=6;v.station=l.s.find(s=>Math.abs(s[0]-v.d)<3)?.[1]||null}
 }
 if(v.stop)v.velocity=0;
 v.odometer+=Math.abs(before-v.d);
}
