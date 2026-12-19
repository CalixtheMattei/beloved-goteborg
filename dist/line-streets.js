import * as T from './three.js';

// A cross section on either side of the current Line 10 centreline. Offsets
// follow the paving mask. This is a visual approximation, never a route edit.
export function streetSections(data){
 const line=data.lines.find(l=>l.n==='10'&&l.k==='tram'&&!l.historical);
 if(!line)return [];
 const cuts=new Map(),cell=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);
 function collect(p,r){
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
   if(len<.2)continue;
   const e={x,z,dx:dx/len,dz:dz/len,len,r};
   for(let a=Math.min(x,u)-r;a<Math.max(x,u)+r+32;a+=32)
    for(let b=Math.min(z,v)-r;b<Math.max(z,v)+r+32;b+=32){
     const key=cell(a,b);
     if(!cuts.has(key))cuts.set(key,[]);
     cuts.get(key).push(e)
    }
  }
 }
 for(const [drive,p] of data.paths)if(drive)collect(p,5);
 for(const l of data.lines)if(l!==line&&l.k==='tram'&&!l.historical)collect(l.p,9.3);
 const dist=[0],p=line.p;
 for(let i=1;i<p.length;i++)dist.push(dist[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 function at(d){
  const i=dist.findIndex(t=>t>d),[x,z]=p[i-1],[a,b]=p[i],f=(d-dist[i-1])/(dist[i]-dist[i-1]);
  return [x+f*(a-x),z+f*(b-z)]
 }
 const sections=[];
 for(const sign of [-1,1]){
  let run=[];
  function flush(){
   if(run.length>=7)sections.push(run);
   run=[]
  }
  for(let d=5;d<dist.at(-1)-5;d+=1.25){
   // Leave the bridge decks and the painted crossings clear.
   if((d>2500&&d<3220)||(d>4065&&d<4150)||line.s.some(([s])=>Math.abs(d-s-23)<2.7)){
    flush();continue
   }
   const [x,z]=at(d),[a,b]=at(d-4),[u,v]=at(d+4),len=Math.hypot(u-a,v-b);
   const nx=sign*(b-v)/len,nz=sign*(u-a)/len,X=x+nx*8.6,Z=z+nz*8.6;
   const intersect=cuts.get(cell(X,Z))?.some(e=>{
    if(Math.abs(e.dx*nx+e.dz*nz)<.26)return false;
    const dx=X-e.x,dz=Z-e.z,t=Math.min(e.len,Math.max(0,dx*e.dx+dz*e.dz));
    return (dx-e.dx*t)**2+(dz-e.dz*t)**2<e.r*e.r
   });
   const last=run.at(-1),step=last?Math.hypot(X-last.X,Z-last.Z):1;
   if(intersect||len<7.7||step<.52||step>2.12){flush();continue}
   run.push({x,z,X,Z,nx,nz,d,sign})
  }
  flush()
 }
 return sections
}

// Split a road polygon wherever it crosses a terrain triangle. The elevation
// grid starts at (-3200,-2500) and each 8 m cell is split on the x+z diagonal.
export function fitSurface(points,emit,axis=0){
 for(;axis<3;axis++){
  const value=p=>axis===0?p[0]:axis===1?p[2]+2500:p[0]+p[2]+2500;
  let min=Infinity,max=-Infinity;
  for(const p of points){const v=value(p);min=Math.min(min,v);max=Math.max(max,v)}
  const boundary=Math.ceil((min+.0001)/8)*8;
  if(boundary>=max-.0001)continue;
  const left=[],right=[];
  let a=points.at(-1),u=value(a)-boundary;
  for(const b of points){
   const v=value(b)-boundary;
   if(u*v<0){
    const t=u/(u-v),cut=a.map((c,i)=>c+(b[i]-c)*t);
    left.push(cut);right.push(cut)
   }
   if(v<=0)left.push(b);
   if(v>=0)right.push(b);
   a=b;u=v
  }
  fitSurface(left,emit,axis+1);fitSurface(right,emit,axis);return
 }
 emit(points)
}

function material(grain){
 const m=new T.MeshLambertMaterial({side:T.DoubleSide});
 m.onBeforeCompile=s=>{
  s.uniforms.grain={value:grain};
  s.vertexShader='varying vec3 streetCoord;attribute float course;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n streetCoord=vec3(uv,course);');
  s.fragmentShader='varying vec3 streetCoord;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 st=streetCoord.xy;
   float x=st.x,y=st.y,k=streetCoord.z;
   float noiseFine=texture2D(grain,st*.198).r-.51;
   float cloud=texture2D(grain,st*.007).r-.51;
   float detail=texture2D(grain,st*.045).r-.51;
   vec3 paint=vec3(.69,.65,.55);
   vec3 base=vec3(.118,.126,.136);
   if(k<1.5){
    // Worn wheel paths, patched bitumen and a narrow outer lane.
    float wheel=abs(abs(x-4.72)-.83);
    base*=.88+.18*smoothstep(.04,.44,wheel)+.48*cloud;
    if(x>6.36)base=mix(base,vec3(.118,.105,.093),.65);
    if(k>.5&&x>6.36)base=vec3(.245,.096,.067)*(.93+cloud);
    float stripe=1.-smoothstep(.049,.073,abs(x-6.36));
    stripe*=k>.5?1.:step(mod(y,4.),1.8);
    if(k<.5&&x>6.36&&x<8.03&&mod(y,6.25)<.135)stripe=1.;
    base=mix(base,paint,stripe*(.85+noiseFine));
    base*=1.-.41*smoothstep(7.84,8.35,x);
   }else if(k>6.5){
    base=k>7.5?vec3(.023,.026,.027):vec3(.132,.129,.114);
   }else{
    vec2 grid=vec2(x*5.7,y*3.43);
    base=vec3(.199,.204,.201);
    if(k>2.5&&k<4.5){
     grid=vec2(.5,y*.89);
     base=k<3.5?vec3(.151,.148,.135):vec3(.486,.476,.442);
    }else if(k>4.5){
     grid=vec2((x-8.84)*2.,y*1.35);
     base=vec3(.342,.336,.319);
     if(k>5.5)base=vec3(.61,.438,.16);
    }
    grid.y+=.5*mod(floor(grid.x),2.);
    vec2 line=abs(fract(grid)-.5);
    float joint=smoothstep(.451,.5,max(line.x,line.y))*(1.-smoothstep(.09,.6,fwidth(grid.y)));
    float block=texture2D(grain,(floor(grid)+.5)/512.).r;
    base*=.54+.88*block-.46*joint;
   }
   diffuseColor.rgb=base*(1.+noiseFine*1.72+detail*.86+cloud*.53);
  `)
 };
 return m
}

export function lineStreets(scene,data,ground,grain){
 const mat=material(grain),chunks=[];
 const stops=data.lines.find(l=>l.k==='tram'&&l.n==='10')?.s??[];
 for(const run of streetSections(data)){
  for(let start=0;start<run.length-1;start+=112){
   const end=Math.min(start+112,run.length-1),mid=run[(start+end)>>1];
   chunks.push({start,end,run,x:mid.x,z:mid.z})
  }
 }
 function build({start,end,run}){
  const pos=[],uv=[],course=[],idx=[];
  function point(f,r,h){
   const x=f.x+f.nx*r,z=f.z+f.nz*r;
   return [x,h,z,r,f.d]
  }
  function quad(a,b,c,d,k){
   fitSurface([a,b,d,c],polygon=>{
    const i=pos.length/3;
    for(const [x,h,z,r,y] of polygon){
     pos.push(x,ground(x,z)+h,z);uv.push(r,y);course.push(k)
    }
    for(let j=2;j<polygon.length;j++)idx.push(i,i+j-1,i+j)
   })
  }
  for(let i=start;i<end;i++){
   const a=run[i],b=run[i+1],d=a.d;
   const height=j=>.054+.149*Math.min(1,j/2,(run.length-1-j)/2);
   const low=.055,ha=height(i),hb=height(i+1);
   const cycle=d<590||(d>1650&&d<2440)||(d>6270&&d<6730);
   const strip=(r,t,y,k)=>quad(point(a,r,y),point(a,t,y),point(b,r,y),point(b,t,y),k);
   // Subdivide across the street too, following the terrain on steep hills.
   strip(2.98,3.29,low,2);
   for(const [r,t] of [[3.29,4.76],[4.76,6.21],[6.21,7.36],[7.36,8.24]])strip(r,t,low,cycle?1:0);
   strip(8.24,8.6,low,2);
   quad(point(a,8.6,-.05),point(a,8.6,ha),point(b,8.6,-.05),point(b,8.6,hb),3);
   quad(point(a,8.6,ha),point(a,8.84,ha),point(b,8.6,hb),point(b,8.84,hb),4);
   const ramp=stops.some(([s])=>Math.abs(d-s-23)<5);
   quad(point(a,8.84,ha),point(a,9.84,ha),point(b,8.84,hb),point(b,9.84,hb),ramp?6:5);
   quad(point(a,9.84,ha),point(a,10.84,.032),point(b,9.84,hb),point(b,10.84,.032),5);
   if(i%19===7){
    const patch=(u,v,r,t,h,k)=>{
     const pt=(s,x)=>{const end=point(b,x,h);return point(a,x,h).map((w,j)=>w+s*(end[j]-w))};
     quad(pt(u,r),pt(u,t),pt(v,r),pt(v,t),k)
    };
    patch(.2,.8,8.2,8.58,.067,8);
    for(let j=0;j<10;j++)patch(.21+j*.058,.235+j*.058,8.225,8.56,.078,7)
   }
  }
  const geo=new T.BufferGeometry();
  for(const [key,arr,n] of [['position',pos,3],['uv',uv,2],['course',course,1]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,n));
  geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;scene.add(mesh);return mesh
 }
 return (x,z,d)=>{
  for(const item of chunks){
   const distance=Math.hypot(x-item.x,z-item.z);
   if(d<400&&distance<240&&!item.mesh)item.mesh=build(item);
   if(!item.mesh)continue;
   item.mesh.visible=d<400&&distance<240;
   if(d>900||distance>450){scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh=null}
  }
 }
}
