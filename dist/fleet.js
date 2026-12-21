// Representative local vehicles. A service number does not identify a chassis.
import * as T from './three.js';
import {batch,paint,glass,lamps,interior,signboard} from './m33.js';
const blue=0x008cd0,cyan=0x02afe2,navy=0x0b2540,black=0x111921,tyre=0x1c2024,steel=0xa7b0b4,
 white=0xf5f6ef,red=0xe7462e,gold=0xffc239,sea=0x106eac;
const trunk=new Set(['16','17','18','19','21','25','99']);
export function modelFor(l){
 if(l.k==='bus')return trunk.has(l.n)?'artic':'bus';
 if(l.k==='ferry'&&l.n==='285')return 'river';
 return l.k
}
const hinge=1.05;
export function bendBus(v,position){
 const {obj,l,d,dir}=v;
 if(obj.children.length!==2)return;
 const rear=obj.children[1];
 rear.rotation.y=0;
 if(v.report&&!v.matched)return;
 const mid=d-dir*hinge,a=position(l,mid-7.5*dir),b=position(l,mid);
 if(Math.hypot(a.x-b.x,a.z-b.z)<1)return;
 const angle=Math.atan2(a.x-b.x,a.z-b.z)-obj.rotation.y;
 rear.rotation.y=T.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-.62,.62)
}

// Fixed fittings are baked into the existing detail batches. Night illumination
// stays in vessel space so the reflected windows move with the hull.
const serviceNight=glass.uniforms.night;
const cabinPaint=interior.clone(),deckPaint=paint.clone();
cabinPaint.onBeforeCompile=s=>{
 s.uniforms.night=serviceNight;
 s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  totalEmissiveRadiance+=night*vec3(1.,.72,.42)*(diffuseColor.rgb*.76+.023);`)
};
deckPaint.onBeforeCompile=s=>{
 paint.onBeforeCompile(s);
 s.uniforms.night=serviceNight;
 s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deck=position;');
 s.fragmentShader='uniform float night;varying vec3 deck;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float trim=exp(-abs(deck.y-4.25)*2.1)+exp(-abs(deck.y-7.94)*3.);
  float ramp=exp(-abs(deck.y-1.25)*1.8)*smoothstep(8.,13.,abs(deck.z));
  float pool=.46+.54*pow(.5+.5*cos(deck.z*2.35),2.);
  totalEmissiveRadiance+=night*diffuseColor.rgb*(vec3(.039,.068,.084)
   +vec3(1.,.68,.37)*(trim*pool*.85+ramp*.35+.12*exp(-abs(deck.y-2.2))));
  `)
};
function passenger(batch,x,y,z,k,seated){
 const coat=[0x9e4735,0x214664,0xbd913d,0x2d4943,0x494359][k%5],skin=[0xb17e5b,0xd3a380,0x845943][k%3];
 const waist=y+(seated?.45:.91);
 batch.oval(x,waist+.25,z,.21,.344,.163,coat);
 batch.oval(x,waist+.69,z-.04,.121,.155,.135,skin);
 batch.oval(x,waist+.762,z-.01,.134,.111,.145,[0x382d23,0x754a2b,0x231e21,0xcba269][k%4]);
 for(const s of [-1,1]){
  const foot=x+s*.095,knee=seated?z-.37:z;
  batch.rod([foot,waist,z],[foot,y+.43,knee],.087,0x293449);
  batch.rod([foot,y+.43,knee],[foot,y+.1,knee+.035*s],.071,0x303443);
  batch.oval(foot,y+.073,knee-.04,.078,.073,.148,black);
  batch.rod([x+s*.173,waist+.465,z],[x+s*.23,waist+.19,z-.045],.077,coat);
  batch.rod([x+s*.23,waist+.19,z-.045],[x+s*.16,waist+.032,z-.202],.063,coat)
 }
}
// Tinted bus glazing. Reuse the transit glass reflection model with a
// deeper sun band, a dark dashboard and softer reflected building lines.
const busGlass=glass.clone();
busGlass.uniforms.night=serviceNight;
busGlass.fragmentShader=glass.fragmentShader
 .replace('vec3(.45,.66,.82)','vec3(.24,.37,.45)')
 .replace('gl_FragColor=vec4(c,.39+.41*edge-.12*night);',`
  float tint=smoothstep(.15,.55,r.y);
  float reflectionBand=.46+.54*smoothstep(-.17,.23,r.y);
  c=(.62*c+.029*reflection*vec3(.41,.6,.74))*reflectionBand;
  c+=vec3(.026,.034,.033)*smoothstep(.76,.985,r.y);
  gl_FragColor=vec4(c,.63+.19*edge+.08*tint-.17*night);`);
function layers(boat=false){
 const body=batch(),pane=batch(),light=batch(),inside=batch();
 function finish(){
  const g=new T.Group();
  body.finish(g,boat?deckPaint:paint);inside.finish(g,cabinPaint);pane.finish(g,boat?glass:busGlass);light.finish(g,lamps);
  return g
 }
 return {body,pane,light,inside,finish}
}
function busSection(artic,rear,near){
 const {body,pane,light,inside,finish}=layers(),{box,rod,strip}=body;
 const start=rear?.44:artic?-10.4:-6,end=artic?(rear?8.3:-.44):6;
 const n=end-start,m=(start+end)/2;
 const hubs=rear?[end-3.13]:[start+2.68,start+8.54];
 const doors=rear?[1.6,end-1.11]:[start+1.09,start+6.11,...(artic?[]:[end-1.1])];
 box(0,.39,m,2.2,.35,n-.19,black);
 box(0,1.02,m+.15,2.51,.61,n-.48,blue);
 box(0,3.068,m,2.51,.17,n-.24,blue);
 box(0,3.215,m,2.33,.16,n-.46,cyan);
 box(0,3.34,m,1.85,.19,n*.52,0x778691);
 box(0,3.44,m,1.89,.06,n*.52,0xc3cacc);
 if(near){
  for(let i=-5;i<=5;i++)box(0,3.48,m+i*.145,1.47,.025,.062,0x425361);
  inside.box(0,.51,m,2.47,.1,n-.16,0x42484b);
  inside.box(0,2.94,m,2.42,.09,n-.22,0xc3c1ad)
 }else box(0,2.09,m,2.52,1.63,n-.17,navy);
 for(const side of [-1,1]){
  const x=side*1.257;
  // Split skirt panels around real three-dimensional wheel wells.
  let edge=start+.13;
  for(const z of [...hubs,end+.45]){
   const len=z-.58-edge;
   if(len>0)box(x*.976,.51,edge+len/2,.095,.64,len,blue);
   edge=z+.58
  }
  for(const z of hubs){
   const wheel=(r,x1,x2,c)=>rod([side*x1,.411,z],[side*x2,.411,z],r,c);
   wheel(.522,.88,1.265,tyre);wheel(.328,1.263,1.279,steel);
   if(!near)continue;
   wheel(.244,1.28,1.294,0x46525b);wheel(.157,1.294,1.312,steel);
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    body.oval(side*1.295,.411+.213*Math.sin(a),z+.213*Math.cos(a),.02,.04,.04,black)
   }
   for(let i=0;i<10;i++){
    const p=a=>[x,.41+.57*Math.sin(a),z+.57*Math.cos(a)];
    rod(p(i*Math.PI/10),p((i+1)*Math.PI/10),.043,0x23628b)
   }
  }
  box(x,2.914,m,.05,.22,n-.19,black);
  box(x,1.289,m,.046,.15,n-.18,black);
  if(!near)continue;
  const count=Math.ceil(n/1.53);
  for(let i=0;i<count;i++){
   const t=start+.12+(n-.24)*(i+.5)/count;
   pane.box(x,2.07,t,.018,1.51,(n-.24)/count,0xffffff);
   box(x,2.07,t-(n-.24)/count/2,.044,1.58,.075,black);
   box(x,2.62,t,.032,.039,(n-.24)/count,black);
   if((side>0&&doors.some(z=>Math.abs(t-z)<1.02))||(!rear&&t<start+1.65))continue;
   for(const dz of [-.35,.35]){
    inside.box(side*.86,.894,t+dz,.66,.14,.45,0x3c5965);
    inside.box(side*.86,1.247,t+dz+.21,.66,.72,.125,0x234164);
    inside.box(side*.86,1.608,t+dz+.21,.57,.068,.14,0x96a6a7)
   }
   if((i+(side>0?1:0))%3!==0)passenger(inside,side*.86,.532,t-.31,i+2,true);
   if(i%2)inside.rod([side*.52,.55,t],[side*.52,2.89,t],.023,gold)
  }
  inside.rod([side*.52,2.44,start+.21],[side*.52,2.44,end-.21],.025,gold);
  box(x,.98,m,.022,.035,n-.34,0x70cef2);
  for(let t=start+.46;t<end;t+=2.5)light.box(x,.674,t,.045,.055,.14,0xffae28);
  if(side>0)for(const z of doors){
   box(1.278,1.544,z,.055,2.66,1.433,black);
   for(const dz of [-.345,.345]){
    box(1.312,1.597,z+dz,.021,2.34,.596,0x243b4c);
    pane.box(1.327,1.592,z+dz,.016,2.32,.587,white);
    box(1.342,1.06,z+dz,.025,.041,.588,steel)
   }
   box(1.34,.28,z,.032,.033,1.33,gold);
   body.oval(1.339,1.12,z+.78,.04,.075,.075,gold)
  }
 }
 if(!rear){
  const nose=(y,z,w=1.26)=>Array.from({length:near?19:7},(_,i)=>{
   const a=Math.PI*(i/(near?18:6)-.5);
   return [w*Math.sin(a),y,start+z+.28*(1-Math.cos(a))]
  });
  const a=nose(.2,.06,1.19),b=nose(.46,0),c=nose(.94,.016),d=nose(1.05,.02),e=nose(2.55,.14),f=nose(3.05,.21),g=nose(3.25,.36,1.18);
  strip(a,b,blue);strip(b,c,cyan);strip(c,d,black);(near?pane:body).strip(d,e,navy);strip(e,f,black);strip(f,g,blue);
  box(0,.55,start+.46,2.38,.67,.45,blue);
  if(near){
   // Continuous wraparound bumper, gasket, washer line and running lights.
   for(const [h,c] of [[.218,black],[.397,0x126398],[.716,0x006297],[.913,0x0b4679],[1.045,black]]){
    const r=h<.4?1.187:1.248;
    strip(nose(h,-.019,r),nose(h+.021,-.016,r),c)
   }
   strip(nose(.14,.099,1.157),nose(.211,.038,1.186),black);
   strip(nose(.91,-.007),nose(.966,-.008),navy);
   for(const x of [-1,1]){
    for(const z of hubs)for(let k=0;k<8;k++){
     const a=k*Math.PI/4;
     body.oval(x*1.315,.411+.106*Math.sin(a),z+.106*Math.cos(a),.024,.018,.018,black)
    }
    for(let i=0;i<5;i++){
     const z=start+1.91+i*1.94;
     box(x*1.284,1.086,z,.02,.23,.012,navy);
     box(x*1.285,1.189,z+.22,.013,.013,1.9,0x7bcaea)
    }
    box(x*1.262,3.051,m,.024,.024,n-.33,0x89d7f0);
    for(let i=0;i<8;i++)box(x*1.261,3.125-i*.019,end-1.026,.025,.008,1.56,0x0e5273);
    box(x*.611,.632,start+.014,.013,.431,.027,navy)
   }
   for(let j=0;j<3;j++)box(0,.441+j*.03,start+.006,1.067,.014,.028,0x105680);
   for(const z of [-1,1])box(z*.541,.338,start-.016,.386,.033,.026,black)
  }
  box(0,2.788,start+.31,2.38,.47,.25,black);
  if(near){
   inside.box(0,1.096,start+.584,2.38,.224,.951,0x242c32);
   inside.box(-.61,1.282,start+.676,.872,.204,.531,black);
   inside.box(0,2.466,start+.356,2.39,.182,.394,black);
   inside.oval(-.64,1.88,start+1.312,.149,.106,.145,0x2a211e);
   inside.oval(-.64,1.751,start+1.149,.033,.041,.039,0xad7754);
   inside.rod([-.64,1.282,start+.739],[-.64,1.391,start+.93],.041,black);
   for(let i=0;i<20;i++){
    const p=t=>[-.64+.252*Math.sin(t),1.396+.16*Math.cos(t),start+.9-.165*Math.cos(t)];
    inside.rod(p(Math.PI*i/10),p(Math.PI*(i+1)/10),.019,black)
   }
   for(const j of [-1,1]){
    inside.rod([-.64+.173*j,1.57,start+1.35],[-.64+.254*j,1.363,start+1.163],.081,navy);
    inside.rod([-.64+.254*j,1.363,start+1.163],[-.64+.214*j,1.43,start+.88],.063,0x325073);
    inside.oval(-.64+.214*j,1.43,start+.88,.06,.062,.059,0xb8886e);
    rod([j*1.139,1.015,start+.191],[j*1.15,2.74,start+.33],.068,black)
   }
   inside.box(-.64,1.19,start+1.47,.58,1.17,.23,navy);
   inside.oval(-.64,1.777,start+1.29,.136,.17,.145,0xb8886e);
   inside.oval(-.64,1.479,start+1.34,.238,.272,.16,0x234269);
   for(const x of [-.99,-.011]){
    rod([x*.57,1.036,start-.034],[x+.36,1.17,start-.073],.013,black);
    rod([x,1.14,start-.065],[x+.89,1.24,start-.07],.017,black)
   }
   box(0,.343,start-.014,.514,.116,.033,white);
   box(0,.825,start-.003,.47,.035,.038,0x436984);
   body.oval(0,.848,start-.019,.065,.065,.019,steel)
  }
  for(const s of [-1,1]){
   rod([s*1.19,.89,start+.18],[s*1.18,3.116,start+.39],.088,blue);
   body.oval(s*.976,.599,start+.085,.243,.132,.093,0x324652);
   body.oval(s*.982,.585,start-.004,.224,.118,.043,black);
   light.oval(s*1.024,.613,start-.052,.094,.035,.021,0xfffcf1);
   if(near){
    for(let i=0;i<3;i++)light.oval(s*(.868+i*.055),.598,start-.052,.023,.024,.021,0xe2f8ff);
    light.rod([s*.84,.516,start-.034],[s*1.091,.528,start-.026],.012,white);
    light.rod([s*1.091,.528,start-.026],[s*1.188,.7,start+.024],.012,white);
    light.oval(s*1.157,.692,start+.028,.035,.021,.018,0xffc167)
   }
   if(!near)continue;
   body.oval(s*1.046,.383,start+.086,.1,.047,.045,0x223342);
   rod([s*1.15,2.86,start+.39],[s*1.51,2.69,start-.175],.034,black);
   box(s*1.514,2.466,start-.178,.17,.443,.185,blue);
   box(s*1.514,2.466,start-.076,.134,.39,.036,steel)
  }
 }
 if(!artic||rear){
  box(0,1.65,end-.096,2.48,2.83,.183,blue);box(0,2.27,end,2.37,1.447,.05,black);
  for(const side of [-1,1])light.box(side*1.107,1.001,end,.133,.604,.073,red);
  if(near)for(let i=0;i<8;i++)box(0,.766+.07*i,end,.996,.029,.03,navy)
 }
 if(artic){
  const s=rear?1:-1;
  box(0,1.67,.192*s,2.26,2.65,.83,0x394147);
  for(let i=0;i<6;i++)box(0,1.67,s*(i+.42)*.077,2.346,2.72,.046,0x777c80)
 }
 return finish()
}

// River service has a raised forward bridge and a tapered bow. The shorter
// crossings use a double-ended ferry with open ramps and a central bridge.
function ferrySection(river,near){
 const {body,pane,light,inside,finish}=layers(true),{box,strip,rod}=body;
 const length=river?31.55:32.99,L=length/2,w=river?4.075:4.355,b=river?-7:0;
 const plan=river?[[0,-L],[.37,-L+.54],[.74,-L+2.55],[.95,-L+5.1],[1,-L+8],[1,L-3],[.95,L-.66],[.82,L],[0,L]]:
  [[0,-L],[.72,-L],[.92,-L+1.6],[1,-L+4.9],[1,L-4.9],[.92,L-1.6],[.72,L],[0,L]];
 const ring=(y,scale=1)=>[...plan,...plan.slice(0,-1).reverse().map(([x,z])=>[-x,z])].map(([x,z])=>[x*w*scale,y,z*scale]);
 const hull=[[-.82,.89],[-.17,.975],[.74,.989],[.86,1],[1.045,1],[1.13,.992]];
 for(let i=1;i<hull.length;i++)strip(ring(...hull[i-1]),ring(...hull[i]),[navy,navy,sea,white,black,blue][i]);
 const edge=ring(1.13);
 strip(edge,edge.map(([,y,z])=>[0,y,z]),0x59676a);
 function rail(a,b){
  const n=Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/1.53);
  const at=(t,h)=>a.map((v,i)=>v+(b[i]-v)*t+(i===1?h:0));
  for(const h of [.4,.73,1.04])rod(at(0,h),at(1,h),h===1.04?.041:.022,white);
  for(let i=0;i<=n;i++)rod(at(i/n,0),at(i/n,1.04),.038,white)
 }
 const front=river?-11.42:-10,end=river?14.38:10,span=end-front,mid=(front+end)/2,r=w-.46;
 box(0,1.69,mid,r*2,1.17,span,white);box(0,3.98,mid,r*2,.68,span,white);
 box(0,4.36,mid,r*2+.36,.18,span+.27,white);
 box(0,4.48,mid,r*2-.08,.075,span-.18,0x899496);
 if(!near)box(0,2.966,mid,r*2,1.5,span,navy);
 for(const side of [-1,1]){
  const n=river?15:12;
  for(let i=0;i<n;i++){
   const z=front+(i+.5)*span/n;
   if(near){
    if((i+(side>0?1:0))%3!==1)passenger(inside,side*(r-.76),1.32,z-.37,i+1,true);
    inside.box(side*1.49,2.93,z,.044,1.57,span/n,0xf2cc90);
    inside.rod([side*(r-1.26),1.24,z],[side*(r-1.26),4.03,z],.029,steel);
    light.box(side*(r-.24),3.603,z,.064,.043,span/n-.2,0xffdb94);
    pane.box(side*r,2.951,z,.027,1.55,span/n,white);
    inside.box(side*(r-.76),2.04,z,.83,.94,.18,navy);
    inside.box(side*(r-.76),1.69,z-.36,.83,.19,.68,0x455b68)
   }
   box(side*r,2.951,z-span/n*.5,.123,1.52,river?.132:.081,river?sea:black)
  }
  for(const y of [2.229,3.704])box(side*r,y,mid,.13,.099,span,river?sea:black);
  box(side*r,2.929,end-.08,.14,1.56,.166,white);
  for(const dir of [-1,1]){
   const start=dir===1?end:front;
   const tip=dir*(L-.3);
   if(!river){
    // Sloping bulwark protects the passenger stairs on each open end.
    const x=side*r;
    const profile=[[x,1.15,start],[x,1.15,start+dir*2.7],[x,1.15,tip]];
    const upper=[[x,4.35,start],[x,3.39,start+dir*2.7],[x*.86,2.02,tip]];
    strip(profile,upper,white);
    if(near){
     rod(upper[0],upper[1],.086,sea);rod(upper[1],upper[2],.086,sea);
     for(let j=0;j<14;j++)box(x*.79,1.16+j*.236,dir*(15.4-j*.38),1.1,.14,.41,0x758186);
     rail([x*.643,1.16,dir*15.46],[x*.643,4.49,dir*10.08])
    }
   }else if(near)rail([side*(r+.18),1.18,start],[side*(dir>0?3.14:1.04),1.18,tip]);
  }
  if(near){
   rail([side*r,4.48,front],[side*r,4.48,end]);
   for(const z of [front+.53,end-.6]){
    box(side*r,2.89,z,.21,1.54,1.12,river?sea:white);
    const pt=t=>[side*(r+.16),3.12+.32*Math.sin(t),z+.32*Math.cos(t)];
    for(let i=0;i<16;i++)rod(pt(i*Math.PI/8),pt((i+1)*Math.PI/8),.085,i%4===0?white:0xfd591d)
   }
   for(let j=-1;j<2;j++)box(side*w*.997,.916,j*6,.125,.23,1.9,0x27323a)
  }
 }
 for(const s of [-1,1]){
  const z=s===1?end:front;
  box(0,2.79,z,r*2,3.27,.086,white);
  box(0,2.42,z+s*.068,4.37,2.55,.085,0x293f4c);
  if(!river)box(0,1.162,s*(L-.53),5.97,.124,1.05,gold);
  if(near){
   for(let i=-2;i<=2;i++)box(i*1.05,2.45,z+s*.145,.072,2.49,.083,steel);
   box(0,3.986,z+s*.125,2.87,.57,.119,black);
   rail([-r,4.51,z],[r,4.51,z])
  }
 }
 // Chamfered wheelhouse with outward-raked panoramic windscreens.
 const level=(y,r,d)=>[[-.67,-1],[.67,-1],[1,-.62],[1,.62],[.67,1],[-.67,1],[-1,.62],[-1,-.62],[-.67,-1]].map(([x,z])=>[x*r,y,b+z*d]);
 const a=level(4.5,3.15,2.66),c=level(6.32,2.83,2.34),d=level(6.57,2.89,2.4),e=level(7.88,3.35,2.84),f=level(7.98,3.61,3.04),h=level(8.35,3.36,2.87);
 strip(a,c,white);strip(c,d,sea);(near?pane:body).strip(d,e,navy);strip(e,f,white);strip(f,h,sea);strip(h,h.map(([,y,z])=>[0,y,z]),white);
 box(0,6.51,b,4.57,.14,4.02,0x52626d);
 if(near){
  for(let i=0;i<8;i++){
   const n=i%2?1:3;
   for(let j=0;j<n;j++){
    const pt=row=>row[i].map((p,k)=>p+(row[i+1][k]-p)*j/n);
    rod(pt(d),pt(e),.071,white)
   }
  }
  inside.box(0,7.36,b+.82,4.52,1.16,.11,0xdfb57b);
  for(const s of [-1,1]){
   inside.box(s*1.55,7.19,b,.116,1.24,2.27,0xd7b991);
   light.box(s*1.91,7.79,b,.052,.04,4.6,0xffe6b2);
   light.box(0,7.81,b+s*2.31,4.22,.04,.05,0xffe5b3);
   for(const z of [front+.28,end-.28]){
    light.box(s*2.42,4.21,z,.67,.085,.68,0xffe499);
    body.rod([s*2.68,4.42,z],[s*2.68,5.83,z],.041,steel);
    light.oval(s*2.68,5.82,z,.094,.1,.094,0xffefd0)
   }
   for(let j=0;j<4;j++){
    const z=front+1.67+j*(span-3.34)/3;
    light.box(s*(r+.099),4.28,z,.12,.099,.46,0xffe5aa);
    box(s*(r+.105),4.38,z,.18,.088,.52,navy)
   }
  }
  for(const z of [front+2.42,end-1.72]){
   for(let j=0;j<4;j++)box(0,4.96,z+.11*j,3.8,.07,.092,0xad7542);
   for(const x of [-1.56,0,1.56])box(x,4.69,z+.19,.088,.54,.35,steel)
  }
  for(const [x,z,k] of [[-1.26,front+2.49,0],[-.65,front+2.49,2],[1.22,end-1.68,1],[-1.28,end-1.68,3]])
   passenger(inside,x,4.55,z,k,true);
  passenger(inside,-2.61,4.53,front+4.4,1,false);
  passenger(inside,2.68,4.53,end-3.64,4,false);
  box(0,6.9,b-1.48,3.78,.74,.43,0x303a41);
  for(const s of [-1,1]){
   box(s*2.11,4.972,b+4.61,1.3,1.03,1.9,white);
   for(let i=0;i<5;i++)box(s*2.779,4.7+i*.133,b+4.61,.042,.06,1.49,0x778389);
   light.oval(s*3.351,8,b,.087,.11,.14,s<0?red:0x33e885);
   body.oval(s*1.9,8.64,b+.57,.35,.37,.35,white)
  }
  if(river){
   box(0,5.62,10.36,2.67,2.32,2.17,0xe1b661);
   box(0,6.8,10.36,2.71,.19,2.21,black);
   for(let i=0;i<4;i++)for(const s of [-1,1])
    rod([s*2.05,4.98,4+i*1.53],[s*3.26,4.98,4+i*1.53],.49,white)
  }
  rod([0,8,b],[0,11.02,b],.067,steel);
  for(const x of [-1,1])rod([x*.89,9.49,b],[x*.89,10.8,b],.024,steel);
  box(0,9.51,b,2.09,.075,.09,white);
  rod([1.62,8.28,b-1.28],[1.62,9.08,b-1.28],.115,white);
  box(1.62,9.1,b-1.28,1.7,.14,.19,white);
  // Swedish ensign.
  rod([0,4.45,end],[0,7.44,end],.033,steel);
  box(0,6.89,end+.8,.042,.97,1.58,0x156294);
  box(0,6.89,end+.8,.048,.173,1.58,gold);box(0,6.89,end+.59,.05,.97,.189,gold)
 }
 return finish()
}
const templates=new Map();
function sections(kind,near){
 const key=kind+near;
 if(!templates.has(key)){
  const parts=kind==='artic'?[busSection(true,false,near),busSection(true,true,near)]:
   [kind==='bus'?busSection(false,false,near):ferrySection(kind==='river',near)];
  templates.set(key,parts)
 }
 return templates.get(key).map(p=>p.clone())
}
export function fleetBody(kind){
 const root=new T.Group();
 for(const part of sections(kind,false)){
  const pivot=new T.Group();
  pivot.position.z=kind==='artic'?hinge:0;
  pivot.add(part);root.add(pivot)
 }
 return root
}
// One shared alpha map per surface, attached to the near models only.
// The wake runs from bow to stern along local +Z, even on reversed trips.
const surfaceMaps=new Map();
function surface(kind,width,depth,z){
 const bus=kind==='bus';
 if(!surfaceMaps.has(kind)){
  const canvas=document.createElement('canvas'),w=canvas.width=bus?64:256,h=canvas.height=bus?128:512;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=Math.abs((i+.5)/w-.5)*width,t=(j+.5)/h;
   let a;
   if(bus){
    a=(1-T.MathUtils.smoothstep(x,1.08,2.29))*(1-T.MathUtils.smoothstep(Math.abs(t-.5),.31,.5))
   }else{
    const d=t*depth-1,river=kind==='river',length=river?31.55:32.99;
    const edge=(river?4.07:4.35)*(river?Math.sqrt(T.MathUtils.smoothstep(d,-1,7)):.69+.31*T.MathUtils.smoothstep(d,0,4));
    const s=x-edge-.012*d-.17*Math.max(0,d-length);
    const foam=Math.exp(-((s/(.27+t*1.35))**2));
    const churn=T.MathUtils.smoothstep(d,length-1,length+2)*Math.exp(-x*x/16);
    a=Math.min(1,foam+churn)
     *T.MathUtils.smoothstep(d,-.5,1.3)*(1-T.MathUtils.smoothstep(t,.57,1))
   }
   img.data.set([255,255,255,Math.round(a*255)],(i+j*w)*4)
  }
  ctx.putImageData(img,0,0);surfaceMaps.set(kind,new T.CanvasTexture(canvas))
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({
  map:surfaceMaps.get(kind),color:bus?0x0d1520:0xc9f6ff,depthWrite:false,transparent:true,opacity:bus?.84:.61
 }));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(0,bus?-.052:-.058,z);
 if(!bus){
  // Advect turbulence with distance travelled. Pausing the ride freezes it.
  mesh.userData.travel={value:0};
  mesh.material.onBeforeCompile=s=>{
   s.uniforms.travel=mesh.userData.travel;s.uniforms.night=serviceNight;
   s.fragmentShader=`uniform float travel,night;
    float seed(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float foam(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(seed(b),seed(b+vec2(1.,0.)),f.x),mix(seed(b+vec2(0.,1.)),seed(b+1.),f.x),f.y);}
    `+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 st=vMapUv;
     vec2 p=vec2(st.x*20.,st.y*64.+travel);
     float wave=foam(p*1.1+vec2(0.,travel*-.3)),b=foam(p*3.4+wave);
     st.x+=(wave-.5)*.064+(b-.5)*.035;
     float f=foam(p*11.+b);
     diffuseColor.a*=texture2D(map,st).a*smoothstep(.12,.86,.27*wave+.33*b+.4*f)*1.39;
     diffuseColor.rgb*=mix(vec3(1.),vec3(.23,.36,.49),night);`)
  }
 }
 return mesh
}
function detailed(kind){
 let wake;
 const parts=sections(kind,true),sign=signboard(),bus=kind==='bus'||kind==='artic',front=parts[0];
 if(bus){
  const nose=kind==='bus'?-6:-10.4;
  if(kind==='bus')front.add(surface('bus',4.8,15.2,0));
  else{
   front.add(surface('bus',4.2,12,-5.42));
   parts[1].add(surface('bus',4.2,9.5,4.37))
  }
  sign.mount(front,0,2.78,nose+.124,Math.PI,2.1,.386,-.128);
  sign.mount(front,1.327,2.62,nose+3.99,Math.PI/2,1.52,.279,0)
 }else{
  const river=kind==='river',z=river?-11.42:-10;
  wake=surface(kind,20,64,31-(river?15.775:16.495));front.add(wake);
  sign.mount(front,0,3.963,z-.215,Math.PI,2.73,.51,0);
  sign.mount(front,0,3.963,(river?14.38:10)+.215,0,2.73,.51,0);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=170;
  const c=canvas.getContext('2d');c.font='bold 95px Arial';c.fillStyle='#182a41';c.textAlign='center';
  c.fillText(river?'ÄLV-SNABBEN':'ÄLVELI',384,105,740);
  c.fillStyle='#006da9';c.font='bold 45px Arial';c.fillText('Västtrafik',384,156);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,alphaTest:.29});
  for(const s of [-1,1]){
   const name=new T.Mesh(new T.PlaneGeometry(4.25,.95),mat);
   name.rotation.y=s*Math.PI/2;name.position.set(s*3.073,5.51,river?-7:0);front.add(name);
   const board=new T.Mesh(new T.PlaneGeometry(4.02,.92),mat);
   board.rotation.y=s<0?Math.PI:0;board.position.set(0,5.5,(river?-7:0)+s*2.576);front.add(board)
  }
 }
 return {parts,sign,kind,wake}
}
export function fleetDetails(){
 const pool=[];
 return (list,cam,target)=>{
  const distance=v=>v.obj.position.distanceToSquared(cam.position);
  const near=list.filter(v=>v.l.k!=='tram'&&v.obj.visible&&distance(v)<(v.l.k==='ferry'?380:135)**2)
   .sort((a,b)=>distance(a)-distance(b)).slice(0,innerWidth<641?5:10);
  for(const slot of pool)if(slot.car&&!near.includes(slot.car)){
   for(const part of slot.parts){part.parent.children[0].visible=true;part.removeFromParent()}
   slot.car=null
  }
  for(const v of near){
   let slot=pool.find(s=>s.car===v);
   if(!slot){
    const kind=modelFor(v.l);
    slot=pool.find(s=>!s.car&&s.kind===kind);
    if(!slot){slot=detailed(kind);pool.push(slot)}
    slot.car=v;
    slot.parts.forEach((g,i)=>{const parent=v.obj.children[i];parent.children[0].visible=false;parent.add(g)})
   }
   if(slot.wake)slot.wake.userData.travel.value=v.odometer||0;
   if(slot.wake)slot.wake.material.opacity=v.stop?0:.91*T.MathUtils.smoothstep(v.velocity,0,5);
   slot.sign.update(v.l.n,target(v),v.l.k==='bus'?'#0876aa':'#007873','#fff')
  }
 }
}
