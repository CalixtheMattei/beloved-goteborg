import * as T from './three.js';
export function initCabin(cam,scene){
 scene.add(cam);
 const root=new T.Group();cam.add(root);
 const layouts=new Map(),paint=new Map();
 function material(color){
  if(!paint.has(color))paint.set(color,new T.MeshBasicMaterial({color}));
  return paint.get(color)
 }
 const cube=new T.BoxGeometry();
 function bar(g,x,y,z,w,h,d,c,rotation=0){
  const b=new T.Mesh(cube,material(c));b.position.set(x,y,z);b.scale.set(w,h,d);b.rotation.z=rotation;g.add(b);return b
 }
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=186;
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const screen=new T.MeshBasicMaterial({map:tex});
 const black='#0d1926',slate='#344759',light='#9aacb7',steel='#637888',yellow='#ffc533';
 function build(type,seat){
  const g=new T.Group(),boat=type==='ferry';root.add(g);
  if(seat==='side'&&boat){
   for(const y of [-.85,-.68,-.52])bar(g,0,y,-1.7,6,.035,.035,light);
   for(const x of [-1.4,-.52,.52,1.4])bar(g,x,-.98,-1.7,.04,.96,.04,steel);
   bar(g,0,-.496,-1.7,6,.04,.055,'#b98959');return g
  }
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
    bar(g,-.805,0,-1.28,.031,2.33,.038,yellow);
    bar(g,-.813,0,-1.28,.013,2.33,.04,'#ffe792');
    bar(g,0,.822,-1.28,5,.029,.035,yellow);
    for(const x of [-.47,.36]){
     bar(g,x,.704,-1.29,.033,.24,.026,black);
     bar(g,x,.591,-1.29,.135,.027,.02,yellow)
    }
   }
   if(seat==='passenger'){
    for(const x of [-.8,.8]){
     bar(g,x,-.97,-1.3,.57,.67,.072,black);
     bar(g,x,-.957,-1.25,.515,.59,.056,'#255281');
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
 let previous='';
 return function show(type,seat,kmh,line,stop){
  root.visible=!!seat;if(!seat)return;
  const id=type+seat;
  if(!layouts.has(id))layouts.set(id,build(type,seat));
  for(const [k,g] of layouts)g.visible=k===id;
  root.scale.x=Math.min(1,cam.aspect*1.03);
  const state=[type,seat,kmh,line,stop].join('|');if(state===previous||seat!=='driver')return;
  previous=state;const c=canvas.getContext('2d');c.fillStyle='#061219';c.fillRect(0,0,768,186);
  c.fillStyle='#b9ffcf';c.font='bold 92px DM';c.fillText(kmh,18,119);c.font='bold 28px DM';c.fillText('km/h',137,116);
  c.fillStyle='#7192b1';c.fillRect(222,20,3,146);c.fillStyle='#f8c967';c.font='bold 35px DM';c.fillText('LINE '+line,250,65);
  c.font='bold 45px DM';c.fillStyle='#fff';c.fillText(stop||'Göteborg',250,129,494);
  c.fillStyle='#64cae9';c.fillRect(20,155,Math.min(177,kmh*3.1),5);tex.needsUpdate=true
 }
}
