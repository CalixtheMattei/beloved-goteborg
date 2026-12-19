// Original, approximate Göteborg M33B. Local -Z is forward. Each of the
// three separately posed sections spans 11 m between articulation centres.
import * as T from './three.js';
export const sectionOffsets=[0,-11,11];
const blue=0x218ed0,cream=0xfff9e3,rubber=0x151c24,trim=0x343d46,steel=0xa8b5bc,
      ivory=0xe6e5db,orange=0xffb32e,black=0x080f16;
const unit=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),round=new T.CylinderGeometry(1,1,1,16);
const up=new T.Vector3(0,1,0),V=T.Vector3;
const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x434d55,shininess:52});
paint.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
  outgoingLight+=rim*vec3(.047,.064,.08);
  #include <opaque_fragment>`)
};
const lamps=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
const interior=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const night={value:0};
// View-dependent glass. A band of reflected sky, façades and moving glints
// leaves the real seats and passengers behind the pane visible.
const glass=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{night},
 vertexShader:`varying vec3 eye,n;
 void main(){vec4 p=modelMatrix*vec4(position,1.);eye=p.xyz-cameraPosition;n=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 eye,n;uniform float night;
 void main(){
  vec3 v=normalize(eye),N=normalize(n),r=reflect(v,N);
  float edge=pow(1.-abs(dot(v,N)),3.);
  vec3 hit=cameraPosition+eye+r*18.;
  vec2 q=vec2((hit.x*.53+hit.z*.85)*.138,hit.y*.329);
  float roof=4.3+fract(sin(floor(q.x)*12.8)*446.9)*1.3;
  float skyline=smoothstep(roof-.06,roof+.06,q.y);
  vec2 panes=abs(fract(q*vec2(3.,1.4))-.5);
  float gleam=smoothstep(.35,.39,max(panes.x,panes.y))*.018;
  vec3 c=mix(vec3(.026,.066,.097)+gleam,vec3(.45,.66,.82),skyline);
  c+=vec3(.135,.16,.18)*smoothstep(.72,.975,r.y+.84)*(.7+.3*sin(q.x*4.));
  c=mix(c,vec3(.012,.036,.068)+gleam*.4,night);
  float reflection=smoothstep(.12,.22,panes.x)*smoothstep(.15,.26,panes.y);
  c+=vec3(.12,.101,.084)*reflection*(1.-skyline)*(1.-night);
  gl_FragColor=vec4(c,.39+.41*edge-.12*night);
  #include <colorspace_fragment>
 }`
});
// Merge all rigid parts of a section by material. No per-seat draw calls.
function batch(){
 const p=[],col=[],idx=[],point=new V(),colour=new T.Color(),matrix=new T.Matrix4();
 function add(g,x,y,z,w,h,d,c,rotation=new T.Quaternion()){
  matrix.compose(new V(x,y,z),rotation,new V(w,h,d));colour.set(c);
  const first=p.length/3,att=g.attributes.position;
  for(let i=0;i<att.count;i++){
   point.fromBufferAttribute(att,i).applyMatrix4(matrix);
   p.push(point.x,point.y,point.z);col.push(colour.r,colour.g,colour.b)
  }
  for(const i of g.index.array)idx.push(i+first)
 }
 function box(...args){add(unit,...args)}
 function oval(x,y,z,w,h,d,c){add(ball,x,y,z,w,h,d,c)}
 function rod(a,b,r,c){
  const vec=new V(...b).sub(new V(...a)),length=vec.length(),mid=new V(...a).addScaledVector(vec,.5);
  add(round,mid.x,mid.y,mid.z,r,length,r,c,new T.Quaternion().setFromUnitVectors(up,vec.normalize()))
 }
 function strip(bottom,top,c){
  const base=p.length/3;colour.set(c);
  for(let i=0;i<bottom.length;i++){
   for(const v of [bottom[i],top[i]]){p.push(...v);col.push(colour.r,colour.g,colour.b)}
   const j=base+2*i;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
  }
 }
 function finish(parent,material){
  if(!p.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=material===paint;parent.add(mesh);
 }
 return {box,rod,oval,strip,finish}
}
function endCap(shell,pane,light,inside,front,near){
 // Taper continuously around the corner posts. Set back the top of the
 // windscreen, then bring the cream brow forward above the destination.
 const arc=(y,z,w=1.317)=>Array.from({length:near?33:9},(_,i)=>{
  const t=i/(near?16:4)-1;
  return [w*t,y,z+.17*t*t+(-4.14-z-.17)*Math.pow(Math.abs(t),10)]
 });
 const belt=(a,b,c,group=shell)=>group.strip(arc(...a),arc(...b),c);
 const skirt=[.16,-5.30,1.21],lip=[.27,-5.46,1.29],bumper=[.67,-5.5],seam=[.693,-5.5],
  chin=[.994,-5.47],sill=[1.28,-5.39],header=[2.76,-5.04],brow=[3.17,-4.94],
  cap=[3.35,-4.91,1.29],top=[3.48,-4.7,1.18];
 belt(skirt,lip,trim);belt(lip,bumper,blue);belt(bumper,seam,rubber);belt(seam,chin,blue);
 belt(chin,[1.028,-5.47],steel);belt([1.028,-5.47],sill,rubber);
 belt(sill,header,near?0xffffff:0x233444,near?pane:shell);
 belt(header,brow,black);belt(brow,cap,cream);belt(cap,top,cream);
 belt(top,[3.49,-4.14,1.18],cream);
 if(!near)return;
 for(const s of [-1,1]){
  const edge=(row,f)=>arc(...row)[16+s*f];
  for(const [a,b] of [[sill,header],[header,brow]]){
   const v=edge(a,13),w=edge(b,13);
   shell.rod(v,w,.055,cream);shell.rod(edge(a,16),edge(b,16),.05,rubber)
  }
  shell.oval(.925*s,1.146,-5.322,.198,.107,.079,black);
  for(const x of [.85,.998]){
   const z=x<.9?-5.401:-5.356;
   shell.oval(x*s,1.15,z,.069,.069,.021,steel);
   light.oval(x*s,1.15,z-.016,.049,.049,.016,front?0xfff9db:0xf53823)
  }
  light.oval(1.295*s,.857,-4.36,.018,.033,.077,orange);
  shell.rod([s*1.25,2.81,-4.26],[s*1.48,2.8,-4.39],.035,trim);
  shell.oval(s*1.48,2.79,-4.4,.065,.065,.115,rubber)
 }
 // Dual wiper arms and blade sit ahead of the bowed glass.
 for(const x of [-.24,-.14])shell.rod([x,1.27,-5.433],[x+.54,2.07,-5.241],.015,rubber);
 shell.rod([.241,1.62,-5.352],[.42,2.57,-5.123],.021,black);
 inside.box(0,1.26,-4.62,2.26,.24,.92,trim);
 inside.box(0,1.404,-4.67,.88,.13,.24,black);
 light.box(0,1.467,-4.68,.48,.012,.09,0x65b4ce);
 inside.box(0,1.65,-3.22,2.4,2.45,.06,0x253342);
 inside.box(0,1.54,-3.62,.55,.92,.19,0x233349);
 if(front){
  person(inside,0,-4.18,.37,0x254972,0xd19a73,0x47372e);
  for(const s of [-1,1]){
   inside.rod([s*.19,1.76,-4.18],[s*.27,1.5,-4.42],.066,0x28486a);
   inside.oval(s*.27,1.495,-4.43,.063,.049,.078,0xc08665)
  }
  inside.box(0,1.68,-4.33,.053,.31,.043,ivory)
 }
 light.box(0,3.271,-4.953,.125,.043,.012,front?0xfffbe5:0xff3120)
}
function person(b,x,z,lift,coat,skin,hair){
 b.oval(x,1.24+lift,z,.2,.354,.152,coat);
 b.oval(x,1.673+lift,z-.02,.115,.152,.123,skin);
 b.oval(x,1.754+lift,z,.122,.095,.126,hair);
 b.oval(x,1.661+lift,z-.134,.025,.028,.031,skin);
 b.rod([x,1.42+lift,z],[x,1.59+lift,z],.081,skin)
}
function roof(b,end){
 const vents=end?[-2.2,2.53]:[-3.4,3.4];
 for(const z of vents){
  b.box(0,3.59,z,1.96,.21,2.47,0x73818b);
  b.box(0,3.708,z,1.9,.05,2.42,0xbec9cd);
  for(const s of [-1,1]){
   b.rod([s*.46,3.73,z],[s*.46,3.75,z],.384,trim);
   for(let j=-4;j<=4;j++)b.box(s*.46+j*.077,3.77,z,.026,.018,Math.sqrt(.59-j*j*.024),steel);
   b.rod([s*.46,3.76,z],[s*.46,3.79,z],.074,steel);
   for(let j=-9;j<=9;j++)b.box(j*.091,3.737,z+s*.84,.039,.015,.47,0x55606a)
  }
 }
 for(const s of [-1,1])b.box(s*1.054,3.528,0,.048,.075,8.17,steel);
 if(end){
  b.box(0,3.61,.12,1.54,.26,1.62,0x939fa5);
  for(let i=-3;i<=3;i++)b.box(i*.19,3.75,.12,.064,.029,1.46,steel);
  return
 }
 b.box(0,3.58,0,1.6,.18,2.9,trim);
 for(const s of [-1,1]){
  for(const z of [-1.22,1.22])b.rod([s*.49,3.62,z],[s*.49,3.93,z],.091,0x855140);
  b.rod([s*.48,3.92,-1.23],[s*.48,3.92,1.25],.055,steel);
  b.rod([s*.42,3.92,1.08],[s*.24,5.21,-.91],.057,trim);
  b.rod([s*.24,5.21,-.91],[s*.49,6.42,.84],.038,0x252f35);
  b.rod([s*.42,4,1.11],[s*.24,5.33,-.91],.023,0x20262b);
  for(const z of [.72,.97])b.rod([s*.82,6.53,z],[s*1.06,6.37,z],.025,trim)
 }
 for(const z of [.72,.97])b.rod([-.84,6.53,z],[.84,6.53,z],.032,trim);
 b.rod([-.25,5.21,-.91],[.25,5.21,-.91],.078,steel)
}
function saloon(b,pane,light,inside,end){
 const doors=end?[[-3.55,.97],[.43,1.51],[3.77,1.45]]:[[0,1.52]];
 const bays=end?[[-1.69,2.52],[2.12,1.73],[4.83,.56]]:[[-2.94,4.29],[2.94,4.29]];
 for(const s of [-1,1]){
  const X=s*1.315;
  for(const [z,len] of bays){
   const count=Math.ceil(len/1.76),step=len/count;
   for(let j=0;j<count;j++){
    const mid=z-len/2+step*(j+.5);
    b.box(X,2.006,mid-step*.5,.056,1.49,.119,rubber);
    b.box(X,2.006,mid+step*.5,.056,1.49,.119,rubber);
    for(const y of [1.328,2.69])b.box(X,y,mid,.052,.118,step,rubber);
    pane.strip([[X,1.38,mid-step*.5],[X,1.38,mid+step*.5]],[[X,2.64,mid-step*.5],[X,2.64,mid+step*.5]],0xffffff);
    if(step>1){
     b.box(X,2.49,mid,.03,.021,step,trim);
     b.box(s*1.339,.511,mid,.01,.015,step-.04,0x166ba7);
     light.box(s*1.344,.88,mid-.32,.016,.034,.116,orange)
    }
   }
  }
  for(const [z,w] of doors){
   b.box(X,.728,z,.083,1.01,w,rubber);
   for(const a of [-1,1]){
    b.box(X,1.54,z+a*w*.49,.083,2.42,.082,black);
    b.box(X,1.54+a*1.16,z,.083,.086,w,trim);
    b.box(s*1.36,.826,z+a*w*.23,.024,.72,w*.39,0x263645);
    b.box(s*1.36,2.732,z+a*w*.245,.022,.038,w*.46,z>3?orange:steel)
   }
   b.box(X,1.53,z,.093,2.37,.069,black);
   pane.strip([[X,1.18,z-w/2],[X,1.18,z+w/2]],[[X,2.66,z-w/2],[X,2.66,z+w/2]],0xffffff);
   b.box(s*1.365,.29,z,.06,.044,w,steel);
   b.rod([s*1.356,1.17,z-.13],[s*1.39,1.17,z-.13],.056,0x10385d);
   light.oval(s*1.395,1.17,z-.13,.014,.028,.028,0x80e8ff);
   for(const a of [-1,1])inside.rod([s*.94,.42,z+a*w*.47],[s*.94,2.78,z+a*w*.47],.021,orange)
  }
  // The door-side rails and straps sit inside the glazing.
  for(const z of (end?[-2.8,-.52,1.39,2.87]:[-4.82,-2.49,-.93,.93,2.49,4.82])){
   inside.rod([s*1.18,1.44,z],[s*1.18,2.61,z],.024,steel);
   inside.rod([s*1.18,2.61,z],[s*.61,2.45,z],.021,orange)
  }
  inside.box(s*.73,2.742,.3,.087,.037,8.67,ivory);
  light.box(s*.73,2.714,.3,.067,.022,8.65,0xfff3cf);
  inside.rod([s*.61,2.45,-3.04],[s*.61,2.45,4.95],.021,orange);
  for(let i=0;i<8;i++){
   const z=-2.56+i*.97;
   inside.rod([s*.61,2.46,z],[s*.61,2.25,z],.014,trim);
   inside.box(s*.61,2.233,z,.033,.033,.133,orange)
  }
  for(const [j,z] of (end?[-2.35,-1.47,-.66,1.68,2.49]:[-4.5,-3.59,-2.68,-1.77,1.48,2.39,3.3,4.21]).entries()){
   const x=s*.86;
   inside.box(x,.884,z,.56,.117,.54,0x334651);
   inside.box(x,.965,z,.506,.084,.485,0x2764a1);
   inside.box(x-s*.26,1.073,z+.056,.045,.042,.38,trim);
   inside.rod([x-s*.26,.91,z+.19],[x-s*.26,1.073,z+.19],.021,steel);
   inside.box(x,1.191,z+.24,.54,.633,.096,0x17598d);
   inside.oval(x,1.497,z+.23,.285,.108,.073,0x347ca6);
   inside.box(x,1.568,z+.246,.38,.04,.063,steel);
   if((j+2*s)%3!==0)person(inside,x,z,0,[0x8c4e3e,0x355684,0x39464d,0xc58a42][j%4],
     [0xc18456,0xe7ba96,0x975e42][j%3],[0x573327,0xcb984f,0x302725][j%3])
  }
 }
}
function section(id,near){
 const end=id!==0,g=new T.Group(),b=batch(),pane=batch(),light=batch(),inside=batch();
 const start=end?-4.14:-5.15,finish=5.15,len=finish-start,z=(start+finish)/2;
 b.box(0,.31,z,2.38,.36,len,trim);
 b.box(0,.788,z,2.63,.98,len,blue);
 b.box(0,2.999,z,2.63,.53,len,cream);
 b.box(0,3.292,z,2.57,.18,len,cream);
 b.box(0,3.417,z,2.37,.13,len,cream);
 if(end)endCap(b,pane,light,inside,id===1,near);
 if(near){
  saloon(b,pane,light,inside,end);
  roof(b,end);
  for(const s of [-1,1]){
   b.box(s*1.318,3.17,z,.016,.017,len,trim);
   b.box(s*1.302,.237,z,.029,.083,len,0x19699a);
   b.box(s*1.294,2.033,5.104,.055,1.59,.094,rubber);
   for(const axle of (end?[-2.48,-1.02,2.1,3.56]:[-3.85,-2.47,2.47,3.85])){
    b.rod([s*.64,.326,axle],[s*1.12,.326,axle],.327,black);
    b.rod([s*1.12,.326,axle],[s*1.14,.326,axle],.195,steel)
   }
  }
  inside.box(0,2.779,z,2.43,.05,len,0x9ca5ab);
  for(const zz of end?[5.08]:[-5.08,5.08])inside.box(0,1.86,zz,2.54,1.93,.074,trim);
 }else{
  b.box(0,2,z,2.636,1.46,len,0x203348);
  b.box(0,3.61,z,1.8,.24,len*.63,0x83929c);
  for(const side of [-1,1])for(const door of [-2.7,1.7])b.box(1.32*side,1.51,door,.035,2.37,1.36,trim)
 }
 if(!end)for(const s of [-1,1]){
  b.box(0,1.799,s*5.49,2.35,3.045,1.06,black);
  if(near)for(let j=-5;j<=5;j++)b.box(0,1.819,s*5.49+j*.074,2.49,3.137,.034,0x51555a)
 }
 b.finish(g,paint);inside.finish(g,interior);pane.finish(g,glass);light.finish(g,lamps);
 if(id===2)g.rotation.y=Math.PI;
 return g
}
export function tram(){
 const root=new T.Group();
 for(const [i,offset] of sectionOffsets.entries()){
  const pivot=new T.Group();pivot.position.z=offset;pivot.add(section(i,false));root.add(pivot)
 }
 return root
}
function signboard(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map});
 let last='';
 return {
  mount(parent,x,y,z,yaw,w,h,tilt=x?0:-.226){
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);mesh.position.set(x,y,z);
   mesh.rotation.set(tilt,yaw,0,'YXZ');parent.add(mesh)
  },
  update(line,where,colour,ink){
   const key=line+' '+where;if(last===key)return;last=key;
   c.fillStyle='#080e14';c.fillRect(0,0,768,144);
   c.fillStyle=colour;c.fillRect(12,9,147,126);
   c.textAlign='center';c.textBaseline='middle';c.font='bold 112px Arial';c.fillStyle=ink;c.fillText(line,85,78,138);
   c.fillStyle='#ffc560';c.shadowColor='#ffad36';c.shadowBlur=5;c.font='bold 95px Arial';c.fillText(where,465,77,568);
   c.shadowBlur=0;map.needsUpdate=true
  }
 }
}
let templates,contact;
let decals;
function addDecals(cab){
 if(!decals){
  decals=new T.Group();
  for(const [text,x,y,z,yaw,w,h] of [
   ['M33',0,.852,-5.506,Math.PI,.39,.135],
   ['GÖTEBORG',-1.323,1.095,-2.36,-Math.PI/2,.84,.13],
   ['GÖTEBORG',1.323,1.095,-2.36,Math.PI/2,.84,.13]
  ]){
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
   const c=canvas.getContext('2d');c.font='bold 86px Arial';c.fillStyle='#fffbec';c.textAlign='center';c.fillText(text,256,89,491);
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   const plate=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,alphaTest:.3}));
   plate.position.set(x,y,z);plate.rotation.y=yaw;decals.add(plate)
  }
  const lamp=document.createElement('canvas');lamp.width=lamp.height=128;
  const ctx=lamp.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#fff');g.addColorStop(.17,'#fff7cb99');g.addColorStop(.48,'#ffec9a27');g.addColorStop(1,'#ffdb8d00');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(lamp);
  for(const s of [-1,1]){
   const glow=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
   glow.position.set(s*.914,1.15,-5.446);glow.scale.set(.84,.72,1);decals.add(glow);
   const beam=new T.Mesh(new T.PlaneGeometry(3.2,9),new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.32,blending:T.AdditiveBlending,depthWrite:false}));
   beam.rotation.x=-Math.PI/2;beam.position.set(s*.88,.073,-9.6);decals.add(beam)
  }
 }
 const group=decals.clone();cab.add(group);return group.children.slice(3)
}
function makeDetail(){
 templates??=[0,1,2].map(i=>section(i,true));
 const parts=templates.map(g=>g.clone()),sign=signboard();
 const nightLights=addDecals(parts[1]);
 sign.mount(parts[1],0,2.954,-5.015,Math.PI,1.95,.36);
 for(const s of [-1,1])sign.mount(parts[1],s*1.355,2.481,-2.252,s*Math.PI/2,1.12,.203);
 if(!contact){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,12,64,64,64);
  grad.addColorStop(0,'#000c');grad.addColorStop(.59,'#000a');grad.addColorStop(1,'#0000');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  contact=new T.Mesh(new T.PlaneGeometry(4.6,16),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.045;contact.renderOrder=-1
 }
 for(const g of parts)g.add(contact.clone());
 return {parts,sign,nightLights}
}
// A bounded pool also works across operator feed changes and replay clones.
export function tramDetails(){
 const pool=[];
 return (list,cam,isNight,target,color,ink)=>{
  night.value=+isNight;
  interior.emissive.setHex(isNight?0x72593e:0x100f0c);
  const close=list.filter(v=>v.l.k==='tram'&&v.obj.visible&&v.obj.position.distanceToSquared(cam.position)<165**2)
   .sort((a,b)=>a.obj.position.distanceToSquared(cam.position)-b.obj.position.distanceToSquared(cam.position))
   .slice(0,innerWidth<641?4:8);
  for(const slot of pool)if(slot.car&&!close.includes(slot.car)){
   for(const part of slot.parts){part.parent.children[0].visible=true;part.removeFromParent()}
   slot.car=null
  }
  for(const v of close){
   let slot=pool.find(s=>s.car===v);
   if(!slot){
    slot=pool.find(s=>!s.car);if(!slot){slot=makeDetail();pool.push(slot)}
    slot.car=v;
    slot.parts.forEach((g,i)=>{const pivot=v.obj.children[i];pivot.children[0].visible=false;pivot.add(g)})
   }
   for(const o of slot.nightLights)o.visible=isNight;
   slot.sign.update(v.l.n,target(v),color(v.l),ink(v.l))
  }
 }
}

// The city bus and river ferry models share the same glass and LED rendering.
export {batch,paint,glass,interior,lamps,signboard};
