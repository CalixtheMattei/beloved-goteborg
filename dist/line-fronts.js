import {theatreId} from './roofscape.js';
import {streetMaterial} from './line-materials.js';
import * as T from './three.js';
import {survey,sizes} from './facades/catalog.js';

// One batch per photograph. Only stream source images around the current
// view, and leave the base wall in place while loading or on a failed request.
export function lineFronts(scene,dark,panels,groundAt,shopAtlas){
 const byEdge=new Map(survey.map(r=>[r.id+'/'+r.edge,r]));
 const samples=new URLSearchParams(globalThis.location?.search).get('facades')!=='matched';
 const batches=new Map(),loader=new T.TextureLoader();
 const cells=new Map();let glass;
 function index(id,edge,x,z,a,b,h,ring){
  const keyId=id+'/'+edge,wall=byEdge.get(keyId);
  if(wall&&![x,z,a,b].every((v,k)=>v===wall.endpoints[k]))return false;
  const sections=wall?.sections??(samples&&streetMaterial(keyId,Math.hypot(a-x,b-z),()=>h-groundAt(x,z)));
  if(!sections)return false;
  // Orient the image left to right as seen from outside, for either winding.
  if(ring.reduce((area,[u,v],i)=>{
   const [s,t]=ring[(i+1)%ring.length];return area+u*t-v*s
  },0)>0)[x,z,a,b]=[a,b,x,z];
  const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
  const point=(t,y,r=.082)=>new T.Vector3(x+(a-x)*t-dz*r,y,z+(b-z)*t+dx*r);
  const ground=t=>groundAt(x+(a-x)*t,z+(b-z)*t);
  const base=t=>id===theatreId?9.34:Math.min(h-2.5,ground(t)+3.65);
  const key=Math.floor(x/300)+'/'+Math.floor(z/300);
  if(!cells.has(key))cells.set(key,{x,z,shops:panels(),trim:[]});
  const cell=cells.get(key);
  function box(t,y,w,height,depth,color,offset=.1,pitch=0){
   const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,-Math.atan2(dz,dx),0,'YXZ'));
   matrix.scale(new T.Vector3(w,height,depth)).setPosition(point(t,y,offset));
   cell.trim.push([matrix,new T.Color(color)])
  }
  function photograph(source){
   if(!batches.has(source))batches.set(source,{source,batch:panels(),walls:[],state:'idle'});
   const group=batches.get(source);
   group.walls.push([(x+a)/2,(z+b)/2,length/2]);
   return group.batch
  }
  for(const {source,pixels,across,up,start,end,balcony} of sections){
   const photo=photograph(source);
   const [width,height]=sizes[source];
   for(let i=0;i<across;i++)for(let j=0;j<up;j++){
    const u=start+(end-start)*i/across,v=start+(end-start)*(i+1)/across;
    const level=(t,row)=>h+(base(t)-h)*row/up;
    photo.add([point(u,level(u,j)),point(v,level(v,j)),point(v,level(v,j+1)),point(u,level(u,j+1))],pixels,width,height,across===1?20:7);
    // Project the wrought-iron balconies separately from the wall so that
    // their underside and railings are visible from a moving street camera.
    if(source==='geoall127'&&(across<=3||i%3===1)){
     const t=(u+v)/2,y=level(t,j+1)+.26,w=Math.min(3.12,length*(v-u)*.74);
     const iron=0x323837;
     const doorHeight=Math.min(2.42,(h-base(t))/up-.37);
     box(t,y+doorHeight/2,1.18,doorHeight,.11,0xe4dbc7,.147);
     box(t,y+doorHeight/2,1.01,doorHeight-.17,.04,0x596568,.21);
     box(t,y+doorHeight/2,.055,doorHeight,.056,0xd1c4ad,.234);
     box(t,y+doorHeight-.51,1.1,.07,.07,0xd1c4ad,.234);
     box(t,y-.09,w+.17,.18,1.36,0x92867a,.71);
     box(t,y-.019,w+.19,.065,1.38,0xcac1b4,.71);
     box(t,y+.91,w,.064,.073,iron,1.33);
     box(t,y+.16,w,.05,.05,iron,1.33);
     if((i+up)%3===1)box(t,y+.43,w,.69,.055,0x304e47,1.32);
     for(let post=0;post<=14;post++)box(t+(post/14-.5)*w/length,y+.46,.029,.93,.033,iron,1.33);
     for(const side of [-1,1]){
      const edge=t+side*w/(2*length);
      box(edge,y+.91,.06,.06,1.27,iron,.71);
      for(let post=1;post<7;post++)box(edge,y+.44,.03,.9,.03,iron,.1+post*.173)
     }
    }
    if(balcony){
     const t=(u+v)/2,w=length*(v-u)*.74,y=level(t,j+1);
     box(t,y,w,.18,1.26,0x928e82,.65);
     box(t,y+.51,w,.91,.11,source==='guld5'?0xead8a4:0xbdb7ab,1.23);
     box(t,y+1.01,w,.06,.09,0x52514c,1.23);
     for(const side of [-1,1])box(t+side*w/(2*length),y+.5,.095,1,1.2,0x8c877a,.69)
    }
   }
   const span=(end-start)*length,count=Math.max(1,Math.round(span/7.6));
   if(id===theatreId){
    const doors=edge===8||edge===2;
    const n=doors?Math.round((end-start)*7):Math.max(1,Math.round(span/3.73));
    for(let i=0;i<n;i++){
     const u=start+(end-start)*i/n,v=start+(end-start)*(i+1)/n;
     const pixels=doors&&u>.1&&v<.92?[920,698,961,699,961,816,920,816]:[722,681,789,685,789,818,722,819];
     photo.add([point(u,base(u)),point(v,base(v)),point(v,ground(v)-.18),point(u,ground(u)-.18)],pixels,width,height,3);
     box(u,6.74,.17,5.25,.25,0xe3d5bb);
     if(!i)box(u,11.4,.31,14.4,.35,0xf5ebd6)
    }
    for(const level of [9.25,9.43,18.05])box((start+end)/2,level,span,.13,.48,0xe9dcc4);
    continue
   }
   box((start+end)/2,h-.12,span,.22,.46,0xb8afa0);
   if(start>0)box(start,(h+base(start))/2,.21,h-base(start),.35,0x88796b);
   for(let i=0;i<count;i++){
    const u=start+(end-start)*i/count,v=start+(end-start)*(i+1)/count;
    // Interpolate the exact lower edge of the photo on sloping streets.
    const lintel=t=>{
     const k=(t-start)/(end-start)*across,f=Math.floor(k),step=(end-start)/across;
     const l=start+f*step;
     return base(l)+(k-f)*(base(Math.min(end,l+step))-base(l))
    };
    if(z>1750||id===1017||(id===265&&i%5>1)||id===970||id===4330){
     const mid=(u+v)/2,y=ground(mid),cap=lintel(mid),w=span/count;
     box(mid,(cap+y)/2-.4,w+.03,cap-y+.93,.2,id===265?0xbba385:0xbfb9aa);
     box(mid,cap-.12,w,.25,.46,0xe6d9c3);
     box(mid,y+.23,w,.58,.34,0x6a6862);
     for(let course=1;course<=6;course++)box(mid,cap-.27-course*.43,w,.025,.225,0x968673);
     box(u,cap-1.81,.17,3.54,.34,0xd1c4ad);
     for(const sign of [-1,1]){
      const t=mid+sign*(v-u)*.23,door=sign===1&&i%3===0;
      const bottom=ground(t)+(door?-.15:.93),top=lintel(t)-.64;
      box(t,(bottom+top)/2,w*.32,top-bottom,.19,0xe2d6c6,.245);
      box(t,(bottom+top)/2,w*.32-.18,top-bottom-.18,.09,door?0x423930:[0x344653,0x52636c,0x31414b,0x3f5155][(i+sign+1)%4],.305);
      box(t,(bottom+top)/2,.063,top-bottom,.08,0xbfb8aa,.346);
      box(t,top-.49,w*.32,.076,.083,0xaba598,.346);
      if(!door){
       box(t,bottom,w*.32+.09,.11,.44,0x88867f,.244);
       for(const side of [-1,1])box(t+side*w*.077/length,(top+bottom)/2,.035,top-bottom,.056,0xccbfa9,.35)
      }else{
       box(t,bottom+.96,.038,.45,.055,0xd5a257,.41);
       box(t,top+.11,w*.36,.12,1,0x4a4b45,.62)
      }
     }
     continue
    }
    const mid=(u+v)/2,w=span/count,cap=lintel(mid),floor=ground(mid);
    const portal=id===891&&edge===39&&Math.abs(mid-.286)<.077?'geoall339':
     id===680&&edge===4&&Math.abs(mid-.748)<.066?'geoall347':null;
    if(portal){
     const src=portal==='geoall339'?[52,37,1227,37,1205,1642,60,1642]:[172,465,1162,465,1162,1617,172,1617];
     const half=2.1/length;
     box(mid,(floor+cap)/2,w,cap-floor+.56,.35,0xb7ab92);
     photograph(portal).add([point(mid-half,floor+5.73,.306),point(mid+half,floor+5.73,.306),point(mid+half,floor,.306),point(mid-half,floor,.306)],src,...sizes[portal],8);
     for(const side of [-1,1])box(mid+side*half,floor+2.86,.13,5.78,.53,0xb8a789,.2);
     // Rusticated stonework and a pair of bronze plaques flank the entrance.
     const wing=(w-4.2)/2;
     if(wing>.3)for(const side of [-1,1]){
      const t=mid+side*(2.1+wing/2)/length;
      box(t,floor+.19,wing,.64,.34,0x787068,.21);
      box(t,floor+.54,wing,.09,.43,0xa69b88,.2);
      for(let j=0;j<7;j++)box(t,floor+.8+j*.425,wing,.403,.15,j%3===0?0xc2b59b:0xc9baa1,.219);
      box(t,cap-.04,wing,.24,.49,0xddd0b6,.19);
      const plaque=Math.min(.59,wing*.67);
      box(t,floor+1.6,plaque,.41,.068,0x594533,.313);
      box(t,floor+1.6,plaque-.06,.35,.035,0xbb975f,.35);
      for(let j=0;j<3;j++)box(t,floor+1.52+.08*j,plaque*.64,.03,.021,0x524535,.37)
     }
     box(mid,floor+5.8,4.62,.21,.76,0xdac6a9,.2);
     for(let step=0;step<2;step++)box(mid,floor+.09+step*.12,3.98,.17,1.05-step*.48,0x897f71,.27);
     continue
    }
    const tile=1+(id+edge+i+Math.round(start*7))%7,sx=tile%4*512,sy=Math.floor(tile/4)*512;
    const top=sy+2;
    cell.hasShops=true;cell.shops.add([point(u,lintel(u)),point(v,lintel(v)),point(v,ground(v)-.6),point(u,ground(u)-.6)],
     [sx+2,top,sx+510,top,sx+510,sy+510,sx+2,sy+510],2048,1024);
    for(const t of i?[v]:[u,v]){
     const bottom=ground(t)-.6;
     box(t,(lintel(t)+bottom)/2,.36,Math.max(.15,lintel(t)-bottom),.46,0xbdb4a6)
    }
    box(mid,cap,w,.17,.49,0xcac0ad);
    if(w>3.75){
     const dark=0x25312e,brass=0xb99b6f;
     for(const f of [.19,.4,.6,.81])box(u+f*(v-u),floor+1.49,.062,3.12,.14,dark,.179);
     box(mid,cap-.63,w,.105,.34,brass,.222);
     box(mid,cap-.78,w,.096,.29,dark,.18);
     for(const side of [-1,1])box(mid+side*.306*(v-u),floor+.26,w*.355,.5,.37,0x494442,.15);
     const cloth=[0x304658,0x4c5643,0x733937,0xb6936c][(id+i)%4];
     if((id+i+edge)%3!==0){
      box(mid,cap-.85,w-.42,.08,1.59,cloth,.904,.296);
      box(mid,cap-1.17,w-.42,.25,.06,cloth,1.65);
      box(mid,cap-1.25,w-.41,.037,.081,0xebe0cb,1.654);
      for(const s of [-1,1])box(mid+s*(w/2-.34)/length,cap-1.35,.04,.05,1.43,dark,.91,-.28)
     }
     if(i%2===0){
      const t=u+.29/length;
      box(t,cap+.29,.091,.085,1.69,brass,.82);
      box(t,cap-.27,.17,.98,.89,dark,1.27);
      for(const a of [-1,1])for(const b of [-1,1])
       box(t,cap-.27+a*.119,.19,.04,.37,brass,1.27+b*.119,a*b*Math.PI/4);
      for(const dy of [-.68,.14])box(t,cap+dy,.187,.041,.86,brass,1.27)
     }
    }
   }
  }
  return true
 }
 function update(x,z,d){
  for(const cell of cells.values()){
   const visible=d<670&&Math.hypot(x-cell.x,z-cell.z)<1000;
   if(visible&&!cell.mesh){
    const group=new T.Group();
    if(cell.hasShops)group.add(cell.shops.mesh(glass??=shopAtlas(),dark,true));
    const trim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),cell.trim.length);
    cell.trim.forEach(([matrix,col],i)=>{trim.setMatrixAt(i,matrix);trim.setColorAt(i,col)});
    trim.receiveShadow=true;trim.castShadow=true;group.add(trim);scene.add(group);cell.mesh=group
   }
   if(cell.mesh)cell.mesh.visible=visible
  }
  for(const group of batches.values()){
   const distance=Math.min(...group.walls.map(([u,v,r])=>Math.hypot(x-u,z-v)-r));
   const visible=d<670&&distance<620;
   if(group.mesh)group.mesh.visible=visible;
   if(visible&&group.state==='idle'){
    group.state='loading';
    loader.load('facades/'+group.source+'.jpg',map=>{
     map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
     group.mesh=group.batch.mesh(map,dark);scene.add(group.mesh);group.state='ready'
    },undefined,()=>{group.state='failed';console.warn('Missing façade',group.source)})
   }else if(group.mesh&&(distance>960||d>1050)){
    scene.remove(group.mesh);group.mesh.material.map.dispose();group.mesh.material.dispose();
    group.mesh.geometry.dispose();group.mesh=null;group.state='idle'
   }
  }
 }
 return {index,update}
}
