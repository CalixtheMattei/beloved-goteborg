import * as T from './three.js';

// Keep the surveyed base, including its orientation. Reconstruct the stepped
// twist and the four open fins at the crown from street photographs.
export const towerId=1434;
export function towerFloor(i){
 const level=Math.max(0,Math.min(1,(i-31)/22));
 const twist=level*Math.PI/2;
 return {twist,width:31.7-3.1*Math.sin(twist*2),y:i*239/74}
}

export function karlatornet(record,night){
 const [roof,,[ring]]=record,group=new T.Group();
 const [x,z]=ring[0],[a,b]=ring[2];
 group.position.set((x+a)/2,roof-246,(z+b)/2);
 group.rotation.y=-Math.atan2(z-ring[3][1],x-ring[3][0]);
 const panes=[],stone=[],metal=[],support=[];
 const wall=(bank,theta,r,u,y,w,h,depth,tint)=>{
  const matrix=new T.Matrix4().makeRotationY(theta);
  const center=new T.Vector3(u,y,r).applyMatrix4(matrix);
  matrix.scale(new T.Vector3(w,h,depth)).setPosition(center);
  bank.push([matrix,new T.Color(tint)])
 };
 const granite=0xb6aea1,alu=0x9ca6a8,iron=0x33404a;
 for(let i=0;i<74;i++){
  const {twist,width,y}=towerFloor(i),r=width/2,step=239/74;
  const waist=i>=31&&i<=53;
  // A continuous core behind recessed balconies and projecting floor plates.
  wall(support,twist,0,0,y+step/2,width-2.8,step,width-2.8,0x283744);
  wall(metal,twist,0,0,y+.105,width+.26,waist?.32:.19,width+.26,waist?iron:0x687276);
  for(let side=0;side<4;side++){
   const yaw=twist+side*Math.PI/2;
   const lower=i<32,bays=lower?8:5,pitch=(r-2)/bays;
   wall(panes,yaw,r-1.42,0,y+step/2,4,step-.16,.18,0x334956);
   wall(metal,yaw,r-.14,0,y+1.12,4,.075,.09,alu);
   wall(panes,yaw,r-.14,0,y+.64,4,.88,.05,0x45596b);
   for(const s of [-1,1]){
    wall(stone,yaw,r-.69,s*2,y+step/2,.21,step,1.44,iron);
    for(let j=0;j<bays;j++){
     const u=s*(2+(j+.5)*pitch),k=((i*43+j*7+side*23+s*5)%29+29)%29;
     const w=lower?.36:waist?.54:1.55;
     wall(panes,yaw,r-.15,u,y+step/2,pitch,step-.135,.26,k<4?0x91a0ad:k<20?0x536673:0x3e5365);
     wall(stone,yaw,r+.008,u+s*(pitch-w)/2,y+step/2,w,step-.075,.226,lower?alu:granite);
     if(!lower)wall(metal,yaw,r+.025,u-s*pitch*.47,y+step/2,.061,step-.16,.16,iron)
    }
   }
  }
 }
 wall(support,0,0,0,238.94,31.8,.18,31.8,iron);
 wall(support,0,0,0,240.07,21.7,2.1,21.7,0x69767a);
 for(let i=0;i<4;i++){
  const yaw=i*Math.PI/2;
  for(const s of [-1,1]){
   wall(stone,yaw,15.78,8.94*s,245.69,13.88,.62,.32,granite);
   for(let j=0;j<=5;j++)wall(stone,yaw,15.75,s*(2.34+j*2.613),242.36,j===0?.73:1.16,6.72,.39,granite);
   wall(metal,yaw,15.54,8.95*s,242.36,13.89,.16,.3,iron);
   wall(stone,yaw,13.86,s*2.22,242.36,.41,6.72,3.98,granite)
  }
 }
 const glass=new T.MeshPhongMaterial({specular:0x6a7c8b,shininess:54});
 glass.onBeforeCompile=shader=>{
  shader.uniforms.towerNight=night;
  shader.fragmentShader='uniform float towerNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   vec3 refl=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float sky=smoothstep(-.33,.32,refl.y);
   vec3 horizon=mix(vec3(.019,.042,.063),vec3(.29,.418,.567),sky);
   outgoingLight=mix(outgoingLight,horizon,.27+.33*fresnel)*(1.-.78*towerNight);
   outgoingLight+=towerNight*step(.23,diffuseColor.r)*vec3(.63,.39,.151);
   #include <opaque_fragment>`)
 };
 const cube=new T.BoxGeometry();
 for(const bank of [support,metal,stone,panes]){
  const mesh=new T.InstancedMesh(cube,bank===panes?glass:new T.MeshLambertMaterial(),bank.length);
  bank.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
  mesh.castShadow=bank===support;mesh.receiveShadow=true;group.add(mesh)
 }
 group.name='Karlatornet';return group
}
