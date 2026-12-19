import * as T from './three.js';
import {groundAt} from './world.js';
// Build only street-level detail within sight. Shared corridors are indexed
// once so overlapping services do not each draw a new set of masts and signs.
export function streetNetwork(lines,pointAt,scene){
 const stops=new Map(),corridors=new Map(),cells=new Map(),active=new Map(),seen=new Set(),size=300;
 const cell=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 function add(l,d,kind,end,name){
  const {x,z}=pointAt(l,d),pitch=kind==='rail'?1:kind==='mast'?24:13;
  // Shared GTFS paths can be a metre apart and sampled at different
  // distances. Only de-duplicate the drawn track, never the route itself.
  if(kind==='rail'){
   const mid=pointAt(l,(d+end)/2),to=pointAt(l,end),dx=to.x-x,dz=to.z-z,len=Math.hypot(dx,dz);
   if(len<.08)return;
   const i=Math.floor(mid.x/8),j=Math.floor(mid.z/8);
   for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    for(const r of corridors.get(a+','+b)||[]){
     if(r.l===l||Math.abs(dx*r.dx+dz*r.dz)<.98*len)continue;
     const u=mid.x-r.x,v=mid.z-r.z;
     if(Math.abs(u*r.dz-v*r.dx)<1.9&&Math.abs(u*r.dx+v*r.dz)<r.half+.12)return
    }
   }
   const k=i+','+j;if(!corridors.has(k))corridors.set(k,[]);
   corridors.get(k).push({l,x:mid.x,z:mid.z,dx:dx/len,dz:dz/len,half:len/2})
  }
  if(kind==='stop'){
   if(!stops.has(name))stops.set(name,[]);
   if(stops.get(name).some(p=>Math.hypot(x-p.x,z-p.z)<15))return;
   stops.get(name).push({x,z})
  }
  const key=[kind,Math.round(x/pitch),Math.round(z/pitch),name].join('/');
  if(seen.has(key))return;
  seen.add(key);
  const id=cell(x,z);
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push({l,d,kind,end,name})
 }
 for(const l of [...lines].sort((a,b)=>Number(b.k==='tram')-Number(a.k==='tram')||a.p.length-b.p.length)){
  if(l.k==='ferry'||l.historical)continue;
  if(l.k==='tram'){
   // Subdivide between original vertices so shared track uses identical seams.
   for(let i=1;i<l.dist.length;i++){
    const a=l.dist[i-1],len=l.dist[i]-a,n=Math.ceil(len/6);
    for(let j=0;j<n;j++)add(l,a+j*len/n,'rail',a+(j+1)*len/n)
   }
   for(let d=15;d<l.len;d+=36)add(l,d,'mast')
  }
  for(const [d,name] of l.s)add(l,d,'stop',null,name)
 }
 let previous='';
 return function(x,z,show){
  const id=show?cell(x,z):'hidden';
  if(id===previous)return;
  previous=id;
  const near=new Set(),a=Math.floor(x/size),b=Math.floor(z/size);
  if(show)for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
   const k=i+','+j;if(!cells.has(k))continue;
   near.add(k);
   if(active.has(k))continue;
   const obj=buildCell(cells.get(k),pointAt);scene.add(obj);active.set(k,obj)
  }
  for(const [k,obj] of active)if(!near.has(k)){
   scene.remove(obj);active.delete(k);
   obj.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})
  }
 }
}
function buildCell(records,pointAt){
 let l;
 const street=new T.Group(),p=[],indices=[],colors=[],up=new T.Vector3(0,1,0),m=new T.Matrix4(),cube=new T.BoxGeometry(),v=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
 function beam(a,b,w,h,c){
  const delta=b.clone().sub(a),center=a.clone().lerp(b,.5),k=p.length/3,colour=new T.Color(c);
  q.setFromUnitVectors(new T.Vector3(0,0,1),delta.clone().normalize());scale.set(w,h,delta.length()+.02);m.compose(center,q,scale);
  for(let i=0;i<cube.attributes.position.count;i++){v.fromBufferAttribute(cube.attributes.position,i).applyMatrix4(m);p.push(v.x,v.y,v.z);colors.push(colour.r,colour.g,colour.b)}
  for(const a of cube.index.array)indices.push(k+a)
 }
 const bloom=new T.IcosahedronGeometry(1,0);
 function tuft(pos,w,h,d,c,lean){
  const k=p.length/3,colour=new T.Color(c);
  for(let i=0;i<bloom.attributes.position.count;i++){
   v.fromBufferAttribute(bloom.attributes.position,i);
   p.push(pos.x+w*v.x+lean*v.y,pos.y+h*v.y,pos.z+d*v.z);
   colors.push(colour.r,colour.g,colour.b);indices.push(k+i)
  }
 }
 const pts=(d,offset,height)=>{
  const a=pointAt(l,d-5),b=pointAt(l,d+5),v=b.sub(a).cross(up).normalize();
  const c=pointAt(l,d).addScaledVector(v,offset);c.y+=height-.06;return c
 };
 const pole=0x45535b;
 const glass=[],glassIndex=[],fences=[],fenceUV=[],fenceIndex=[];
 function railing(a,b){
  const k=fences.length/3,repeat=a.distanceTo(b)*9;
  for(const [pt,u] of [[a,0],[b,repeat]]){
   for(const h of [0,.75]){
    fences.push(pt.x,pt.y+h,pt.z);fenceUV.push(u,h*9)
   }
  }
  fenceIndex.push(k,k+1,k+2,k+1,k+3,k+2);
  beam(a,b,.055,.055,0x354046);
  const raise=new T.Vector3(0,.8,0);
  beam(a.clone().add(raise),b.clone().add(raise),.072,.075,0x737e80)
 }
 function screen(a,b,height){
  const i=glass.length/3;
  glass.push(...a.toArray(),...b.toArray(),a.x,a.y+height,a.z,b.x,b.y+height,b.z);
  glassIndex.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 function platformEdge(a,b){
  const k=p.length/3,colour=new T.Color(0x918b81);
  for(const pt of [a,b]){
   const y=groundAt(pt.x,pt.z);
   p.push(pt.x,y-.1,pt.z,pt.x,Math.max(pt.y,y+.227),pt.z);
   colors.push(...colour.toArray(),...colour.toArray())
  }
  indices.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 function strip(a,b,left,right,h,c){
  const base=p.length/3,colour=new T.Color(c);
  for(const pt of [pts(a,left,h),pts(a,right,h),pts(b,left,h),pts(b,right,h)]){
   p.push(pt.x,Math.max(pt.y,groundAt(pt.x,pt.z)+h+.084),pt.z);colors.push(colour.r,colour.g,colour.b)
  }
  indices.push(base,base+2,base+1,base+1,base+2,base+3)
 }
 for(const record of records){
  l=record.l;
  const {d,kind,end,name:n}=record;
  const anchor=pointAt(l,d),central=anchor.x>5&&anchor.x<510&&anchor.z>-170&&anchor.z<690;
  if(kind==='rail'){
   const a=d,b=end;if(b-a<.02)continue;
   // Shorten the rail facets over terrain crests, where a chord can
   // otherwise disappear beneath the 8 m survey triangles.
   const middle=(a+b)/2,ha=pointAt(l,a).y,hb=pointAt(l,b).y;
   const pieces=Math.abs(ha-hb)>.14||Math.abs(pointAt(l,middle).y-(ha+hb)/2)>.024?Math.ceil((b-a)/.86):2;
   for(let j=0;j<pieces;j++){
    const u=a+(b-a)*j/pieces,v=a+(b-a)*(j+1)/pieces;
    for(const off of [-.74,.74]){
     strip(u,v,off-.114,off-.043,.018,0x343338);
     strip(u,v,off-.043,off+.042,.018,0xb6b8b7);
     strip(u,v,off+.042,off+.114,.018,0x3f3c3a)
    }
   }
   beam(pts(a,0,6.6),pts(b,0,6.6),.027,.027,0x222d37);
   if(central||l.n==='10'){
    const support=t=>6.83+.47*Math.pow(((t+21)%36)/18-1,2);
    beam(pts(a,0,support(a)),pts(b,0,support(b)),.024,.024,0x303436);
    beam(pts(a,0,6.6),pts(a,0,support(a)),.017,.017,0x414146);
    if(Math.floor(a/12)!==Math.floor(b/12)){
     for(const side of [-1,1]){
      strip(a,a+.115,.59*side-.06,.59*side+.06,.026,0x686967);
      strip(a,a+.064,.74*side-.08,.74*side+.08,.023,0x525354)
     }
    }
   }
  }else if(kind==='mast'){
   if(central||l.n==='10'){
    for(const y of [6.82,6.94,7.06,7.18])beam(pts(d,0,y),pts(d,0,y+.045),.146,.146,0x485453);
    beam(pts(d,0,7.34),pts(d,3.8,7.82),.057,.057,pole);
    for(const y of [.48,1.96,6.65,7.73])beam(pts(d,3.8,y),pts(d,3.8,y+.065),.18,.18,0xa9aba8)
   }
   beam(pts(d,3.8,-.25),pts(d,3.8,7.9),.125,.125,pole);
   beam(pts(d,3.8,0),pts(d,3.8,.46),.25,.25,0x373f44);
   beam(pts(d,3.8,6.68),pts(d,-.45,6.68),.085,.085,pole);
   beam(pts(d,3.8,7.8),pts(d,1.1,6.68),.06,.06,pole);
   beam(pts(d,3.8,7.86),pts(d,2.4,7.86),.25,.18,0x49525b);
   beam(pts(d,3.2,7.73),pts(d,2.4,7.73),.22,.1,0xffdb8a)
  }else{
  // Endpoints need the shelter on the modelled side of the terminal.
  const dir=d<8?1:-1;
  const near=(r,o,h)=>pts(d+dir*r,o,h);
  if(l.k==='tram'){
   const start=Math.max(0,Math.min(l.len-36,d-18));
   for(let j=0;j<36;j++){
    const a=start+j,b=a+1;
    const h=.143;
    for(const off of [1.66,5.75])platformEdge(pts(a,off,h),pts(b,off,h));
    if(j===0||j===35){
     const u=j===0?a:b;
     platformEdge(pts(u,1.66,h),pts(u,5.75,h))
    }
    strip(a,b,1.66,5.75,h, [0xa7a396,0xb7b2a7,0xb2b1a9,0xc3bcb0][j%4]);
    beam(pts(a,1.69,.048),pts(b,1.69,.048),.12,.21,0x99978c);
    strip(a,b,1.69,1.97,h+.013,0xe5e1d5);
    strip(a,b,2.01,2.15,h+.016,0xf5c541);
    strip(a,b,2.29,2.56,h+.013,0xd4cbb8);
    for(const off of [2.67,3.43,4.19,4.95,5.71])strip(a,b,off,off+.018,h+.01,0x746e64);
    strip(a,a+.018,1.69,5.75,h+.021,0x706e68)
    for(const off of [2.335,2.42,2.505])strip(a,b,off,off+.034,h+.021,0xf2e5cb);
   }
   // Short runs leave open approaches to the shelter and both platform ends.
   for(const side of [2,26]){
    for(let i=side;i<=side+8;i+=2){
     const u=start+i;
     beam(pts(u,5.63,.02),pts(u,5.63,1.25),.074,.074,0x354046);
     if(i>side)railing(pts(u-2,5.63,.41),pts(u,5.63,.41))
    }
   }
   if(central&&['Brunnsparken','Kungsportsplatsen','Valand'].includes(n)){
    // Street-side flower boxes sit at the back edge of the platform.
    for(const u of [start+3.45,start+30,start+32.35]){
     const rail=(height,w,thickness,color)=>beam(pts(u-1,5.17,height),pts(u+1,5.17,height),w,thickness,color);
     rail(.49,.67,.514,0x31403f);rail(.75,.72,.093,0x59645f);rail(.78,.608,.075,0x42322b);
     for(const y of [.37,.48,.59])rail(y,.69,.067,0x996c49);
     for(let j=0;j<96;j++){
      const t=u-.942+j*.0198,o=5.17+.228*Math.sin(j*39),h=.89+.072*Math.cos(j*2.7);
      tuft(pts(t,o,h),.112,.172,.12,[0x617b34,0x405e25,0x93a247][j%3],.063*Math.sin(j*5));
      if(j%3){
       const color=[0xe67278,0xffefcf,0xb72951,0xd73142][j%4];
       tuft(pts(t,o,h+.164),.073,.056,.069,color,.017);
       tuft(pts(t-.04,o+.038,h+.204),.045,.04,.05,color,-.01)
      }
     }
    }
    const display=document.createElement('canvas');display.width=768;display.height=256;
    const c=display.getContext('2d');
    c.fillStyle='#192431';c.fillRect(0,0,768,256);
    c.fillStyle='#a5d657';c.fillRect(17,19,151,134);
    c.fillStyle='#132533';c.font='bold 104px Arial';c.fillText('10',32,125);
    c.font='bold 62px Arial';c.fillStyle='#fff5de';c.fillText(n,193,111,552);
    c.fillStyle='#edb962';c.font='bold 36px Arial';c.fillText('Lindholmen   ↔   Doktor Sydows Gata',22,220,721);
    const texture=new T.CanvasTexture(display);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const pos=start+24;
    beam(pts(pos,5.13,.185),pts(pos,5.13,3.42),.101,.103,pole);
    beam(pts(pos-1.26,5.13,3.56),pts(pos+1.26,5.13,3.56),.184,.88,0x24333c);
    for(const dir of [-1,1]){
     const panel=new T.Mesh(new T.PlaneGeometry(2.42,.807),new T.MeshBasicMaterial({map:texture}));
     panel.position.copy(pts(pos,5.13+dir*.112,3.56));panel.lookAt(pts(pos,5.13+dir,3.56));street.add(panel)
    }
   }
   const bin=start+11;
   beam(pts(bin,5.25,.17),pts(bin,5.25,1.07),.51,.49,0x314244);
   for(const h of [.3,.97,1.16])beam(pts(bin,5.25,h-.035),pts(bin,5.25,h+.035),.55,.55,0x677676);
   beam(pts(bin,5.25,1.05),pts(bin,5.25,1.15),.37,.37,0x18202a)
  }
  let a=pts(d,4,0),b=pts(d,4,4);beam(a,b,.12,.12,pole);

  for(let r of [7,2])beam(near(r,5.4,0),near(r,5.4,3.1),.13,.13,pole);
  beam(near(7,4.6,3),near(2,4.6,3),2.1,.19,0x3c617b);
  screen(near(7,5.4,.28),near(2,5.4,.28),2.65);
  for(const r of [2,7])screen(near(r,5.4,.28),near(r,3.69,.28),2.65);
  for(const r of [3.65,5.33])beam(near(r,5.4,.26),near(r,5.4,2.94),.056,.058,pole);
  for(const h of [.31,1.32,1.39,2.9])beam(near(7,5.4,h),near(2,5.4,h),.055,.046,h===1.39?0xf9cb43:pole);
  for(const r of [3.22,5.78])beam(near(r,5,.16),near(r,5,.62),.095,.095,pole);
  for(const off of [4.78,4.92,5.06,5.2])beam(near(6,off,.625),near(3,off,.625),.12,.073,0xb98756);
  for(const h of [.83,.98,1.13])beam(near(6,5.23,h),near(3,5.23,h),.082,.127,0xaa7248);
  for(const r of [3.22,5.78])beam(near(r,5.22,.55),near(r,5.22,1.17),.068,.068,pole);
  // Route pictogram on the two faces perpendicular to the track.
  const icon=document.createElement('canvas');icon.width=icon.height=128;
  const g=icon.getContext('2d');g.fillStyle='#135299';g.fillRect(0,0,128,128);
  g.fillStyle='#fff';g.beginPath();g.roundRect(29,29,70,69,13);g.fill();
  g.fillStyle='#164482';g.fillRect(36,41,56,29);
  for(const x of [44,84]){g.beginPath();g.arc(x,84,6,0,7);g.fill()}
  g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();
  if(l.k==='tram'){g.moveTo(63,29);g.lineTo(47,17);g.lineTo(85,10);g.moveTo(34,116);g.lineTo(49,96);g.moveTo(94,116);g.lineTo(79,96)}
  else{g.moveTo(39,96);g.lineTo(39,108);g.moveTo(89,96);g.lineTo(89,108)}
  g.stroke();const badge=new T.CanvasTexture(icon);badge.colorSpace=T.SRGBColorSpace;
  const along=near(1,0,0).sub(near(0,0,0));along.y=0;along.normalize();
  const plate=new T.Mesh(new T.BoxGeometry(.87,.87,.16),new T.MeshLambertMaterial({color:0x15539b}));
  plate.position.copy(near(0,4,3.7));plate.lookAt(plate.position.clone().add(along));street.add(plate);
  for(const side of [-1,1]){
   const face=new T.Mesh(new T.PlaneGeometry(.835,.835),new T.MeshBasicMaterial({map:badge}));
   face.position.copy(plate.position).addScaledVector(along,side*.091);
   face.lookAt(face.position.clone().addScaledVector(along,side));street.add(face)
  }
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;let ctx=canvas.getContext('2d');ctx.fillStyle='#17539b';ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';ctx.font='bold 56px DM,sans-serif';ctx.textAlign='center';ctx.fillText(n,256,64,480);
  let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  for(const side of [-1,1]){
   const sign=new T.Mesh(new T.PlaneGeometry(4.82,.74),new T.MeshBasicMaterial({map:tex}));
   sign.position.copy(near(4.5,4.62+side*.035,3.43));
   sign.lookAt(near(4.5,4.62+side,3.43));street.add(sign)
  }
  beam(near(6.8,4.4,2.88),near(2.2,4.4,2.88),.12,.08,0xffe6ae);
  beam(near(6.7,5.26,1.65),near(5.65,5.26,1.65),.13,1.35,0xf2e5cb);
  for(let j=0;j<4;j++)beam(near(6.6,5.17,2-j*.19),near(5.8,5.17,2-j*.19),.04,.05,j===0?0x216aaa:0x70849b)
  }
 }
 if(fences.length){
  const fence=new T.BufferGeometry();
  fence.setAttribute('position',new T.Float32BufferAttribute(fences,3));
  fence.setAttribute('uv',new T.Float32BufferAttribute(fenceUV,2));fence.setIndex(fenceIndex);
  const wire=document.createElement('canvas');wire.width=wire.height=32;
  const ctx=wire.getContext('2d');ctx.lineWidth=4;ctx.strokeStyle='#384447';
  ctx.moveTo(0,0);ctx.lineTo(32,32);ctx.moveTo(32,0);ctx.lineTo(0,32);ctx.stroke();
  const map=new T.CanvasTexture(wire);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  street.add(new T.Mesh(fence,new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false})))
 }
 if(glass.length){
  const windows=new T.BufferGeometry();windows.setAttribute('position',new T.Float32BufferAttribute(glass,3));
  windows.setIndex(glassIndex);windows.computeVertexNormals();
  street.add(new T.Mesh(windows,new T.MeshPhongMaterial({color:0x608e95,opacity:.36,transparent:true,side:T.DoubleSide,depthWrite:false})))
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();street.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));street.children.at(-1).receiveShadow=true;
 cube.dispose();bloom.dispose();return street
}
