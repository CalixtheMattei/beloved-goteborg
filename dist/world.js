import {squares} from './squares.js';
import {riverView} from './river.js';
import {roofscape,theatreId,theatreEave} from './roofscape.js';
import {karlatornet,towerId} from './karlatornet.js';
import {lineStreets} from './line-streets.js';
import {groves,shifts} from './groves.js';
import {traffic} from './traffic.js';
import {boulevard} from './boulevard.js';
import {survey} from './facades/catalog.js';
import {outerSection,wallLayout,terrainAt,repeatsFor} from './building-layout.js';
import {bayAtlas} from './photo-bays.js';
import {photoFronts} from './facades.js';
import {paving,canopy,treeGeometry,frontage} from './streetscape.js';
import * as T from './three.js';
export const V=T.Vector3;
let seed=45;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
let grid,elevation;
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
export function groundAt(x,z){return terrainAt(grid,elevation,x,z)}
function mesh(pos,idx,uv,col,mat,container,normal=true){
 const geo=new T.BufferGeometry();
 for(let [n,a,m] of [['position',pos,3],['color',col,3],['uv',uv,2]])if(a)geo.setAttribute(n,new T.Float32BufferAttribute(a,m));
 if(idx)geo.setIndex(idx);if(normal)geo.computeVertexNormals();geo.computeBoundingSphere();
 const obj=new T.Mesh(geo,mat);obj.receiveShadow=true;container.add(obj);return obj
}
const dark={value:0},elapsed={value:0};
function walls(atlas){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
 s.uniforms.night=dark;
 s.vertexShader='varying vec2 block;varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblock=uv;wp=position;');
 s.fragmentShader=`varying vec2 block;varying vec3 wp;uniform float night;
 float rect(vec2 dist,vec2 size,float a){vec2 v=smoothstep(size-vec2(a),size+vec2(a),dist);return (1.-v.x)*(1.-v.y);}
 float rand2(vec2 p){return fract(sin(dot(mod(p,251.),vec2(23.725,5.754)))*8476.45);}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 pos=vec2(block.x,max(0.,block.y));vec2 box=abs(fract(pos)-.5);
 float style=fract(vColor.r*73.13+vColor.g*157.27);
 float ground=1.-step(1.,pos.y);
 float glass=step(.84,style);
 float a=clamp(.48*fwidth(pos.x),.006,.17);
 vec2 dims=mix(vec2(.20+.09*style,.288),vec2(.462,.415),glass);
 dims=mix(dims,vec2(.38,.34),ground);
 float outer=rect(box,dims+.043,a),win=rect(box,dims,a);
 float mullion=rect(box,vec2(.013,dims.y),a)+rect(vec2(box.x,abs(fract(pos.y)-.63)),vec2(dims.x,.013),a);
 float rand=rand2(floor(pos)+floor(vColor.gb*635.));
 vec3 base=diffuseColor.rgb;

 float ledge=(1.-smoothstep(.012,.036,box.y-.44))*.14;
 // Vary masonry, storefront trim, recessed entries and balcony rails by block.
 float detail=1.-smoothstep(.028,.12,a);
 vec2 brick=vec2(pos.x*8.,pos.y*20.);
 brick.x+=.5*mod(floor(brick.y),2.);
 float mortar=1.-smoothstep(.015,.07,min(fract(brick.x),fract(brick.y)));
 base=mix(base,base*.79+vec3(.11,.065,.037)+.07*mortar,detail*step(style,.46));
 base*=1.-ground*.28;
 base*=.88+ledge;
 base*=.94+.08*rand2(floor(vec2(wp.x+wp.z,wp.y)*11.));
 base=mix(base,vec3(.69,.66,.59),outer*.8);
 float reflected=smoothstep(.04,.9,fract(pos.y));
 vec3 ray=normalize(wp-cameraPosition);
 float shade=smoothstep(.04,.12,min(dims.x-box.x,dims.y-box.y));
 float blinds=1.-smoothstep(.0,.035,fract(pos.y)-(.48+rand*.39));
 float curtain=step(.51,rand)*smoothstep(.095,.185,box.x+.05*ray.x);
 float room=step(.64,fract((ray.x+ray.z)*.18+pos.x*1.6+rand));
 vec3 glassCol=mix(vec3(.019,.032,.049),vec3(.125,.194,.244),reflected)*(.54+rand*.57);
 glassCol+=vec3(.058,.071,.085)*room;
 glassCol+=vec3(.29,.24,.207)*curtain*.43;
 glassCol+=vec3(.22,.198,.155)*(1.-blinds)*detail;
 glassCol*=.52+.48*shade;
 float lintel=rect(vec2(box.x,abs(fract(pos.y)-.813)),vec2(dims.x+.065,.021),a);
 base*=1.-.23*lintel*(1.-glass);
 base=mix(base,glassCol,win);
 base=mix(base,vec3(.43,.42,.38),min(1.,mullion)*win*.78);
 float entry=ground*step(.73,rand2(vec2(floor(pos.x),floor(style*128.+.5))));
 float door=entry*rect(vec2(box.x,abs(fract(pos.y)-.36)),vec2(.26,.36),a);
 base=mix(base,vec3(.045,.079,.095),door);
 float trim=ground*rect(vec2(box.x,abs(fract(pos.y)-.865)),vec2(.49,.075),a);
 base=mix(base,mix(vec3(.09,.17,.16),vec3(.41,.1,.047),step(.51,style)),trim);
 float rail=step(.24,style)*step(style,.72)*(1.-ground)*step(.42,rand2(vec2(floor(pos.x),floor(style*128.+.5))));
 float bars=rect(vec2(box.x,abs(fract(pos.y)-.19)),vec2(.39,.14),a);
 float slat=1.-smoothstep(.02,.13,abs(fract(pos.x*13.)-.5));
 float rim=rect(vec2(box.x,abs(fract(pos.y)-.32)),vec2(.39,.019),a);
 base=mix(base,vec3(.075,.085,.09),detail*rail*max(rim,bars*slat));
 base*=.68+.32*smoothstep(0.,2.2,pos.y);
 diffuseColor.rgb=base;
 float lit=step(.65,rand)*win*(1.-min(1.,mullion)*.85);
 totalEmissiveRadiance+=night*lit*(.35+.64*shade)*(.48+.52*blinds)*mix(vec3(.73,.32,.073),vec3(1.,.75,.39),rand);
 `);
 atlas.bind(s);
 };
 return m
}
function roofMaterial(tex){
 const mat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,flatShading:true});
 mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  diffuseColor.rgb=diffuseColor.rgb*1.08+vec3(.028,.023,.02);
 `)};return mat
}
function buildBuildings(data,scene,tiles,region){
 const groups=new Map(),pal=['#dab695','#e4d7bf','#e3c696','#c7c0b3','#e1b09a','#c98e74','#d0b38c','#e3d5bb','#c6bdab','#b69d84','#e4dcce','#c6a792','#dfceaf','#d8caba','#b67c5e','#b9bec2'];
 const atlas=bayAtlas(),illustrative=new URLSearchParams(location.search).get('facades')!=='matched';
 const wall=walls(atlas),trim=frontage(scene),photos=photoFronts(scene,dark,groundAt);
 data.b.forEach(([h,y,rings,source],id)=>{
  let [x,z]=rings[0][0];let key=Math.floor(x/500)+'/'+Math.floor(z/500);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(id)
 });
 for(const ids of groups.values()){
  const pos=[],col=[],uv=[],idx=[],bayInfo=[];
  const vertex=(x,y,z,c,u,v)=>{pos.push(x,y,z);col.push(c.r,c.g,c.b);uv.push(u,v)};
  for(let id of ids){
   const [height,y,rings]=data.b[id],h=id===theatreId?theatreEave:height,ridge=data.ridges[id],c=new T.Color(pick(pal)),cornice=c.clone().multiplyScalar(.5);
   if(id===towerId){scene.add(karlatornet(data.b[id],dark));continue}


   let rpos,faces;
   if(ridge)[rpos,faces]=ridge;
   else{
    const rr=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
    faces=T.ShapeUtils.triangulateShape(rr[0],rr.slice(1)).flat();rpos=rr.flat().map(v=>[v.x,v.y,0])
   }
   for(let j=0;j<faces.length;j+=3){
    const tri=[rpos[faces[j]],rpos[faces[j+1]],rpos[faces[j+2]]];
    const x=(tri[0][0]+tri[1][0]+tri[2][0])/3,z=(tri[0][1]+tri[1][1]+tri[2][1])/3;
    const t=id>=data.central?region[clip(Math.floor((x+10200)/2000),0,9)*11+clip(Math.floor((z+11500)/2000),0,10)]:tiles[clip(Math.floor((x+3200)/1000),0,5)*5+clip(Math.floor((z+2500)/1000),0,4)];
    for(const [a,b,r] of tri){t.roof.push(a,h+r,b);t.uv.push((a-t.x)/(t.size||1000),1-(b-t.z)/(t.size||1000))}
   }
   // The structural skirt extends below the terrain. Start the first row
   // of shop windows at street level while keeping the whole skirt closed.
   const {sill,rows,style}=wallLayout(data.b[id],groundAt);
   const basement=(y-sill)*rows/Math.max(.1,h-sill);
   for(const ring of rings)for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[a,b]=ring[(j+1)%ring.length],k=pos.length/3;
    const u=Math.max(1,Math.round(Math.hypot(a-x,b-z)/(2.8+.45*c.g)));

    const reviewed=ring===rings[0]&&photos.index(id,j,x,z,a,b,h,ring);
    const length=Math.hypot(a-x,b-z);
    const repeats=illustrative&&!reviewed?repeatsFor(length,rows,style):0;
    for(let i=0;i<4;i++)bayInfo.push(style.tile,repeats/u);
    if(!reviewed)trim.index(x,z,a,b,sill,h,u,rows,c,!!repeats);
    vertex(x,y,z,c,0,basement);vertex(a,y,b,c,u,basement);vertex(a,h,b,c,u,rows);vertex(x,h,z,c,0,rows);
    idx.push(k,k+1,k+2,k,k+2,k+3);
   }
  }
  const building=mesh(pos,idx,uv,col,wall,scene);building.castShadow=true;
  building.geometry.setAttribute('bayInfo',new T.Float32BufferAttribute(bayInfo,2));
 }
 for(let t of [...tiles,...region]){if(t.roof.length)mesh(t.roof,null,t.uv,null,roofMaterial(t.tex),scene).castShadow=true;t.roof=null;t.uv=null}
 return (x,z,d)=>{if(illustrative)atlas.update(d);trim.update(x,z,d);photos.update(x,z,d)}
}
function streetscape(scene,data){
 const drivers=[],walkers=[];
 for(const [drive,p] of data.paths){
  const ds=[0];for(let i=1;i<p.length;i++)ds.push(ds.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const len=ds.at(-1),n=Math.min(drive?7:5,Math.ceil(len/(drive?132:70)));
  for(let i=0;i<n;i++){
   const dir=rnd()<.5?1:-1;const list=drive?drivers:walkers;
   list.push({p,ds,len,d:len*(i+.22+.55*rnd())/n,dir,speed:drive?6.6+rnd()*3.2:1.04+rnd()*.54,side:drive?1.56:rnd()*.82-.41,scale:.88+rnd()*.21,
   color:new T.Color(pick(drive?['#a32925','#e1e4e6','#67777c','#222c36','#3f5678','#f1ebe2']:['#243a50','#602c29','#8a603e','#232730','#bf8235','#34635f','#2b4662','#675263','#273744']))})
  }
 }
 // Extra walkers stay on the pedestrian edges of the four filmed squares.
 const walking=[
  [[718,993],[735,1015],[762,1020]],[[716,986],[740,968],[751,961]],
  [[735,988],[740,996],[757,1008],[763,1014]],[[747,964],[764,984],[775,996]],
  [[-866,692],[-847,689],[-821,684]], [[-857,713],[-824,706],[-812,703]],
  [[-824,681],[-820,696],[-816,708]], [[-884,645],[-847,651],[-812,656]],
  [[34,-107],[51,-51]],[[66,-102],[78,-59]],
  [[285,402],[312,436],[335,466]],[[317,398],[353,444],[378,477]]
 ];
 for(const [j,p] of walking.entries()){
  const ds=[0];
  for(let i=1;i<p.length;i++)ds.push(ds.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  for(let i=0;i<6;i++)walkers.push({p,ds,len:ds.at(-1),d:ds.at(-1)*(i+.41)/6,
   dir:i%2?1:-1,speed:1.04+(i*7+j)%5*.108,side:i%3*.39,scale:.91+.034*(i%5),lift:j<7?.14:.042,
   color:new T.Color([0x394857,0x9c5e33,0x606852,0x862d33,0x34394d,0xc0ad8e][(i+j)%6])})
 }
 const actorsLayer=traffic(scene,drivers.length,walkers.length);
 return function(cx,cz,range,delta,vehicles){
  // Yield to the length of an approaching tram, including in the cab
  // where the rider's own exterior mesh is intentionally hidden.
  const trams=vehicles.filter(v=>v.l.k==='tram'&&Math.hypot(v.obj.position.x-cx,v.obj.position.z-cz)<770)
   .map(({obj})=>({p:obj.position,s:Math.sin(obj.rotation.y),c:Math.cos(obj.rotation.y)}));
  actorsLayer.begin();
  for(let drive of [0,1]){
   const actors=drive?drivers:walkers;
   for(let a of actors){
    const {ds,p,len,dir,side,color}=a;
    const d=a.d=(a.d+delta*(a.pace??a.speed))%len,s=dir===1?d:len-d;
    a.pace=a.speed;
    let j=1;while(ds[j]<s&&j<p.length-1)j++;
    let u=p[j][0]-p[j-1][0],v=p[j][1]-p[j-1][1],q=ds[j]-ds[j-1]||1,f=(s-ds[j-1])/q;
    let x=p[j-1][0]+u*f-dir*v*side/q,z=p[j-1][1]+v*f+dir*u*side/q;
    if((x-cx)**2+(z-cz)**2>(drive?720:300)**2||(!drive&&range>610))continue;
    let h=groundAt(x,z);if(h<.9)continue;
    const theta=Math.atan2(dir*u,dir*v),w=Math.sin(theta),b=Math.cos(theta);
    if(drive){
     for(const tram of trams){
      const dx=tram.p.x-x,dz=tram.p.z-z;
      if(Math.abs(dx)>37||Math.abs(dz)>37||Math.abs(tram.p.y-h)>3)continue;
      const along=dx*w+dz*b,across=dx*b-dz*w;
      const align=Math.abs(tram.s*w+tram.c*b);
      if(Math.abs(across)>3.2+15*Math.abs(tram.s*b-tram.c*w)||along<0)continue;
      const gap=along-5-15*align;
      a.pace=Math.min(a.pace,clip(gap*.6,0,a.speed))
     }
    }
    actorsLayer.draw(a,drive,x,h+(a.lift||0),z,theta,d,Math.hypot(x-cx,z-cz))
   }
  }
  actorsLayer.end()
 }
}

function furniture(data,scene){
 const temp=new T.Object3D(),near=treeGeometry(true),far=treeGeometry(false),lampGeo=new T.CylinderGeometry(.055,.096,7.36,8),headGeo=new T.CylinderGeometry(.315,.245,.17,12);
 const leaves=canopy(),wood=new T.MeshLambertMaterial({color:0x645443,vertexColors:true}),metal=new T.MeshLambertMaterial({color:0x55606a});
 const tint=['#92ab65','#839c58','#688555','#879f55','#68824c','#a0aa5a','#739459','#587851'];
 const batches=new Map(),clusters=[];
 for(let [type,pts] of [['tree',data.trees],['lamp',data.lamps],['grove',groves]])for(let [x,z] of pts){
  const size=type==='grove'?144:400;
  const key=(type==='grove'?'g':'')+Math.floor(x/size)+'/'+Math.floor(z/size);
  if(!batches.has(key))batches.set(key,{tree:[],lamp:[],size,x:(Math.floor(x/size)+.5)*size,z:(Math.floor(z/size)+.5)*size});
  batches.get(key)[type==='grove'?'tree':type].push([x,groundAt(x,z),z])
 }
 const aura=document.createElement('canvas');aura.width=aura.height=64;
 const ac=aura.getContext('2d'),grad=ac.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#fff');grad.addColorStop(.14,'#fff');grad.addColorStop(.28,'#ffffff62');grad.addColorStop(.58,'#ffffff18');grad.addColorStop(1,'#ffffff00');ac.fillStyle=grad;ac.fillRect(0,0,64,64);
 const points=[],glowMat=new T.PointsMaterial({color:0xffce88,size:3.3,map:new T.CanvasTexture(aura),transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending});
 let surveySeed;
 for(const b of batches.values()){
  if(b.size===144)surveySeed??=seed;
  const n=b.tree.length,m=b.lamp.length,group=new T.Group();
  let tops,trunks;
  if(n){
   tops=new T.InstancedMesh(far.crown,leaves,n);trunks=new T.InstancedMesh(far.trunk,wood,n);
   const used=new Set();let count=0;
   b.tree.forEach(([x,y,z],i)=>{
    const wild=b.size===144;
    const r=wild?2.45+rnd()*2.62:1.88+rnd()*1.85,c=new T.Color(pick(tint));
    // Retain the colour stream and animation seed when a tree conflicts
    // with the road. Adjust only its render position.
    if(!wild){
     const shift=shifts[x+','+z];
     if(shift===null)return;
     if(shift){[x,z]=shift;y=groundAt(x,z)}
    }
    const key=x+','+z;if(used.has(key))return;used.add(key);
    const tall=(wild?1.39:1.06)+.24*Math.cos(x*7+z),width=.96+.21*Math.sin(x*3.1+z*.87);
    temp.position.set(x,y,z);temp.rotation.set(0,i*2.4,0);
    temp.scale.set(r/3,tall*(.53+r*.157),r/3);temp.updateMatrix();trunks.setMatrixAt(count,temp.matrix);
    temp.position.y=y+(3.19+r)*tall;
    temp.scale.set(r*width*1.15,r*tall,r*width*(1.12+.18*Math.sin(x)));temp.updateMatrix();
    tops.setMatrixAt(count,temp.matrix);tops.setColorAt(count++,c)
   });
   tops.count=trunks.count=count;trunks.castShadow=true;
   tops.castShadow=true;tops.receiveShadow=true;group.add(tops,trunks)
  }
  if(m){
   const lamps=new T.InstancedMesh(lampGeo,metal,m),heads=new T.InstancedMesh(headGeo,metal,m);
   b.lamp.forEach(([x,y,z],i)=>{temp.position.set(x,y+3.4,z);temp.rotation.set(0,0,0);temp.scale.setScalar(1);temp.updateMatrix();lamps.setMatrixAt(i,temp.matrix);temp.position.y=y+7.03;temp.updateMatrix();heads.setMatrixAt(i,temp.matrix);points.push(x,y+6.9,z)});
   group.add(lamps,heads)
  }
  scene.add(group);clusters.push([b.x,b.z,group,tops,trunks,b.size])
 }
 // Small groups framing the museum terraces, the west façade and the
 // tram platforms. Reuse the same leaf and trunk geometry as the street layer.
 for(const [x,z,yaw,locations] of [
  [751,980,.657,[[22,26],[24,32],[22,42],[25,48],[20,57],[-22,27],[-25,34],[-24,41],[-22,46],[-20,53],[-24,58]]],
  [-833,698,.185,[[-24,12],[-24,4],[-24,-4],[-24,-12],[-12,-18],[-18,-18],[21,9],[22,0],[22,-11],[-49,-10],[-41,-9],[-37,-31],[-49,-28],[-51,-44],[-52,-51]]]
 ]){
  const group=new T.Group(),n=locations.length;
  const tops=new T.InstancedMesh(far.crown,leaves,n),trunks=new T.InstancedMesh(far.trunk,wood,n);
  locations.forEach(([u,v],i)=>{
   const X=x+Math.cos(yaw)*u+Math.sin(yaw)*v,Z=z-Math.sin(yaw)*u+Math.cos(yaw)*v;
   const r=2.64+.91*Math.sin(10*i+1),y=groundAt(X,Z);
   temp.position.set(X,y-.14,Z);temp.rotation.set(0,i*2.39,0);temp.scale.set(1,1.15,1);
   temp.updateMatrix();trunks.setMatrixAt(i,temp.matrix);
   temp.position.y=y+3.38+r;temp.scale.set(r*1.14,r*1.17,r);temp.updateMatrix();
   tops.setMatrixAt(i,temp.matrix);tops.setColorAt(i,new T.Color(tint[i%tint.length]))
  });
  trunks.castShadow=tops.castShadow=tops.receiveShadow=true;
  group.add(tops,trunks);scene.add(group);clusters.push([x,z,group,tops,trunks,144])
 }
 if(surveySeed!==undefined)seed=surveySeed;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));let glow=new T.Points(geo,glowMat);scene.add(glow);
 return (x,z,range,d)=>{
  glow.visible=!!dark.value;
  for(const [a,b,g,tops,trunks,size] of clusters){
   g.visible=(x-a)**2+(z-b)**2<range*range;
   if(g.visible&&tops){
    const lod=d<450&&Math.max(Math.abs(x-a),Math.abs(z-b))<size*.5+112?near:far;
    tops.geometry=lod.crown;trunks.geometry=lod.trunk
   }
  }
 }
}
function shoreAndLights(data,scene){
 // A common map of open water, deck footprints and illumination, aligned with the survey grid.
 const canvas=document.createElement('canvas');canvas.width=3600;canvas.height=3000;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.scale(.6,.6);ctx.translate(3200,2500);
 function polygon(rings,fill){
  ctx.beginPath();for(let ring of rings){ctx.moveTo(...ring[0]);for(let p of ring)ctx.lineTo(...p);ctx.closePath()}ctx.fillStyle=fill;ctx.fill('evenodd')
 }
 const quay=[],faces=[];
 for(let rings of data.w){
  polygon(rings,'#ff0000');
  for(let ring of rings)for(let i=0;i<ring.length;i++){
   let [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length],steps=Math.ceil(Math.hypot(a-x,b-z)/5);
   for(let j=0;j<=steps;j++){
    const u=j/(steps||1),X=x+(a-x)*u,Z=z+(b-z)*u,h=groundAt(X,Z),k=quay.length/3;
    quay.push(X,.06,Z,X,Math.max(.59,h+.19),Z);
    if(j)faces.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
 }
 for(const r of data.decks)polygon(r,'#000000');
 mesh(quay,faces,null,null,new T.MeshLambertMaterial({color:'#827a70',side:T.DoubleSide}),scene);
 const glow=document.createElement('canvas');glow.width=glow.height=48;
 const gc=glow.getContext('2d'),g=gc.createRadialGradient(24,24,0,24,24,24);
 g.addColorStop(0,'#00fa00');g.addColorStop(.33,'#007500');g.addColorStop(1,'#000000');gc.fillStyle=g;gc.fillRect(0,0,48,48);
 ctx.globalCompositeOperation='lighter';for(let [x,z] of data.lamps)ctx.drawImage(glow,x-14,z-14,28,28);
 const mask=new T.CanvasTexture(canvas);mask.minFilter=T.LinearFilter;mask.generateMipmaps=false;
 const positions=[],indices=[];
 for(const rings of data.w){
  let rr=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z))),first=positions.length/3;
  const tris=T.ShapeUtils.triangulateShape(rr[0],rr.slice(1));
  for(let r of rr)for(let p of r)positions.push(p.x,.49,p.y);
  for(let [a,b,c] of tris)indices.push(first+a,first+c,first+b)
 }
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,color:'#376c7a'});
 const water=mesh(positions,indices,null,null,mat,scene,false);
 return {mask,water}
}
function skyline(scene){
 const sky=new T.Mesh(new T.SphereGeometry(5100,28,18),new T.ShaderMaterial({
  uniforms:{night:dark},side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform float night;void main(){
   vec3 d=normalize(dir);float t=smoothstep(-.05,.74,d.y);
   float dusk=0.;vec3 day=mix(vec3(.86,.91,.96),vec3(.078,.244,.49),pow(t,.54));
   if(d.y>.025){
    vec2 uv=d.xz/(d.y+.21)*2.34;
    float cloud=0.,amp=.54;
    for(int k=0;k<5;k++){
     vec2 cell=floor(uv),f=fract(uv);f=f*f*(3.-2.*f);
     vec4 grid=fract(sin(vec4(dot(cell,vec2(23.17,71.93)),dot(cell+vec2(1,0),vec2(23.17,71.93)),
      dot(cell+vec2(0,1),vec2(23.17,71.93)),dot(cell+1.,vec2(23.17,71.93))))*1954.21);
     cloud+=amp*mix(mix(grid.x,grid.y,f.x),mix(grid.z,grid.w,f.x),f.y);
     uv=mat2(1.59,1.27,-1.27,1.59)*uv+7.13;amp*=.55;
    }
    vec3 vapour=mix(vec3(.52,.61,.72),vec3(1.,.993,.969),smoothstep(.48,.73,cloud));
    dusk=smoothstep(.47,.81,cloud);day=mix(day,vapour,smoothstep(.492,.742,cloud)*smoothstep(.025,.146,d.y));
   }
   float sun=max(0.,dot(d,normalize(vec3(-.58,.61,.368))));day+=vec3(.55,.41,.26)*pow(sun,24.);
   vec3 blueHour=mix(vec3(.061,.093,.173),vec3(.003,.009,.038),pow(t,.47));
   blueHour+=vec3(.09,.048,.036)*exp(-9.*abs(d.y))*(.2+.8*dusk);
   blueHour+=vec3(.026,.023,.042)*dusk;
   gl_FragColor=vec4(mix(day,blueHour,night),1.);
   #include <colorspace_fragment>
  }`
 }));sky.renderOrder=-10;scene.add(sky);return sky
}
function crossing(scene){
 const bridge=new T.Group();bridge.position.set(43,0,-1000);bridge.rotation.y=.588;scene.add(bridge);
 function block(x,y,z,w,h,d,color){
 const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));obj.position.set(x,y,z);obj.castShadow=true;bridge.add(obj)}
 for(let sign of [-1,1]){
  for(let k of [-1,1]){
   block(sign*17,23,k*37,4.2,46,5.6,0xe2ddd1);block(sign*17,46,k*37,4.6,4,5.8,0xb7bdc0);
   block(sign*17,5,k*37,7,10,9,0x93989b)
  }
  block(17*sign,12,0,1.3,4,165,0xe9e7da);
  block(17*sign,14.7,0,.32,1.2,160,0xcacccd)
 }
}
export async function world(data,scene,renderer,dem){
 grid=dem;elevation=data.elevation;
 const hemi=new T.HemisphereLight(0xfffcf6,0xc3cbc9,1.68);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffedce,2.18);sun.position.set(-580,610,368);scene.add(sun,sun.target);
 const mobile=innerWidth<641;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-640,right:640,top:640,bottom:-640,near:1,far:2200});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.38;sun.shadow.bias=-.00032;
 // Keep the source tree survey unchanged and use the same positions for
 // foliage, shadow contact and tree surrounds.
 const trees=data.trees.map(pt=>Object.hasOwn(shifts,pt.join())?shifts[pt.join()]:pt).filter(Boolean);
 const streets={...data,trees};
 const pavingLayer=paving(streets,mobile,groves),curbs=lineStreets(scene,data,groundAt,pavingLayer.grain);
 const tiles=[],grounds=[],{mask,water}=shoreAndLights(data,scene),sky=skyline(scene);crossing(scene);
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){
  const x=i*1000-3200,z=j*1000-2500;
  let source='aerial/'+i+'-'+j+'.jpg';
  let tex=new T.Texture();tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const tile={x,z,i,j,tex,source,roof:[],uv:[],state:0};tiles.push(tile);
  let geo=new T.PlaneGeometry(1000,1000,125,125);geo.rotateX(-Math.PI/2);geo.translate(x+500,0,z+500);
  let att=geo.attributes.position;
  for(let k=0;k<att.count;k++)att.setY(k,groundAt(att.getX(k),att.getZ(k)));
  geo.computeVertexNormals();
  let mat=new T.MeshLambertMaterial({map:tex});
  mat.onBeforeCompile=s=>{
   s.uniforms.night=dark;s.uniforms.survey={value:mask};
   s.vertexShader='varying vec2 worldUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worldUv=vec2((position.x+3200.)/6000.,(2500.-position.z)/5000.);');
   s.fragmentShader='varying vec2 worldUv;uniform float night;uniform sampler2D survey;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(any(lessThan(vMapUv,vec2(0.)))||any(greaterThan(vMapUv,vec2(1.)))) discard;
    vec2 sampleMap=texture2D(survey,worldUv).rg;
    if(sampleMap.r>.68)discard;
    diffuseColor.rgb=diffuseColor.rgb*1.05+vec3(.016,.017,.019);
    totalEmissiveRadiance+=night*vec3(.67,.367,.138)*sampleMap.g*(.17+diffuseColor.r*.85);
   `);
   pavingLayer.bind(s);
  };
  const plane=new T.Mesh(geo,mat);plane.receiveShadow=true;scene.add(plane);grounds.push(mat)
 }
 const request=async t=>{
  if(t.state)return;t.state=1;
  const img=new Image();img.src=t.source;
  try{await img.decode();let image=img;
   if(mobile&&img.width>1024){image=document.createElement('canvas');image.width=image.height=1024;image.getContext('2d').drawImage(img,0,0,1024,1024)}
   t.tex.image=image;t.tex.needsUpdate=true;t.state=2;
  }catch{t.state=0;throw Error('Missing municipal imagery '+t.source)}
 };
 const byDistance=(x,z)=>[...tiles].sort((a,b)=>Math.hypot(a.x+500-x,a.z+500-z)-Math.hypot(b.x+500-x,b.z+500-z));
 const sorted=byDistance(-170,-90);
 const first=Promise.all(sorted.slice(0,9).map(request));
 const region=[];
 for(let i=0;i<10;i++)for(let j=0;j<11;j++){
  const x=i*2000-10200,z=j*2000-11500,tex=new T.Texture();
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  const geo=new T.PlaneGeometry(2000,2000,40,40);
  geo.rotateX(-Math.PI/2);geo.translate(x+1000,0,z+1000);
  const a=geo.attributes.position,indices=[];
  for(let k=0;k<a.count;k++)a.setY(k,groundAt(a.getX(k),a.getZ(k)));
  for(let k=0;k<geo.index.count;k+=3){
   const [u,v,w]=geo.index.array.subarray(k,k+3);
   const cx=(a.getX(u)+a.getX(v)+a.getX(w))/3,cz=(a.getZ(u)+a.getZ(v)+a.getZ(w))/3;
   if(cx<-3200||cx>2800||Math.abs(cz)>2500)indices.push(u,v,w)
  }
  geo.setIndex(indices);geo.computeVertexNormals();
  const surface=new T.Mesh(geo,new T.MeshLambertMaterial({map:tex}));surface.material.onBeforeCompile=pavingLayer.bind;surface.receiveShadow=true;scene.add(surface);
  region.push({x,z,source:'region/'+i+'-'+j+'.jpg',size:2000,tex,state:0,roof:[],uv:[],surface})
 }
 data.central=data.b.length;
 for(const record of data.outer)data.b.push(outerSection(record,groundAt));
 const updateFronts=buildBuildings(data,scene,tiles,region);
 const roofs=roofscape(data,scene),enrich=boulevard(data,scene,groundAt,dark,survey);
 const plazas=squares(scene,groundAt,elapsed);
 const vegetation=furniture(data,scene),motion=streetscape(scene,data);
 const closeTiles=['0-1','0-2','1-1','1-2','2-0','2-1','3-0','3-1','3-2','4-0','4-1'].map(id=>{
  const [i,j]=id.split('-').map(Number),x=-712+256*i,z=-344+256*j;
  return {x,z,source:'detail/'+id+'.jpg',state:0,tex:new T.Texture(),surface:null}
 });
 for(const id of ["-1_2", "-1_3", "-2_2", "-2_3", "-3_0", "-3_1", "-3_2", "-3_3", "0_1", "0_2", "1_1", "1_2", "2_1", "3_1", "4_1", "5_1", "5_2", "6_10", "6_2", "6_3", "6_4", "6_5", "6_6", "6_7", "6_8", "6_9", "7_10", "7_5", "7_6", "7_7", "7_8", "7_9"]){
  const [i,j]=id.split('_').map(Number);
  closeTiles.push({x:i*512-3200,z:j*512-2500,size:512,source:'ten/'+id+'.jpg',state:0,tex:new T.Texture(),surface:null})
 }
 function localDetail(x,z,d){
  for(const t of closeTiles){
   const span=t.size||256,dist=Math.hypot(x-t.x-span/2,z-t.z-span/2)*256/span;
   if(t.surface)t.surface.visible=d<560&&dist<390;
   if(d<520&&dist<330&&!t.state){
    t.tex.anisotropy=8;t.tex.colorSpace=T.SRGBColorSpace;
    request(t).then(()=>{
     // Central detail imagery starts half a survey cell south. Keep
     // geometry on the DEM grid and clip the photo at its UV edges.
     // Re-interpolating on a shifted grid can bury tracks at bridge ends.
     const rows=t.size?span:span+8;
     const geo=new T.PlaneGeometry(span,rows,span/8,rows/8);
     geo.rotateX(-Math.PI/2);geo.translate(t.x+span/2,0,t.z+span/2);
     if(!t.size){
      const uv=geo.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setY(k,.5+(uv.getY(k)-.5)*rows/span)
     }
     let p=geo.attributes.position;
     for(let i=0;i<p.count;i++)p.setY(i,groundAt(p.getX(i),p.getZ(i))+(t.size?.014:.028));
     geo.computeVertexNormals();
     const m=new T.MeshLambertMaterial({map:t.tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
     m.onBeforeCompile=t.x>=-3200&&t.x+span<=2800&&t.z+span<=2500?grounds[0].onBeforeCompile:pavingLayer.bind;t.surface=new T.Mesh(geo,m);t.surface.receiveShadow=true;scene.add(t.surface);
    }).catch(()=>{t.state=-1})
   }
   if(dist>700&&t.surface){t.surface.geometry.dispose();t.surface.material.dispose();t.tex.dispose();scene.remove(t.surface);t.tex=new T.Texture();t.surface=null;t.state=0}
  }
 }

 await first;
 let sx=10000,sz=10000,shadowSize;
 const loadMore=async()=>{for(const t of sorted.slice(9))await request(t).catch(()=>{})};loadMore();
 function update(x,z,d,dt,delta,vehicles){
  for(const t of region){
   const r=Math.hypot(Math.max(0,Math.abs(t.x+1000-x)-1000),Math.max(0,Math.abs(t.z+1000-z)-1000));
   if(r<Math.max(2200,d*3.1)&&!t.state)request(t).catch(()=>{});
   t.surface.visible=t.state===2&&r<Math.max(1700,d*3.1)
  }
  plazas(x,z,d);updateFronts(x,z,d);roofs(x,z,d);enrich(x,z,d);curbs(x,z,d);pavingLayer.update(x,z,d);motion(x,z,d,delta,vehicles);localDetail(x,z,d);
  sky.position.set(x,0,z);elapsed.value+=dt;vegetation(x,z,Math.max(740,d*1.15+360),d);
  const extent=d<420?118:640;
  if(extent!==shadowSize||Math.hypot(x-sx,z-sz)>extent*.24){
   shadowSize=extent;
   Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});sun.shadow.camera.updateProjectionMatrix();
   sun.shadow.normalBias=extent*.00041;sun.shadow.bias=-.000047;
   sx=x;sz=z;sun.position.set(x-580,610,z+368);sun.target.position.set(x,0,z);renderer.shadowMap.needsUpdate=true;
   for(const t of byDistance(x,z).slice(0,5))if(!t.state)request(t).catch(()=>{})
  }
 }
 function toggle(night){
  hemi.intensity=night?.91:1.67;hemi.color.set(night?0x759ceb:0xe9f3ff);hemi.groundColor.set(night?0x59689e:0xb6aca3);sun.intensity=night?.6:2.82;sun.color.set(night?0x9caaff:0xffedcf);dark.value=+night;renderer.shadowMap.needsUpdate=true;
 }
 toggle.reflect=riverView(water,scene,renderer,elapsed,dark);
 toggle.update=update;
 return toggle
}
