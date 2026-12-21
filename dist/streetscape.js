import * as T from './three.js';

// Sliding material mask on the existing terrain, so junctions, bridges and
// slopes share the surveyed surface. Widths and markings are illustrative.
export function paving(data,mobile,groves=[]){
 const page=document.createElement('canvas'),size=mobile?1024:2048,span=288;
 page.width=page.height=size;
 const ctx=page.getContext('2d',{alpha:false,willReadFrequently:true}),map=new T.CanvasTexture(page);
 map.flipY=false;map.anisotropy=4;
 const origin=new T.Vector2(-1e5,-1e5);
 const edges=data.b.map(b=>b[2][0]).filter(r=>r.some(([x,z])=>x>-260&&x<770&&z>-400&&z<880));
 const segments=[];
 function collect(p,kind){
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i];
   segments.push({x,z,u,v,kind,left:Math.min(x,u),right:Math.max(x,u),top:Math.min(z,v),bottom:Math.max(z,v)})
  }
 }
 for(const [drive,p] of data.paths)collect(p,drive?'road':'walk');
 for(const l of data.lines)if(l.k==='tram'&&!l.historical)collect(l.p,'tram');
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d'),im=c.createImageData(512,512);
 let seed=23;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<im.data.length;i+=4){
  const n=96+rnd()*72+(rnd()<.06?rnd()*120-60:0);
  im.data.set([n,n,n,255],i)
 }
 c.putImageData(im,0,0);
 const grain=new T.CanvasTexture(canvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
 function update(x,z,d){
  if(d>520||Math.max(Math.abs(x-origin.x),Math.abs(z-origin.y))<34)return;
  origin.set(Math.round(x/8)*8,Math.round(z/8)*8);
  const a=origin.x-span/2,b=origin.y-span/2;
  const paths={tram:new Path2D(),road:new Path2D(),walk:new Path2D()};
  for(const s of segments){
   if(s.left>a+span+20||s.right<a-20||s.top>b+span+20||s.bottom<b-20)continue;
   const path=paths[s.kind];path.moveTo(s.x,s.z);path.lineTo(s.u,s.v)
  }
  ctx.resetTransform();ctx.fillStyle='#000';ctx.fillRect(0,0,size,size);
  ctx.scale(size/span,size/span);ctx.translate(-a,-b);ctx.lineCap='round';
  // Green understory is confined to the immediate vicinity of inferred stems.
  for(const [u,v] of groves){
   if(Math.abs(x-u)>160||Math.abs(z-v)>160)continue;
   const shade=ctx.createRadialGradient(u,v,1,u,v,8);
   shade.addColorStop(0,'#00003d');shade.addColorStop(1,'#00000000');
   ctx.fillStyle=shade;ctx.fillRect(u-8,v-8,16,16)
  }
  // Continue the stone paving into the open space beside the stop.
  if(Math.abs(x-127)<245&&Math.abs(z-222)<245){
   ctx.save();ctx.beginPath();
   for(const [u,v] of [[58,203],[128,178],[201,260],[170,278],[112,246],[98,249]])ctx.lineTo(u,v);
   ctx.closePath();ctx.fillStyle='#00fa00';ctx.fill();ctx.clip();
   ctx.translate(133,215);ctx.rotate(-.657);
   for(let i=-12;i<=12;i++){
    ctx.fillStyle='#00c200';ctx.fillRect(i*6,-64,.32,128);
    ctx.fillRect(-90,i*6,180,.32)
   }
   ctx.restore()
  }
  function stroke(path,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke(paths[path])}
  stroke('walk',3,'#00fa00');stroke('tram',33,'#00ff00');stroke('road',12,'#00ff00');
  for(const [path,w] of [['road',6.9],['tram',17.2]]){
   stroke(path,w+.54,'#004900');stroke(path,w+.31,'#ccd5d9');stroke(path,w,'#ed0000');
   if(path==='tram'){stroke(path,w-.84,'#b8b8b0');stroke(path,w-1.14,'#ed0000')}
  }

  stroke('tram',5.9,'#876300');stroke('tram',5.59,'#af3500');
  ctx.lineCap='butt';ctx.setLineDash([3,5]);stroke('road',.14,'#eeeeff');ctx.setLineDash([]);
  // The north side of Järntorget has a separate bus approach alongside the rails.
  if(Math.abs(x+846)<210&&Math.abs(z-637)<165){
   ctx.save();ctx.lineJoin='round';ctx.beginPath();
   for(const [u,v] of [[-897,628.9],[-881,630.3],[-831.6,638.1],[-802.3,643.8],[-795.3,644.5]])ctx.lineTo(u,v);
   for(const [w,c] of [[4.83,'#004900'],[4.64,'#ccd5d9'],[4.31,'#ed0000']]){
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
   }
   ctx.restore()
  }
  // A crossing beyond the stopping area. Avoid duplicates on shared lines.
  const done=[];
  for(const l of data.lines)if(l.k==='tram'&&!l.historical&&l.dist){
   for(const [d] of l.s){
    if(d<26||d>l.len-26)continue;
    const i=l.dist.findIndex(v=>v>=d+23);if(i<1)continue;
    const [x,z]=l.p[i-1],[u,v]=l.p[i],t=(d+23-l.dist[i-1])/(l.dist[i]-l.dist[i-1]||1);
    const px=x+t*(u-x),pz=z+t*(v-z);
    if(Math.abs(px-origin.x)>175||Math.abs(pz-origin.y)>175||done.some(([x,z])=>Math.hypot(x-px,z-pz)<34))continue;
    done.push([px,pz]);ctx.save();ctx.translate(px,pz);ctx.rotate(Math.atan2(v-z,u-x));
    ctx.fillStyle='#e7e7ec';
    for(let j=-8;j<9;j++)ctx.fillRect(-1.85,j-.26,3.7,.52);
    ctx.restore()
   }
  }
  // Soft contact at the base of buildings and the edge of paved areas.
  ctx.lineJoin='round';
  for(const path of edges){
   if(!path.some(([u,v])=>Math.abs(u-x)<190&&Math.abs(v-z)<190))continue;
   ctx.beginPath();for(const [u,v] of path)ctx.lineTo(u,v);ctx.closePath();
   for(const [w,t] of [[6,.08],[2,.14],[.6,.24]]){
    ctx.lineWidth=w;ctx.strokeStyle='rgba(0,0,0,'+t+')';ctx.stroke()
   }
  }
  // Local contact occlusion and cast shadows remain anchored to survey points.
  for(const [x,z] of data.trees){
   if(Math.abs(x-origin.x)>span/2||Math.abs(z-origin.y)>span/2)continue;
   // Reserve blue-only pixels for tree surrounds. Unpaved areas stay unmarked.
   const pixel=ctx.getImageData(Math.round((x-a)*size/span),Math.round((z-b)*size/span),1,1).data;
   if(pixel[1]>190&&pixel[0]<50){
    ctx.fillStyle='#0000ff';ctx.fillRect(x-.92,z-.92,1.84,1.84);
    ctx.fillStyle='#000091';ctx.fillRect(x-.74,z-.74,1.48,1.48)
   }
   const g=ctx.createRadialGradient(x,z,.15,x,z,2.1);
   g.addColorStop(0,'#000b');g.addColorStop(1,'#0000');ctx.fillStyle=g;
   ctx.fillRect(x-2.1,z-2.1,4.2,4.2)
  }
  map.needsUpdate=true
 }
 function bind(shader){
  shader.uniforms.streetMask={value:map};shader.uniforms.roadGrain={value:grain};shader.uniforms.pageCentre={value:origin};
  shader.vertexShader='varying vec3 streetPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreetPt=position;');
  shader.fragmentShader='varying vec3 streetPt;uniform sampler2D streetMask,roadGrain;uniform vec2 pageCentre;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 at=streetPt.xz;
   vec2 uvStreet=(at-pageCentre)/288.+.5;
   vec3 stroke=texture2D(streetMask,uvStreet).rgb;
   float coverage=1.-smoothstep(.335,.494,max(abs(uvStreet.x-.5),abs(uvStreet.y-.5)));
   coverage*=1.-smoothstep(200.,420.,length(cameraPosition-streetPt));
   float grit=texture2D(roadGrain,at*.21).r-.51;
   float variation=texture2D(roadGrain,at*.003).r-.51;
   vec2 slabs=mat2(.793,-.609,.609,.793)*at*vec2(1.47,2.1);
   slabs.x+=.5*mod(floor(slabs.y),2.);
   vec2 seams=abs(fract(slabs)-.5);
   float joint=smoothstep(.467,.5,max(seams.x,seams.y))*(1.-smoothstep(.06,.32,fwidth(slabs.y)));
   float stone=fract(sin(dot(mod(floor(slabs),317.),vec2(4.127,9.643)))*2718.);
   vec3 pavement=vec3(.335,.33,.32)*(.76+.4*stone-.38*joint);
   vec3 asphalt=vec3(.097,.109,.126)*(.95+variation*.64);
   vec3 road=mix(asphalt,pavement,stroke.g);
   // Narrow, staggered paving setts between the rails.
   vec2 cobble=mat2(.793,-.609,.609,.793)*at*vec2(4.,7.);
   cobble.x+=.5*mod(floor(cobble.y),2.);
   float grout=smoothstep(.417,.495,max(abs(fract(cobble.x)-.5),abs(fract(cobble.y)-.5)));
   float block=fract(sin(dot(mod(floor(cobble),317.),vec2(8.691,2.17)))*2817.);
   float track=(1.-smoothstep(.028,.095,abs(stroke.r-.686)))*(1.-smoothstep(.19,.62,fwidth(cobble.y)));
   road=mix(road,vec3(.236,.229,.218)*(.85+.27*block-.36*grout),track);
   road=mix(road,vec3(.79,.78,.716),stroke.b);
   // Keep the kerb and lane stripe sharp when tracking a bus at Järntorget.
   float laneZ=630.3+.157895*(at.x+881.)+.03664*max(0.,at.x+831.6);
   float side=abs(at.y-laneZ);
   float aa=clamp(fwidth(side),.012,.21);
   if(at.x> -881. && at.x< -802.3 && side<3.12){
    float stripe=1.-smoothstep(.043-aa,.058+aa,abs(side-2.057));
    float wear=1.-.13*exp(-16.*pow(abs(side-.943),2.));
    vec3 surface=mix(asphalt*wear,vec3(.6,.584,.521),stripe*(.76+grit));
    float seam=1.-smoothstep(.036-aa,.036+aa,abs(side-2.23));
    surface*=1.-.56*seam;
    float fade=smoothstep(-881.,-878.,at.x)*(1.-smoothstep(-806.,-802.3,at.x));
    road=mix(road,surface,fade*(1.-smoothstep(2.24,2.4,side)));
   }
   float pit=(1.-smoothstep(.05,.46,stroke.g+stroke.r))*smoothstep(.01,.14,stroke.b);
   float grating=step(.49,fract(at.x*10.))*step(.49,fract(at.y*10.));
   road=mix(road,vec3(.074,.085,.081)*(.92-.51*grating+.71*smoothstep(.64,.74,stroke.b)),pit);
   float grove=pit*(1.-smoothstep(.24,.31,stroke.b));
   road=mix(road,vec3(.118,.164,.063)*(.82+1.6*variation),grove);
   float rough=texture2D(roadGrain,at*.025).r-.5;
   road*=.99+grit*1.52+variation*.81+rough*.47;
   float wet=smoothstep(.04,.18,variation+rough*.39);
   road+=vec3(.028,.033,.039)*wet*(1.-stroke.g);

   float fill=max(pit,smoothstep(.02,.4,stroke.r+stroke.g));
   road*=.56+.44*smoothstep(.3,.85,stroke.r+stroke.g);
   diffuseColor.rgb=mix(diffuseColor.rgb,road,coverage*fill);
  `)
 }
 return {update,bind,grain}
}

// One leaf spray per cutout. The large gaps are deliberate. Through them
// the secondary branches, shaded inner leaves and sky remain visible.
export function canopy(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');let seed=17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function limb(x,y,u,v,r){
  ctx.strokeStyle='#594a32';ctx.lineWidth=r;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(x,y);ctx.quadraticCurveTo(x+(u-x)*.7,y+(v-y)*.34,u,v);ctx.stroke()
 }
 const tufts=[];
 for(let i=0;i<32;i++){
  const angle=i*2.4,r=Math.sqrt(rand()),x=256+Math.cos(angle)*r*191,y=238+Math.sin(angle)*r*187;
  limb(256,342,x,y,1.3+rand()*2.2);
  tufts.push([x,y,.61+rand()*.32])
 }
 for(const [x,y,t] of tufts.sort((a,b)=>b[1]-a[1])){
  for(let i=0;i<74;i++){
   const a=rand()*6.28,r=Math.sqrt(rand()),u=x+Math.sin(a)*r*57,v=y+Math.cos(a)*r*53;
   const lum=(.68+rand()*.49)*(1.07-(v-y)/167)*t;
   ctx.fillStyle='rgb('+Math.floor(lum*225)+','+Math.floor(lum*241)+','+Math.floor(lum*191)+')';
   ctx.beginPath();ctx.ellipse(u,v,1.65+rand()*2.75,3.5+rand()*5.4,a,0,6.29);ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const foliage=new T.MeshLambertMaterial({map:tex,alphaTest:.32,side:T.DoubleSide,vertexColors:true});
 foliage.onBeforeCompile=s=>{
  // A leaf spray transmits light from either side. Use the crown's outward
  // normals for illumination, independent of which face of a card is seen.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal*=faceDirection;`)
 };
 return foliage
}

// An instanced crown has eleven uneven leaders. Each carries several sprays
// with different normals, so grazing light picks out individual clumps.
export function treeGeometry(near){
 const pos=[],uv=[],col=[],normal=[],index=[],V=T.Vector3;
 let seed=501;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function spray(center,a,tilt,width,height,brightness){
  const side=new V(Math.cos(a),0,-Math.sin(a));
  const up=new V(-Math.sin(a)*Math.sin(tilt),Math.cos(tilt),-Math.cos(a)*Math.sin(tilt));
  const face=side.clone().cross(up),k=pos.length/3;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  if(near)corners.push([0,0]);
  for(const [u,v] of corners){
   const p=center.clone().addScaledVector(side,width*u).addScaledVector(up,height*v);
   if(near)p.addScaledVector(face,width*(u===0?.31:-.16));
   const light=brightness*Math.max(.28,1+p.y*.47+v*.17);
   pos.push(...p.toArray());uv.push(.5+.5*u,.5+.5*v);
   const outward=p.clone().sub(center).multiplyScalar(1.6).add(center);
   outward.y+=.57;
   normal.push(...outward.normalize().toArray());
   col.push(light*(1+.14*v),light,light*(1-.18*v))
  }
  if(near)for(let j=0;j<4;j++)index.push(k+j,k+(j+1)%4,k+4);
  else index.push(k,k+1,k+2,k,k+2,k+3)
 }
 const leaders=[];
 if(near){
  for(let i=0;i<11;i++){
   const a=i*2.39996,level=-.45+i*.106+rnd()*.18;
   const r=(.49+rnd()*.26)*(i<8?1:(11-i)*.29);
   const center=new V(Math.sin(a)*r,level,Math.cos(a)*r);
   leaders.push(center);
   spray(center.clone().multiplyScalar(.64),a,.18,.55,.57,.67);
   for(let j=0;j<5;j++){
    const angle=a+j*2.4,tilt=-.46+rnd()*1.45;
    const tuft=center.clone().add(new V(Math.sin(angle)*.229,j*.095-.23,Math.cos(angle)*.229));
    spray(tuft,angle,tilt,.25+rnd()*.19,.28+rnd()*.17,.92+rnd()*.53)
   }
  }
 }else{
  for(let i=0;i<8;i++){
   const a=i*2.4,level=i*.145-.49;
   spray(new V(.33*Math.sin(a),level,.33*Math.cos(a)),a,level*.61,.94,.81,1.14)
  }
 }
 const crown=new T.BufferGeometry();
 for(const [key,arr,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',col,3]])crown.setAttribute(key,new T.Float32BufferAttribute(arr,n));
 crown.setIndex(index);
 const wood=[],bark=[],tri=[];
 function branch(from,to,r1,r2,sides=5){
  const axis=to.clone().sub(from).normalize(),u=new V(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u);
  const base=wood.length/3;
  for(let i=0;i<sides;i++){
   const a=i*Math.PI*2/sides;
   const radial=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
   wood.push(...from.clone().addScaledVector(radial,r1).toArray(),...to.clone().addScaledVector(radial,r2).toArray());
   const t=.74+.25*Math.sin(i*2.4);
   bark.push(t,t,t,t+.14,t+.14,t+.14);
   const j=base+2*i,k=base+2*((i+1)%sides);
   tri.push(j,k,k+1,j,k+1,j+1)
  }
 }
 const fork=new V(.032,2.46,.05);
 branch(new V(0,-.34,0),new V(.01,.37,0),.32,.206,near?10:5);
 branch(new V(.01,.32,0),fork,.206,.15,near?10:5);
 branch(fork,new V(-.15,5.8,.26),.17,.047);
 leaders.forEach((p,i)=>{
  const origin=fork.clone().lerp(new V(-.15,5.8,.26),i*.082);
  const tip=p.clone().multiplyScalar(3);tip.y+=6.06;
  const elbow=origin.clone().lerp(tip,.53);
  elbow.y-=.24;elbow.x+=.22*Math.sin(5*i);
  branch(origin,elbow,.103-i*.004,.065);
  branch(elbow,tip,.067,.017,4);
  const twig=tip.clone().add(new V(.68*Math.cos(i),.48,.67*Math.sin(i)));
  branch(elbow.clone().lerp(tip,.45),twig,.035,.005,3)
 });
 const trunk=new T.BufferGeometry();
 trunk.setAttribute('position',new T.Float32BufferAttribute(wood,3));
 trunk.setAttribute('color',new T.Float32BufferAttribute(bark,3));
 trunk.setIndex(tri);trunk.computeVertexNormals();
 return {crown,trunk}
}

// Retain the measured footprints. Place mouldings, shop awnings and sills
// against the same bay coordinates as the façade shader, only near the camera.
export function frontage(scene){
 const cells=new Map(),cell=80;
 const geometry=new T.BoxGeometry(),mat=new T.MeshLambertMaterial({vertexColors:false});
 const pieces=new T.InstancedMesh(geometry,mat,18000);
 pieces.frustumCulled=false;pieces.count=0;pieces.receiveShadow=true;scene.add(pieces);
 const transform=new T.Object3D(),tint=new T.Color();
 function index(x,z,a,b,y,h,cols,rows,colour,photo){
  const length=Math.hypot(a-x,b-z);
  if(length<3||h-y<3.1)return;
  const item={x,z,a,b,y,h,cols,rows,length,angle:-Math.atan2(b-z,a-x),colour,photo};
  for(let i=Math.floor(Math.min(x,a)/cell);i<=Math.floor(Math.max(x,a)/cell);i++)
   for(let j=Math.floor(Math.min(z,b)/cell);j<=Math.floor(Math.max(z,b)/cell);j++){
    const key=i+','+j;if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(item)
   }
 }
 let lastX=Infinity,lastZ=Infinity;
 function update(x,z,d){
  pieces.visible=d<420;
  if(!pieces.visible||Math.hypot(x-lastX,z-lastZ)<24)return;
  lastX=x;lastZ=z;
  const walls=new Set(),i=Math.floor(x/cell),j=Math.floor(z/cell);
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++)
   for(const w of cells.get(a+','+b)??[])walls.add(w);
  let count=0;
  const dist=w=>Math.hypot(x-(w.x+w.a)*.5,z-(w.z+w.b)*.5)-w.length*.5;
  for(const w of [...walls].filter(w=>dist(w)<145).sort((a,b)=>dist(a)-dist(b))){
   const {y,h,length,cols,rows,colour}=w;
   const span=length/cols,floor=(h-y)/rows;
   transform.rotation.y=w.angle;
   function add(t,level,width,height,depth,color){
    if(count>=pieces.instanceMatrix.count)return;
    transform.position.set(w.x+(w.a-w.x)*t,level,w.z+(w.b-w.z)*t);
    transform.scale.set(width,height,depth);transform.updateMatrix();
    pieces.setMatrixAt(count,transform.matrix);pieces.setColorAt(count++,tint.set(color))
   }
   const style=(colour.r*73.13+colour.g*157.27)%1;
   add(.5,h-.09,length+.12,.2,.4,0x737475);
   add(.5,h-.28,length+.06,.18,.25,0xe3d7c6);
   add(.5,y+floor,length,.18,.44,0xd4cabb);
   if(rows>2)add(.5,h-floor,length,.092,.22,0xd5c8b6);
   if(style>.84)continue;
   for(let k=0;k<cols;k++){
    const t=(k+.5)/cols;
    if(Math.hypot(w.x+t*(w.a-w.x)-x,w.z+t*(w.b-w.z)-z)>132)continue;
    if(style<.54&&floor>2.65&&k%4!==0){
     add(t,y+.86*floor,span*.99,.178,1.25,style<.25?0x285751:0x813a30);
     add(t,y+.82*floor,span*.99,.04,1.26,0xf2e5ce)
    }
    if(w.photo)continue;
    for(let r=1;r<Math.min(rows,10);r++){
     const width=span*(.49+.18*style);
     add(t,y+floor*(r+.18),width,.105,.332,0xdcd6cb);
     if(style<.43)add(t,y+floor*(r+.831),width+.06,.138,.25,0xe4d6c5)
    }
   }
   if(count>=pieces.instanceMatrix.count)break
  }
  pieces.count=count;pieces.instanceMatrix.needsUpdate=true;
  if(pieces.instanceColor)pieces.instanceColor.needsUpdate=true
 }
 return {index,update}
}
