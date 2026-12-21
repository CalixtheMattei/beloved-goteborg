import * as T from './three.js';

// Mirror the active view in the water plane, including off-centre ride cameras.
// Use an oblique near plane so submerged hulls and terrain cannot occlude the bank.
const surface=.49;
const up=new T.Vector3(),forward=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
export function mirrorView(camera,mirror){
 mirror.position.copy(camera.position);mirror.position.y=2*surface-camera.position.y;
 forward.set(0,0,-1).applyQuaternion(camera.quaternion);forward.y*=-1;
 up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1;
 mirror.up.copy(up);mirror.lookAt(forward.add(mirror.position));mirror.updateMatrixWorld();
 mirror.projectionMatrix.copy(camera.projectionMatrix);
 plane.setComponents(0,1,0,-surface-.015).applyMatrix4(mirror.matrixWorldInverse);
 clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
 const m=mirror.projectionMatrix.elements;
 q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
 const dot=clip.dot(q);
 if(dot<=.00001)return false;
 clip.multiplyScalar(2/dot);
 m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
 return true
}

export function riverView(water,scene,renderer,clock,night){
 const mirror=new T.PerspectiveCamera(),project={value:new T.Matrix4()},active={value:0},picture={value:null};
 const material=water.material;
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{clock,night,project,picture,activeMirror:active});
  s.vertexShader='varying vec3 w;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw=position;');
  s.fragmentShader=`varying vec3 w;
   uniform float clock,night,activeMirror;
   uniform mat4 project;
   uniform sampler2D picture;
   float randomCell(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float ripple(vec2 p){
    vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(randomCell(b),randomCell(b+vec2(1,0)),f.x),mix(randomCell(b+vec2(0,1)),randomCell(b+1.),f.x),f.y)-.5;
   }
   `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 v=cameraPosition-w;float dist=length(v);v=normalize(v);
    vec2 p=w.xz;
    float broad=ripple(.11*p+clock*vec2(.073,-.09));
    vec2 wind=mat2(.91,.42,-.42,.91)*p;
    vec2 t=wind*vec2(.88,3.8)+vec2(.28,-1.05)*clock+2.7*broad;
    float detail=1.-smoothstep(.15,2.4,length(fwidth(t)));
    float a=ripple(t)+.61*ripple(t*1.94+vec2(-.8,2.4)*clock);
    float b=ripple(wind.yx*vec2(.58,2.17)-clock*vec2(-.33,.79)+a*.6);
    float crest=ripple(t*vec2(3.2,3.8)+clock*3.)*detail;
    vec2 slope=vec2(b+.28*a,a+.37*b)+crest*.72;
    float fresnel=pow(1.-clamp(v.y,0.,1.),3.);
    vec3 sea=mix(vec3(.012,.065,.09),vec3(.002,.009,.023),night);
    vec3 sky=mix(vec3(.35,.52,.65),vec3(.023,.055,.119),night);
    vec3 shade=mix(sea,sky,.05+.39*fresnel)*(1.+.45*broad+.37*a+.25*b+.27*crest);
    if(activeMirror>.5){
     vec4 coord=project*vec4(w,1.);
     vec2 uv=coord.xy/coord.w*.5+.5;
     vec2 bend=slope*vec2(.012,.045)*mix(1.,.52,smoothstep(12.,160.,dist));
     vec2 sampleUv=clamp(uv+bend,vec2(.002),vec2(.998));
     vec3 reflection=texture2D(picture,sampleUv).rgb;
     vec3 blur=texture2D(picture,clamp(sampleUv+vec2(.002,.018*crest+.003),.002,.998)).rgb;
     reflection=mix(reflection,blur,.27);
     float strength=clamp(.19+.58*fresnel+.13*a,.08,.92);
     shade=mix(shade,reflection,strength);
     shade+=night*max(reflection-.044,vec3(0.))*(.62+.42*crest);
    }
    vec3 normalSea=normalize(vec3(slope.x*.22,1.,slope.y*.24));
    float spec=pow(max(0.,dot(reflect(-v,normalSea),normalize(vec3(-.58,.61,.368)))),130.);
    shade+=mix(vec3(1.,.91,.73),vec3(.055,.105,.15),night)*spec*detail;
    diffuseColor.rgb=max(shade,vec3(.001));
   `)
 };
 let target;
 return camera=>{
  active.value=0;
  const {x,y,z}=camera.position;
  if(y<=surface+.08||y>115||x< -3240||x>850||z< -1480||z>550||!mirrorView(camera,mirror))return;
  const edge=innerWidth<641?384:768;
  if(!target)target=new T.WebGLRenderTarget(edge,edge,{minFilter:T.LinearFilter,generateMipmaps:false});
  if(target.width!==edge)target.setSize(edge,edge);
  const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.needsUpdate;
  const cabin=camera.visible;
  water.visible=false;camera.visible=false;
  try{
   renderer.shadowMap.needsUpdate=false;
   renderer.setRenderTarget(target);renderer.render(scene,mirror);
   picture.value=target.texture;project.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);active.value=1
  }finally{
   renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=shadows;
   camera.visible=cabin;water.visible=true
  }
 }
}
