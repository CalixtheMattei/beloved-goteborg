import * as T from './three.js';

// Unit parts in local coordinates. Longitudinal axis +Z follows each path.
function coachwork(profile){
 const pos=[],index=[];
 for(const [y,x,front,rear,cut] of profile){
  const k=pos.length/3;
  for(const [u,v] of [[x-cut,front],[x,front-cut],[x,rear+cut],[x-cut,rear],[-x+cut,rear],[-x,rear+cut],[-x,front-cut],[-x+cut,front]])pos.push(u,y,v);
  if(k)for(let i=0;i<8;i++){
   const j=k+i,l=k+(i+1)%8;index.push(j-8,l-8,l,j-8,l,j)
  }
 }
 const top=pos.length/3-8;
 for(let i=1;i<7;i++)index.push(top,top+i,top+i+1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g
}
export function traffic(scene,nCars,nPeople){
 const temp=new T.Object3D(),parts=[],black=0x20252c,chrome=0xc1c5c6;
 const cube=new T.BoxGeometry(),oval=new T.SphereGeometry(.5,8,6),limb=new T.CylinderGeometry(.41,.5,1,7);
 const wheel=new T.CylinderGeometry(.5,.5,1,16).rotateZ(Math.PI/2);
 function part(geometry,colour,count,gloss=0){
  const material=new T.MeshPhongMaterial({color:colour,side:T.DoubleSide,specular:gloss?0x838991:0x101010,shininess:gloss||6});
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.receiveShadow=true;scene.add(mesh);parts.push(mesh);return mesh
 }
 const body=part(coachwork([[.23,.77,2,-2,.25],[.38,.88,2.18,-2.16,.22],[.72,.92,2.18,-2.17,.23],[.88,.89,2,-2.13,.18],[.98,.86,1.35,-1.98,.18]]),0xffffff,nCars,42);
 const glass=part(coachwork([[.95,.85,1.42,-1.98,.21],[1.38,.73,.68,-1.65,.24],[1.46,.69,.49,-1.51,.25]]),0x293d4b,nCars,63);
 const roof=part(oval,0xffffff,nCars,42),posts=part(cube,black,nCars*5),tyres=part(wheel,0x15181d,nCars*4);
 const hubs=part(wheel,chrome,nCars*4,32),front=part(cube,0xfff4cd,nCars*4),rear=part(cube,0xc93224,nCars*2);
 const jacket=part(limb,0xffffff,nPeople),head=part(oval,0xffffff,nPeople*3),hair=part(oval,0xffffff,nPeople);
 const legs=part(limb,0x303743,nPeople*4),arms=part(limb,0xffffff,nPeople*4),shoes=part(oval,black,nPeople*2),pack=part(oval,0x524033,nPeople);
 const skin=[0xc99472,0x8e573d,0xe3af82,0xb27659].map(c=>new T.Color(c)),cuts=[0x3c2a22,0x291e1a,0xb89564,0x674433].map(c=>new T.Color(c));
 // Feathered grounding beneath moving subjects, independent of the static shadow map.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);
 g.addColorStop(0,'#000b');g.addColorStop(.58,'#0008');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 const shadow=part(new T.PlaneGeometry().rotateX(-Math.PI/2),0x111111,nCars+nPeople);
 shadow.material=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 function draw(a,drive,x,h,z,theta,d,range){
  const s=Math.sin(theta),c=Math.cos(theta),size=a.scale;
  function put(mesh,u,y,v,w,high,depth,color,pitch=0){
   temp.position.set(x+size*(u*c+v*s),h+y*size,z+size*(v*c-u*s));
   temp.rotation.set(pitch,theta,0,'YXZ');temp.scale.set(size*w,size*high,size*depth);
   temp.updateMatrix();if(color)mesh.setColorAt(mesh.count,color);mesh.setMatrixAt(mesh.count++,temp.matrix)
  }
  if(drive){
   put(body,0,0,0,1,1,1,a.color);put(glass,0,0,0,1,1,1);put(roof,0,1.45,-.49,1.49,.135,2.28,a.color);
   if(range>210)return;
   put(shadow,0,.065,0,3.8,1,6.7);
   put(posts,0,.57,2.181,1.13,.19,.04);
   for(const k of [-1,1]){
    put(posts,k*.81,1.18,-.34,.09,.5,.092);
    put(posts,k*.93,1.06,.897,.215,.12,.17);
    put(front,k*.63,.724,2.174,.408,.126,.055);
    put(rear,k*.62,.718,-2.167,.41,.162,.065);
    put(front,0,.55,k*2.206,.48,.123,.02);
    for(const axis of [-1,1]){
     put(tyres,k*.847,.327,axis*1.39,.24,.653,.653);
     put(hubs,k*.971,.327,axis*1.39,.033,.403,.403,null,d/.327)
    }
   }
  }else{
   const phase=d*4.54,hip=.89+.024*Math.cos(2*phase),tone=Math.floor(size*131)%4;
   put(jacket,0,hip+.26,0,.465,.619,.337,a.color);
   put(head,0,hip+.761,.033,.245,.31,.26,skin[tone]);
   put(hair,0,hip+.844,.006,.265,.196,.275,cuts[tone]);
   if(tone===1)put(pack,0,hip+.31,-.193,.365,.55,.204);
   put(shadow,0,.055,0,1.45,1,1.1);
   for(const k of [-1,1]){
    const beat=phase+(k===1?Math.PI:0),swing=Math.sin(beat)*.44;
    function segment(mesh,u,y,v,len,r,angle,col){
     const dy=-len*Math.cos(angle),dz=-len*Math.sin(angle);
     put(mesh,u,y+dy/2,v+dz/2,r,len+.049,r,col,angle);
     return [y+dy,v+dz]
    }
    const thigh=-swing-.1,knee=segment(legs,k*.101,hip,0,.407,.159,thigh);
    const foot=segment(legs,k*.101,...knee,.407,.13,thigh+.16+Math.max(0,Math.cos(beat))*.63);
    put(shoes,k*.101,Math.max(.074,foot[0]),foot[1]+.065,.149,.143,.286);
    const elbow=segment(arms,k*.229,hip+.502,0,.306,.118,swing,a.color);
    const hand=segment(arms,k*.229,...elbow,.274,.101,swing-.34,a.color);
    put(head,k*.229,...hand,.09,.136,.11,skin[tone])
   }
  }
 }
 function begin(){for(const part of parts)part.count=0}
 function end(){for(const part of parts){part.instanceMatrix.needsUpdate=true;if(part.instanceColor)part.instanceColor.needsUpdate=true}}
 return {begin,draw,end}
}
