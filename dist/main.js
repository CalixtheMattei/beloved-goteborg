import {initCabin} from './cabin.js';
let cabin,seatType='';
import {initActivities} from './activities.js';
import {openOverview} from './overview.js';
import * as T from './three.js';
import {world,V,vehicle,groundAt} from './world.js';
import {street} from './street.js';
import {art,icon} from './art.js';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],click=(id,fn)=>$(id).onclick=fn;
all('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),rad=Math.PI/180;
const palette={1:'#f5f7fb',2:'#f3cc34',3:'#2266c9',4:'#328149',5:'#c52b47',6:'#ed8326',7:'#865bbd',8:'#7c5039',9:'#2babb4','10H':'#b2dc65',10:'#a1d953',11:'#1372f1',12:'#7654bf',13:'#eb718a',286:'#087d9a'};
const nameOf={tram:'Tram',bus:'Bus',ferry:'Ferry'};
const layers={tram:true,bus:true,ferry:true,places:true,route:true};
let rideStreet;let dt=0,sim=14*3600+30*60,paused=false,night=false,speed=1,selected,mode='map',renderer,cam,scene,light,route,lines,vehicles=[],labels=[],yaw=-.51,pitch=.76,zoom=970,focus=new V(-177,0,-94),heading=0,rideDistance=95;
const el=$('city'),pinbox=$('pins');
function position(l,d){
 const a=l.p,b=l.dist;let lo=0,hi=b.length-1;
 while(lo+1<hi){const j=(lo+hi)>>1;if(b[j]<d)lo=j;else hi=j}
 const t=clamp((d-b[lo])/(b[hi]-b[lo]||1),0,1);
 let x=a[lo][0]+t*(a[hi][0]-a[lo][0]),z=a[lo][1]+t*(a[hi][1]-a[lo][1]);
 return new V(x,l.k==='ferry'?.58:groundAt(x,z)+.16,z)
}
function color(l){return palette[l.n]||'#1b496a'}
function ink(l){return ['1','2','10','10H'].includes(l.n)?'#172943':'white'}
function target(v){return v.report?.destination||v.l.d[v.dir===1?0:1]}
function next(v){if(v.report&&!v.matched)return;return (v.dir===1?v.l.s:[...v.l.s].reverse()).find(s=>(s[0]-v.d)*v.dir>.8)}
function buildVehicles(){
 for(const k of ['bus','tram','ferry'])bodies[k]=vehicle(k);
 const starts={11:3010,1:3480,3:3170,4:2630,5:3030,6:715,7:3580,8:4150,9:4880,2:3990,10:2830,12:3900,13:2340,286:348,60:2020,25:1500,17:1540,18:3130};
 for(let l of lines){
  l.dist=[0];for(let j=1;j<l.p.length;j++){const [x,z]=l.p[j],[a,b]=l.p[j-1];l.dist.push(l.dist[j-1]+Math.hypot(x-a,z-b))}
  l.len=l.dist.at(-1);l.s=l.s.map(([d,n])=>[Math.min(d,l.len),n]);l.s.at(-1)[0]=l.len;
  const count=l.n==='10H'?1:l.k==='ferry'?2:Math.min(7,Math.max(3,Math.ceil(l.len/3250)));
  for(let j=0;j<count;j++){
   let d=l.n==='10H'?3580:((starts[l.n]??l.len*.32)+l.len*j/count)%l.len,dir=j===1?-1:1;
   let obj=bodies[l.k].clone(),pin=document.createElement('button');scene.add(obj);
   pin.className='pin';pin.style.background=color(l);pin.style.color=ink(l);pin.innerHTML=icon(l.k)+l.n;
   pinbox.append(pin);
   let v={id:l.k+l.n+"-"+j,odometer:0,l,obj,pin,d,dir,stop:0,velocity:l.k==='ferry'?4.5:6.4+j*.65,j};vehicles.push(v);
   pin.onclick=()=>choose(v,true);move(v,0);
  }
 }
}
function move(v,t){
 if(v.report){moveReport(v,t);return}
 const before=v.d;const {l,obj}=v;v.stop=Math.max(0,v.stop-t);
 if(v.stop===0&&t>0){
  const n=next(v),dist=v.d+v.velocity*t*v.dir;
  if(n&&(dist-n[0])*v.dir>=0){v.d=n[0];v.stop=8;v.station=n[1]}else v.d=dist;
  if(v.d>=l.len-.01||v.d<=0){v.d=clamp(v.d,0,l.len);v.dir*=-1;v.stop=6;v.station=l.s.find(s=>Math.abs(s[0]-v.d)<3)?.[1]||null}
 }
 v.odometer+=Math.abs(before-v.d);
 const a=position(l,v.d-10*v.dir),b=position(l,v.d+10*v.dir);
 obj.position.copy(position(l,v.d));obj.rotation.order='YXZ';obj.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
 obj.rotation.x=Math.atan2(b.y-a.y,Math.max(3,Math.hypot(a.x-b.x,a.z-b.z)));
 obj.visible=layers[l.k]&&!(mode==='driver'&&v===selected);
 obj.scale.setScalar(mode==='map'?clamp(zoom/490,1,1.9):1);
 if(l.k==='tram'&&obj.visible){
  const inv=obj.quaternion.clone().invert();
  for(let j=0;j<3;j++){
   const off=[0,-10,10][j]*obj.scale.x,at=v.d-v.dir*off;
   const body=obj.children[j],loc=position(l,at),a=position(l,at-v.dir*4.85),b=position(l,at+v.dir*4.85);
   body.position.copy(loc).sub(obj.position).applyQuaternion(inv).divideScalar(obj.scale.x);
   if(at<1||at>l.len-1){body.position.set(0,0,off/obj.scale.x);body.quaternion.identity();continue}
   body.rotation.order='YXZ';body.rotation.set(Math.atan2(b.y-a.y,Math.max(3,Math.hypot(a.x-b.x,a.z-b.z))),Math.atan2(a.x-b.x,a.z-b.z),0);
   body.quaternion.premultiply(inv)
  }
 }
}
function ribbon(l,w,y,c){
 const points=[],indices=[];
 const path=[];
 for(let i=1;i<l.p.length;i++){
  const [x,z]=l.p[i-1],[a,b]=l.p[i],steps=Math.ceil(Math.hypot(x-a,z-b)/3);
  for(let f=0;f<steps;f++)path.push([x+(a-x)*f/steps,z+(b-z)*f/steps])
 }
 path.push(l.p.at(-1));
 for(let i=0;i<path.length;i++){
  const [x,z]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(let dir of [-1,1]){
   const X=x+Math.sin(ang)*dir*w,Z=z-Math.cos(ang)*dir*w;
   points.push(X,Math.max(.7,groundAt(x,z),groundAt(X,Z))+y+.43,Z)
  }
  const k=i*2;if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);route.add(new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:T.DoubleSide})))
}
function highlight(l){
 if(rideStreet){scene.remove(rideStreet);rideStreet.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});rideStreet=null}
 if(route){scene.remove(route);route.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 route=new T.Group();scene.add(route);
 if(!l||l.unmapped)return;
 if(l.k!=='ferry'){rideStreet=street(l,position);scene.add(rideStreet)}
 ribbon(l,5.1,.19,'#ffffff');ribbon(l,3.55,.29,'#1376ff');
 for(let [d] of l.s)for(let [r,c] of [[10,'#1569ce'],[6.3,'white']]){
  const disc=new T.Mesh(new T.CircleGeometry(r,28),new T.MeshBasicMaterial({color:c}));disc.rotation.x=-Math.PI/2;disc.position.copy(position(l,d));disc.position.y+=r===10?1.12:1.26;route.add(disc)
 }
}
function choose(v,center=false){
 if(selected)selected.pin.classList.remove('sel');resetCamera();reminder=null;historyPoints=[];
 mode='map';document.body.classList.remove('riding');$('ride').innerHTML=icon('camera')+'Ride along';$('view').hidden=true;selected=v;$('card').hidden=!v;highlight(v?.l);if(v){$('watch').hidden=true;$('speedGraph').hidden=false}
 if(!v)return;
 layers[v.l.k]=true;syncLayers();v.pin.classList.add('sel');
 $('badge').textContent=v.l.n;$('badge').style.background=color(v.l);$('badge').style.color=ink(v.l);
 $('kind').textContent=v.l.n==='10H'?'Historic tram · towards':nameOf[v.l.k]+' towards';$('illustration').innerHTML=art(v.l.k,escapeHTML(v.l.n==='10H'?'10':v.l.n));
 if(center){focus.copy(v.obj.position);zoom=v.l.k==='ferry'?1310:clamp(zoom,485,960)}
 updateCard()
}
function updateCard(){
 if(!selected)return;
 const v=selected,n=next(v),at=v.stop>0&&v.station;
 $('destination').textContent=target(v);$('stopTitle').textContent=at?'At stop':n?'Next stop':'Position';
 $('nextStop').textContent=at||n?.[1]||(v.report?'Operator estimate':'Terminus');
}
function ride(m){
 if(!selected)return;resetCamera();if(m==='driver')seatType='driver';
 document.body.classList.toggle('riding',m!=='map');mode=m;$('view').hidden=m==='map';$('follow').classList.toggle('active',m==='follow');$('driver').classList.toggle('active',m==='driver');
 $('ride').innerHTML=icon('camera')+(m==='map'?'Ride along':'Exit ride');heading=selected.obj.rotation.y;
 focus.copy(selected.obj.position);
}
function home(){resetCamera();mode='map';if(selected)ride('map');yaw=-.51;pitch=.76;zoom=innerWidth<600?1240:innerWidth<950?1120:1050;focus.set(-177,0,-94)}
function initLabels(){
 const places=[['Brunnsparken',-11,-38],['Stenpiren',-568,41],['Centralstationen',296,-220],['Göta älv',-660,-424,1],['Kungsportsplatsen',63,295],['Lilla Bommen',-84,-403],['Domkyrkan',-224,231],['Järntorget',-1090,562],['Haga',-775,842],['Lindholmen',-1490,-231],['Ullevi',1010,95],['Korsvägen',1120,1390],['Nordstan',59,-232],['Vasaplatsen',-13,910],['Göteborgsoperan',-282,-422]];
 for(let [name,x,z,r] of places){let div=document.createElement('div');div.className='place'+(r?' river':'');div.textContent=name;pinbox.append(div);labels.push({div,p:new V(x,groundAt(x,z)+12,z),name,r})}
}
function camera(){
 cabin(selected?.l.k,mode==='driver'?seatType:'',Math.round((selected?.stop?0:selected?.velocity||0)*3.6),selected?.l.n,$('nextStop').textContent);
 if(free()){freeCamera();return}const map=mode==='map',seat=mode==='driver';
 let center=map?focus.clone():selected.obj.position.clone(),d=zoom,a=yaw,p=pitch;
 if(map)center.y=groundAt(center.x,center.z);
 if(!map){
  const target=selected.obj.rotation.y;heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(1-Math.exp(-dt*5));
  a=heading+look+(seat?seatOffset:.32);d=seat?0:rideDistance;p=seat?-.015:clamp(.59+tilt,.05,1.43);
  center.y+=seat?(selected.l.k==='ferry'?7:3.8):2;
  if(seat){center.x-=Math.sin(a)*4;center.z-=Math.cos(a)*4}
 }
 cam.position.set(center.x+d*Math.cos(p)*Math.sin(a),center.y+d*Math.sin(p),center.z+d*Math.cos(p)*Math.cos(a));
 if(seat)cam.lookAt(center.x-Math.sin(a),center.y+Math.tan(tilt)-.025,center.z-Math.cos(a));else cam.lookAt(center);
 cam.near=map?Math.max(.5,d/230):.32;cam.fov=seat?76:map?40:56;cam.setViewOffset(innerWidth,innerHeight,0,innerWidth<641&&selected&&!seat?innerHeight*.09:0,innerWidth,innerHeight);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 scene.fog.near=map?d*.92:150;scene.fog.far=map?d*2.8:1220;
 $('compass').lastElementChild.style.transform='rotate('+a+'rad)';
 route.visible=layers.route&&map;if(rideStreet)rideStreet.visible=!map||zoom<400
}
const allowed=(x,z)=>Math.abs(x+200)<9150&&Math.abs(z+500)<10200;
function pins(){
 const w=innerWidth,h=innerHeight,used=[];
 if(mode==='map')for(const el of [document.querySelector('header'),$('top'),$('card'),$('tools'),$('playback'),$('quick'),$('watch')]){
  if(el.hidden)continue;const b=el.getBoundingClientRect();used.push([b.x+b.width/2,b.y+b.height/2,b.width-6,b.height-6])
 }
 function place(e,pt,id,width,height,dy,ok){
  if(!ok){e.hidden=true;return}
  const v=pt.clone().project(cam),x=Math.round((v.x+1)*w/2),y=Math.round((1-v.y)*h/2)-dy;
  if(v.z>1||v.z< -1||x<width*.44||x>w-width*.44||y<height*.5||y>h-height*.5||used.some(([a,b,c,d])=>Math.abs(a-x)<(width+c)/2+7&&Math.abs(b-y)<(height+d)/2+6)){e.hidden=true;return}
  used.push([x,y,width,height]);if(e.classList.contains('sel'))used.push([x,y+34,18,18]);e.hidden=false;e.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'+(id==='river'?' rotate(-24deg)':'')
 }
 const list=vehicles.filter(v=>v!==selected).sort((a,b)=>a.j-b.j||Number(a.l.k==='bus')-Number(b.l.k==='bus'));
 if(selected)list.unshift(selected);
 for(let v of list){
  const desc=nameOf[v.l.k]+' '+v.l.n+' · '+target(v);if(v.pin.title!==desc){v.pin.title=desc;v.pin.ariaLabel=desc}
  place(v.pin,v.obj.position,'v',v.l.n.length*9+36,33,v===selected?34:24,mode==='map'&&v.obj.visible)
 }
 for(let l of labels)place(l.div,l.p,l.r?'river':'',l.name.length*7+5,19,4,mode==='map'&&layers.places&&(!l.r||zoom>550))
}
function dialog(title,html){
 $('dialog').querySelector('h2').textContent=title;$('content').innerHTML=html;$('dialog').showModal();$('dialog').scrollTop=0
}
function browse(k='tram'){
 let list=lines.filter(l=>l.k===k);
 dialog('Explore lines','<div class="tabs">'+['tram','bus','ferry'].map(t=>'<button class="'+(t===k?'active':'')+'" data-kind="'+t+'">'+({tram:'Trams',bus:'Buses',ferry:'Ferry'})[t]+'</button>').join('')+'</div>'+list.map(l=>'<button class="row"><span class="num" style="background:'+color(l)+';color:'+ink(l)+'">'+l.n+'</span><span>'+(l.n==='10H'?'Historic · ':'')+l.d[1]+' – '+l.d[0]+'<small>'+l.s.length+' stops</small></span></button>').join(''));
 all('.tabs button').forEach(e=>e.onclick=()=>browse(e.dataset.kind));all('.row').forEach((e,i)=>e.onclick=()=>{$('dialog').close();pickLine(list[i])})
}
function syncLayers(){all('#switches input').forEach(e=>e.checked=layers[e.name])}
function controls(){
 $('browse').ariaLabel='Browse lines';click('browse',()=>browse());click('close',()=>choose(null));click('stops',showStops);
 click('about',()=>dialog('Göteborg in Motion',`<p>Explore 13 tram lines, 18 bus lines and three ferry routes. Historic 10H reconstructs the former line 10 through Gropegårdsgatan using modern track geometry. Choose a line or tap a vehicle, then select <b>Ride along</b>.</p><p><b>Simulation is the default.</b> Vehicles reverse at the ends of the selected route patterns. When connected, Västtrafik positions are operator estimates. The clock starts at 14:30 and lighting is manual. For travel, check <a target="_blank" href="https://www.vasttrafik.se/">Västtrafik</a>.</p><p>Drag to pan. Right-drag or use two fingers to rotate and tilt. Scroll or pinch to zoom. Space pauses the city. Escape leaves a ride.</p><small>Tram and bus routes from Västtrafik via Trafiklab GTFS Regional, October 2026 snapshot from <a target="_blank" href="https://agcghub.github.io/goteborg-bus-map/">Göteborg Public Transport</a>. One representative alignment per line, used in both directions. <a target="_blank" href="https://github.com/jussisaurio/hsl-3d">Helsinki transit in 3D</a> inspired the rides and side trips. <br><br><b>Göteborgs Stad · CC0</b><br><a href="https://catalog.goteborg.se/store/6/resource/2689" target="_blank">2025 orthophotos</a>, <a href="https://opengeodata.goteborg.se/files/hojdmodell/2022/hojdmodell_2022_en.pdf" target="_blank">2022 laser-derived terrain</a> sampled on an 8 m grid downtown, with outer terrain interpolated from city survey points on a 50 m grid and <a href="https://catalog.goteborg.se/store/6/resource/6500" target="_blank">Baskarta</a> roof contours, tree and lamp positions. 10,108 central and 20,882 outer building sections reconstructed from city data and 833 from OpenStreetMap. Roof slopes, façades, lighting, bridge decks and vegetation shapes are illustrative. Pedestrians and cars follow selected mapped paths in a simulation. This independent model uses open surveys and does not include the city's Unreal Engine project.<br><br>Additional building and ferry geometry from <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a> via OpenFreeMap and OpenMapTiles. <a href="city.json" download>Download the derived map data</a> under ODbL. Rendered with <a target="_blank" href="three-LICENSE.txt">Three.js</a>. <a href="dm-LICENSE.txt" target="_blank">DM Sans</a>.</small>`));
 $('dialog').querySelector('button').onclick=()=>$('dialog').close();$('dialog').onclick=e=>{if(e.target===$('dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
 click('ride',()=>ride(mode==='map'?'follow':'map'));for(let k of ['follow','driver','exit'])click(k,()=>ride(k==='exit'?'map':k));
 click('night',()=>{night=!night;savePref('night',night);light(night);document.body.classList.toggle('night',night);$('night').innerHTML=icon(night?'moon':'sun');$('night').title=$('night').ariaLabel='Switch to '+(night?'day':'night');scene.background.set(night?0x182a4e:0xd9e8ef);scene.fog.color.copy(scene.background)});
 click('pause',()=>{paused=!paused;$('pause').innerHTML=icon(paused?'play':'pause');$('pause').ariaLabel=paused?'Resume simulation':'Pause simulation'});
 all('.speed').forEach(e=>e.onclick=()=>{speed=parseInt(e.textContent);if(paused)$('pause').click();all('.speed').forEach(b=>b.classList.toggle('active',b===e))});
 click('home',home);click('compass',()=>{if(mode==='map')yaw=0;else{look=tilt=0}});
 function zoomBy(f){tour=0;if(free()){alt=clamp(alt*f,2,900);return}if(mode==='driver')ride('follow');if(mode==='map')zoom=clamp(zoom*f,85,1980);else rideDistance=clamp(rideDistance*f,38,280)}
 click('plus',()=>zoomBy(.74));click('minus',()=>zoomBy(1.35));
 click('layers',()=>{$('layerbox').hidden=!$('layerbox').hidden});
 $('switches').innerHTML=Object.keys(layers).map((k,i)=>'<label class="switch">'+['Trams','Buses','Ferry','Place names','Selected route'][i]+'<input type="checkbox" name="'+k+'" checked></label>').join('');
 $('switches').onchange=e=>{const k=e.target.name;layers[k]=e.target.checked;if(!layers[k]&&selected?.l.k===k)choose(null)};
 window.addEventListener('pointerdown',e=>{if(!e.target.closest('#layerbox,#layers'))$('layerbox').hidden=true});
 window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();$('pause').click()}if(e.key==='Escape'){if(document.body.classList.contains('folded')){fold();return}if(free()){leaveFree();return}if(!$('watch').hidden){$('watch').hidden=true;return}if(!$('layerbox').hidden)$('layerbox').hidden=true;else if(mode!=='map')ride('map');else choose(null)}});
 const pointers=new Map();
 el.oncontextmenu=e=>e.preventDefault();el.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(clamp(e.deltaY*.0015,-.4,.4)))};
 el.onpointerdown=e=>{tour=0;el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>pointers.delete(e.pointerId);
 el.onpointermove=e=>{
 const prev=pointers.get(e.pointerId);if(!prev)return;
 let dx=e.clientX-prev[0],dy=e.clientY-prev[1];const other=[...pointers.values()].find(p=>p!==prev);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(mode!=='map'){look-=dx*.006;tilt=clamp(tilt+(mode==='follow'?1:-1)*dy*.004,-1.23,1.23);return}
 if(other){let x=prev[0]-other[0],y=prev[1]-other[1];zoomBy(Math.hypot(x,y)/Math.max(1,Math.hypot(x+dx,y+dy)));yaw+=Math.atan2(y+dy,x+dx)-Math.atan2(y,x);pitch=clamp(pitch+dy*.002,.32,1.53)}
 else if(e.buttons===2||e.shiftKey||e.ctrlKey){yaw-=dx*.006;pitch=clamp(pitch+dy*.006,.32,1.53)}
 else{let m=zoom*.73/innerHeight;dy/=Math.sin(pitch);const x=focus.x-m*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),z=focus.z-m*(-dx*Math.sin(yaw)+dy*Math.cos(yaw));if(allowed(x,z))focus.set(x,0,z)}
 };
}
function resize(){renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
const bodies={},keys=new Set(),normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let trips,simVehicles,places=[],historyPoints=[],lastGraph=0,reminder=null,look=0,tilt=0,alt=2,seatOffset=0,stick=[0,0],tour=0,watched,toastHandle,live=false,lastFeed,feedBusy=false,feedTimer,audioCtx,sound=false,hum,volume;
const free=()=>mode==='walk'||mode==='fly',center=()=>mode==='map'||free()?focus:selected.obj.position;
function savePref(k,v){try{localStorage.setItem('gbg:'+k,JSON.stringify(v))}catch{}}
function pref(k,d){try{return JSON.parse(localStorage.getItem('gbg:'+k))??d}catch{return d}}
const favorites=new Set(pref('saved',[]));
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').hidden=true,3600)}
function resetCamera(){
 seatType='';$('passenger').classList.remove('active');
 look=tilt=seatOffset=0;tour=0;stick=[0,0];$('wander').hidden=$('stick').hidden=true;$('seat').textContent=selected?.l.k==='ferry'?'Deck':'Side';
 $('driver').textContent=selected?.l.k==='ferry'?'Captain':'Driver';$('seat').classList.remove('active')
}
function go(x,z,d=510){if(free())leaveFree();if(mode!=='map')ride('map');tour=0;focus.set(x,0,z);zoom=d}
function boardAt(l,i=0,direction=1,m='follow'){
 if(live){useSimulation();toast('Boarded in simulation')}
 const v=vehicles.find(a=>a.l===l);if(!v)return;
 v.dir=i===l.s.length-1?-1:i===0?1:direction;
 v.d=l.s[i][0];v.station=l.s[i][1];v.stop=5;v.odometer=0;move(v,0);
 choose(v,true);ride(m);if(paused)$('pause').click();$('watch').hidden=true;
 if(l.n==='10H')toast('Historic line 10 · '+v.station+' to '+target(v))
}
function pickLine(l){
 const v=vehicles.find(a=>a.l===l);
 if(!v&&live){dialog('No current estimate','<p>There is no matching vehicle for this route in the latest Västtrafik response.</p><button class="cta" id="previewLine">Ride in simulation</button>');click('previewLine',()=>{$('dialog').close();boardAt(l)});return}
 if(v)choose(v,true)
}
function boardById(id){let v=vehicles.find(a=>a.id===id);if(!v)return;choose(v,true);ride('follow');$('watch').hidden=true}
function surprise(){let pool=vehicles.filter(v=>v!==selected&&v.obj.visible&&!v.stop&&Math.hypot(v.obj.position.x,v.obj.position.z)<5500);if(!pool.length)pool=vehicles;if(pool.length)boardById(pool[Math.floor(Math.random()*pool.length)].id)}
function overview(){openOverview({lines,selected,vehicles,focus:go,board:boardAt,position})}
async function share(query){
 const url=new URL(location.href);url.search=new URLSearchParams(query);url.hash='';
 try{await navigator.clipboard.writeText(url.href);toast('Link copied')}catch{prompt('Copy this link',url.href)}
}
function shareRide(){
 if(!selected)return;
 if(selected.report){share({line:selected.l.n,source:'operator'});return}
 const v=selected;share({line:v.l.n,metres:Math.round(v.d),dir:v.dir,ride:mode,view:seatType})
}
function indexStops(){
 for(const l of lines)for(const [i,[d,name]] of l.s.entries()){
  const {x,z}=position(l,d);let stop=places.find(s=>s.name===name&&Math.hypot(s.x-x,s.z-z)<105);
  if(!stop){stop={name,x,z,refs:[],id:places.length};places.push(stop)}
  stop.refs.push({l,i})
 }
}
const away=(p,c=center())=>Math.hypot(p.x-c.x,p.z-c.z),metres=d=>d>999?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
function searchStops(){
 dialog('Find a stop','<input id="query" type="search" placeholder="Stop or line, e.g. Gropegårdsgatan" autocomplete="off"><div id="results"></div>');
 const input=$('query');
 function draw(){
  const q=normal(input.value),list=places.filter(p=>!q||normal(p.name).includes(q)||p.refs.some(r=>normal(r.l.n)===q)).sort((a,b)=>(!q?Number(favorites.has(b.id))-Number(favorites.has(a.id)):0)||away(a)-away(b)).slice(0,40);
  $('results').innerHTML=(!q?'<button class="row special" id="lucky">Surprise ride</button><small>Saved stops and stops near the map centre</small>':'')+list.map(p=>'<button class="row result"><span>'+(favorites.has(p.id)?'★ ':'')+p.name+'<small>'+metres(away(p))+' · '+p.refs.map(r=>r.l.n).join(' · ')+'</small></span></button>').join('')+(!list.length?'<p>No matching stops</p>':'');
  if(!q)click('lucky',()=>{$('dialog').close();surprise()});
  all('.result').forEach((el,i)=>el.onclick=()=>{$('dialog').close();watchStop(list[i])})
 }
 input.oninput=draw;draw();input.focus()
}
function watchStop(p){
 watched=p;choose(null);go(p.x,p.z,460);$('watch').hidden=false;
 $('watch').innerHTML='<button id="unwatch" class="close" aria-label="Close stop">'+icon('x')+'</button><button id="recenter">'+p.name+'</button><small>'+p.refs.map(r=>r.l.n).join(' · ')+'</small><div id="sightings"></div><div class="tabs"><button id="star"></button><button id="stopLink">Copy link</button></div>';
 click('recenter',()=>go(p.x,p.z,460));click('unwatch',()=>$('watch').hidden=true);
 const star=()=>$('star').textContent=favorites.has(p.id)?'★ Saved':'☆ Save stop';star();
 click('star',()=>{if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);savePref('saved',[...favorites]);star()});
 click('stopLink',()=>share({stop:p.name,id:p.id}));sightings()
}
function sightings(){
 if($('watch').hidden)return;
 const list=vehicles.filter(v=>watched.refs.some(r=>r.l===v.l)&&away(v.obj.position,watched)<1000).sort((a,b)=>away(a.obj.position,watched)-away(b.obj.position,watched)).slice(0,3);
 $('sightings').innerHTML=list.map(v=>'<button class="row"><span>'+escapeHTML(v.l.n+' · '+target(v))+'<small>'+metres(away(v.obj.position,watched))+(next(v)?.[1]===watched.name?' · Next stop':' · Nearby')+'</small></span></button>').join('')||'<p>No matching vehicles within 1 km</p>';
 all('#sightings .row').forEach((e,i)=>e.onclick=()=>boardById(list[i].id))
}
function showStops(){
 const v=selected,l=v.l;
 if(l.unmapped){dialog('Route unavailable','<p>This reported trip has no matching local route. Its position is shown without a stop prediction.</p>');return}
 const seq=l.s.map(([d,name],i)=>({d,name,i}));if(v.dir===-1)seq.reverse();
 const n=next(v),idx=Math.max(0,seq.findIndex(s=>s.name===n?.[1]));
 dialog((l.n==='10H'?'Historic tram 10':nameOf[l.k]+' '+l.n)+' · '+l.s.length+' stops',
 (l.n==='10H'?'<p>From Guldheden through Gropegårdsgatan to Väderilsgatan. Reconstructed from the former stop sequence and current tracks.</p><div class="tabs"><button id="origin" class="active">Start in Guldheden</button><button id="grope">Gropegårdsgatan</button></div>':'')+
 '<div class="tabs"><button id="reverse">'+(live?'Route map':'Reverse direction')+'</button><button id="fullMap">2D map</button></div><small>'+(v.report?'Approximate stops for the matched line':'Select a stop to ride from there, see transfers or set a reminder.')+'</small>'+
 seq.map(({name,d},i)=>'<button class="step '+(i===idx?'current':'')+'">'+name+'<small>'+(i>=idx?metres(Math.abs(d-v.d)):'')+'</small></button>').join(''));
 if(l.n==='10H'){click('origin',()=>{$('dialog').close();boardAt(l,0)});click('grope',()=>{$('dialog').close();boardAt(l,15)})}
 all('.step').forEach((e,i)=>e.onclick=()=>stopActions(v,seq[i],i>=idx));click('fullMap',()=>{$('dialog').close();overview()});
 click('reverse',()=>{if(live){$('fullMap').click();return}v.dir*=-1;v.stop=0;reminder=null;move(v,0);updateCard();showStops()})
}
function stopActions(v,s,ahead){
 const p=places.find(p=>p.refs.some(r=>r.l===v.l&&s.i===r.i)),others=p.refs.filter(r=>r.l!==v.l);
 dialog(s.name,'<div class="choices">'+(!live?'<button id="hop">Ride from here</button>':'')+(ahead&&(!live||v.matched)?'<button id="remind">Set reminder</button>':'')+'<button id="locate">Watch stop</button><button id="backList">All stops</button></div>'+
 (others.length?'<p>Connections at this stop</p>':'')+others.map(({l,i})=>'<button class="row connect"><span class="num" style="background:'+color(l)+';color:'+ink(l)+'">'+l.n+'</span>'+l.d[i===l.s.length-1?1:0]+'</button>').join(''));
 const close=()=>$('dialog').close();
 if($('hop'))click('hop',()=>{close();boardAt(v.l,s.i,v.dir)});
 if($('remind'))click('remind',()=>{close();enableAudio();reminder={...s,dir:v.dir,alerted:false};toast('Reminder set for '+s.name)});
 click('locate',()=>{close();watchStop(p)});click('backList',showStops);
 all('.connect').forEach((e,i)=>e.onclick=()=>{close();const r=others[i];if(live)pickLine(r.l);else boardAt(r.l,r.i)})
}
function enableAudio(){
 if(audioCtx){audioCtx.resume();return}
 if(!window.AudioContext)return;
 audioCtx=new AudioContext();hum=audioCtx.createOscillator();volume=audioCtx.createGain();volume.gain.value=0;hum.connect(volume).connect(audioCtx.destination);hum.start()
}
function chime(){if(!audioCtx||!sound)return;for(let i=0;i<2;i++){let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime+i*.19;osc.frequency.value=i?880:659;osc.connect(gain).connect(audioCtx.destination);gain.gain.setValueAtTime(.1,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.55);osc.start(t);osc.stop(t+.6)}}
function toggleSound(){enableAudio();sound=!sound;toast(sound?'Sound on':'Sound off')}
function leaveFree(){resetCamera();mode='map';zoom=510}
function wander(which,x=center().x,z=center().z){
 choose(null);$('watch').hidden=true;focus.set(x,0,z);mode=which;alt=mode==='fly'?115:2;look=yaw;tilt=mode==='fly'?-.55:0;
 $('wander').hidden=$('stick').hidden=false;toast('Drag to look · Move with the pad or WASD · E to board')
}
function closestRide(){
 const v=vehicles.filter(v=>v.obj.visible&&away(v.obj.position)<65&&(v.stop||v.report)).sort((a,b)=>away(a.obj.position)-away(b.obj.position))[0];
 if(v)boardById(v.id);else toast('Move within 65 m of a stopped vehicle')
}
function freeCamera(){
 cam.position.set(focus.x,groundAt(focus.x,focus.z)+alt,focus.z);cam.lookAt(focus.x-Math.sin(look),cam.position.y+Math.tan(tilt),focus.z-Math.cos(look));
 cam.clearViewOffset();cam.fov=74;cam.near=.23;cam.updateProjectionMatrix();cam.updateMatrixWorld();scene.fog.near=200;scene.fog.far=1850;route.visible=false;
 $('compass').lastElementChild.style.transform='rotate('+look+'rad)'
}
function motionKeys(dt){
 const key=k=>Number(keys.has(k)),dx=key('d')-key('a')+stick[0],dz=key('s')-key('w')+stick[1],s=dt*(keys.has('shift')?3:1)*(mode==='fly'?58:5);
 if(mode==='fly')alt=clamp(alt+(key('q')-key('z'))*s,3,900);
 const x=focus.x+s*(Math.cos(look)*dx+Math.sin(look)*dz),z=focus.z+s*(Math.cos(look)*dz-Math.sin(look)*dx);if(allowed(x,z))focus.set(x,0,z)
}
function flyover(){home();tour=performance.now();toast('70-second city tour · Home to finish')}
function touring(t){
 const u=(t-tour)/70000;if(u>=1){home();return}
 const points=[[-177,-94],[-1310,-274],[-1020,575],[32,910],[900,1370],[990,31],[220,-311],[-177,-94]],f=u*(points.length-1),i=Math.floor(f),p=points[i],q=points[i+1],a=.5-.5*Math.cos((f-i)*Math.PI);
 focus.set(p[0]+(q[0]-p[0])*a,0,p[1]+(q[1]-p[1])*a);yaw=-.51+u*2*Math.PI;zoom=1010-440*Math.sin(u*Math.PI);pitch=.67
}
function postcard(){
 renderer.render(scene,cam);const c=document.createElement('canvas');c.width=el.width;c.height=el.height;
 const g=c.getContext('2d');g.drawImage(el,0,0);const size=Math.max(16,Math.round(c.width/49));g.fillStyle='#101a2be8';g.fillRect(0,c.height-size*3.1,c.width,size*3.1);g.font='bold '+size+'px DM';g.fillStyle='#fff';g.fillText('Göteborg'+(selected?'   /   '+selected.l.n+'   '+target(selected):''),size,c.height-size*1.65,c.width-2*size);g.font=size*.58+'px DM';g.fillStyle='#c0d8f8';g.fillText((live?'Västtrafik estimate':'Simulation')+'   ·   Göteborgs Stad   ·   © OpenStreetMap contributors',size,c.height-size*.65,c.width-2*size);
 const link=document.createElement('a');link.download='Goteborg.jpg';link.href=c.toDataURL('image/jpeg',.92);link.click()
}
function fold(){document.body.classList.toggle('folded');$('unfold').hidden=!document.body.classList.contains('folded')}
function optionsMenu(){
 const opts=[...(selected&&mode!=='map'?[['Get off','Walk beside this vehicle',()=>{const v=selected,p=v.obj.position;wander('walk',p.x+4*Math.cos(v.obj.rotation.y),p.z-4*Math.sin(v.obj.rotation.y))}]]:[]),['Ride the old 10','Guldheden via Gropegårdsgatan',()=>boardAt(lines.find(l=>l.n==='10H'))],['Surprise ride','R',surprise],['Walk','WASD · Shift to run',()=>wander('walk')],['Fly','Q up · Z down',()=>wander('fly')],['City tour','70 seconds',flyover],['Postcard','Save a picture · P',postcard],['Sound '+(sound?'on':'off'),'Engine and reminders',toggleSound],['Hide controls','H',fold],['Vehicle data',live?'Västtrafik estimates':'Simulation',feedDialog]];
 dialog('Explore Göteborg','<div class="choices">'+opts.map(([title,desc])=>'<button><span>'+title+'<small>'+desc+'</small></span></button>').join('')+'</div>');
 all('.choices button').forEach((e,i)=>e.onclick=()=>{$('dialog').close();opts[i][2]()})
}
function projectReport(row){
 const lat=row.latitude,lon=row.longitude,dl=(lon-12)*rad,phi=lat*rad;
 return {x:1967.35+dl*Math.cos(phi)*6378137/Math.sqrt(1-.00669438*Math.sin(phi)**2),z:6398538.89-(6367449.146*phi-16038.509*Math.sin(2*phi)+16.833*Math.sin(4*phi)-.022*Math.sin(6*phi)+3195500*Math.sin(phi)*Math.cos(phi)*dl*dl)}
}
function projectLine(l,x,z){
 let closest=Infinity,d=0;
 for(let j=1;j<l.p.length;j++){
  const [a,b]=l.p[j-1],dx=l.p[j][0]-a,dz=l.p[j][1]-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1),r=Math.hypot(x-a-dx*t,z-b-dz*t);
  if(r<closest){closest=r;d=l.dist[j-1]+t*(l.dist[j]-l.dist[j-1])}
 }
 return {closest,d}
}
function moveReport(v,t){
 const {obj,x,z,l}=v;
 obj.position.set(x,l.k==='ferry'?.58:groundAt(x,z)+.16,z);
 obj.visible=layers[l.k]&&!(mode==='driver'&&v===selected);
 obj.scale.setScalar(mode==='map'?clamp(zoom/490,1,1.9):1)
}
function removeCars(list){for(const v of list){scene.remove(v.obj);v.pin.remove()}}
function feedUI(){
 $('source').textContent=live?'VT estimates':'Simulation';$('playback').hidden=live;
 $('feed').title=live?'Västtrafik · operator estimates':'Vehicle data · simulation'
}
function useSimulation(msg){
 clearInterval(feedTimer);if(!live)return;choose(null);removeCars(vehicles);live=false;vehicles=simVehicles;for(const v of vehicles){scene.add(v.obj);pinbox.append(v.pin)}feedUI();if(msg)toast(msg)
}
function applyReports(data){
 const rows=data.positions.filter(r=>bodies[r.type]&&typeof r.line==='string'&&Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&allowedProjected(r));
 if(!rows.length)throw Error('No matching vehicles in the map area.');
 if(!live){choose(null);removeCars(simVehicles);vehicles=[];live=true;feedUI()}
 const old=new Map(vehicles.map(v=>[v.id,v])),fleet=[];
 for(const row of rows){
  const {x,z}=projectReport(row);
  let v=old.get(row.id);old.delete(row.id);
  if(!v){
   const l=lines.find(l=>l.n===row.line&&l.k===row.type&&l.n!=='10H')||{n:row.line,k:row.type,d:[row.destination||'Unknown',row.destination||'Unknown'],s:[],p:[],unmapped:true};
   const obj=bodies[l.k].clone(),pin=document.createElement('button');scene.add(obj);pinbox.append(pin);
   pin.className='pin';pin.style.background=color(l);pin.style.color=ink(l);pin.innerHTML=icon(l.k)+escapeHTML(l.n);
   v={id:row.id,l,obj,pin,dir:normal(row.destination).includes(normal(l.d[1]))?-1:1,velocity:0,odometer:0,j:0,stop:0,x,z};
   pin.onclick=()=>choose(v,true)
  }
  const elapsed=(data.asOf-(v.at||data.asOf))/1000,distance=Math.hypot(x-v.x,z-v.z);
  if(elapsed>0){v.velocity=distance/elapsed<42?distance/elapsed:0;v.odometer+=elapsed*v.velocity}
  if(distance>3)v.obj.rotation.y=Math.atan2(v.x-x,v.z-z);
  const {d,closest}=projectLine(v.l,x,z);
  if(v.d!=null&&Math.abs(v.d-d)>12&&closest<80)v.dir=d>v.d?1:-1;
  if(closest<80){const a=position(v.l,d-v.dir*8),b=position(v.l,d+v.dir*8);v.obj.rotation.y=Math.atan2(a.x-b.x,a.z-b.z)}
  Object.assign(v,{report:row,x,z,d,matched:closest<80,at:data.asOf});moveReport(v,0);fleet.push(v)
 }
 if(selected&&old.has(selected.id))choose(null);removeCars(old.values());vehicles=fleet;lastFeed=data;
 function allowedProjected(r){const {x,z}=projectReport(r);return x>-10200&&x<9800&&z>-11500&&z<10500}
}
async function connect(){
 if(feedBusy)return;feedBusy=true;
 try{
  if(location.protocol==='file:')throw Error('Open the companion server to use Västtrafik.');
  const res=await fetch('/api/positions',{cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('This edition has no linked API server. Simulation is active.');
  const data=await res.json();
  if(!data.configured){location.href='/setup';return}
  if(!res.ok||!Array.isArray(data.positions)||!Number.isFinite(data.asOf)||Math.abs(Date.now()-data.asOf)>60000)throw Error('The provider has no fresh estimates.');
  const first=!live;applyReports(data);if(first){toast('Västtrafik estimates · '+vehicles.length+' vehicles');clearInterval(feedTimer);feedTimer=setInterval(connect,20000)}
 }catch(e){if(!live)toast(e.message);else if(Date.now()-lastFeed.asOf>60000)useSimulation('Estimates expired · Simulation restored')}
 finally{feedBusy=false}
}
function feedDialog(){
 const status=live?vehicles.length+' estimates fetched at '+new Date(lastFeed.asOf).toLocaleTimeString()+'. '+(lastFeed.unavailableModes.length?'Unavailable modes include '+lastFeed.unavailableModes.join(', ')+'. ':'')+(lastFeed.truncatedModes.length?'Results capped for '+lastFeed.truncatedModes.join(', ')+'.':''):'The positions, speeds and clock are simulated. You can switch to Västtrafik estimates when the local server is configured.';
 dialog('Vehicle data','<p>'+status+'</p><p>Västtrafik estimates locations between reported stops. These positions can differ from on-board GPS. The companion server needs a registered <a href="https://developer.vasttrafik.se/apis/13/v4" target="_blank" rel="noopener">Planera Resa v4</a> application.</p><button class="cta" id="linkFeed">'+(live?'Return to simulation':'Use Västtrafik estimates')+'</button>');
 click('linkFeed',()=>{$('dialog').close();if(live)useSimulation();else connect()})
}
function describe(v){return v&&{id:v.id,line:v.l.n,type:v.l.k,destination:target(v),x:v.obj.position.x,z:v.obj.position.z,speed:v.stop?0:v.velocity,stop:v.stop?v.station:next(v)?.[1]||'',distance:v.odometer,source:v.report?'live':'simulation'}}
function advance(t,dt){
 if(tour){if(paused)tour+=dt*1000;else touring(t)}if(free()&&!document.querySelector('dialog[open]'))motionKeys(dt);
 trips.update(dt);
 if(live&&Date.now()-lastFeed.asOf>60000)useSimulation('Estimates expired · Simulation restored');
 const v=selected,velocity=v&&!v.stop?v.velocity:0;
 if(volume){volume.gain.setTargetAtTime(sound&&v&&mode!=='map'&&(live||!paused)?.028:0,audioCtx.currentTime,.12);hum.frequency.setTargetAtTime(58+velocity*8,audioCtx.currentTime,.16)}
 if(t-lastGraph<500)return;lastGraph=t;sightings();
 $('alarm').hidden=!reminder||!v;
 if(!v)return;
 if(reminder){
  const dist=Math.abs(reminder.d-v.d);
  if(!reminder.alerted&&dist<180){chime();reminder.alerted=true;toast('Approaching '+reminder.name)}
  $('alarm').textContent=reminder.name+' · '+(dist<25?'Here':metres(dist))+'  ×';
  if(dist>180&&(reminder.dir!==v.dir||reminder.alerted))reminder=null
 }
 if(!paused||live)historyPoints.push(velocity);if(historyPoints.length>80)historyPoints.shift();
 $('velocity').textContent=Math.round(velocity*3.6)+' km/h';
 const c=$('speedGraph').getContext('2d');c.clearRect(0,0,216,42);c.beginPath();c.strokeStyle='#7fbaff';c.lineWidth=3;
 historyPoints.forEach((v,i)=>c.lineTo(216-(historyPoints.length-1-i)*2.7,40-2.1*Math.min(18,v)));c.stroke()
}
function initializeTrips(data){
 simVehicles=vehicles;indexStops();feedUI();trips=initActivities({getGeography:()=>data,getVehicles:()=>vehicles.map(describe),getSelected:()=>describe(selected),select:id=>choose(vehicles.find(v=>v.id===id),true),ride:boardById,focus:go,getCenter:center,getStops:()=>places,getTime:()=>document.querySelector('time').textContent,getMode:()=>mode,setPaused:p=>{if(p!==paused&&!live)$('pause').click()},toast,walk:(x,z)=>wander('walk',x,z)});
 if(pref('night',false))$('night').click();
 click('trips',()=>trips.open());click('search',searchStops);click('plan',overview);click('more',optionsMenu);click('share',shareRide);click('feed',feedDialog);click('unfold',fold);click('alarm',()=>{reminder=null;$('alarm').hidden=true});
 click('board',closestRide);click('return',leaveFree);
 click('passenger',()=>{ride('driver');seatType='passenger';$('driver').classList.remove('active');$('passenger').classList.add('active')});
 click('seat',()=>{ride('driver');seatType='side';seatOffset=1.57;$('driver').classList.remove('active');$('seat').classList.add('active')});
 $('nextStop').onclick=showStops;$('nextStop').style.cursor='pointer';
 const joystick=$('stick');
 joystick.onpointerdown=e=>{joystick.setPointerCapture(e.pointerId);joystick.onpointermove(e)};
 joystick.onpointermove=e=>{if(!joystick.hasPointerCapture(e.pointerId))return;const r=joystick.getBoundingClientRect();stick=[clamp((e.clientX-r.left-44)/30,-1,1),clamp((e.clientY-r.top-44)/30,-1,1)];joystick.firstChild.style.transform='translate('+stick[0]*25+'px,'+stick[1]*25+'px)'};
 joystick.onlostpointercapture=()=>{stick=[0,0];joystick.firstChild.style.transform=''};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
  const k=e.key.toLowerCase();keys.add(k);if(e.repeat)return;
  const cmd={g:()=>trips.open(),t:()=>trips.open('ticket'),p:postcard,h:fold,r:surprise,'/':searchStops,m:overview,e:()=>{if(free())closestRide();else if(selected&&mode!=='map'){const p=selected.obj.position;wander('walk',p.x+4,p.z)}}};
  if(cmd[k]){e.preventDefault();cmd[k]()}
 });
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 const q=new URLSearchParams(location.search),l=lines.find(l=>l.n===q.get('line')),p=places.find(p=>p.name===q.get('stop')&&(!q.has('id')||String(p.id)===q.get('id')));
 if(l){
  const i=l.s.findIndex(s=>normal(s[1])===normal(q.get('from')));
  if(i>=0||q.get('from')==='Guldheden')boardAt(l,Math.max(i,0),1,q.get('ride')==='driver'?'driver':'follow');
  else{const v=vehicles.find(v=>v.l===l);if(q.has('metres'))v.d=clamp(Number(q.get('metres'))||0,0,l.len);v.dir=q.get('dir')==='-1'?-1:1;move(v,0);choose(v,true);if(['driver','follow'].includes(q.get('ride')))ride(q.get('ride'))}
 }else if(p)watchStop(p);
 if(q.has('flyover')){if(['night','day'].includes(q.get('flyover'))&&night!==(q.get('flyover')==='night'))$('night').click();flyover()}
 if(q.get('source')==='operator')connect();
 else if(q.get('source')!=='simulation'&&!q.has('line')&&!q.has('activity')&&!q.has('flyover')&&location.protocol!=='file:'){
  fetch('/api/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(cfg=>{if(cfg?.configured&&mode==='map'&&!live)connect()}).catch(()=>{})
 }
 if(q.get('view')==='passenger'&&selected)$('passenger').click();
 if(q.get('view')==='side'&&selected)$('seat').click();
 if(q.get('activity')==='quiz')trips.open('quiz')
}

async function start(){
 const [data,dem]=await Promise.all([fetch('city.json').then(r=>r.json()),fetch('terrain.bin').then(r=>r.arrayBuffer()).then(buf=>new Int16Array(buf))]);lines=data.lines;
 $('status').textContent='Loading municipal imagery…';
 renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});scene=new T.Scene();scene.background=new T.Color(0xd9e8ef);scene.fog=new T.Fog(0xd9e8ef,950,2400);cam=new T.PerspectiveCamera(40,1,.35,7300);
 cabin=initCabin(cam,scene);resize();window.addEventListener('resize',resize);
 light=await world(data,scene,renderer,dem);buildVehicles();initLabels();controls();choose(vehicles.find(v=>v.l.n==='10H'));home();initializeTrips(data);
 let last=performance.now(),upd=0;
 function animate(t){
  dt=clamp((t-last)/1000,0,.2);last=t;
  const delta=paused?0:dt*speed;sim=(sim+delta)%86400;
  for(const v of vehicles)move(v,v.report?dt:delta);advance(t,dt);
  if(t>upd){upd=t+200;document.querySelector('time').textContent=live?new Date().toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm',hour:'2-digit',minute:'2-digit'}):new Date(sim*1000).toISOString().slice(11,16);updateCard()}
  camera();pins();const track=mode==='map'||free()?focus:selected.obj.position;light.update(track.x,track.z,mode==='map'?zoom:200,dt,delta);renderer.render(scene,cam);requestAnimationFrame(animate)
 }
 animate(last);$('load').hidden=true
}
start().catch(e=>{console.error(e);$('status').textContent='The 3D map could not start. Enable WebGL 2 and reload in a modern browser.'})
