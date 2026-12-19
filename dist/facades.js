import {lineFronts} from './line-fronts.js';
import * as T from './three.js';

// Clockwise pixel corners (starting at top left). Solve a unit square to
// image homography so the corner view of Centrumhuset reads straight on.
export function projection([x,y,a,b,c,d,e,f]){
 const det=(a-c)*(f-d)-(e-c)*(b-d);
 if(Math.abs(det)<1e-6)throw Error('Degenerate photo panel');
 const g=((x-a+c-e)*(f-d)-(y-b+d-f)*(e-c))/det;
 const h=((y-b+d-f)*(a-c)-(x-a+c-e)*(b-d))/det;
 return (u,v)=>{
  const w=1+u*g+v*h;
  return [(x+u*(a*(1+g)-x)+v*(e*(1+h)-x))/w,
          (y+u*(b*(1+g)-y)+v*(f*(1+h)-y))/w]
 }
}

import {fronts} from './kungsportsplatsen.js';
export {fronts};
const signs=['GOTHENBURG VISITOR CENTRE','KAFÉ','BOKHANDEL','BAGERI','GALLERI','BRASSERI','BLOMMOR','KONDITORI'];
const fabrics=['#173854','#36554b','#693833','#304552','#33393e','#754033','#2d534b','#3e424b'];

// A shared atlas of illustrative shop interiors, signs and transoms. Keeping
// these independent of the photos lets the glazing pick up evening light.
export function shopAtlas(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
 const c=canvas.getContext('2d');
 signs.forEach((sign,i)=>{
  c.save();c.translate(i%4*512,Math.floor(i/4)*512);
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  c.beginPath();c.rect(0,0,512,512);c.clip();
  const wall=c.createLinearGradient(0,140,0,427);
  wall.addColorStop(0,'#26262a');wall.addColorStop(.58,['#a88e6b','#bf824c','#896649','#cd9b65'][i%4]);wall.addColorStop(1,'#36261e');
  rect(0,0,512,512,wall);
  const oval=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()};
  for(const x of [32,143,262,369,470]){
   const y=188+x%39,light=c.createRadialGradient(x,y,3,x,y,108);
   light.addColorStop(0,'#ffecaaac');light.addColorStop(1,'#ffc47100');
   rect(x-108,y-108,216,216,light);
   rect(x,82,3,y-82,'#1c1817');oval(x,y,19,15,'#443933');oval(x,y+7,19,6,'#fff1c8');
  }
  for(const x of [14,318]){
   rect(x,243,178,171,'#402e23');
   for(let j=0;j<4;j++){
    const y=282+j*39;
    for(let k=0;k<17;k++){
     const t=(k*53+j*93+i*23+x)%19;
     if(i===3||i===7)oval(x+11+k*9,y-7-t%2*10,8,7,'#e1a557');
     else rect(x+5+k*10,y-18-t,8,18+t,['#b65235','#c7b585','#485743','#ebb567','#905448','#467179'][t%6])
    }
    rect(x,y,178,6,'#946340');rect(x,y+4,178,2,'#fcc880')
   }
   if(i===6){
    for(let j=0;j<6;j++){
     const a=x+18+j*28,b=371-j%3*12;
     rect(a-12,b,24,46,'#ab6544');
     for(let k=0;k<32;k++)oval(a+Math.sin(k*14)*18,b-k*2,6,9,k>26?['#ffb070','#df5958','#eee2b8'][j%3]:k%2?'#526e38':'#30523e')
    }
   }else if(i%2){
    rect(x,335,178,96,'#553e2d');
    for(let k=0;k<18;k++)rect(x+k*10,335,5,96,'#795739');
    rect(x-4,328,186,10,'#d7c499');
    for(const a of [x+39,x+137]){
     rect(a-11,310,22,17,'#eee4c5');oval(a,310,11,3,'#493122');
     rect(a-23,368,46,8,'#412822');
     for(const side of [-1,1])rect(a+18*side,374,4,58,'#262327')
    }
   }
  }
  // Opposite façades reflected in the glass, under the mullions.
  rect(0,82,512,350,'#20394672');
  for(let j=0;j<5;j++){
   const x=j*103,y=200-(i+j)%3*20;rect(x,y,102,347-y,'#ccdeef37');
   for(let k=0;k<3;k++)rect(x+8+k*30,y+14,18,38,'#1f324155')
  }
  if(i%2===0||i===1||i===5){
   rect(32,211,61,97,'#dbc69b');rect(35,214,55,91,fabrics[i]);
   for(let j=0;j<6;j++)rect(41,229+j*10,44-j%2*13,3,'#f3d9b3')
  }
  if(i%3===1)for(let k=0;k<22;k++){
   rect(8+k*23,85,21,89+(k%2)*7,k%2?'#ded2ab':fabrics[i])
  }
  rect(0,0,512,82,fabrics[i]);rect(0,76,512,2,'#d7c89e');
  c.textAlign='center';c.fillStyle='#fffae8';c.font='bold '+(i===0?28:36)+'px sans-serif';c.fillText(sign,256,54,477);
  for(const x of [0,98,203,306,410,506])rect(x,82,6,430,'#1c2327');
  for(const y of [146,432])rect(0,y,512,7,'#191d1f');
  rect(209,152,97,360,'#0e1a23ac');rect(286,301,4,69,'#dfbf86');
  rect(0,443,203,69,'#393636');rect(312,443,200,69,'#393636');
  c.restore()
 });
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}

export function panels(){
 const position=[],uv=[],index=[],glazing=[];
 // A short grid samples the projective transform, including on sloped roofs.
 function add(corners,source,width=1280,height=960,n=1,light=0){
  const at=projection(source),start=position.length/3,m=n===1?1:6;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,[x,y]=at(u,v);
   const p=corners[0].clone().lerp(corners[1],u).lerp(corners[3].clone().lerp(corners[2],u),v);
   position.push(...p.toArray());uv.push(x/width,1-y/height);glazing.push(u,v,light);
   if(i<n&&j<m){
    const k=start+j*(n+1)+i;
    index.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
   }
  }
 }
 function mesh(map,dark,shops=false){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('bay',new T.Float32BufferAttribute(glazing,3));geo.setIndex(index);geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
   s.uniforms.night=dark;
   s.vertexShader='attribute vec3 bay;varying vec3 pane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pane=bay;');
   s.fragmentShader='uniform float night;varying vec3 pane;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 inset=abs(pane.xy-vec2(.5,.57));
    float interior=(1.-smoothstep(.205,.235,inset.x))*(1.-smoothstep(.188,.235,inset.y));
    float glass=smoothstep(.04,.105,diffuseColor.b)*(1.-smoothstep(.3,.4,diffuseColor.r));
    totalEmissiveRadiance+=night*interior*glass*pane.z*vec3(.85,.5,.195);
    ${shops?`
    float angle=1.-abs(dot(normal,normalize(vViewPosition)));
    float shine=.032+.21*angle*angle;
    float windowMask=smoothstep(.15,.21,pane.y)*(1.-smoothstep(.76,.87,pane.y));
    totalEmissiveRadiance+=windowMask*(1.-night)*shine*vec3(.62,.86,1.);
    `:''}
    totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(1.,.72,.41)*${shops?'1.48':'.085'};`)
  };
  mat.customProgramCacheKey=()=>shops?'shops':'photos';
  const face=new T.Mesh(geo,mat);face.receiveShadow=true;return face
 }
 return {add,mesh}
}

function build(group,records,dark){
 const shops=panels(),details=[],photos=new Map();
 for(const [,edge,x,z,a,b,style] of records){
  const {file,lintel,stone,hip}=style,h=style.height;
  const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
  const at=(u,y,r=.072)=>new T.Vector3(x+dx*u-dz*r,y,z+dz*u+dx*r);
  function box(t,y,w,height,depth,col,r=.11){
   const matrix=new T.Matrix4().makeRotationY(-Math.atan2(dz,dx));
   matrix.scale(new T.Vector3(w,height,depth)).setPosition(at(t,y,r));
   details.push([matrix,new T.Color(col)])
  }
  const span=(u,v,top,bottom,r)=>[at(u,top,r),at(v,top,r),at(v,bottom,r),at(u,bottom,r)];
  if(!photos.has(file))photos.set(file,panels());
  const wall=photos.get(file);
  const panel=(u,v,src,top=h,bottom=lintel,light=0)=>wall.add(span(u*length,v*length,top,bottom),src,1280,960,v-u<.2?3:24,light);
  if(file==='stop'){
   // Avoid the lamppost and plane trees in the original street view.
   const bays=length>30?14:9;
   const top=[[205,301,287,301,286,412,204,412],[313,302,379,302,379,412,313,412],[379,302,445,302,445,412,379,412],[833,305,884,305,884,415,833,415]];
   const low=[[204,412,277,412,277,503,204,503],[833,415,885,415,885,503,833,503],[885,415,948,415,948,503,885,503]];
   const mid=lintel+(h-lintel)*.46;
   for(let i=0;i<bays;i++){
    panel(i/bays,(i+1)/bays,top[i%4],h,mid,(i+edge)%3===1?.93:0);
    panel(i/bays,(i+1)/bays,low[i%3],mid,lintel,(i+edge)%4===0?.67:0);
    for(const level of [mid+.93,lintel+.43])box((i+.5)*length/bays,level,1.52,.087,.24,0x928777)
   }
   box(length/2,mid,length,.085,.2,stone);
   for(const u of [.22,length-.22])box(u,(h+lintel)/2,.4,h-lintel,.29,stone)
  }else if(file==='cross'){
   const count=Math.round(length/2.63);
   const bays=[[313,391,388,393,388,530,313,530],[395,394,467,396,467,530,395,530],[559,399,621,401,621,526,559,526]];
   for(let i=0;i<count;i++){
    panel(i/count,(i+1)/count,bays[i%3],h,lintel,(i+edge)%4===1 ? .81 : 0);
    box((i+.5)*length/count,lintel+.86,1.51,.1,.25,0xbbab8b)
   }
  }else if(edge===6){
   panel(0,.16,[391,130,534,193,536,692,370,683]);
   panel(.16,.61,[536,194,889,347,898,702,538,692]);
   panel(.61,1,[889,347,1033,411,1040,706,898,702]);
   box(length*.305,h-2.9,length*.61,.18,1.04,0x545353);
   box(length/2,h+.13,length,.29,.26,0x343d44)
  }else{
   panel(0,1,[135,355,309,178,278,695,111,707])
  }
  if(hip){
   const inset=file==='stop'?1.52:1.88;
   const src=file==='stop'?[220,230,1083,241,1137,296,170,286]:[231,271,1126,333,1174,412,179,368];
   wall.add([at(inset,h+hip,-inset),at(length-inset,h+hip,-inset),at(length,h,.075),at(0,h,.075)],src,1280,960,24);
   box(length/2,h+hip,length-2*inset+.08,.14,.22,0x31343c,-inset);
   box(length/2,h+.07,length+.38,.18,.46,0x34363c)
  }
  for(const [y,thickness,depth,col] of [[h-.14,.22,.54,stone],[h-.33,.09,.38,0x918575],[lintel,.19,.38,stone],[lintel-.14,.08,.28,0x736855]]){
   box(length/2,y,length+.14,thickness,depth,col)
  }
  const count=Math.round(length/7.6),w=length/count;
  for(let i=0;i<count;i++){
   const id=file==='stop'&&edge===3&&i===0?0:1+(edge+i+(file==='centrum'?4:0))%7;
   const sx=id%4*512,sy=Math.floor(id/4)*512;
   const u=w*i,t=u+w/2;
   shops.add(span(u,u+w,lintel,3.07,.086),[sx+2,sy+2,sx+510,sy+2,sx+510,sy+510,sx+2,sy+510],2048,1024);
   for(const off of [.028,.972]){
    box(u+w*off,(lintel+2.6)/2,w*.058,lintel-2.6,.47,stone);
    box(u+w*off,3.49,w*.064,1.82,.5,0x696260)
   }
   for(const off of [.2,.4,.6,.8])box(u+w*off,(lintel+2.65)/2,.068,lintel-4.1,.14,0x302d28);
   box(t,lintel-1.37,w*.9,.09,.16,0x2c3636);
   if(id%3===1){
    const cloth=new T.Color(fabrics[id]);
    box(t,lintel-.9,w*.91,.105,1.21,cloth,.61);
    box(t,lintel-1,w*.91,.21,.067,cloth,1.19);
    box(t,lintel-1.09,w*.91,.036,.074,0xf2e5ce,1.19)
   }
  }
 }
 group.add(shops.mesh(shopAtlas(),dark,true));
 const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),details.length);
 details.forEach(([matrix,col],i)=>{trim.setMatrixAt(i,matrix);trim.setColorAt(i,col)});
 trim.receiveShadow=true;group.add(trim);
 for(const [name,batch] of photos){
  new T.TextureLoader().load('facades/'+name+'.jpg',map=>{
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   group.add(batch.mesh(map,dark))
  },undefined,()=>console.warn('Using generated walls for',name))
 }
}

export function photoFronts(scene,dark,groundAt){
 const group=new T.Group(),records=[],line=lineFronts(scene,dark,panels,groundAt,shopAtlas);scene.add(group);
 const byId=new Set(fronts.map(r=>r[0]));
 function index(id,j,x,z,a,b,h,ring){
  if(line.index(id,j,x,z,a,b,h,ring))return true;
  if(!byId.has(id))return false;
  const record=fronts.find(r=>r[0]===id&&r[1]===j&&r[2]===x&&r[3]===z&&r[4]===a&&r[5]===b);
  if(!record)return false;
  records.push([...record.slice(0,6),{...record[6],height:h}]);
  return true
 }
 function update(x,z,d){
  line.update(x,z,d);
  group.visible=d<670&&Math.hypot(x-163,z-195)<650;
  if(group.visible&&records.length&&!group.children.length)build(group,records,dark)
 }
 return {index,update}
}
