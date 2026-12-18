import * as T from './three.js';
// Build only street-level detail within sight. Shared corridors are indexed
// once so overlapping services do not each draw a new set of masts and signs.
export function streetNetwork(lines,pointAt,scene){
 const cells=new Map(),active=new Map(),seen=new Set(),size=300;
 const cell=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 function add(l,d,kind,end,name){
  const {x,z}=pointAt(l,d),pitch=kind==='rail'?1:kind==='mast'?24:13;
  const key=[kind,Math.round(x/pitch),Math.round(z/pitch),name].join('/');
  if(seen.has(key))return;
  seen.add(key);
  const id=cell(x,z);
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push({l,d,kind,end,name})
 }
 for(const l of lines){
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
 const pts=(d,offset,height)=>{
  const a=pointAt(l,d-2),b=pointAt(l,d+2),v=b.sub(a).normalize().cross(up);
  const c=pointAt(l,d).addScaledVector(v,offset);c.y+=height-.06;return c
 };
 const pole=0x48576a;
 for(const record of records){
  l=record.l;
  const {d,kind,end,name:n}=record;
  if(kind==='rail'){
   const a=d,b=end;if(b-a<.02)continue;
   beam(pts(a,0,.002),pts(b,0,.002),2.6,.035,0x88847b);
   beam(pts(a,-1,.026),pts(a,1,.026),.19,.045,0x585352);
   for(let off of [-.74,.74])beam(pts(a,off,.065),pts(b,off,.065),.145,.09,0x535960);
   beam(pts(a,0,6.6),pts(b,0,6.6),.037,.037,0x364459)
  }else if(kind==='mast'){
   beam(pts(d,3.8,0),pts(d,3.8,7.9),.17,.17,pole);
   beam(pts(d,3.8,6.68),pts(d,-.45,6.68),.085,.085,pole);
   beam(pts(d,3.8,7.8),pts(d,1.1,6.68),.06,.06,pole);
   beam(pts(d,3.8,7.86),pts(d,2.4,7.86),.25,.18,0x49525b);
   beam(pts(d,3.2,7.73),pts(d,2.4,7.73),.22,.1,0xffdb8a)
  }else{
  // Endpoints need the shelter on the modelled side of the terminal.
  const dir=d<8?1:-1;
  const near=(r,o,h)=>pts(d+dir*r,o,h);
  let a=pts(d,4,0),b=pts(d,4,4);beam(a,b,.12,.12,pole);
  beam(pts(d,3.5,3.7),pts(d,4.5,3.7),.18,.85,0x1568c5);
  for(let r of [7,2])beam(near(r,5.4,0),near(r,5.4,3.1),.13,.13,pole);
  beam(near(7,4.6,3),near(2,4.6,3),2.1,.19,0x3c617b);
  beam(near(7,5.4,1.45),near(2,5.4,1.45),.09,2.65,0xafcbd4);
  beam(near(6,5,.55),near(3,5,.55),.66,.25,0xba8961);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;let ctx=canvas.getContext('2d');ctx.fillStyle='#17539b';ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';ctx.font='bold 56px DM,sans-serif';ctx.textAlign='center';ctx.fillText(n,256,64,480);
  let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.copy(near(4.5,4.7,3.6));sign.scale.set(5.4,1.02,1);street.add(sign);
  beam(near(6.8,4.4,2.88),near(2.2,4.4,2.88),.12,.08,0xffe6ae);
  beam(near(6.7,5.26,1.65),near(5.65,5.26,1.65),.13,1.35,0xf2e5cb);
  for(let j=0;j<4;j++)beam(near(6.6,5.17,2-j*.19),near(5.8,5.17,2-j*.19),.04,.05,j===0?0x216aaa:0x70849b)
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();street.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));cube.dispose();return street
}
