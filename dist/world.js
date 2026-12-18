import * as T from './three.js';
export const V=T.Vector3;
let seed=45;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
let grid,elevation;
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
export function groundAt(x,z){
 const u=clip((x+3200)/8,0,749.9999),v=clip((z+2500)/8,0,624.9999),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,o=i+j*751;
 const h=(a+b<=1?grid[o]*(1-a-b)+grid[o+1]*a+grid[o+751]*b:grid[o+752]*(a+b-1)+grid[o+751]*(1-a)+grid[o+1]*(1-b))*.01;
 const distance=Math.max(-3200-x,x-2800,-2500-z,z-2500);
 if(distance<=0)return h;
 const X=clip((x+10200)/50,0,399.999),Z=clip((z+11500)/50,0,439.999),m=Math.floor(X),n=Math.floor(Z),k=m+n*401,A=X-m,B=Z-n;
 const outer=(A+B<=1?elevation[k]*(1-A-B)+elevation[k+1]*A+elevation[k+401]*B:elevation[k+402]*(A+B-1)+elevation[k+401]*(1-A)+elevation[k+1]*(1-B))*.1;
 return h+(outer-h)*Math.min(1,distance/160);
}
function mesh(pos,idx,uv,col,mat,container,normal=true){
 const geo=new T.BufferGeometry();
 for(let [n,a,m] of [['position',pos,3],['color',col,3],['uv',uv,2]])if(a)geo.setAttribute(n,new T.Float32BufferAttribute(a,m));
 if(idx)geo.setIndex(idx);if(normal)geo.computeVertexNormals();geo.computeBoundingSphere();
 const obj=new T.Mesh(geo,mat);obj.receiveShadow=true;container.add(obj);return obj
}
const dark={value:0},elapsed={value:0};
function walls(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 m.onBeforeCompile=s=>{
 s.uniforms.night=dark;
 s.vertexShader='varying vec2 block;varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nblock=uv;wp=position;');
 s.fragmentShader=`varying vec2 block;varying vec3 wp;uniform float night;
 float rect(vec2 dist,vec2 size,float a){vec2 v=smoothstep(size-vec2(a),size+vec2(a),dist);return (1.-v.x)*(1.-v.y);}
 float rand2(vec2 p){return fract(sin(dot(mod(p,251.),vec2(23.725,5.754)))*8476.45);}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 pos=vec2(block.x,abs(block.y));vec2 box=abs(fract(pos)-.5);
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
 vec3 glassCol=mix(vec3(.038,.063,.078),vec3(.16,.27,.34),reflected)*(.6+rand*.75);
 base=mix(base,glassCol,win);
 base=mix(base,vec3(.43,.42,.38),min(1.,mullion)*win*.78);
 float entry=ground*step(.73,rand2(vec2(floor(pos.x),style)));
 float door=entry*rect(vec2(box.x,abs(fract(pos.y)-.36)),vec2(.26,.36),a);
 base=mix(base,vec3(.045,.079,.095),door);
 float trim=ground*rect(vec2(box.x,abs(fract(pos.y)-.865)),vec2(.49,.075),a);
 base=mix(base,mix(vec3(.09,.17,.16),vec3(.41,.1,.047),step(.51,style)),trim);
 float rail=step(.24,style)*step(style,.72)*(1.-ground)*step(.42,rand2(vec2(floor(pos.x),style)));
 float bars=rect(vec2(box.x,abs(fract(pos.y)-.19)),vec2(.39,.14),a);
 float slat=1.-smoothstep(.02,.13,abs(fract(pos.x*13.)-.5));
 float rim=rect(vec2(box.x,abs(fract(pos.y)-.32)),vec2(.39,.019),a);
 base=mix(base,vec3(.075,.085,.09),detail*rail*max(rim,bars*slat));
 base*=.68+.32*smoothstep(0.,2.2,pos.y);
 diffuseColor.rgb=base;
 float lit=step(.65,rand)*win*(1.-min(1.,mullion)*.85);
 totalEmissiveRadiance+=night*lit*mix(vec3(.73,.32,.073),vec3(1.,.75,.39),rand);
 `);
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
 const wall=walls();
 data.b.forEach(([h,y,rings,source],id)=>{
  let [x,z]=rings[0][0];let key=Math.floor(x/500)+'/'+Math.floor(z/500);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(id)
 });
 for(const ids of groups.values()){
  const pos=[],col=[],uv=[],idx=[];
  const vertex=(x,y,z,c,u,v)=>{pos.push(x,y,z);col.push(c.r,c.g,c.b);uv.push(u,v)};
  for(let id of ids){
   const [h,y,rings]=data.b[id],ridge=data.ridges[id],c=new T.Color(pick(pal)),cornice=c.clone().multiplyScalar(.5);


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
   for(const ring of rings)for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[a,b]=ring[(j+1)%ring.length],k=pos.length/3;
    let u=Math.max(1,Math.round(Math.hypot(a-x,b-z)/(2.8+.45*c.g))),v=Math.max(1,Math.round((h-y-1.6)/3.45));

    vertex(x,y,z,c,0,-.01);vertex(a,y,b,c,u,-.01);vertex(a,h,b,c,u,v);vertex(x,h,z,c,0,v);
    idx.push(k,k+1,k+2,k,k+2,k+3);
   }
  }
  mesh(pos,idx,uv,col,wall,scene).castShadow=true;
 }
 for(let t of [...tiles,...region]){if(t.roof.length)mesh(t.roof,null,t.uv,null,roofMaterial(t.tex),scene).castShadow=true;t.roof=null;t.uv=null}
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
 const cube=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,0),temp=new T.Object3D();
 function part(geo,col,count){const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:col}),count);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.castShadow=false;scene.add(mesh);return mesh}
 const people=[part(cube,0xffffff,walkers.length),part(sphere,0xbd896a,walkers.length),part(cube,0x29303c,walkers.length*2),part(cube,0xffffff,walkers.length*2),part(cube,0x202534,walkers.length*2)];
 const cars=[part(cube,0xffffff,drivers.length),part(cube,0x293b4e,drivers.length),part(cube,0xffffff,drivers.length),part(cube,0x20232b,drivers.length*2),part(cube,0xffdfaa,drivers.length*2)];
 function place(obj,idx,x,y,z,yaw,w,h,d,c,tilt=0){temp.position.set(x,y,z);temp.rotation.set(tilt,yaw,0,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();obj.setMatrixAt(idx,temp.matrix);if(c)obj.setColorAt(idx,c)}
 return function(cx,cz,range,delta,vehicles){
  // Yield to the length of an approaching tram, including in the cab
  // where the rider's own exterior mesh is intentionally hidden.
  const trams=vehicles.filter(v=>v.l.k==='tram'&&Math.hypot(v.obj.position.x-cx,v.obj.position.z-cz)<770)
   .map(({obj})=>({p:obj.position,s:Math.sin(obj.rotation.y),c:Math.cos(obj.rotation.y)}));
  for(let drive of [0,1]){
   const batch=drive?cars:people,actors=drive?drivers:walkers;
   let id=0;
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
     place(batch[0],id,x,h+.64,z,theta,1.8,.78,4.36,color);
     place(batch[1],id,x-w*.15,h+1.19,z-b*.15,theta,1.64,.52,2.77);
     place(batch[2],id,x-w*.21,h+1.48,z-b*.21,theta,1.6,.1,2.34,color);
     for(let k=0;k<2;k++){
      const sign=k?1:-1;
      place(batch[3],id*2+k,x+sign*w*1.35,h+.32,z+sign*b*1.35,theta,1.88,.5,.61);
      place(batch[4],id*2+k,x+w*2.19+b*.61*sign,h+.72,z+b*2.19-w*.61*sign,theta,.39,.19,.09);
     }
    }else{
     const scale=a.scale,stride=Math.sin(d*5.2)*.34;
     place(batch[0],id,x,h+1.075*scale,z,theta,.48*scale,.79*scale,.32*scale,color);
     place(batch[1],id,x,h+1.62*scale,z,theta,.163*scale,.21*scale,.17*scale);
     for(let k=0;k<2;k++){
      const sign=k?1:-1;
      place(batch[2],id*2+k,x+sign*(b*.11-stride*w*.32),h+.38*scale,z+sign*(-w*.11-stride*b*.32),theta,.16,.76*scale,.18,null,stride*sign);
      place(batch[3],id*2+k,x+sign*(b*.27+stride*w*.32),h+1.12*scale,z+sign*(-w*.27+stride*b*.32),theta,.13,.61*scale,.15,color,-stride*sign);
      place(batch[4],id*2+k,x+sign*(b*.11-stride*w*.67)+w*.05,h+.08*scale,z+sign*(-w*.11-stride*b*.67)+b*.05,theta,.17,.13,.29)
     }
    }
    id++
   }
   batch.forEach((obj,i)=>{obj.count=id*(i>=(drive?3:2)?2:1);obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true})
  }
 }
}

function furniture(data,scene){
 const temp=new T.Object3D(),leafGeo=new T.IcosahedronGeometry(1,0),trunkGeo=new T.CylinderGeometry(.13,.21,4.7,5),lampGeo=new T.CylinderGeometry(.075,.115,7,5);
 const leaves=new T.MeshLambertMaterial({flatShading:true}),wood=new T.MeshLambertMaterial({color:0x584333}),metal=new T.MeshLambertMaterial({color:0x55606a});
 const tint=['#68864b','#738951','#4b7749','#62874b','#536e39','#7b8f52','#546d43','#3b633d'];
 const batches=new Map(),clusters=[];
 for(let [type,pts] of [['tree',data.trees],['lamp',data.lamps]])for(let [x,z] of pts){
  const key=Math.floor(x/400)+'/'+Math.floor(z/400);
  if(!batches.has(key))batches.set(key,{tree:[],lamp:[],x:Math.floor(x/400)*400+200,z:Math.floor(z/400)*400+200});
  batches.get(key)[type].push([x,groundAt(x,z),z])
 }
 const aura=document.createElement('canvas');aura.width=aura.height=64;
 const ac=aura.getContext('2d'),grad=ac.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#fff');grad.addColorStop(.14,'#fff');grad.addColorStop(.28,'#ffffff62');grad.addColorStop(.58,'#ffffff18');grad.addColorStop(1,'#ffffff00');ac.fillStyle=grad;ac.fillRect(0,0,64,64);
 const points=[],glowMat=new T.PointsMaterial({color:0xffca79,size:2.1,map:new T.CanvasTexture(aura),transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending});
 for(const b of batches.values()){
  const n=b.tree.length,m=b.lamp.length,group=new T.Group();
  if(n){
   const tops=new T.InstancedMesh(leafGeo,leaves,3*n),trunks=new T.InstancedMesh(trunkGeo,wood,n);
   b.tree.forEach(([x,y,z],i)=>{
    let r=1.65+rnd()*2.9,c=new T.Color(pick(tint));
    temp.position.set(x,y+2.35,z);temp.rotation.set(0,0,0);temp.scale.setScalar(1);temp.updateMatrix();trunks.setMatrixAt(i,temp.matrix);
    for(let j=0;j<3;j++){
     let k=i*3+j;temp.position.set(x+(rnd()-.5)*r*.96,y+3.4+r*(.65+j*.28),z+(rnd()-.5)*r*.86);
     temp.rotation.set(rnd(),rnd(),rnd());temp.scale.set(r*.84,r*(.83+rnd()*.45),r*.81);temp.updateMatrix();tops.setMatrixAt(k,temp.matrix);tops.setColorAt(k,c.clone().multiplyScalar(.76+.18*j))
    }
   });
   tops.castShadow=true;tops.receiveShadow=true;group.add(tops,trunks)
  }
  if(m){
   const lamps=new T.InstancedMesh(lampGeo,metal,m);
   b.lamp.forEach(([x,y,z],i)=>{temp.position.set(x,y+3.4,z);temp.rotation.set(0,0,0);temp.scale.setScalar(1);temp.updateMatrix();lamps.setMatrixAt(i,temp.matrix);points.push(x,y+7,z)});
   group.add(lamps)
  }
  scene.add(group);clusters.push([b.x,b.z,group])
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));let glow=new T.Points(geo,glowMat);scene.add(glow);
 return (x,z,range)=>{glow.visible=!!dark.value;for(const [a,b,g] of clusters)g.visible=(x-a)**2+(z-b)**2<range*range}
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
 mat.onBeforeCompile=s=>{
  s.uniforms.clock=elapsed;s.uniforms.night=dark;
  s.vertexShader='varying vec3 w;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw=position;');
  s.fragmentShader=`varying vec3 w;uniform float clock;uniform float night;
  float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float waves(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+vec2(1.)),f.x),f.y);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 ray=normalize(cameraPosition-w);
  vec2 p=w.xz*vec2(.48,1.9);float time=clock*.34;
  float broad=waves(w.xz*.052+.018*clock);
  float phase=waves(p+vec2(time,broad*3.))+waves(p*1.94-vec2(time,time*.61))*.52;
  float f=pow(1.-ray.y,3.);
  vec3 tint=mix(vec3(.032,.119,.132),vec3(.38,.56,.67),f);
  diffuseColor.rgb=tint*(.61+.26*phase+.33*broad)+vec3(.22,.26,.27)*smoothstep(1.12,1.48,phase)*max(0.,1.-length(fwidth(p))*.15);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.09,.14,.24),night);
  `)
 };
 mesh(positions,indices,null,null,mat,scene,false);
 return mask
}
function skyline(scene){
 const sky=new T.Mesh(new T.SphereGeometry(5100,28,18),new T.ShaderMaterial({
  uniforms:{night:dark},side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform float night;void main(){
   vec3 d=normalize(dir);float t=smoothstep(-.05,.74,d.y);
   vec3 day=mix(vec3(.72,.83,.88),vec3(.125,.42,.8),pow(t,.55));
   float sun=max(0.,dot(d,normalize(vec3(.39,.64,.55))));day+=vec3(.55,.41,.26)*pow(sun,24.);
   gl_FragColor=vec4(mix(day,mix(vec3(.014,.028,.074),vec3(.002,.005,.021),t),night),1.);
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
 const sun=new T.DirectionalLight(0xffedce,2.18);sun.position.set(390,640,550);scene.add(sun,sun.target);
 const mobile=innerWidth<641;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-640,right:640,top:640,bottom:-640,near:1,far:2200});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.38;sun.shadow.bias=-.00032;
 const tiles=[],grounds=[],mask=shoreAndLights(data,scene),sky=skyline(scene);crossing(scene);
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
    vec2 sampleMap=texture2D(survey,worldUv).rg;
    if(sampleMap.r>.68)discard;
    diffuseColor.rgb=diffuseColor.rgb*1.05+vec3(.016,.017,.019);
    totalEmissiveRadiance+=night*vec3(.82,.47,.165)*sampleMap.g*(.44+diffuseColor.r);
   `);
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
  const surface=new T.Mesh(geo,new T.MeshLambertMaterial({map:tex}));surface.receiveShadow=true;scene.add(surface);
  region.push({x,z,source:'region/'+i+'-'+j+'.jpg',size:2000,tex,state:0,roof:[],uv:[],surface})
 }
 data.central=data.b.length;
 for(const [roof,rings] of data.outer){
  const heights=rings[0].map(([x,z])=>groundAt(x,z));
  const top=Math.max(roof,Math.max(...heights)+2.5);
  data.b.push([top,Math.min(...heights)-1.5,rings,1])
 }
 buildBuildings(data,scene,tiles,region);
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
     const geo=new T.PlaneGeometry(span,span,span/8,span/8);geo.rotateX(-Math.PI/2);geo.translate(t.x+span/2,0,t.z+span/2);
     let p=geo.attributes.position;
     for(let i=0;i<p.count;i++)p.setY(i,groundAt(p.getX(i),p.getZ(i))+(t.size?.014:.028));
     geo.computeVertexNormals();
     const m=new T.MeshLambertMaterial({map:t.tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
     if(t.x>=-3200&&t.x+span<=2800&&t.z+span<=2500)m.onBeforeCompile=grounds[0].onBeforeCompile;t.surface=new T.Mesh(geo,m);t.surface.receiveShadow=true;scene.add(t.surface);
    }).catch(()=>{t.state=-1})
   }
   if(dist>700&&t.surface){t.surface.geometry.dispose();t.surface.material.dispose();t.tex.dispose();scene.remove(t.surface);t.tex=new T.Texture();t.surface=null;t.state=0}
  }
 }

 await first;
 let sx=10000,sz=10000;
 const loadMore=async()=>{for(const t of sorted.slice(9))await request(t).catch(()=>{})};loadMore();
 function update(x,z,d,dt,delta,vehicles){
  for(const t of region){
   const r=Math.hypot(Math.max(0,Math.abs(t.x+1000-x)-1000),Math.max(0,Math.abs(t.z+1000-z)-1000));
   if(r<Math.max(2200,d*3.1)&&!t.state)request(t).catch(()=>{});
   t.surface.visible=t.state===2&&r<Math.max(1700,d*3.1)
  }
  motion(x,z,d,delta,vehicles);localDetail(x,z,d);
  sky.position.set(x,0,z);elapsed.value+=dt;vegetation(x,z,Math.max(740,d*1.15+360));
  if(Math.hypot(x-sx,z-sz)>170){
   sx=x;sz=z;sun.position.set(x+390,640,z+550);sun.target.position.set(x,0,z);renderer.shadowMap.needsUpdate=true;
   for(const t of byDistance(x,z).slice(0,5))if(!t.state)request(t).catch(()=>{})
  }
 }
 function toggle(night){
  hemi.intensity=night?.74:1.68;hemi.color.set(night?0x759ceb:0xfffcf6);hemi.groundColor.set(night?0x59689e:0xc3cbc9);sun.intensity=night?.54:2.18;sun.color.set(night?0x9caaff:0xffedce);dark.value=+night;renderer.shadowMap.needsUpdate=true;
 }
 toggle.update=update;
 return toggle
}
export function vehicle(type){
 const g=new T.Group(),parts=[],colors=[],normals=[],geo=new T.BoxGeometry().toNonIndexed(),v=new V();
 function box(x,y,z,w,h,d,color){
  let col=new T.Color(color);for(let i=0;i<geo.attributes.position.count;i++){v.fromBufferAttribute(geo.attributes.position,i);parts.push(v.x*w+x,v.y*h+y,v.z*d+z);v.fromBufferAttribute(geo.attributes.normal,i);normals.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b)}
 }
 const blue=0x12629e,ink=0x152846,white=type==='tram'?0xffe5ab:0xf5f3e7;
 if(type==='ferry'){
  box(0,.6,0,9,1.2,28,ink);box(0,1.7,0,9,1,27,0xf8c142);box(0,3,0,8,2,21,white);box(0,3.35,0,8.1,1.1,21.1,ink);box(0,4.25,0,8.6,.6,23,white);box(0,5.3,-4,5,2,5,blue);box(0,6,-4,5.2,.7,5.2,ink);box(0,6.6,-4,6,.45,6,white);
 }else{
 const tram=type==='tram',w=tram?2.85:2.6;
 for(let z of [0]){
  let d=tram?9.8:13;
  box(0,.48,z,w-.25,.9,d-.4,ink);box(0,1.7,z,w,2.4,d,tram?blue:0x009ddb);
  box(0,2.26,z,w+.02,1.32,d+.05,ink);box(0,3.08,z,w,.36,d,tram?blue:0x009ddb);box(0,1.38,z,w+.04,.3,d+.06,white);box(0,3.42,z,w*.55,.26,3.2,0x536d82);
  for(let offset of [-3.35,3.35])box(0,.43,z+offset,w*.98,.68,1.4,0x17202b);
  for(let side of [-1,1]){
   box(side*w*.502,1.78,z+1.8,.075,2.22,1.52,0x162333);
   box(side*w*.516,2.04,z+1.8,.068,1.55,1.36,0x36536c);
   box(side*w*.531,1.9,z+1.8,.037,2.12,.073,0x152436);
   box(side*w*.504,1.19,z,.06,.085,d,0xc0e2ef);
  }
  if(tram&&z===0){box(0,4.07,0,.15,1.22,.16,0x394251);box(0,4.7,0,1.03,.095,.15,0x394251)}

  for(let x of [-1,1]){for(let i=-3;i<=3;i+=2)box(x*w/2,2.3,z+i,.08,1.35,.13,white);box(x*.95,.95,z-d/2,.45,.26,.09,0xffef99)}
 }
 }
 const mesh=new T.BufferGeometry();for(let [n,a] of [['position',parts],['color',colors],['normal',normals]])mesh.setAttribute(n,new T.Float32BufferAttribute(a,3));const body=new T.Mesh(mesh,new T.MeshLambertMaterial({vertexColors:true}));body.receiveShadow=true;g.add(body);
 if(type==='tram'){for(let off of [-10,10]){let section=body.clone();section.position.z=off;g.add(section)}}
 geo.dispose();return g
}
