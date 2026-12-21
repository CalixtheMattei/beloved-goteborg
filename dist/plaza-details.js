// Orthographic sections traced in the 960px Commons previews. The original
// aspect ratios and texture credits are in facades/catalog.js and credits.html.
import * as T from './three.js';
import {sizes} from './facades/catalog.js';
import {projection} from './facades.js';
const tau=2*Math.PI;
const textures=new Map();
export function relief(group,name,color=0x465147){
 const [w,h]=sizes[name],pos=[],uv=[],indices=[],tints=[];
 function grid(cols,rows,sample){
  const first=pos.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [x,y,z,u,v,t=1]=sample(i/cols,j/rows,i,j);
   pos.push(x,y,z);uv.push(u/960,1-v*w/(960*h));tints.push(t,t,t);
   const k=first+j*(cols+1)+i;
   if(i<cols&&j<rows)indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
  }
 }
 function panel(a,b,base,top,pixels){
  const map=projection(pixels);
  grid(10,6,(u,v)=>[a[0]+u*(b[0]-a[0]),top+(base-top)*v,a[1]+u*(b[1]-a[1]),...map(u,v)])
 }
 function finish(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({side:T.DoubleSide,color,vertexColors:true,shininess:27,specular:0x20201b});
  const mesh=new T.Mesh(geo,mat);mesh.name='relief/'+name;
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  // Retain a solid material until the local JPEG has decoded. Preserve the
  // lighting in the photographs while picking up ambient colour from the sky.
  mesh.onBeforeRender=()=>{
   if(!textures.has(name))textures.set(name,new T.TextureLoader().loadAsync('facades/'+name+'.jpg')
    .then(map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map}).catch(()=>null));
   mesh.onBeforeRender=()=>{};
   textures.get(name).then(map=>{
    if(!map)return;
    mat.color.setScalar(1.37);mat.map=map;mat.needsUpdate=true
   })
  }
  return mesh
 }
 return {grid,panel,finish}
}

// Each row defines height, left and right contour, depth centre and
// half-thickness. Wrap the image around the front of each elliptical slice.
// Rear surfaces inherit the patina but suppress the frontal detail.
function casting(photo,rows,point){
 photo.grid(36,rows.length-1,(u,v,i,j)=>{
  const [y,l,r,z,d]=rows[j],t=tau*u,s=Math.sin(t),a=Math.cos(t);
  const x=(l+r+(r-l)*s)*.5;
  return [...point(x,y,z-d*a),x,y,a>0?.68+.55*a:.48]
 })
}
export function seaGod(group){
 const photo=relief(group,'poseidon');
 const cast=rows=>casting(photo,rows,(x,y,z)=>[(465-x)/91,2.11+(799-y)/91,z/91]);
 // Neck, face and the bands of the cap.
 cast([[219,529,534,0,3],[225,519,547,-2,14],[234,508,558,-4,25],[244,502,565,-5,31],[254,495,565,-6,36],[266,495,561,-7,34],[279,485,554,-8,32],[289,483,544,-10,31],[302,488,531,-7,28],[317,482,526,2,24],[332,480,515,5,20]]);
 cast([[315,489,534,2,18],[321,470,545,2,25],[333,447,572,2,36],[349,430,581,0,43],[370,439,567,-1,48],[392,447,571,0,41],[421,455,566,0,37],[441,466,571,2,35],[457,464,573,0,41],[476,460,573,2,45],[500,463,564,2,42],[521,486,540,2,31],[531,505,517,2,9]]);
 cast([[463,469,499,-2,16],[484,459,504,-3,31],[512,447,500,-7,34],[545,429,490,-11,32],[585,415,462,-17,27],[607,409,450,-22,23],[625,403,440,-24,20],[654,395,436,-15,22],[681,395,437,-10,21],[726,398,424,-11,14],[763,402,420,-10,12],[783,392,433,-15,21],[795,365,442,-26,24],[801,367,427,-25,7]]);
 cast([[461,526,572,2,22],[486,515,577,4,34],[516,516,577,6,36],[557,516,569,4,29],[588,514,556,1,25],[606,511,549,-1,21],[629,510,544,1,19],[663,504,544,5,23],[690,500,538,7,21],[740,495,519,7,13],[770,491,514,6,12],[784,491,524,-4,21],[797,492,529,-14,24],[801,498,529,-13,6]]);
 // Raised arm and shell. Separate contours at the elbow preserve the bend.
 cast([[316,564,591,0,7],[320,545,619,0,16],[330,542,658,0,20],[344,542,663,1,21],[353,553,633,2,17],[361,564,603,2,9]]);
 cast([[243,692,700,-22,4],[259,688,698,-21,10],[283,681,695,-18,12],[315,660,690,-10,17],[325,612,688,-4,14],[339,603,682,0,15],[352,614,638,0,5]]);
 cast([[203,730,766,-26,19],[209,692,768,-24,31],[216,679,766,-24,39],[225,668,762,-25,45],[237,673,756,-24,44],[247,685,746,-23,34],[257,695,739,-22,20],[260,698,712,-20,4]]);
 // Folded arm, hand and fish.
 cast([[338,438,454,0,9],[349,424,460,0,20],[371,422,463,0,23],[404,412,448,-9,19],[425,411,437,-16,16],[442,403,421,-24,11]]);
 cast([[290,344,347,-68,2],[305,351,372,-65,11],[320,355,393,-63,19],[346,365,410,-58,23],[352,366,429,-56,24],[367,365,444,-57,30],[382,368,437,-56,30],[403,375,429,-51,28],[427,372,431,-50,28],[440,391,434,-49,19],[483,411,435,-44,14],[493,421,447,-42,12],[518,434,441,-38,3]]);
 cast([[785,385,521,0,44],[806,367,530,0,81],[825,389,528,5,73],[851,423,536,5,56],[881,382,551,6,81]]);
 // Eight bronze fish around the pool, sampled from the spout on the left.
 for(let k=0;k<8;k++){
  const t=(k+.5)*tau/8;
  photo.grid(20,18,(u,v)=>{
   const a=tau*u,r=.026+.16*Math.pow(Math.sin(v*Math.PI*.85),.87),d=5.81-.95*v;
   const side=r*Math.cos(a);
   return [d*Math.cos(t)+side*Math.sin(t),2.087+.465*v+.93*r*Math.sin(a),d*Math.sin(t)-side*Math.cos(t),
    217+55*v,811-27*v+Math.sin(a)*r*54,1.06]
  })
 }
 // Fluted basin. Each recess takes one of three different reliefs.
 for(let k=0;k<32;k++){
  const [l,r]=[[315,543],[547,704],[699,920],[111,308]][k%4];
  photo.grid(20,6,(u,v)=>{
   const a=tau*(u+k)/32,rad=7.24-.24*v-.061*Math.sin(Math.PI*u);
   return [rad*Math.cos(a),1.69-1.11*v,rad*Math.sin(a),l+(r-l)*u,868+v*238,1.08]
  })
 }
 // Use the exposed seventh arch as the sample for obstructed bays.
 for(let i=-3;i<=3;i++){
  const x=i*9.86-2;
  photo.panel([x+4.94,88.62],[x-4.94,88.62],11.4,31.43,[709,463,785,463,785,709,711,709])
 }
 for(const s of [-1,1]){
  const x=-2+s*37.34;
  photo.panel([x+2.86,88.61],[x-2.86,88.61],11.4,31.43,[187,463,233,463,233,701,187,701]);
  const c=s*14-2;
  photo.panel([c+9.9,67.47],[c-9.9,67.47],6.35,11.06,[577,732,677,732,677,795,577,795])
 }
 // Course of stone and a recessed public entrance below the arches.
 for(let i=-7;i<=7;i++){
  const x=i*4.25-2;
  photo.panel([x+2.13,67.26],[x-2.13,67.26],10.56,13.43,[625,735,672,735,672,763,625,763])
 }
 photo.panel([6,67.24],[-10,67.24],6.1,10.57,[536,741,626,741,626,793,536,793]);
 photo.finish()
}

// A rolled granite edge follows the clipped corners of the pool. The four
// side reliefs, water outlets and figures remain separate from the bowl.
export function continents(group,b,paths){
 const stone=0x938776,lip=0xb3a99b,brass=0x273b34;
 const ornaments=relief(group,'varldsdelarna',stone),bowl=relief(group,'brunnen',brass);
 const floor=relief(group,'jarntorg',0x9a9289);
 const shape=(r,y)=>Array.from({length:9},(_,i)=>{
  const t=(i+.5)*tau/8,d=r/Math.cos(Math.PI/8);
  return [Math.sin(t)*d,y,Math.cos(t)*d]
 });
 let prev;
 for(const [r,y] of [[5.47,0],[5.47,.18],[5.27,.24],[5.15,.28],[5.21,.38],[5.2,.51],[5.13,.6],[5,.642],[4.9,.61],[4.82,.53],[4.81,.26],[0,.26]]){
  const row=shape(r,y);
  if(prev)b.strip(prev,row,y<.3?0x635c54:lip);
  prev=row
 }
 for(let k=0;k<8;k++){
  const a=shape(5.47,.19);
  floor.grid(10,1,(u,v)=>{
   const [x,y,z]=a[k].map((n,i)=>n+(a[k+1][i]-n)*u);
   return [x*(1-.038*v),y+.06*v,z*(1-.038*v),370+u*331,504+v*22,.52]
  })
 }
 b.box(0,.72,0,5.63,.88,5.63,stone);
 b.box(0,1.08,0,5.91,.146,5.91,0x685d4d);
 b.box(0,1.44,0,5.69,.67,5.69,0x574839);
 b.box(0,1.79,0,5.88,.083,5.88,lip);
 const bowlRows=[[1.66,1.02,375],[1.84,.96,362],[1.98,1.06,349],[2.14,1.11,334],[2.4,.99,312],[2.81,1.11,284],[3,1.2,266],[3.32,1.35,235],[3.61,1.54,212],[3.69,1.83,198],[3.79,1.9,184],[3.9,1.83,172],[3.91,.015,170]];
 for(let k=0;k<16;k++){
  bowl.grid(12,bowlRows.length-1,(u,v,i,j)=>{
   const t=tau*(u+k)/16,[y,r,p]=bowlRows[j];
   return [r*Math.cos(t),y+.047*Math.sin(t*16)*v,r*Math.sin(t),504+u*61,p,1.35]
  });
  const a=tau*k/16;
  for(let i=0;i<5;i++){
   const t=a+i*.082;
   paths.push([[1.85*Math.cos(t),3.88,1.85*Math.sin(t)],[2.36*Math.cos(t),1.81,2.36*Math.sin(t)],.46,30])
  }
 }
 for(const [h,r] of [[1.94,1.09],[2.8,1.14],[3.01,1.23],[3.64,1.65]]){
  const ring=Array.from({length:65},(_,i)=>[r*Math.cos(tau*i/64),h,r*Math.sin(tau*i/64)]);
  b.strip(ring,ring.map(([x,y,z])=>[x,y+.042,z]),0x312c29)
 }
 // Ship finial above the cascades.
 b.oval(0,4.01,0,.47,.12,.43,brass);b.rod([0,4,0],[0,4.87,0],.028,brass);
 for(let i=-1;i<=1;i++){
  const x=i*.213;
  b.rod([x,4.08,0],[x,4.69-i*.09,0],.023,brass);
  for(let j=0;j<2;j++)b.oval(x,4.27+j*.235-i*.08,0,.113,.139,.066,0x37534a)
 }
 for(let k=0;k<4;k++){
  const a=k*tau/4,s=Math.sin(a),c=Math.cos(a);
  const local=(x,z)=>[x*c+z*s,z*c-x*s],at=(x,y,z)=>[x*c+z*s,y,z*c-x*s];
  for(let j=-3;j<=3;j++){
   const x=j*.63;
   ornaments.panel(local(x-.309,2.86),local(x+.309,2.86),1.14,1.76,[514,398,554,397,554,433,514,437])
  }
  ornaments.panel(local(-2.87,2.827),local(2.87,2.827),.45,1.075,[503,442,628,435,628,473,503,485]);
  for(const x of [-2.59,2.59])ornaments.panel(local(x-.39,2.987),local(x+.39,2.987),.94,1.91,[444,378,493,383,493,441,444,439]);
  for(const h of [.946,1.042,1.821])b.rod(at(-2.98,h,2.897),at(2.98,h,2.897),.063,0x5d5648);
  b.oval(...at(0,1.4,2.917),.227,.25,.232,0x30291f);
  for(let j=0;j<5;j++)b.rod(at(-.185,1.27+j*.066,3.073),at(.185,1.27+j*.066,3.073),.017,0x92755c);
  for(let i=-2;i<=2;i++){
   paths.push([at(.016*i,1.45,3.126),at(.073*i,.438,4.37),.68,42]);
   paths.push([at(.05*i,1.78,2.86),at(.105*i,.44,4.23),5.81+i*.26,100])
  }
  b.box(...at(2.58,1.43,2.58),.796,.979,.796,stone);
  // Four bronze figures, seated above the spouts.
  const pt=(x,y,z)=>at(2.58+x,y,2.58+z);
  b.oval(...pt(0,1.956,0),.35,.116,.34,brass);
  const figure=(x,y,z)=>pt((x+z)*.707,y,(z-x)*.707);
  const piece=rows=>casting(ornaments,rows,(x,y,z)=>figure((477-x)/91,1.966+(370-y)/91,z/95));
  piece([[246,481,490,0,4],[252,474,495,0,10],[263,474,495,-1,12],[274,478,490,0,9],[282,470,496,1,16],[296,470,502,2,18],[317,473,497,5,14],[339,466,501,5,20],[353,467,501,6,12]]);
  piece([[259,458,463,-22,4],[272,457,466,-20,7],[290,458,487,-17,9],[296,465,502,-15,6],[304,483,496,-5,4]]);
  piece([[297,464,472,-4,4],[315,463,475,-6,8],[327,469,482,-9,7],[333,469,477,-11,5]]);
  piece([[322,480,492,-7,4],[329,470,500,-11,11],[340,464,500,-16,16],[353,459,481,-18,11],[364,458,476,-20,10],[369,461,474,-20,6]]);
  piece([[338,494,500,0,4],[346,490,504,1,8],[363,493,504,1,7],[369,495,505,0,5]]);
  b.rod(figure(.17,2.62,-.17),figure(.07,2.52,-.08),.09,brass);
  b.oval(...figure(.17,2.72,-.16),.087,.232,.088,0x456655)

 }
 floor.finish();ornaments.finish();
 const wet=bowl.finish().material;
 wet.specular.setHex(0x9ea5a7);wet.shininess=14;
 wet.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   outgoingLight+=vec3(.023,.031,.034)*(.18+edge*2.+abs(normal.y)*.71);
   #include <opaque_fragment>`)
 }
}

export function theatre(group){
 const red=relief(group,'folkteatern',0x862d33);
 red.grid(40,12,(u,v)=>{
  const a=(u-.5)*2.59;
  return [6+3.68*Math.sin(a),16.33-13.77*v,51+3.68*Math.cos(a),228+275*u,252+817*v+67*(u-.5)**2*(1-v)]
 });
 for(let i=0;i<8;i++){
  const x=-25+6.6*i;
  red.panel([x,46.24],[x+6.6,46.24],6.34,15.28,[26,290,196,330,191,651,18,626])
 }
 red.finish()
}
