import * as T from './three.js';
export function initCabin(cam,scene){
 scene.add(cam);
 const root=new T.Group();cam.add(root);
 const layouts=new Map(),paint=new Map();
 function material(color){
  if(!paint.has(color))paint.set(color,new T.MeshPhongMaterial({color,specular:0x282728,shininess:27,emissive:new T.Color(color).multiplyScalar(.13)}));
  return paint.get(color)
 }
 const cube=new T.BoxGeometry();
 // A woven cover and a separate curved headrest give the seat a readable
 // silhouette when the passenger looks across the aisle.
 const cloth=new T.MeshLambertMaterial({color:0x245478,emissive:0x061117});
 cloth.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 f=vViewPosition.xy;
   float thread=sin(840.*f.y)*sin(660.*f.x);
   float band=step(.73,fract((f.x+.017*sin(f.y*51.))*27.));
   diffuseColor.rgb*=1.+.14*thread+.27*band;`)
 };
 const grip=new T.CylinderGeometry(.017,.017,1,12);
 const gripBend=new T.TubeGeometry(new T.CatmullRomCurve3([
  new T.Vector3(-.2,0,0),new T.Vector3(-.157,.081,0),new T.Vector3(.157,.081,0),new T.Vector3(.2,0,0)
 ]),24,.019,10,false);
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){
   float a=abs(p.x-.5);
   float band=1.-smoothstep(.006,.013,abs(p.y-.845+.22*a));
   float edge=smoothstep(.31,.53,a);
   gl_FragColor=vec4(.76,.88,1.,.026+edge*(.061+.12*band));
  }`
 });
 function bar(g,x,y,z,w,h,d,c,rotation=0){
  const b=new T.Mesh(cube,material(c));b.position.set(x,y,z);b.scale.set(w,h,d);b.rotation.z=rotation;g.add(b);return b
 }
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=186;
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const screen=new T.MeshBasicMaterial({map:tex});
 const next=document.createElement('canvas');next.width=1024;next.height=110;
 const info=new T.CanvasTexture(next);info.colorSpace=T.SRGBColorSpace;
 const stopDisplay=new T.MeshBasicMaterial({map:info});
 const black='#0d1926',slate='#344759',light='#9aacb7',steel='#637888',yellow='#ffc533';
 // Rounded grab rails, patterned seat shells and the passenger information
 // display are anchored in the tram camera, like the existing dashboard.
 function fittings(g,seat){
  function rail(points,r,c){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   g.add(new T.Mesh(new T.TubeGeometry(path,24,r,8,false),material(c)))
  }
  for(const s of [-1,1]){
   rail([[1.21*s,-1.12,-1.43],[1.14*s,.31,-1.43],[1.04*s,.88,-1.43],[.87*s,.95,-1.43],[.53*s,.95,-1.43]],.071,black);
   rail([[1.25*s,-1.15,-1.42],[1.19*s,.33,-1.42],[1.09*s,.88,-1.42],[.94*s,.99,-1.42],[.53*s,.99,-1.42]],.034,'#dcd7c8')
  }
  if(seat==='driver'){
   rail([[-.64,-.81,-1.405],[-.44,-.72,-1.405],[-.28,-.48,-1.405]],.012,black);
   rail([[-.52,-.72,-1.408],[-.1,-.59,-1.408],[.46,-.41,-1.408]],.014,'#17202b');
   for(const s of [-1,1]){
    bar(g,s*.86,-.774,-1.26,.66,.099,.19,'#26323b');
    for(let i=0;i<6;i++)bar(g,s*(.56+.085*i),-.744,-1.154,.061,.031,.011,i===3?'#ffc459':'#526170');
    bar(g,s*.97,.82,-1.41,.2,.04,.045,'#66767c')
   }
   return
  }
  bar(g,0,.873,-1.305,1.012,.161,.064,black);
  const led=new T.Mesh(new T.PlaneGeometry(.96,.105),stopDisplay);
  led.position.set(0,.873,-1.265);g.add(led);
  for(const s of [-1,1]){
   rail([[s*.92,-.94,-1.31],[s*.92,.66,-1.31],[s*.86,.8,-1.31],[s*.68,.82,-1.31]],.022,'#f3b12b');
   bar(g,s*.92,-.316,-1.275,.067,.135,.041,'#344762');
   bar(g,s*.92,-.303,-1.249,.048,.052,.025,'#e83e31');
   if(seat==='passenger'){
    const x=s*.8;
    rail([[x-.187,-.782,-1.156],[x-.16,-.657,-1.155],[x,-.644,-1.155],[x+.16,-.657,-1.155],[x+.187,-.782,-1.156]],.021,'#a2b3b7');

   }
  }
 }
 function build(type,seat){
  const g=new T.Group(),boat=type==='ferry';root.add(g);
  if(seat==='side'&&boat){
   for(const y of [-.85,-.68,-.52])bar(g,0,y,-1.7,6,.035,.035,light);
   for(const x of [-1.4,-.52,.52,1.4])bar(g,x,-.98,-1.7,.04,.96,.04,steel);
   bar(g,0,-.496,-1.7,6,.04,.055,'#b98959');return g
  }
  if(type==='tram')fittings(g,seat);
  for(const side of [-1,1]){
   bar(g,side*1.04,0,-1.44,.076,2.4,.125,black,side*.1);
   bar(g,side*1.093,0,-1.44,.039,2.4,.13,steel,side*.1)
  }
  bar(g,0,1.02,-1.43,6,.15,.13,slate);
  bar(g,0,.94,-1.43,6,.025,.13,black);
  if(seat==='side'||seat==='passenger'){
   bar(g,0,-1.1,-1.48,6,.44,.17,slate);
   bar(g,0,-.89,-1.45,6,.07,.19,black);
   bar(g,0,-.844,-1.45,6,.035,.16,light);
   if(!boat){
    const pane=new T.Mesh(new T.PlaneGeometry(2.19,1.84),glass);
    pane.position.z=-1.52;g.add(pane);
    if(type!=='tram'){
     const tube=new T.Mesh(grip,material(yellow));tube.scale.y=2.15;tube.position.set(-.805,0,-1.28);g.add(tube);
     bar(g,-.806,-.266,-1.28,.069,.159,.059,slate);
     bar(g,-.806,-.237,-1.239,.048,.052,.025,'#e83e31')
    }
    bar(g,0,.822,-1.28,5,.029,.035,yellow);
    for(const x of [-.47,.36]){
     bar(g,x,.704,-1.29,.033,.24,.026,black);
     bar(g,x,.591,-1.29,.135,.027,.02,yellow)
    }
   }
   if(seat==='passenger'){
    for(const x of [-.8,.8]){
     bar(g,x,-.97,-1.3,.57,.67,.072,black);
     const pillow=bar(g,x,-.957,-1.25,.515,.59,.056,'#255281');
     pillow.material=cloth;
     bar(g,x,-.665,-1.255,.538,.036,.071,steel);
     if(type==='bus'){
      const handle=new T.Mesh(gripBend,material(steel));handle.position.set(x,-.647,-1.235);g.add(handle)
     }
     bar(g,x,-.695,-1.21,.39,.027,.035,light)
    }
   }
   return g
  }
  bar(g,0,-1.065,-1.42,6,.54,.24,black);
  bar(g,0,-.826,-1.4,6,.088,.29,steel);
  bar(g,0,-.786,-1.4,6,.023,.31,slate);
  bar(g,0,-.817,-1.24,.864,.369,.09,black);
  bar(g,0,-.64,-1.24,.864,.026,.097,slate);
  const panel=new T.Mesh(new T.PlaneGeometry(.76,.184),screen);panel.position.set(0,-.765,-1.186);g.add(panel);
  for(let i=0;i<5;i++){
   bar(g,.51+i*.087,-.829,-1.205,.07,.055,.05,[yellow,steel,steel,'#58c99f','#e0665e'][i]);
   bar(g,-.52-i*.08,-.846,-1.205,.052,.025,.045,i===1?'#70c6fe':light)
  }
  return g
 }
 let previous='',previousStop='';
 return function show(type,seat,kmh,line,stop,atStop){
  root.visible=!!seat;if(!seat)return;
  const id=type+seat;
  if(!layouts.has(id))layouts.set(id,build(type,seat));
  for(const [k,g] of layouts)g.visible=k===id;
  root.scale.x=Math.min(1,cam.aspect*1.03);
  if(type==='tram'&&seat!=='driver'&&previousStop!==line+'|'+stop+'|'+atStop){
   previousStop=line+'|'+stop+'|'+atStop;
   const ctx=next.getContext('2d');ctx.fillStyle='#061820';ctx.fillRect(0,0,1024,110);
   ctx.fillStyle='#ffcb59';ctx.font='bold 76px DM';ctx.fillText(line,20,82,135);
   ctx.fillStyle='#bccdd3';ctx.font='bold 35px DM';ctx.fillText(atStop?'NU':'NÄSTA',188,69);
   ctx.fillStyle='#f5fbff';ctx.font='bold 60px DM';ctx.fillText(stop||'Göteborg',350,76,659);info.needsUpdate=true
  }
  const state=[type,seat,kmh,line,stop].join('|');if(state===previous||seat!=='driver')return;
  previous=state;const c=canvas.getContext('2d');c.fillStyle='#061219';c.fillRect(0,0,768,186);
  c.fillStyle='#b9ffcf';c.font='bold 92px DM';c.fillText(kmh,18,119);c.font='bold 28px DM';c.fillText('km/h',137,116);
  c.fillStyle='#7192b1';c.fillRect(222,20,3,146);c.fillStyle='#f8c967';c.font='bold 35px DM';c.fillText('LINE '+line,250,65);
  c.font='bold 45px DM';c.fillStyle='#fff';c.fillText(stop||'Göteborg',250,129,494);
  c.fillStyle='#64cae9';c.fillRect(20,155,Math.min(177,kmh*3.1),5);tex.needsUpdate=true
 }
}
