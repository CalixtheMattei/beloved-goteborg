import {seaGod,continents,theatre} from './plaza-details.js';
// Street-level interpretations. The two local coordinate systems follow
// Avenyn and the long side of Järntorget respectively. Dimensions in metres.
import * as T from './three.js';
import {batch} from './m33.js';
const bronze=0x346159,patina=0x57847a,iron=0x334049,plinth=0x686661,stone=0xb3a99b;
const tau=Math.PI*2;
function rim(x,y,z,r,n=64,ripple=0){
 return Array.from({length:n+1},(_,i)=>{
  const t=tau*i/n,R=r+ripple*Math.cos(32*t);
  return [x+R*Math.cos(t),y,z+R*Math.sin(t)]
 })
}
function lathe(b,profile,c,n=64){
 let prev;
 for(const [y,r,d=0] of profile){
  const ring=rim(0,y,0,r,n,d);
  if(prev)b.strip(prev,ring,c);prev=ring
 }
}
function jets(group,paths,clock){
 const seeds=[],positions=[],uv=[],index=[];
 // A translucent thread near the nozzle breaks into individual droplets
 // as it accelerates. Rotate the cross sections in the direction of travel.
 function thread(a,b,h){
  const first=positions.length/3,dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
  for(let i=0;i<=36;i++){
   const k=i/36,dy=b[1]-a[1]+h*(1-2*k),r=.012*(1-.63*k);
   const v=Math.hypot(dy,len);
   for(let j=0;j<=4;j++){
    const x=r*Math.cos(j*tau/4),y=r*Math.sin(j*tau/4);
    positions.push(a[0]+k*dx+(x*dz-y*dy*dx/v)/len,a[1]+(b[1]-a[1])*k+h*k*(1-k)+y*len/v,a[2]+k*dz-(x*dx+y*dy*dz/v)/len);
    uv.push(k,j/4);
    const n=first+i*5+j;
    if(i<36&&j<4)index.push(n,n+1,n+5,n+1,n+6,n+5)
   }
  }
 }
 for(const [a,b,height,count] of paths){
  if(count>31)thread(a,b,height);
  for(let i=0;i<count;i++){
   const k=(i+.41*Math.sin(i*42.7+seeds.length))/count;
   seeds.push(...a,...b,height,k,Math.sin(i*28.3)*.035,Math.cos(i*63.1)*.025)
  }
 }
 const flow=new T.BufferGeometry();
 flow.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 flow.setAttribute('uv',new T.Float32BufferAttribute(uv,2));flow.setIndex(index);
 group.add(new T.Mesh(flow,new T.ShaderMaterial({
  uniforms:{clock},side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:'varying vec2 arc;void main(){arc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock;varying vec2 arc;
   void main(){
    float glint=sin(127.*arc.x-54.*clock+3.*sin(19.*arc.x-clock*21.));
    gl_FragColor=vec4(.83,.946,1.,(.52+.28*glint)*(1.-smoothstep(.31,.999,arc.x)));
   }`
 })));
 const geo=new T.BufferGeometry();
 // Use one point per droplet so every arc follows the simulation clock.
 const data=new T.InterleavedBuffer(new Float32Array(seeds),10);
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
 geo.setAttribute('tip',new T.InterleavedBufferAttribute(data,3,3));
 geo.setAttribute('arc',new T.InterleavedBufferAttribute(data,4,6));
 const spray=new T.Points(geo,new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 tip;attribute vec4 arc;uniform float clock;varying float light;
   void main(){
    float u=fract(arc.y+clock*(.73+.63*arc.z));
    vec3 v=mix(position,tip,u);
    v.y+=arc.x*u*(1.-u);v.xz+=arc.zw*(.25+3.1*u*u);
    vec4 p=modelViewMatrix*vec4(v,1.);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(49./(-p.z),1.,3.);
    light=.46+arc.w*11.;
   }`,
  fragmentShader:`varying float light;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.86,.95,1.,light*(1.-smoothstep(.24,.5,d)));}`
 }));
 spray.frustumCulled=false;group.add(spray)
}
function poseidon(b,group,clock){
 const {rod}=b;
 lathe(b,[[0,7.76],[.26,7.76],[.29,7.61],[.39,7.61],[.41,7.46],[.54,7.46],[.54,0]],plinth);
 lathe(b,[[.45,7.42],[.53,7.44],[.58,7.26],[.6,6.72],[1.65,6.99],[1.69,7.25],[1.74,7.23],[1.74,7.05],[1.32,6.98]],bronze,192);

 lathe(b,[[1.3,1.12],[1.55,1.16],[1.63,1.07],[1.66,0]],bronze);
 const paths=[];
 for(let i=0;i<16;i+=2){
  const t=(i+1)*tau/16,pt=(r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];
  rod(pt(5.62,1.51),pt(5.37,2.25),.053,bronze);
  // Narrow tails spreading above and below the body.
  for(const side of [-1,1]){
   const fin=[pt(5.56,2.24),pt(5.84,2.15+.113*side),pt(6.08,2.1+.19*side)];
   b.strip(fin,[pt(5.67,2.16),pt(5.95,2.11),pt(6.08,2.1+.19*side)],bronze)
  }
  paths.push([pt(4.86,2.55),pt(2.58,1.5),4.4,155])
 }
 seaGod(group);
 for(let i=0;i<5;i++)paths.push([[-3.18+.09*i,8.48,-.56],[-3.31+.23*i,1.49,-1.47],.69,280]);
 for(let i=0;i<2;i++)paths.push([[1.31,7.63,-.78],[3.73+i*.49,1.49,-1.34],11,319]);
 jets(group,paths,clock)
}
function museum(b){
 const {box,rod,strip}=b,ochre=0xc39c62,shadow=0x4e3c30,trim=0x796456;
 // Retain the municipal roof outline, recess the seven vaulted openings.
 box(-2,20.9,93.4,80,21.07,2.95,ochre);
 box(-2,20.8,91.46,80,19.7,.98,shadow);
 box(-2,28.44,90.88,80,5.34,1.7,ochre);
 for(const [h,w] of [[29.69,.13],[29.91,.25],[30.06,.08],[31.27,.23]])box(-2,h,90.12,80.14,w,1.36,trim);
 for(let i=-3;i<=3;i++){
  const x=i*9.86-2,r=2.57;
  for(const s of [-1,1]){
   const w=(Math.abs(i)===3&&s===Math.sign(i)?10.42:4.94)-r;
   box(x+s*(r+w*.5),18.6,90.16,w,14.4,2.63,ochre);
   box(x+s*(r+w*.5),11.88,90.1,w,1.18,2.84,stone);
   box(x+s*(r-.04),17.28,88.76,.144,12.02,.198,0xae854c)
  }
  const arc=(radius,z)=>Array.from({length:28},(_,j)=>[x+radius*Math.cos(j*Math.PI/27),23.17+radius*Math.sin(j*Math.PI/27),z]);
  const a=arc(r,88.83);strip(a,a.map(([x,,z])=>[x,25.86,z]),ochre);
  strip(a,arc(r,91.09),trim);strip(arc(r,88.79),arc(r+.182,88.79),0xdeba7a);
  box(x,21.6,90.91,2.44,2.37,.16,0x263440);
  for(let j=-2;j<=2;j++){
   box(x+j*.54,21.6,90.79,.084,2.39,.12,0x7d7772);
   box(x,21.6+j*.52,90.79,2.43,.074,.12,0x7d7772)
  }
 }
 box(-2,8.25,79,63,5.8,21,0x867c6f);
 for(let i=-8;i<=8;i++)box(i*3.65-2,8.97,68.34,3.61,4.71,.42,i%2?0xa9a092:0xb0a595);
 box(-2,8.69,68,16,4.88,.5,0x344452);
 for(let i=-4;i<=4;i++)box(-2+i*1.83,8.69,67.63,.18,4.88,.62,0x87847a);
 for(const s of [-1,1]){
  for(let i=0;i<32;i++)box(-2+s*18.5,5.6+i*.179,55.6+i*.394,14,.32,.482,0x94897b);
  for(let i=0;i<3;i++)rod([s*(8+5*i)-2,11.1,74],[s*(8+5*i)-2,24,74],.055,0xe7e2d9);
  for(let i=0;i<6;i++){
   const k=-2+s*(2.5+i*4.28);
   rod([k,11.1,68],[k,12,68],.064,iron);b.oval(k,12,68,.139,.147,.139,iron);
   for(let j=0;j<8;j++){
    const point=u=>[k+s*4.28*u,11.94-.49*Math.sin(u*Math.PI),68];
    rod(point(j/8),point((j+1)/8),.032,iron)
   }
  }
  for(let i=0;i<5;i++){
   const k=-2+s*(10.3+i*2.7),v=45.9;
   box(k,5.93,v,2.52,.83,1.37,0x63554a);
   for(let j=0;j<20;j++){
    const x=k+1.23*Math.sin(j*4),z=v+.66*Math.cos(j*2.31);
    b.oval(x,6.53,z,.35,.32,.38,[0x485727,0x62682e,0x254920][j%3]);
    b.oval(x,6.77,z,.123,.14,.123,[0xe49e38,0xc3403b,0xde6d3e][j%3])
   }
  }
  for(const k of [6,17,25]){
   const x=k*s-2;
   rod([x,1.59,31.4],[x,6.65,45.55],.054,iron);
   for(let j=0;j<=28;j+=4)rod([x,.6+j*.175,31.4+j*.483],[x,1.59+j*.175,31.4+j*.483],.045,iron)
  }
  // Long bands of glazing on the concert hall and theatre.
  const x=s>0?28.35:-33.64,y=s>0?9.5:8;
  box(x,y,5.2,.95,y*2.18,38.52,0xc0ad8e);
  for(let i=0;i<11;i++){
   const z=-11.23+i*3.31;
   box(x-s*.56,y+.98,z,.31,y*1.28,3.14,0x43525b);
   for(let j=-1;j<2;j++)box(x-s*.743,y+1,z+j*1.05,.184,y*1.29,.061,0x9a8f7c);
   box(x-s*.73,y+1,z+1.62,.65,y*1.35,.245,0xd3c2a3);
   for(const h of [y-1,y+2])box(x-s*.74,h,z,.162,.13,3.21,0xb7ad9e)
  }
  box(x-s*2.33,3.5,4,5.1,.48,21,iron)
 }
 for(let i=0;i<29;i++)box(-2,.57+i*.175,31.4+i*.483,52,.28,.54,i%2?0xa2978b:0x9a8f84);
 for(let i=0;i<4;i++)box(-2,5.52+i*.047,49+i*2,52,.31,2.05,0xb9b0a1);
 box(-2,4.27,58,50,3.38,19,0xaea697);
 for(let i=0;i<30;i++){
  const h=.68+i*.175;
  box(-2,h,31.09+i*.483,52,.042,.073,0xc1b499);
  box(-2,h-.056,31.11+i*.483,52,.055,.074,0x74695c)
 }
}
function ironFountain(b,group,clock){
 const paths=[];
 continents(group,b,paths);
 // The three-lantern street lights along the edge of the square.
 for(const x of [-12,11])for(const z of [-14,12]){
  b.rod([x,.07,z],[x,7.27,z],.081,0x272727);
  for(const [h,r] of [[.45,.232],[1.01,.151],[6.02,.148],[7.28,.116]])b.oval(x,h,z,r,h<2?.55:.152,r,iron);
  for(const side of [-1,0,1]){
   const pt=t=>[x+side*1.08*t,6.02+.465*Math.sin(t*Math.PI),z];
   for(let j=0;j<10;j++)b.rod(pt(j/10),pt((j+1)/10),.043,iron);
   b.oval(x+side*1.08,5.971,z,.204,.123,.204,iron);
   b.oval(x+side*1.08,5.85,z,.165,.11,.165,0xf1eddc)
  }
 }
 jets(group,paths,clock)
}
function paving(group,width,length,offset,concert,groundAt){
 const p=new T.PlaneGeometry(width,length,42,48).rotateX(-Math.PI/2).translate(0,0,offset);
 const a=p.attributes.position,temp=new T.Vector3();
 group.updateMatrix();
 for(let i=0;i<a.count;i++){
  temp.fromBufferAttribute(a,i).applyMatrix4(group.matrix);
  const y=groundAt(temp.x,temp.z)-group.position.y;
  a.setY(i,Math.max(y+.127,concert?.025:-.048))
 }
 p.computeVertexNormals();
 const material=new T.MeshLambertMaterial({color:concert?0xb6aca0:0xc2b0a1});
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 tile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tile=position.xz;');
  s.fragmentShader='varying vec2 tile;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=tile*vec2(${concert?'1.75,2.44':'6.6,8.1'});
   p.x+=.5*mod(floor(p.y),2.);
   vec2 g=abs(fract(p)-.5);
   vec2 line=smoothstep(.467-fwidth(p)*.45,.49+fwidth(p)*.45,g);
   float n=fract(52.982*fract(dot(floor(p),vec2(.06711,.005837))));
   float band=step(.88,max(abs(fract(tile.x/8.)-.5),abs(fract(tile.y/8.)-.5))*2.);
   float rough=fract(52.982*fract(dot(floor(tile*22.),vec2(.06711,.005837))));
   float occlusion=smoothstep(${concert?'7.32,9.3,length(tile)':'5.,7.,max(abs(tile.x),abs(tile.y))'});
   diffuseColor.rgb*=(.61+.39*occlusion)*(.76+.22*rough)*(.8+.34*n)*(1.-.28*max(line.x,line.y))*(1.-.13*band);
   `)
 };
 material.customProgramCacheKey=()=>concert?'plaza':'setts';
 const surface=new T.Mesh(p,material);surface.receiveShadow=true;group.add(surface)
}
function basin(group,concert,clock){
 const pond=new T.Mesh(concert?new T.CircleGeometry(7.02,80):new T.CircleGeometry(5.278,8,Math.PI/8),
  new T.ShaderMaterial({
   uniforms:{clock},
   vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   fragmentShader:`varying vec3 w;uniform float clock;
    void main(){
     vec2 q=w.xz;
     float f=sin(21.*q.x-3.*clock+1.6*sin(q.y*13.+clock))+sin(19.*q.y+12.*q.x-5.*clock);
     float n=sin(q.x*63.+clock*2.+3.*f)*sin(44.*q.y-clock);
     vec3 eye=normalize(cameraPosition-w);
     float a=pow(1.-clamp(eye.y,0.,1.),3.);
     vec3 bottom=${concert?'vec3(.016,.039,.037)':'vec3(.151,.127,.067)'};
     float glint=smoothstep(.35,1.83,f*n+.42*n);
     vec3 col=mix(bottom,vec3(.46,.59,.63),.19*a+.11*n+.033*f+.28*glint);
     col+=vec3(.43)*smoothstep(1.94,2.9,f+n);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
  }));
 pond.position.y=concert?1.52:.445;pond.rotation.x=-Math.PI/2;group.add(pond)
}
function squareFinish(){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:16,specular:0x26231e});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wall;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wall=position;');
  s.fragmentShader='varying vec3 wall;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 face=vec2(wall.x+wall.z,wall.y);
   float grain=fract(52.982*fract(dot(floor(face*69.),vec2(.06711,.005837))));
   diffuseColor.rgb*=.85+grain*.3;
   if(length(wall.xz)<6. && wall.y<1.96){
    float grime=fract(52.98*fract(dot(floor(face*vec2(12.,2.)),vec2(.06711,.005837))));
    diffuseColor.rgb*=.46+.47*smoothstep(.35,.76,wall.y)+.11*grime;
   }
   if(wall.z>80.&&wall.y>11.&&vColor.r>.37){
    vec2 grid=face*vec2(3.8,11.);
    grid.x+=mod(floor(grid.y),2.)*.5;
    float brick=fract(52.98*fract(dot(floor(grid),vec2(.06711,.005837))));
    diffuseColor.rgb*=1.13+.16*brick;
   }
   if(vColor.g>vColor.r*1.29 && length(wall.xz)<8.){
    vec3 n=normalize(vNormal);
    float edge=pow(1.-abs(dot(n,normalize(vViewPosition))),2.);
    float stains=.86+.19*sin(wall.y*1.8+wall.z*7.)+.08*cos(wall.x*17.+wall.z*11.);
    diffuseColor.rgb*=stains;
    diffuseColor.rgb+=vec3(.083,.166,.148)*edge+vec3(.07,.1,.09)*pow(abs(n.y),5.);
   }`)
 };
 return m
}
function canal(scene,groundAt){
 const b=batch(),group=new T.Group();
 group.position.set(44,0,-49);
 for(const [a,d] of [[[44,-49],[36.3,-75.5]],[[44,-49],[-40,-25]],[[38.2,-79.3],[104,-99.2]]]){
  const n=Math.ceil(Math.hypot(d[0]-a[0],d[1]-a[1])/2.17);
  const at=(i,h)=>{
   const x=a[0]+(d[0]-a[0])*i/n,z=a[1]+(d[1]-a[1])*i/n;
   return [x-44,groundAt(x,z)+h,z+49]
  };
  for(let i=0;i<=n;i++){
   b.rod(at(i,-1.7),at(i,1.14),.078,iron);
   b.oval(...at(i,1.19),.1,.102,.1,iron);
   if(!i)continue;
   for(const h of [.26,.92,1.12])b.rod(at(i-1,h),at(i,h),.034,iron);
   for(let j=1;j<11;j++)b.rod(at(i-j/11,.24),at(i-j/11,.94),.018,iron);
   b.rod(at(i-1,.04),at(i,.04),.19,plinth)
  }
 }
 b.finish(group,new T.MeshLambertMaterial({vertexColors:true}));scene.add(group);return group
}
function draken(scene){
 const group=new T.Group(),b=batch();
 group.position.set(-858.28,0,537.7);group.rotation.y=.183;
 for(let side=0;side<4;side++){
  const face=new T.Group(),m=batch(),w=side%2?43.4:21.06,depth=side%2?10.61:21.91,n=side%2?15:7;
  face.rotation.y=side*Math.PI/2;
  m.box(0,61.29,depth,w,92,.53,0x423e3e);
  for(let floor=0;floor<29;floor++){
   const h=16.78+floor*3.13;
   for(let j=0;j<n;j++){
    const x=(j+.5)*w/n-w/2;
    const k=(j*19+floor*13)%17;
    m.box(x,h,depth+.343,w/n-.18,2.72,.134,k<3?0x72818a:k<10?0x45535e:0x394550);
    m.box(x+.47,h,depth+.441,.071,2.73,.19,0x96816d);
    m.box(x-w/(2*n),h,depth+.52,.198,3.14,.55,0x92725c)
   }
   m.box(0,h+1.42,depth+.502,w,.298,.48,0x896d52)
  }
  m.finish(face,new T.MeshPhongMaterial({vertexColors:true,specular:0x536273,shininess:34}));group.add(face)
 }
 theatre(group);
 // Projecting red drum of Folkteatern faces the tram platforms.
 const drum=rim(6,0,51,3.62);
 b.strip(drum,drum.map(([x,,z])=>[x,16.3,z]),0x912e31);
 for(const t of [-1,0,1])b.rod([6+t*1.84,2,54.46],[6+t*1.84,15.9,54.46],.053,stone);
 b.box(6,6.11,54.73,15,.31,4.7,iron);
 for(let j=-9;j<=10;j++){
  const x=j*2.7;
  for(let f=0;f<3;f++){
   b.box(x,7.86+f*2.77,45.68,2.54,1.79,.28,0x53626b);
   b.box(x,6.88+f*2.77,45.97,2.67,.17,.48,stone)
  }
 }
 b.finish(group,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(group);return group
}
export function squares(scene,groundAt,clock){
 const groups=[canal(scene,groundAt),draken(scene)];
 for(const [x,z,yaw,concert] of [[751,980,.657,true],[-833,698,.185,false]]){
  const group=new T.Group(),b=batch();
  group.position.set(x,groundAt(x,z),z);group.rotation.y=yaw;
  group.name=concert?'Götaplatsen':'Järntorget';
  if(concert){
   poseidon(b,group,clock);museum(b);paving(group,69,101,28,true,groundAt)
  }else{
   ironFountain(b,group,clock);paving(group,56,47,-2,false,groundAt)
  }
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const k=s*(concert?19:14),t=i*6.8-10;
   const h=groundAt(x+k*Math.cos(yaw)+t*Math.sin(yaw),z-k*Math.sin(yaw)+t*Math.cos(yaw))-group.position.y+.16;
   for(let j=0;j<5;j++)b.box(k+j*.106,h+.466,t,.095,.086,2.51,0x94613c);
   for(const u of [-.94,.94])b.box(k+.21,h+.186,t+u,.533,.479,.178,iron);
   if(i%2===0){
    b.rod([k+1,h-.31,t],[k+1,h+3.99,t],.049,iron);
    b.oval(k+1,h+4.08,t,.21,.23,.21,0xf5ebca)
   }
  }
  basin(group,concert,clock);
  b.finish(group,squareFinish());
  const solid=group.children.at(-1);solid.castShadow=true;solid.receiveShadow=true;
  groups.push(group);scene.add(group)
 }
 return (x,z,d)=>{for(const g of groups)g.visible=d<1300&&Math.hypot(x-g.position.x,z-g.position.z)<1100}
}
