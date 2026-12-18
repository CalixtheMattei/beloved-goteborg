// node scripts/build-network.mjs <directory containing the source snapshots>
// See ROUTES.md for provenance. Only derived route and stop data are served.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {projectReport,measure,projectLine,normal} from '../dist/transit.js';
const read=name=>JSON.parse(readFileSync(join(process.argv[2],name)));
const base=JSON.parse(readFileSync('dist/city.json')).lines;
const xy=([longitude,latitude])=>{
 const {x,z}=projectReport({longitude,latitude});
 return [Math.round(x*10)/10,Math.round(z*10)/10]
};
const stops=read('stops.geojson').features.map(({geometry,properties})=>{
 const [x,z]=xy(geometry.coordinates);
 return {...properties,x,z}
});
const services=l=>stops.filter(s=>s.mode===l.k&&s.arr.includes(l.n));
const extra=new Map();
for(const {geometry,properties:{line:n,mode:k,headsign}} of read('gtfs-shape.geojson').features){
 if(k!=='bus'||base.some(l=>l.k===k&&l.n===n))continue;
 const l=measure({n,k,p:geometry.coordinates.map(xy)});
 // Keep the longest continuous span within the municipal imagery.
 let start=0,lo=0,hi=0;
 for(let j=0;j<l.p.length;j++){
  const [x,z]=l.p[j];
  if(x< -10200||x>9800||z< -11500||z>10500){start=j+1;continue}
  if(l.dist[j]-l.dist[start]>l.dist[hi]-l.dist[lo]){lo=start;hi=j}
 }
 l.p=l.p.slice(lo,hi+1);measure(l);
 const nearest=new Map();
 for(const {x,z,name} of services(l)){
  const {d,closest}=projectLine(l,x,z);
  if(closest<32&&closest<(nearest.get(name)?.closest??Infinity))nearest.set(name,{d,closest})
 }
 const seq=[...nearest].map(([name,{d}])=>[d,name]).sort((a,b)=>a[0]-b[0]).filter(([d],i,a)=>!i||d-a[i-1][0]>10);
 if(seq.length<2||seq.at(-1)[0]-seq[0][0]<200)continue;
 const first=seq[0][0],last=seq.at(-1)[0];
 const at=d=>{
  const j=Math.max(1,l.dist.findIndex(v=>v>=d)),t=(d-l.dist[j-1])/(l.dist[j]-l.dist[j-1]||1);
  return l.p[j-1].map((x,i)=>x+t*(l.p[j][i]-x))
 };
 const p=[at(first),...l.p.filter((_,i)=>l.dist[i]>first+.0001&&l.dist[i]<last-.0001),at(last)];
 const s=seq.map(([d,name])=>[Math.round((d-first)*10)/10,name]);
 const route={n,k,p,s,d:[s.at(-1)[1],s[0][1]],segment:true,headsign};
 if(!extra.has(n)||extra.get(n).s.at(-1)[0]<last-first)extra.set(n,route)
}
const lines=[...extra.values()];
const areas=read('areas.json'),poles=read('poles.json');
const nearby=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const points={},refs={};
for(const group of poles)for(const p of group.stopPoints||[]){
 const [x,z]=xy([p.longitude,p.latitude]);
 points[p.gid]={x,z,platform:p.platform||'',name:group.name,area:group.gid}
}
for(const l of [...base,...lines]){
 measure(l);
 const source=services(l),key=l.k+l.n;
 refs[key]=l.s.map(([d,name])=>{
  const j=Math.max(1,l.dist.findIndex(x=>x>=d)),t=(d-l.dist[j-1])/(l.dist[j]-l.dist[j-1]||1);
  const [x,z]=l.p[j-1].map((v,i)=>v+t*(l.p[j][i]-v)),center={x,z};
  const candidates=source.filter(s=>normal(s.name)===normal(name)&&nearby(center,s)<280).sort((a,b)=>nearby(a,center)-nearby(b,center));
  const forward=candidates[0],back=candidates.find(s=>Math.cos((s.angle-forward.angle)*Math.PI/180)<-.4);
  const group=areas.find(g=>normal(g.name)===normal(name)&&nearby(projectReport(g),center)<400);
  const pair=[forward,back].map(s=>{
   if(!s)return null;
   const hit=Object.entries(points).filter(([,p])=>p.area===group?.gid&&nearby(s,p)<17).sort(([,a],[,b])=>nearby(a,s)-nearby(b,s))[0];
   return hit?.[0]||[Math.round(s.x),Math.round(s.z)]
  });
  return [group?.gid||null,...pair]
 });
 delete l.dist;delete l.len
}
writeFileSync('dist/network.json',JSON.stringify({lines,points,refs})+'\n');
console.log(lines.length,'bus segments',Object.keys(points).length,'platforms');
