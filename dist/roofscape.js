import * as T from './three.js';

// Roof strips over the street-facing wings of large city blocks. Keep the
// existing surveyed ridges wherever available. Depths, pitches and dormers
// are illustrative. Inset the end hips so adjacent wings can meet at corners.
export const theatreId=8721;
export const theatreEave=18.45;
const wings=[
 [265,10,14,4.1],[1015,6,12,3.8],[1015,10,12,3.8],[1015,12,12,3.8],[1015,28,8,2.4],
 [5580,5,14,4.4],[5580,7,12,3.6],[5580,9,13,3.8],[970,18,12,3.4],
 [891,39,13,4.1],[891,37,11,3.3],[891,41,12,3.6],[686,15,12,3.7],[686,16,11,3.4],
 [680,2,14,4.2],[680,4,13,4.2],[680,6,12,3.8],[1243,0,14,4.1],[1243,26,14,4.1],
 [8305,5,11,3.25],[5749,4,11,3.1],[1076,0,13,3.2],[1076,9,11,3.1]
];
const keys=new Set(wings.map(([id,e])=>id+'/'+e));
export const hasRoof=(id,e)=>keys.has(id+'/'+e);
const tile=0x9b4830,slate=0x4a5660,copper=0x557973,sill=0xddd4c3,iron=0x333e46;
export function roofscape(data,scene){
 const cells=new Map(),unit=new T.BoxGeometry(),material=new T.MeshLambertMaterial();
 const roofMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 roofMat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 tile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tile=uv;');
  s.fragmentShader='varying vec2 tile;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    bool clay=diffuseColor.r>diffuseColor.b*1.35;
    vec2 p=tile*(clay?vec2(4.4,3.08):vec2(1.48,.5));
    float fade=1.-smoothstep(.15,.83,max(fwidth(p.x),fwidth(p.y)));
    float seam=smoothstep(.86,.99,fract(p.x));
    float colour=fract(sin(dot(floor(p),vec2(12.496,39.16)))*3571.);
    float corrugation=.12*sin(p.x*6.283)-.27*smoothstep(.83,.99,fract(p.y))+.21*(colour-.5);
    diffuseColor.rgb*=1.+fade*(clay?corrugation:-.36*seam+.04*(colour-.5));
  `)
 };
 function frame(id,edge){
  const [height,,[p]]=data.b[id],[x,z]=p[edge],[a,b]=p[(edge+1)%p.length];
  const h=id===theatreId?theatreEave:height,len=Math.hypot(a-x,b-z),yaw=-Math.atan2(b-z,a-x);
  const local=(u,y,r)=>new T.Vector3(x+((a-x)*u-(b-z)*r)/len,y,z+((b-z)*u+(a-x)*r)/len);
  const key=Math.floor(x/230)+'/'+Math.floor(z/230);
  if(!cells.has(key))cells.set(key,{x,z,group:new T.Group(),parts:[],points:[],uv:[],col:[]});
  const cell=cells.get(key);
  function box(t,y,r,w,h,d,c,tilt=0,roll=0){
   const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,roll,'YXZ'));
   cell.parts.push([mat.scale(new T.Vector3(w,h,d)).setPosition(local(t,y,r)),new T.Color(c)])
  }
  function face(p,q,r,s,c){
   const tint=new T.Color(c);
   for(const a of s?[p,q,r,r,q,s]:[p,q,r]){
    cell.points.push(...local(...a).toArray());cell.uv.push(a[0],a[2]);cell.col.push(...tint.toArray())
   }
  }
  return {h,len,box,face,local,cell}
 }
 for(const [id,e,depth,rise] of wings){
  if(data.ridges[id])continue;
  const {h,len,box,face}=frame(id,e),half=depth/2;
  const inset=Math.min(half*.78,len*.22),peak=h+rise;
  const c=[265,1015,970,8305,686].includes(id)?tile:id===1243?0x88939c:slate;
  const a=[0,h,.14],b=[len,h,.14],d=[0,h,-depth],f=[len,h,-depth];
  const left=[inset,peak,-half],right=[len-inset,peak,-half];
  face(a,b,left,right,c);face(d,f,left,right,c);face(a,d,left,null,c);face(b,f,right,null,c);
  box(len/2,peak,-half,len-inset*2,.24,.31,c===tile?0xbb6043:iron);
  for(const [y,r,w,col] of [[-.36,.09,.38,sill],[-.16,.19,.54,0xb7b0a7],[.02,.22,.61,iron]])
   box(len/2,h+y,r,len,.15,w,col);
  const n=Math.floor((len-inset*2)/4.45);
  for(let i=0;i<n;i++){
   const t=inset+(len-inset*2)*(i+.5)/n;
   if(i%5===1){
    const y=peak+.89;
    box(t,peak-.55,-half+.72,1.31,2.94,.97,0x844b3e);
    box(t,y,-half+.72,1.52,.17,1.19,iron);
    for(const k of [-1,0,1])box(t+k*.39,y+.27,-half+.72,.26,.42,.29,0x6a3628)
   }
   if((i+id)%6===1)continue;
   const y=h+.51,cap=y+1.57;
   box(t,y+.63,-1.92,1.68,1.81,2.65,c===tile?0x656663:0x667277);
   box(t,y+.73,-.55,1.42,1.52,.12,sill);
   box(t,y+.73,-.473,1.21,1.31,.062,0x223342);
   box(t,y+.73,-.428,.067,1.36,.055,sill);
   box(t,y+.91,-.425,1.27,.065,.057,sill);
   box(t,y-.05,-.51,1.72,.13,.5,iron);
   for(const side of [-1,1])box(t+side*.49,cap+.22,-1.94,1.16,.127,3.46,slate,0,-side*.44);
   face([t-1,cap,-.56],[t+1,cap,-.56],[t,cap+.48,-.56],null,sill)
  }
 }
 // The two different corner silhouettes either side of Vasaplatsen.
 for(const [id,e,radius,pointed] of [[1243,0,3.5,true],[680,3,3.28,false],[8066,4,3.17,true]]){
  const {h,cell,local,len}=frame(id,e);
  const pivot=local(id===1243?2.45:len/2,h,-2.36);
  const tiers=pointed?[[0,3.34,radius,radius,0x995443],[3.34,.23,radius+.29,radius+.29,sill],[3.57,3.91,radius,1.15,id===8066?tile:0xa3adb0],[7.48,.34,1.26,1.26,copper],[7.82,1.95,1.21,.06,copper],[9.77,1.74,.043,.043,iron]]:
   [[0,1.25,radius,radius,sill],[1.25,.25,radius+.1,radius+.1,iron],[1.5,1.16,radius,2.59,0x984838],[2.66,.86,2.59,1.56,0xa54e3f],[3.52,.36,1.56,.36,0x8d3f32],[3.88,.75,.33,.31,iron]];
  for(const [y,height,low,top,color] of tiers){
   const mesh=new T.Mesh(new T.CylinderGeometry(top,low,height,pointed?8:20),new T.MeshLambertMaterial({color}));
   mesh.position.copy(pivot);mesh.position.y+=y+height/2;mesh.castShadow=true;cell.group.add(mesh)
  }
  if(pointed)for(let k=0;k<8;k++){
   const yaw=k*Math.PI/4;
   for(const [r,w,height,c] of [[radius*.93,1.39,2.45,sill],[radius*.95,1.15,2.14,0x36434b],[radius*.975,.068,2.14,sill]]){
    const m=new T.Matrix4().makeRotationY(yaw);
    m.scale(new T.Vector3(w,height,.1)).setPosition(pivot.x+r*Math.sin(yaw),h+1.69,pivot.z+r*Math.cos(yaw));
    cell.parts.push([m,new T.Color(c)])
   }
  }
 }
 // Stora Teatern. The pediment, stepped parapet and marquee sit on the
 // footprint of the projecting entrance wing. Dimension estimates in metres.
 const {box,face,len,h,local,cell}=frame(theatreId,8),t=len/2;
 for(const e of [2,5,8,11]){
  const frameSide=frame(theatreId,e);
  for(const [y,depth,r] of [[-.42,.63,.1],[.03,.86,.14],[.52,.48,-.04],[1.07,.69,.07]])
   frameSide.box(frameSide.len/2,h+y,r,frameSide.len,.28,depth,sill);
  frameSide.box(frameSide.len/2,h+.43,-.1,frameSide.len,1.1,.4,0xe2d6c1);
  for(let j=.24;j<frameSide.len;j+=.63)frameSide.box(j,h-.72,.23,.19,.48,.28,0xffeed3)
 }
 box(t,h+1.46,-11,15,3.02,16,0xe4d8c6);
 box(t,h+3.03,-11,15.59,.26,16.58,sill);
 face([t-7.6,h+3,-2.85],[t+7.6,h+3,-2.85],[t,h+5.33,-2.85],null,0x435261);
 for(const side of [-1,1]){
  box(t+side*3.86,h+4.18,-11,8.16,.27,16.65,0xa8a196,0,-side*.29);
  box(t+side*3.86,h+4.18,-2.57,8.22,.44,.49,sill,0,-side*.29)
 }
 for(let k=-4;k<=4;k++)box(t+k*1.45,h+3.98-.217*Math.abs(k),-2.79,.154,1.99-.431*Math.abs(k),.19,sill);
 box(t,9.52,1.46,15.91,.54,3.24,0x535248);
 box(t,9.36,1.46,16.05,.14,3.32,0xc0ad85);
 const label=document.createElement('canvas');label.width=1024;label.height=88;
 const ctx=label.getContext('2d');ctx.fillStyle='#efe5cd';ctx.fillRect(0,0,1024,88);
 ctx.fillStyle='#322925';ctx.font='bold 70px Georgia';ctx.textAlign='center';ctx.fillText('S T O R A   T E A T E R N',512,69);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const name=new T.Mesh(new T.PlaneGeometry(15.97,.92),new T.MeshLambertMaterial({map}));
 name.position.copy(local(t,9.7,3.104));name.rotation.y=Math.atan2(17.1,-13.9);cell.group.add(name);
 for(const c of cells.values()){
  const mesh=new T.InstancedMesh(unit,material,c.parts.length);
  c.parts.forEach(([m,tint],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint)});
  mesh.castShadow=mesh.receiveShadow=true;c.group.add(mesh);
  if(c.points.length){
   const geo=new T.BufferGeometry();
   for(const [key,a,n] of [['position',c.points,3],['uv',c.uv,2],['color',c.col,3]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n));
   geo.computeVertexNormals();const skin=new T.Mesh(geo,roofMat);
   skin.castShadow=skin.receiveShadow=true;c.group.add(skin)
  }
  scene.add(c.group)
 }
 return (x,z,d)=>{for(const c of cells.values())c.group.visible=d<1100&&Math.hypot(x-c.x,z-c.z)<980}
}
