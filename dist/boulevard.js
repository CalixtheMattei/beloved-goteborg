import {hasRoof} from './roofscape.js';
import {usesStreetMaterial} from './line-materials.js';
import * as T from './three.js';
import {shopAtlas,panels} from './facades.js';

// Street-facing sides along the present-day 10. Heights and outlines come
// from the map. Roof fittings, storefronts and bridge furniture are illustrative.
const blocks=[
 [10552,6,3,5],[10551,6],[10554,5],[10544,5,2],[5601,2,3],[5820,0],[9932,0],[5749,4],[711,5],[8305,5,4],
 [6385,6,5],[5642,4,5,6],[5644,3,0,1,2],[1939,2,4],[3595,16,10],[346,0,3,1],
 [1299,0,13,6],[1076,0,9],[2256,11,12,16,17],[123,0,38,39],[689,11],[891,39]
];
const flat=new Set([10552,10551,10554,6385,9932,346]);
const shopsAt=new Set([10544,5601,5820,9932,5749,711,8305,1939,346,2256]);
const V=T.Vector3;
export function roofRise(ridge,x,z){
 if(!ridge)return 0;
 const [points,faces]=ridge;
 for(let i=0;i<faces.length;i+=3){
  const [a,b,c]=points[faces[i]],[d,e,f]=points[faces[i+1]],[g,h,j]=points[faces[i+2]];
  const det=(e-h)*(a-g)+(g-d)*(b-h);
  if(Math.abs(det)<.00001)continue;
  const u=((e-h)*(x-g)+(g-d)*(z-h))/det,v=((h-b)*(x-g)+(a-g)*(z-h))/det;
  if(u>=-.001&&v>=-.001&&u+v<=1.001)return c*u+f*v+j*(1-u-v)
 }
 return 0
}

export function boulevard(data,scene,ground,dark,survey){
 const matched=new Set(survey.map(w=>w.id+'/'+w.edge));
 const cells=new Map(),stone=0xc6beb0,metal=0x343e45,brass=0xb79962;
 const solid=new T.MeshLambertMaterial(),cube=new T.BoxGeometry();
 let cell,at,yaw,glass;
 function frame(x,z,a,b){
  const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
  yaw=-Math.atan2(dz,dx);
  at=(t,y,r=0)=>new V(x+dx*t-dz*r,y,z+dz*t+dx*r);
  const k=Math.floor(x/145)+','+Math.floor(z/145);
  if(!cells.has(k))cells.set(k,{group:new T.Group(),parts:[],maps:panels(),shop:false,x,z});
  cell=cells.get(k);return length
 }
 function box(t,y,r,w,h,d,c,tilt=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
  cell.parts.push([m.scale(new V(w,h,d)).setPosition(at(t,y,r)),new T.Color(c)])
 }
 function roof(id,h,len,ridge){
  const modern=flat.has(id),slate=[0x434d55,0x535b5c,0x805047,0x586968][id%4];
  const rise=(u,r)=>{const p=at(u,0,r);return roofRise(ridge,p.x,p.z)};
  const mansard=!modern&&!ridge&&len>13;
  box(len/2,h+.055,0,len+.18,.18,.47,metal);
  box(len/2,h-.17,.13,len,.19,.54,stone);
  if(mansard){
   // Fold a standing-seam roof back from the cornice.
   const angle=Math.atan2(2.6,3.8);
   box(len/2,h+1.27,-1.88,len,.16,4.62,slate,angle);
   box(len/2,h+1.28,-4.59,len,2.56,1.56,slate);
   for(let t=.5;t<len;t+=.88)box(t,h+1.36,-1.88,.038,.06,4.58,metal,angle)
  }
  if(modern){
   for(let t=7;t<len-4;t+=14.8){
    const y=h+rise(t,-5.4);
    box(t,y+.31,-5.4,4.9,.85,3,0x69757a);
    box(t,y+.77,-5.4,5.08,.12,3.15,0xc0c3be);
    for(let i=-5;i<=5;i++)box(t+i*.36,y+.85,-5.4,.16,.09,2.6,0x3e4849)
   }
   return
  }
  const count=Math.floor(len/5.6);
  for(let i=0;i<count;i++){
   const t=len*(i+.5)/count;
   if(i%4===1){
    const y=h+Math.max(mansard?2.45:0,rise(t,-3.35))+1.46;
    box(t,(h+y)/2,-3.35,1.34,y-h,.83,0x825042);
    box(t,y,-3.35,1.55,.18,1,metal);
    for(const s of [-1,1])box(t+s*.31,y+.21,-3.35,.31,.36,.33,0x53332d)
   }
   if((!mansard&&rise(t,-1.55)<.55)||id===5642||id===5644||len<14)continue;
   const y=h+Math.max(.26,rise(t,-.6));
   box(t,y+.68,-1.52,1.48,1.74,2.05,slate);
   box(t,y+1.57,-1.5,1.68,.16,2.35,metal);
   box(t,y+.79,-.48,1.19,1.36,.1,stone);
   box(t,y+.79,-.41,.99,1.13,.08,0x253444);
   box(t,y+.79,-.35,.061,1.16,.06,stone);
   box(t,y+.88,-.35,1.01,.066,.06,stone);
   box(t,y+.06,-.4,1.45,.12,.43,metal)
  }
 }
 for(const [id,...edges] of blocks){
  const [h,,[ring]]=data.b[id];
  const reverse=ring.reduce((s,[x,z],i)=>{const [a,b]=ring[(i+1)%ring.length];return s+x*b-z*a},0)>0;
  for(const edge of edges){
   let [x,z]=ring[edge],[a,b]=ring[(edge+1)%ring.length];
   if(reverse)[x,z,a,b]=[a,b,x,z];
   const len=frame(x,z,a,b);
   if(len<5)continue;
   if(!hasRoof(id,edge))roof(id,h,len,data.ridges[id]);
   if(!shopsAt.has(id)||matched.has(id+'/'+edge)||usesStreetMaterial(id,edge))continue;
   const n=Math.max(1,Math.round(len/7.8)),w=len/n;
   const level=t=>{const p=at(t,0);return ground(p.x,p.z)};
   for(let i=0;i<n;i++){
    const u=i*w,v=u+w,t=u+w/2,l=level(u),r=level(v),y=(l+r)/2;
    const k=1+(id+edge+i*3)%7,s=k%4*512,q=Math.floor(k/4)*512;
    const top=Math.min(y+3.68,h-1);
    cell.shop=true;
    cell.maps.add([at(u,top,.18),at(v,top,.18),at(v,r-.48,.18),at(u,l-.48,.18)],
     [s+2,q+2,s+510,q+2,s+510,q+510,s+2,q+510],2048,1024);
    box(t,top+.09,.23,w,.23,.47,stone);
    for(const f of [.02,.98])box(u+f*w,y+1.58,.22,.33,4.16,.49,stone);
    if((i+id)%3===1){
     const fabric=[0x305954,0x803e32,0xc5ac78,0x344663][(id+i)%4];
     box(t,top-.94,.89,w-.67,.08,1.48,fabric,.34);
     box(t,top-1.28,1.57,w-.67,.24,.055,fabric);
     box(t,top-1.37,1.58,w-.65,.036,.062,0xffecd4)
    }
    if(i%3===0){
     box(u+.26,(top+h)/2,.17,.12,h-top,.18,metal);
     box(u+.48,top+.27,.98,.068,.07,1.61,metal);
     box(u+.48,top-.24,1.43,.13,.8,.72,brass);
     box(u+.48,top-.24,1.43,.15,.73,.65,0x143734)
    }
   }
  }
 }
 // Slatted timber seating and cycle stands at the edge of the square.
 frame(133,212,159,246);
 for(const t of [3,7,18,22]){
  const p=at(t,0,.4),y=ground(p.x,p.z);
  for(const s of [-1,1]){
   box(t+s*.81,y+.22,.4,.074,.53,.58,metal);
   box(t+s*.81,y+.67,.69,.072,.69,.075,metal,.11)
  }
  for(let i=0;i<5;i++)box(t,y+.489,.142+i*.116,2.14,.073,.102,0xad7151);
  for(let i=0;i<3;i++)box(t,y+.655+i*.14,.625+i*.019,2.14,.115,.061,0xa76541);
  for(const u of [-.88,.88])box(t+u,y+.69,.423,.064,.066,.526,metal)
 }
 for(let i=0;i<6;i++){
  const t=10+.87*i,p=at(t,0,.4),y=ground(p.x,p.z);
  for(const r of [-.15,.85])box(t,y+.38,r,.063,.87,.063,metal);
  box(t,y+.82,.35,.064,.065,1.05,metal)
 }
 // The two long sides of the surveyed Kungsportsbron deck.
 const deck=data.decks.find(([p])=>p[0][0]===204.4&&p[0][1]===253)?.[0];
 if(deck)for(const [i,j] of [[1,2],[0,3]]){
  const len=frame(...deck[i],...deck[j]),n=8;
  const level=t=>{const p=at(t,0);return ground(p.x,p.z)};
  for(let k=0;k<=n;k++){
   const t=len*k/n,y=level(t);
   box(t,y+.47,0,.57,1.48,.65,0x97918b);
   box(t,y+1.22,0,.72,.16,.8,stone);
   if(k%4===0){
    box(t,y+2.91,0,.16,3.35,.16,metal);
    for(const h of [1.39,1.54,4.37])box(t,y+h,0,.32,.11,.32,brass);
    box(t,y+4.81,0,.51,.73,.51,0xffebbc);
    for(const h of [4.42,5.18])box(t,y+h,0,.67,.12,.67,metal);
    box(t,y+5.33,0,.32,.2,.32,metal)
   }
   if(!k)continue;
   const span=len/n,mid=t-span/2,g=level(mid);
   box(mid,g+.16,0,span,.63,.54,0x938a7e);
   box(mid,g+1.08,0,span,.18,.55,stone);
   for(let m=1;m<8;m++){
    const u=t-span*m/8;
    box(u,g+.71,0,.17,.64,.19,0xb7b0a5);
    for(const h of [.52,.9])box(u,g+h,0,.24,.105,.25,stone)
   }
  }
 }
 for(const {group,parts,shop,maps} of cells.values()){
  const mesh=new T.InstancedMesh(cube,solid,parts.length);
  parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);
  if(shop)group.add(maps.mesh(glass??=shopAtlas(),dark,true));
  scene.add(group)
 }
 return (x,z,d)=>{for(const c of cells.values())c.group.visible=d<740&&Math.hypot(x-c.x,z-c.z)<680}
}
