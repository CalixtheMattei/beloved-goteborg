import * as T from './three.js';

// Architectural samples only. These are illustrative local materials, never
// evidence that an unreviewed address is the subject of a particular photo.
// x, y, width, height in the original Commons downloads, top-left origin.
const samples=[
 ['vas12',512,253,283,138],['vas12',512,396,277,125],['vas12',506,528,285,122],
 ['kap6',697,270,115,137],['kap5',478,267,126,97],['kap5',647,264,135,102],
 ['kap8',344,265,218,58],['kap8',458,309,104,58],
 ['guld5',720,291,174,98],['guld5',636,286,254,102],
 ['ost18',828,133,84,119],['ost18',907,121,85,113],
 ['ost20',677,204,62,86],['ost20',849,286,59,80],
 ['geoall88',299,458,214,238],['geoall88',517,682,208,253]
];

export function bayAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const ready={value:0},textureSlot={value:texture};
 let started=false;
 function update(d){
  if(started||d>540)return;
  started=true;
  const images=new Map();
  for(const [name] of samples)if(!images.has(name)){
   const image=new Image();image.src='facades/'+name+'.jpg';images.set(name,image)
  }
  Promise.allSettled([...images.values()].map(image=>image.decode())).then(()=>{
   samples.forEach(([name,x,y,w,h],i)=>{
    const image=images.get(name);if(!image.naturalWidth)return;
    const u=i%4*256,v=Math.floor(i/4)*256;
    ctx.drawImage(image,x,y,w,h,u,v,256,256)
   });
   texture.needsUpdate=true;ready.value=1;images.clear()
  })
 }
 function bind(shader){
  shader.uniforms.streetBays=textureSlot;shader.uniforms.baysLoaded=ready;
  shader.vertexShader='attribute vec2 bayInfo; varying vec2 bayData;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bayData=bayInfo;');
  shader.fragmentShader='uniform sampler2D streetBays; uniform float baysLoaded; varying vec2 bayData;\n'+shader.fragmentShader.replace('diffuseColor.rgb=base;',`
   float amount=baysLoaded*(1.-smoothstep(230.,460.,distance(wp,cameraPosition)))*step(.001,bayData.y)*step(1.,pos.y);
   vec2 repeatAt=vec2(block.x*bayData.y,pos.y);
   float tile=floor(bayData.x+.5);
   vec2 uvBay=(vec2(mod(tile,4.),3.-floor(tile/4.))+.024+.952*fract(repeatAt))*.25;
   vec4 photo=textureGrad(streetBays,uvBay,dFdx(repeatAt)*.238,dFdy(repeatAt)*.238);
   vec3 tint=mix(vec3(1.),vColor.rgb,.28);
   float course=1.-.21*(1.-smoothstep(.0,.038,fract(pos.y)));
   float opacity=amount*smoothstep(.88,1.,photo.a);
   base=mix(base,photo.rgb*tint*course*1.12,opacity);
   diffuseColor.rgb=base;
  `).replace('float lit=step(.65,rand)*win','float lit=(1.-opacity)*step(.65,rand)*win')
 }
 return {update,bind}
}
