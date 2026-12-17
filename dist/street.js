import * as T from './three.js';
export function street(l,pointAt){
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
 if(l.k==='tram'){
  const positions=[...new Set([...l.dist,...Array.from({length:Math.floor(l.len/5)},(_,i)=>5*i)])].sort((a,b)=>a-b);
  for(let i=1;i<positions.length;i++){
   const a=positions[i-1],b=positions[i];if(b-a<.02)continue;
   for(let off of [-.74,.74])beam(pts(a,off,.065),pts(b,off,.065),.145,.09,0x535960);
   beam(pts(a,0,6.6),pts(b,0,6.6),.037,.037,0x364459)
  }
  for(let d=15;d<l.len;d+=36){
   beam(pts(d,3.8,0),pts(d,3.8,7.9),.17,.17,pole);
   beam(pts(d,3.8,6.68),pts(d,-.45,6.68),.085,.085,pole);
   beam(pts(d,3.8,7.8),pts(d,1.1,6.68),.06,.06,pole);
   beam(pts(d,3.8,7.86),pts(d,2.4,7.86),.25,.18,0x49525b);
   beam(pts(d,3.2,7.73),pts(d,2.4,7.73),.22,.1,0xffdb8a)
  }
 }
 if(l.k!=='ferry')for(let [d,n] of l.s){
  let a=pts(d,4,0),b=pts(d,4,4);beam(a,b,.12,.12,pole);
  beam(pts(d,3.5,3.7),pts(d,4.5,3.7),.18,.85,0x1568c5);
  for(let r of [-7,-2])beam(pts(d+r,5.4,0),pts(d+r,5.4,3.1),.13,.13,pole);
  beam(pts(d-7,4.6,3),pts(d-2,4.6,3),2.1,.19,0x3c617b);
  beam(pts(d-7,5.4,1.45),pts(d-2,5.4,1.45),.09,2.65,0xafcbd4);
  beam(pts(d-6,5,.55),pts(d-3,5,.55),.66,.25,0xba8961);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;let ctx=canvas.getContext('2d');ctx.fillStyle='#17539b';ctx.fillRect(0,0,512,96);ctx.fillStyle='#fff';ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillText(n,256,64,480);
  let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map:tex}));sign.position.copy(pts(d-4.5,4.7,3.6));sign.scale.set(5,.94,1);street.add(sign)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();street.add(new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true})));cube.dispose();return street
}
