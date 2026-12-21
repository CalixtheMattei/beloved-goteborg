import {stepSimulation,stopIndex,normal,originIndex,measure,projectReport,nextStop as next,arrivals,isNight,stockholmTime,setFix,stepFix,POLL_SECONDS} from './transit.js';
import {initCabin} from './cabin.js';
let cabin,seatType='';
import {initActivities} from './activities.js';
import {openOverview} from './overview.js';
import * as T from './three.js';
import {fleetBody,fleetDetails,bendBus,modelFor} from './fleet.js';
import {world,V,groundAt} from './world.js';
import {tram,tramDetails,sectionOffsets} from './m33.js';
import {streetNetwork} from './street.js';
import {art,icon} from './art.js';
const dressTrams=tramDetails(),dressFleet=fleetDetails();
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],click=(id,fn)=>$(id).onclick=fn;
all('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const palette={1:'#f5f7fb',2:'#f3cc34',3:'#2266c9',4:'#328149',5:'#c52b47',6:'#ed8326',7:'#865bbd',8:'#7c5039',9:'#2babb4','10H':'#b2dc65',10:'#a1d953',11:'#1372f1',12:'#7654bf',13:'#eb718a',286:'#087d9a'};
const nameOf={tram:'Tram',bus:'Bus',ferry:'Ferry'};
const layers={tram:true,bus:true,ferry:true,places:true,route:true};
let streets;let dt=0,sim=Date.now(),paused=false,night=false,speed=1,selected,mode='map',renderer,cam,scene,light,route,lines,vehicles=[],labels=[],yaw=-.51,pitch=.76,zoom=970,focus=new V(-177,0,-94),heading=0,rideDistance=95;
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
let network,manualLight=pref('night',null),lastMinute=-1,filter='all';
function drawArt(){
 if(selected)$('illustration').innerHTML=art(selected.l.k,escapeHTML(selected.l.n==='10H'?'10':selected.l.n),night)
}
function updateLight(force=false){
 const value=manualLight??isNight(new Date(live?Date.now():sim));
 if(!force&&night===value)return;
 night=value;light(night);document.body.classList.toggle('night',night);
 $('night').innerHTML=icon(night?'moon':'sun');
 $('night').title=$('night').ariaLabel='Switch to '+(night?'day':'night')+(manualLight==null?' · Automatic':' · Manual');
 scene.background.set(night?0x182a4e:0xd9e8ef);scene.fog.color.copy(scene.background);drawArt()
}
function buildVehicles(){
 bodies.tram=tram();
 for(const k of ['bus','artic','ferry','river'])bodies[k]=fleetBody(k);
 const starts={11:3010,1:3480,3:3170,4:2630,5:3030,6:715,7:3580,8:4150,9:4880,2:3990,10:2830,12:3900,13:2340,286:348,60:2020,25:1500,17:1540,18:3130};
 for(let l of lines){
  measure(l);l.s=l.s.map(([d,n])=>[Math.min(d,l.len),n]);l.s.at(-1)[0]=l.len;
  const count=l.segment||l.n==='10H'?1:l.k==='ferry'?2:Math.min(7,Math.max(3,Math.ceil(l.len/3250)));
  for(let j=0;j<count;j++){
   let d=l.n==='10H'?3580:((starts[l.n]??l.len*.32)+l.len*j/count)%l.len,dir=j===1?-1:1;
   let obj=bodies[modelFor(l)].clone(),pin=document.createElement('button');scene.add(obj);
   pin.className='pin';pin.style.background=color(l);pin.style.color=ink(l);pin.innerHTML=icon(l.k)+l.n;
   pinbox.append(pin);
   let v={id:l.k+l.n+"-"+j,odometer:0,l,obj,pin,d,dir,stop:0,velocity:l.k==='ferry'?4.5:6.4+j*.65,j};v.cruise=v.velocity;vehicles.push(v);
   pin.onclick=()=>choose(v,true);move(v,0);
  }
 }
}
function move(v,t){
 if(v.report){moveReport(v,t);return}
 stepSimulation(v,t);const {l,obj}=v;
 const a=position(l,v.d-10*v.dir),b=position(l,v.d+10*v.dir);
 obj.position.copy(position(l,v.d));obj.rotation.order='YXZ';obj.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
 obj.rotation.x=Math.atan2(b.y-a.y,Math.max(3,Math.hypot(a.x-b.x,a.z-b.z)));
 obj.visible=layers[l.k]&&!(mode==='driver'&&v===selected);
 obj.scale.setScalar(mode==='map'?clamp(zoom/490,1,1.9):1);
 articulate(v)
}
function articulate(v){
 const {l,obj}=v;
 if(l.k==='bus'&&obj.visible)bendBus(v,position);
 if(l.k==='tram'&&obj.visible){
  const inv=obj.quaternion.clone().invert();
  for(let j=0;j<3;j++){
   const off=sectionOffsets[j]*obj.scale.x,at=v.d-v.dir*off;
   const body=obj.children[j],a=position(l,at-v.dir*4.85),b=position(l,at+v.dir*4.85);
   // Anchor the sections to the displayed centre, including when a
   // smoothed operator position is still returning to the route.
   body.position.set(0,0,0);
   if(at<1||at>l.len-1){body.position.set(0,0,off/obj.scale.x);body.quaternion.identity();continue}
   body.rotation.order='YXZ';body.rotation.set(Math.atan2(b.y-a.y,Math.max(3,Math.hypot(a.x-b.x,a.z-b.z))),Math.atan2(a.x-b.x,a.z-b.z),0);
   body.quaternion.premultiply(inv);
   // Keep the two hinge centres together through sharp curves. Poses
   // derived from three independent track tangents can leave an open gap.
   if(j){
    const half=sectionOffsets[j]/2,mid=obj.children[0];
    const hinge=new V(0,0,half).applyQuaternion(mid.quaternion).add(mid.position);
    const joined=new V(0,0,half).applyQuaternion(body.quaternion).add(hinge);
    body.position.copy(joined)
   }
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
 if(route){scene.remove(route);route.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 route=new T.Group();scene.add(route);
 if(!l||l.unmapped)return;
 ribbon(l,5.1,.19,'#ffffff');ribbon(l,3.55,.29,'#1376ff');
 for(let [d] of l.s)for(let [r,c] of [[10,'#1569ce'],[6.3,'white']]){
  const disc=new T.Mesh(new T.CircleGeometry(r,28),new T.MeshBasicMaterial({color:c}));disc.rotation.x=-Math.PI/2;disc.position.copy(position(l,d));disc.position.y+=r===10?1.12:1.26;route.add(disc)
 }
}
function choose(v,center=false){
 if(selected?.missing&&selected!==v)removeCars([selected]);
 stopReplay();recording=[];if(announced)window.speechSynthesis?.cancel();announced='';document.body.classList.remove('compact');$('compact').textContent='Hide details';if(selected)selected.pin.classList.remove('sel');resetCamera();reminder=null;$('alarm').hidden=true;historyPoints=[];
 mode='map';document.body.classList.remove('riding');$('ride').innerHTML=icon('camera')+'Ride along';$('view').hidden=true;selected=v;$('card').hidden=!v;highlight(v?.l);if(v){$('watch').hidden=true;$('speedGraph').hidden=false}
 if(!v)return;
 layers[v.l.k]=true;syncLayers();v.pin.classList.add('sel');
 $('badge').textContent=v.l.n;$('badge').style.background=color(v.l);$('badge').style.color=ink(v.l);
 $('kind').textContent=v.l.n==='10H'?'Historic tram · towards':nameOf[v.l.k]+(v.l.segment?' · Local segment':'')+' towards';drawArt();
 if(center){focus.copy(v.obj.position);zoom=v.l.k==='ferry'?1310:clamp(zoom,485,960)}
 updateCard()
}
// Pose history is local to this ride. Playback uses a separate mesh so fleet
// motion, reminders and incoming operator fixes continue on the current clock.
let recording=[],replay=null,announced='';
function stopReplay(){
 if(!replay)return;
 scene.remove(replay.car.obj);replay=null;
 $('replay').textContent='Replay 4×';document.body.classList.remove('replaying');
 updateCard()
}
function toggleReplay(){
 if(replay){stopReplay();return}
 if(recording.length<2){toast('Keep riding to record a replay');return}
 const car={...selected,obj:bodies[modelFor(selected.l)].clone()};
 replay={car,frames:recording.slice(),time:recording[0].t,index:0};
 scene.add(car.obj);$('replay').textContent='Back to ride';document.body.classList.add('replaying')
}
function recorder(t){
 if(!selected||mode==='map'||free())return;
 const v=selected;
 if(!recording.length||t-recording.at(-1).t>=90){
  if(recording.length&&t-recording.at(-1).t>1500)recording=[];
  recording.push({t,d:v.d,dir:v.dir,velocity:v.velocity,station:v.station,stop:v.stop,report:v.report,matched:v.matched,
   pos:v.obj.position.clone(),rot:v.obj.quaternion.clone()});
  while(recording[0].t<t-40000)recording.shift()
 }
 if(!replay){if(v.missing)v.obj.visible=mode!=='driver';return}
 const r=replay;r.time+=dt*4000;
 if(r.time>=r.frames.at(-1).t){stopReplay();return}
 while(r.frames[r.index+1].t<r.time)r.index++;
 const a=r.frames[r.index],b=r.frames[r.index+1],f=(r.time-a.t)/(b.t-a.t);
 Object.assign(r.car,a,{d:a.d+(b.d-a.d)*f});
 r.car.obj.position.lerpVectors(a.pos,b.pos,f);r.car.obj.quaternion.slerpQuaternions(a.rot,b.rot,f);
 r.car.obj.visible=mode!=='driver';v.obj.visible=false;
 if(!r.car.report||r.car.matched||r.car.l.k==='bus')articulate(r.car)
}
function updateCard(){
 if(!selected)return;
 const v=replay?.car||selected,n=next(v),at=v.stop>0&&v.station;
 const offset=!replay&&v.report?deviation(v):null;
 $('schedule').textContent=v.missing?'Last position · Waiting for a report':offset!=null?'Estimated arrival · '+offsetLabel(offset):'';
 $('schedule').hidden=!$('schedule').textContent;
 $('destination').textContent=target(v);$('stopTitle').textContent=(at?'At stop':n?'Next stop':'Position')+(v.report?' · estimated':'');
 $('distance').textContent=n&&!at?metres(Math.abs(n[0]-v.d)):'';
 $('velocity').textContent=v.missing?'Last report':v.report&&!v.fix?.hasSpeed?'Estimated speed pending':Math.round((v.stop?0:v.velocity)*3.6)+' km/h'+(v.report?' estimated':'');
 $('nextStop').textContent=at||n?.[1]||(v.report?'Operator estimate':'Terminus');
}
function ride(m){
 if(!selected)return;if(m==='map'){stopReplay();recording=[];document.body.classList.remove('compact');$('compact').textContent='Hide details';if(announced)window.speechSynthesis?.cancel();announced=''}resetCamera();if(m==='driver')seatType='driver';
 document.body.classList.toggle('riding',m!=='map');mode=m;$('view').hidden=m==='map';$('follow').classList.toggle('active',m==='follow');$('driver').classList.toggle('active',m==='driver');
 $('ride').innerHTML=icon('camera')+(m==='map'?'Ride along':'Exit ride');heading=selected.obj.rotation.y;
 focus.copy(selected.obj.position);
}
function home(){tour=0;resetCamera();mode='map';if(selected)ride('map');yaw=-.51;pitch=.76;zoom=innerWidth<600?1240:innerWidth<950?1120:1050;focus.set(-177,0,-94)}
function initLabels(){
 const places=[['Brunnsparken',-11,-38],['Stenpiren',-568,41],['Centralstationen',296,-220],['Göta älv',-660,-424,1],['Kungsportsplatsen',63,295],['Lilla Bommen',-84,-403],['Domkyrkan',-224,231],['Järntorget',-1090,562],['Haga',-775,842],['Lindholmen',-1490,-231],['Ullevi',1010,95],['Korsvägen',1120,1390],['Nordstan',59,-232],['Vasaplatsen',-13,910],['Göteborgsoperan',-282,-422]];
 for(let [name,x,z,r] of places){let div=document.createElement('div');div.className='place'+(r?' river':'');div.textContent=name;pinbox.append(div);labels.push({div,p:new V(x,groundAt(x,z)+12,z),name,r})}
}
// Ease from a low front three-quarter tracking shot to a high view of
// the collector and the full train. Dragging takes over at the current pose.
let cinema=null;
function cinematicRide(){
 if(!selected)return;
 if(cinema){ride('follow');return}
 ride('follow');cinema={time:0,previous:rideDistance};seatType='cinema';
 $('follow').classList.remove('active');$('cinema').classList.add('active');$('cinema').setAttribute('aria-pressed','true');
}
function endCinema(keepDistance=false){
 if(!cinema)return;
 if(!keepDistance)rideDistance=cinema.previous;
 cinema=null;seatType='';$('cinema').classList.remove('active');$('cinema').setAttribute('aria-pressed','false');$('follow').classList.add('active')
}
function camera(){
 const rider=replay?.car||selected;
 cabin(rider?.l.k,mode==='driver'?seatType:'',Math.round((rider?.stop?0:rider?.velocity||0)*3.6),rider?.l.n,$('nextStop').textContent,!!rider?.stop);
 if(free()){freeCamera();return}const map=mode==='map',seat=mode==='driver';
 let center=map?focus.clone():rider.obj.position.clone(),d=zoom,a=yaw,p=pitch;
 if(map)center.y=groundAt(center.x,center.z);
 if(!map){
  let target=rider.obj.rotation.y;
  if(cinema&&!live&&!replay){
   const a=position(rider.l,rider.d-14*rider.dir),b=position(rider.l,rider.d+23*rider.dir);
   target=Math.atan2(a.x-b.x,a.z-b.z)
  }
  heading+=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))*(1-Math.exp(-dt*5));
  if(cinema){
   if(!paused||live)cinema.time+=dt;
   const phase=cinema.time*Math.PI/14;
   const mix=.5-.5*Math.cos(phase);
   const advance=Math.sin(phase)*1.8;
   center.x-=Math.sin(heading)*advance;center.z-=Math.cos(heading)*advance;
   const ferry=rider.l.k==='ferry',bus=rider.l.k==='bus';
   const opening=ferry?.58:bus?.49:cam.aspect<.8?.285:.34;
   look=Math.PI+opening+mix*(0.86-opening)-.32;
   const distance=ferry?35+mix*12:bus?(modelFor(rider.l)==='artic'?17.8:13.6)+mix*10:25.8+mix*13.9;
   rideDistance=distance*Math.max(1,Math.min(1.73+mix*.45,1.05/cam.aspect));
   tilt=.084+1.018*mix**1.57-.59;
   if(ferry)center.y+=1.75;else if(bus)center.y-=.36
  }
  a=heading+look+(seat?seatOffset:.32);d=seat?0:rideDistance;p=seat?-.015:clamp(.59+tilt,.05,1.43);
  center.y+=seat?(rider.l.k==='ferry'?7:3.8):2;
  if(seat){
   const tram=rider.l.k==='tram',offset=tram?(seatType==='driver'?15.1:0):4;
   const forward=tram?heading:a;
   center.x-=Math.sin(forward)*offset;center.z-=Math.cos(forward)*offset;
   if(tram)center.y=groundAt(center.x,center.z)+(seatType==='driver'?2.39:1.91);
   if(rider.l.k==='bus')center.y=groundAt(center.x,center.z)+(seatType==='driver'?2.1:1.81)
  }
 }
 cam.position.set(center.x+d*Math.cos(p)*Math.sin(a),center.y+d*Math.sin(p),center.z+d*Math.cos(p)*Math.cos(a));
 if(seat)cam.lookAt(center.x-Math.sin(a),center.y+Math.tan(tilt)-.025,center.z-Math.cos(a));else cam.lookAt(center);
 cam.near=map?Math.max(.5,d/230):.32;cam.fov=seat?76:map?40:56;const room=cinema?(innerWidth<641?.04:document.body.classList.contains('folded')?.042:.124):0;
 cam.setViewOffset(innerWidth,innerHeight,-innerWidth*room,innerWidth<641&&rider&&!seat?innerHeight*.09:0,innerWidth,innerHeight);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 scene.fog.near=map?d*.92:85;scene.fog.far=map?d*2.8:rider?.l.k==='ferry'?1650:880;
 $('compass').lastElementChild.style.transform='rotate('+a+'rad)';
 route.visible=layers.route&&map
}
const allowed=(x,z)=>Math.abs(x+200)<9150&&Math.abs(z+500)<10200;
function pins(){
 const w=innerWidth,h=innerHeight,used=[];
 if(mode==='map')for(const el of [document.querySelector('header'),$('top'),$('card'),$('tools'),$('playback'),$('quick'),$('filters'),$('watch')]){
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
  place(v.pin,v.obj.position,'v',v.l.n.length*9+43,innerWidth<=640?46:33,v===selected?34:24,mode==='map'&&v.obj.visible&&!v.missing)
 }
 for(let l of labels)place(l.div,l.p,l.r?'river':'',l.name.length*7+5,19,4,mode==='map'&&layers.places&&(!l.r||zoom>550))
}
function dialog(title,html){
 $('dialog').querySelector('h2').textContent=title;$('content').innerHTML=html;$('dialog').showModal();$('dialog').scrollTop=0
}
function browse(k='tram'){
 let list=lines.filter(l=>l.k===k);
 dialog('Explore lines','<div class="tabs">'+['tram','bus','ferry'].map(t=>'<button class="'+(t===k?'active':'')+'" data-kind="'+t+'">'+({tram:'Trams',bus:'Buses',ferry:'Ferry'})[t]+'</button>').join('')+'</div>'+list.map(l=>'<button class="row"><span class="num" style="background:'+color(l)+';color:'+ink(l)+'">'+l.n+'</span><span>'+(l.n==='10H'?'Historic · ':'')+l.d[1]+' – '+l.d[0]+'<small>'+l.s.length+' stops'+(l.segment?' · Local segment':'')+'</small></span></button>').join(''));
 all('.tabs button').forEach(e=>e.onclick=()=>browse(e.dataset.kind));all('.row').forEach((e,i)=>e.onclick=()=>{$('dialog').close();pickLine(list[i])})
}
const kinds=['tram','bus','ferry'];
function syncLayers(){
 all('#switches input').forEach(e=>e.checked=layers[e.name]);
 const on=kinds.filter(k=>layers[k]);filter=on.length===3?'all':on.length===1?on[0]:'';
 for(const button of all('#filters button')){
  const k=button.dataset.mode;
  button.setAttribute('aria-pressed',String(filter===k));
  const capped=live&&lastFeed?.truncatedModes?.some(type=>k==='all'||type===k);
  button.lastElementChild.textContent=vehicles.filter(v=>k==='all'||v.l.k===k).length+(capped?'+':'');
  button.title=capped?'Results capped by the operator':'Vehicles in this data set'
 }
}
function filterBy(k){
 for(const type of kinds)layers[type]=k==='all'||type===k;
 if(selected&&!layers[selected.l.k])choose(null);
 syncLayers()
}
function controls(){
 for(const e of all('#filters button'))e.onclick=()=>filterBy(e.dataset.mode);
 click('compact',()=>{$('compact').textContent=document.body.classList.toggle('compact')?'Show details':'Hide details'});
 click('replay',toggleReplay);
 $('browse').ariaLabel='Browse lines';click('browse',()=>browse());click('close',()=>choose(null));click('stops',showStops);
 click('about',()=>dialog('Beloved Göteborg',`<p>Explore 13 tram lines, 18 city bus routes, additional local bus segments and three ferry routes. Historic 10H reconstructs the former line 10 through Gropegårdsgatan using modern track geometry. Choose a line or tap a vehicle, then select <b>Ride along</b>.</p><p>The map starts with Västtrafik operator estimates when connected, otherwise simulation. Historical rides and chosen starting stops use simulation. Vehicles reverse at the ends of simulated routes. The clock starts at Göteborg time and advances with simulation speed. Automatic lighting follows the local sun. Restore it under More. For travel, check <a target="_blank" href="https://www.vasttrafik.se/">Västtrafik</a>.</p><p>Drag to pan. Right-drag or use two fingers to rotate and tilt. Two-finger scroll pans. Pinch or use a mouse wheel to zoom. Space pauses the city. Escape leaves a ride.</p><small>The M33B, electric city buses and two river ferry designs are illustrative. The feed does not identify individual models. Select Cinema or press C on any ride. Follow restores the manual camera. <br><br>Tram and bus routes from Västtrafik via Trafiklab GTFS Regional, October 2026 snapshot from <a target="_blank" href="https://agcghub.github.io/goteborg-bus-map/">Göteborg Public Transport</a>. One representative alignment per line, used in both directions. <a target="_blank" href="https://github.com/jussisaurio/hsl-3d">Helsinki transit in 3D</a> inspired the rides and side trips. <br><br><b>Göteborgs Stad · CC0</b><br><a href="https://catalog.goteborg.se/store/6/resource/2689" target="_blank">2025 orthophotos</a>, <a href="https://opengeodata.goteborg.se/files/hojdmodell/2022/hojdmodell_2022_en.pdf" target="_blank">2022 laser-derived terrain</a> sampled on an 8 m grid downtown, with outer terrain interpolated from city survey points on a 50 m grid and <a href="https://catalog.goteborg.se/store/6/resource/6500" target="_blank">Baskarta</a> roof contours, tree and lamp positions. 10,108 central and 20,882 outer building sections reconstructed from city data and 833 from OpenStreetMap. Selected walls along line 10 use <a href="facades/credits.html" target="_blank">photographs of those buildings</a>. Other buildings reuse Göteborg window and balcony samples. Add <code>facades=matched</code> to the URL to hide those samples. Shopfronts, roof slopes, lighting, bridge decks and vegetation shapes are illustrative. Pedestrians and cars follow selected mapped paths in a simulation. This independent model uses open surveys and does not include the city's Unreal Engine project.<br><br>Additional building and ferry geometry from <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a> via OpenFreeMap and OpenMapTiles. <a href="city.json" download>Download the derived map data</a> under ODbL. Rendered with <a target="_blank" href="three-LICENSE.txt">Three.js</a>. <a href="dm-LICENSE.txt" target="_blank">DM Sans</a>.</small>`));
 $('dialog').querySelector('button').onclick=()=>$('dialog').close();$('dialog').onclick=e=>{if(e.target===$('dialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}};
 click('cinema',()=>{if(!cinema)cinematicRide()});
 click('ride',()=>ride(mode==='map'?'follow':'map'));for(let k of ['follow','driver','exit'])click(k,()=>ride(k==='exit'?'map':k));
 click('night',()=>{manualLight=!night;savePref('night',manualLight);updateLight(true)});
 click('pause',()=>{paused=!paused;$('pause').innerHTML=icon(paused?'play':'pause');$('pause').ariaLabel=paused?'Resume simulation':'Pause simulation'});
 all('.speed').forEach(e=>e.onclick=()=>{speed=parseInt(e.textContent);if(paused)$('pause').click();all('.speed').forEach(b=>b.classList.toggle('active',b===e))});
 click('home',home);click('compass',()=>{endCinema();if(mode==='map')yaw=0;else{look=tilt=0}});
 function zoomBy(f){endCinema(true);tour=0;if(free()){alt=clamp(alt*f,2,900);return}if(mode==='driver')ride('follow');if(mode==='map')zoom=clamp(zoom*f,85,1980);else rideDistance=clamp(rideDistance*f,21,280)}
 click('plus',()=>zoomBy(.74));click('minus',()=>zoomBy(1.35));
 click('layers',()=>{$('layerbox').hidden=!$('layerbox').hidden});
 $('switches').innerHTML=Object.keys(layers).map((k,i)=>'<label class="switch">'+['Trams','Buses','Ferry','Place names','Selected route'][i]+'<input type="checkbox" name="'+k+'" checked></label>').join('');
 $('switches').onchange=e=>{const k=e.target.name;layers[k]=e.target.checked;if(!layers[k]&&selected?.l.k===k)choose(null);syncLayers()};
 window.addEventListener('pointerdown',e=>{if(!e.target.closest('#layerbox,#layers'))$('layerbox').hidden=true});
 window.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.code==='Space'&&!e.target.closest('button,input')){e.preventDefault();$('pause').click()}if(e.key==='Escape'){if(replay){stopReplay();return}if(document.body.classList.contains('folded')){fold();return}if(free()){leaveFree();return}if(!$('watch').hidden){$('watch').hidden=true;return}if(!$('layerbox').hidden)$('layerbox').hidden=true;else if(mode!=='map')ride('map');else choose(null)}});
 const pointers=new Map();
 el.oncontextmenu=e=>e.preventDefault();el.onwheel=e=>{e.preventDefault();tour=0;
 const wheel=e.deltaMode!==0||(!e.deltaX&&Number.isInteger(e.deltaY)&&Math.abs(e.deltaY)>=50&&e.deltaY%10===0);
 if(mode==='map'&&!e.ctrlKey&&!e.metaKey&&!wheel){pan(-e.deltaX,-e.deltaY);return}
 zoomBy(Math.exp(clamp(e.deltaY*.0015,-.4,.4)))};
 el.onpointerdown=e=>{endCinema(true);tour=0;el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>pointers.delete(e.pointerId);
 el.onpointermove=e=>{
 const prev=pointers.get(e.pointerId);if(!prev)return;
 let dx=e.clientX-prev[0],dy=e.clientY-prev[1];const other=[...pointers.values()].find(p=>p!==prev);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(mode!=='map'){look-=dx*.006;tilt=clamp(tilt+(mode==='follow'?1:-1)*dy*.004,-1.23,1.23);return}
 if(other){let x=prev[0]-other[0],y=prev[1]-other[1];zoomBy(Math.hypot(x,y)/Math.max(1,Math.hypot(x+dx,y+dy)));yaw+=Math.atan2(y+dy,x+dx)-Math.atan2(y,x);pitch=clamp(pitch+dy*.002,.32,1.53)}
 else if(e.buttons===2||e.shiftKey||e.ctrlKey){yaw-=dx*.006;pitch=clamp(pitch+dy*.006,.32,1.53)}
 else pan(dx,dy)
 };
 function pan(dx,dy){
  const m=zoom*.73/innerHeight;dy/=Math.sin(pitch);
  const x=focus.x-m*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),z=focus.z-m*(-dx*Math.sin(yaw)+dy*Math.cos(yaw));
  if(allowed(x,z))focus.set(x,0,z)
 }
}
function resize(){renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
const bodies={},keys=new Set();
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let trips,simVehicles,places=[],historyPoints=[],lastGraph=0,reminder=null,look=0,tilt=0,alt=2,seatOffset=0,stick=[0,0],tour=0,watched,toastHandle,live=false,lastFeed,feedBusy=false,feedTimer,audioCtx,sound=false,hum,volume;
const free=()=>mode==='walk'||mode==='fly',center=()=>mode==='map'||free()?focus:selected.obj.position;
function savePref(k,v){try{localStorage.setItem('gbg:'+k,JSON.stringify(v))}catch{}}
function pref(k,d){try{return JSON.parse(localStorage.getItem('gbg:'+k))??d}catch{return d}}
const favorites=new Set(pref('saved',[]));
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastHandle);toastHandle=setTimeout(()=>$('toast').hidden=true,3600)}
function resetCamera(){
 endCinema();
 seatType='';$('passenger').classList.remove('active');
 look=tilt=seatOffset=0;tour=0;stick=[0,0];$('wander').hidden=$('stick').hidden=true;$('seat').textContent=selected?.l.k==='ferry'?'Deck':'Side';
 $('driver').textContent=selected?.l.k==='ferry'?'Captain':'Driver';$('seat').classList.remove('active')
}
function go(x,z,d=510){if(free())leaveFree();if(mode!=='map')ride('map');tour=0;focus.set(x,0,z);zoom=d}
function boardAt(l,i=0,direction=1,m='follow'){
 if(live){useSimulation();toast('Boarded in simulation')}else sourceEpoch++;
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
function overview(){openOverview({lines,selected,vehicles,focus:go,board:(l,i)=>boardStop(placeFor(l,i),l),position})}
async function share(query){
 const url=new URL(location.href);url.search=new URLSearchParams(query);url.hash='';
 try{await navigator.clipboard.writeText(url.href);toast('Link copied')}catch{prompt('Copy this link',url.href)}
}
function shareRide(){
 if(!selected)return;
 const v=selected,query={line:v.l.n,type:v.l.k,dir:v.dir,ride:mode,view:seatType};
 if(v.report)share({...query,source:'operator',vehicle:v.id});
 else share({...query,source:'simulation',metres:Math.round(v.d)})
}
function indexStops(){
 const index=stopIndex(lines,network,position);
 places=index.places;
 for(const id of favorites)if(typeof id==='number'&&index.legacy[id]){
  favorites.delete(id);favorites.add(index.legacy[id].current)
 }
 savePref('saved',[...favorites])
}
const placeFor=(l,i,dir=i===l.s.length-1?-1:1)=>l.places[i][dir];
const away=(p,c=center())=>Math.hypot(p.x-c.x,p.z-c.z),metres=d=>d>999?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
const stopName=p=>p.name+(p.platform?' · '+p.platform:'');
const lineList=p=>[...new Set(p.refs.map(r=>r.l.n))].join(' · ');
const direction=p=>[...new Set(p.refs.map(r=>r.towards))].slice(0,2).join(' / ');
function searchStops(){
 dialog('Find a stop','<input id="query" type="search" role="combobox" aria-expanded="true" aria-controls="results" aria-label="Stop, line or stop ID" placeholder="Stop, line or stop ID" autocomplete="off"><small>↑ ↓ to select · Enter to watch · Shift + Enter to ride</small><div id="results" role="listbox"></div>');
 const input=$('query');let list=[],index=-1;
 function draw(){
  const q=normal(input.value),id=/^902[12]/.test(q),query=q==='guldheden'?'doktor sydows gata':q;
  list=places.filter(p=>(p.refs.length||id)&&(!q||normal(stopName(p)).replace(' · ',' ').includes(query)||p.id===q||p.area===q||p.refs.some(r=>normal(r.l.n)===q)))
   .sort((a,b)=>Number(favorites.has(b.id))-Number(favorites.has(a.id))||(q?Number(!!b.platform)-Number(!!a.platform):0)||away(a)-away(b)).slice(0,50);
  index=-1;input.removeAttribute('aria-activedescendant');
  $('results').innerHTML=(!q?'<button class="row special" id="lucky">Surprise ride</button><small>Saved stops and nearby platforms</small>':'')+list.map((p,i)=>'<button role="option" aria-selected="false" id="result-'+i+'" class="row result"><span>'+(favorites.has(p.id)?'★ ':'')+escapeHTML(stopName(p))+'<small>'+metres(away(p))+' · '+escapeHTML(lineList(p)||'No modelled lines')+'</small><small>'+escapeHTML(direction(p)?'Towards '+direction(p):p.id)+'</small></span></button>').join('')+(!list.length?'<p>No matching stops</p>':'');
  if(!q)click('lucky',()=>{$('dialog').close();surprise()});
  all('.result').forEach((el,i)=>el.onclick=()=>{$('dialog').close();watchStop(list[i])})
 }
 input.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();$('dialog').close();return}
  if(!list.length)return;
  if(e.key==='Enter'){
   e.preventDefault();e.stopPropagation();const p=list[Math.max(0,index)];$('dialog').close();
   if(e.shiftKey)boardStop(p);else watchStop(p);return
  }
  if(!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();const step=e.key==='ArrowDown'?1:-1;
  index=index<0?(step===1?0:list.length-1):(index+step+list.length)%list.length;
  all('.result').forEach((el,i)=>el.setAttribute('aria-selected',String(index===i)));
  const active=$('result-'+index);input.setAttribute('aria-activedescendant',active.id);active.scrollIntoView({block:'nearest'})
 };
 input.oninput=draw;draw();input.focus()
}
function boardStop(p,l){
 const waiting=vehicles.find(v=>(!l||v.l===l)&&v.stop&&p.refs.some(r=>r.l===v.l&&r.dir===v.dir&&r.l.s[r.i][0]===v.d));
 if(waiting){boardById(waiting.id);return}
 const arrival=arrivals(vehicles,p).find(a=>{
  const point=arrivalTime(a.v,p)?.point;
  return (!l||a.v.l===l)&&(!point||!p.platform||point===p.id)
 });
 if(arrival){boardById(arrival.v.id);return}
 // Shift+Enter can join a vehicle farther back on the same approach.
 if(!l){
  const before=vehicles.flatMap(v=>p.refs.filter(r=>v.l===r.l&&v.dir===r.dir&&(!v.report||v.matched))
   .map(r=>({v,remaining:(r.l.s[r.i][0]-v.d)*v.dir}))).filter(a=>a.remaining>=0).sort((a,b)=>a.remaining-b.remaining)[0];
  if(before){boardById(before.v.id);toast('Riding towards '+stopName(p));return}
 }
 watchStop(p);toast('No approaching vehicle · Watching '+stopName(p))
}
function watchStop(p){
 watched=p;choose(null);go(p.x,p.z,460);$('watch').hidden=false;
 $('watch').innerHTML='<button id="unwatch" class="close" aria-label="Close stop">'+icon('x')+'</button><button id="recenter">'+escapeHTML(stopName(p))+'</button><small>'+escapeHTML(lineList(p))+'</small><small>'+escapeHTML(direction(p)?'Towards '+direction(p):'No modelled lines')+'</small><small>'+(p.platform?'Platform '+p.id:p.area?'Stop area '+p.area:'Modelled stop')+'</small><div id="sightings"></div><div class="tabs"><button id="star"></button><button id="stopLink">Copy link</button></div>';
 click('recenter',()=>go(p.x,p.z,460));click('unwatch',()=>$('watch').hidden=true);
 const star=()=>$('star').textContent=favorites.has(p.id)?'★ Saved':'☆ Save stop';star();
 click('star',()=>{if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);savePref('saved',[...favorites]);star()});
 click('stopLink',()=>share({stop:p.name,id:p.id}));sightings()
}
const boards=new Map();
let nextBoard=0;
function areaFor(v){
 const n=next(v);
 return n&&placeFor(v.l,v.l.s.indexOf(n),v.dir)
}
async function refreshBoard(){
 if(!live||!lastFeed?.hasArrivals||Date.now()<nextBoard)return;
 const area=(!$('watch').hidden?watched:selected&&areaFor(selected))?.area;
 if(!area)return;
 const now=Date.now();
 if(now-(boards.get(area)?.asOf||0)<20000)return;
 nextBoard=now+5000;
 try{
  const res=await fetch('/api/arrivals?area='+encodeURIComponent(area),{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!res.ok)return;
  const board=await res.json();
  if(board.asOf&&Array.isArray(board.arrivals))boards.set(area,board)
 }catch{} // An optional timetable lookup must never interrupt a ride.
}
function arrivalTime(v,p){
 if(!v.report||v.missing)return;
 const board=boards.get(p?.area);
 if(!board||Date.now()-board.asOf>30000)return;
 return board.arrivals.find(a=>a.id===v.id&&a.estimated>=Date.now()-30000)
}
function offsetLabel(seconds){
 const n=Math.abs(seconds),mins=Math.floor(n/60),s=n%60;
 return n<1?'On time':(mins?mins+'m ':'')+(s?s+'s ':'')+(seconds>0?'late':'early')
}
function deviation(v){
 const a=v.report&&arrivalTime(v,areaFor(v));
 return a?Math.round((a.estimated-a.planned)/1000):null
}
function sightings(){
 if($('watch').hidden)return;
 const list=arrivals(vehicles,watched).filter(a=>{
  const time=arrivalTime(a.v,watched);
  if(!time)return true;
  if(time.point&&watched.platform&&time.point!==watched.id)return false;
  a.seconds=Math.max(0,(time.estimated-Date.now())/1000);return true
 }).sort((a,b)=>a.seconds-b.seconds).slice(0,3);
 const html=list.map(({v,distance,seconds})=>'<button class="row"><span>'+escapeHTML(v.l.n+' · '+target(v))+'<small>Next stop · '+metres(distance)+' · '+(Number.isFinite(seconds)?'~'+Math.max(1,Math.ceil(seconds/60))+' min':'ETA unavailable')+'</small></span><b>Ride</b></button>').join('')||'<p>No vehicles approaching this platform</p>';
 if($('sightings').innerHTML!==html)$('sightings').innerHTML=html;
 all('#sightings .row').forEach((e,i)=>e.onclick=()=>boardById(list[i].v.id))
}
function showStops(){
 const v=selected,l=v.l;
 if(l.unmapped){dialog('Route unavailable','<p>This reported trip has no matching local route. Its position is shown without a stop prediction.</p>');return}
 const seq=l.s.map(([d,name],i)=>({d,name,i}));if(v.dir===-1)seq.reverse();
 const n=next(v),idx=n?seq.findIndex(s=>s.d===n[0]):seq.length;
 dialog((l.n==='10H'?'Historic tram 10':nameOf[l.k]+' '+l.n)+' · '+l.s.length+' stops',
 (l.n==='10H'?'<p>From Guldheden through Gropegårdsgatan to Väderilsgatan. Reconstructed from the former stop sequence and current tracks.</p><div class="tabs"><button id="origin" class="active">Start in Guldheden</button><button id="grope">Gropegårdsgatan</button></div>':'')+
 '<div class="tabs"><button id="reverse">'+(live?'Route map':'Reverse direction')+'</button><button id="fullMap">2D map</button></div><small>'+(v.report?'Approximate stops for the matched line':'Select a stop to ride from there, see transfers or set a reminder.')+'</small>'+
 seq.map(({name,d},i)=>'<button class="step '+(i===idx?'current':'')+'">'+name+'<small>'+(i>=idx?metres(Math.abs(d-v.d)):'')+'</small></button>').join(''));
 if(l.n==='10H'){click('origin',()=>{$('dialog').close();boardAt(l,0)});click('grope',()=>{$('dialog').close();boardAt(l,15)})}
 all('.step').forEach((e,i)=>e.onclick=()=>stopActions(v,seq[i],i>=idx));click('fullMap',()=>{$('dialog').close();overview()});
 click('reverse',()=>{if(live){$('fullMap').click();return}v.dir*=-1;v.stop=0;reminder=null;move(v,0);updateCard();showStops()})
}
function stopActions(v,s,ahead){
 const p=placeFor(v.l,s.i,v.dir);
 const nearby=places.filter(a=>a.name===p.name&&away(a,p)<300);
 const others=[...new Map(nearby.flatMap(a=>a.refs).filter(r=>r.l!==v.l).map(r=>[r.l.n+r.dir,r])).values()];
 dialog(s.name,'<div class="choices">'+'<button id="hop">Board approaching</button>'+(!live?'<button id="startHere">Start simulation here</button>':'')+(ahead&&(!live||v.matched)?'<button id="remind">Set reminder</button>':'')+'<button id="locate">Watch stop</button><button id="backList">All stops</button></div>'+
 (others.length?'<p>Connections at this stop</p>':'')+others.map(({l,i,dir,towards})=>'<button class="row connect"><span class="num" style="background:'+color(l)+';color:'+ink(l)+'">'+l.n+'</span>'+escapeHTML(towards)+'</button>').join(''));
 const close=()=>$('dialog').close();
 click('hop',()=>{close();boardStop(p,v.l)});
 if($('startHere'))click('startHere',()=>{close();boardAt(v.l,s.i,v.dir)});
 if($('remind'))click('remind',()=>{close();enableAudio();reminder={...s,dir:v.dir,alerted:false};toast('Reminder set for '+s.name)});
 click('locate',()=>{close();watchStop(p)});click('backList',showStops);
 all('.connect').forEach((e,i)=>e.onclick=()=>{close();const r=others[i];boardStop(placeFor(r.l,r.i,r.dir),r.l)})
}
function enableAudio(){
 if(audioCtx){audioCtx.resume();return}
 if(!window.AudioContext)return;
 audioCtx=new AudioContext();hum=audioCtx.createOscillator();volume=audioCtx.createGain();volume.gain.value=0;hum.connect(volume).connect(audioCtx.destination);hum.start()
}
function chime(){if(!audioCtx)return;for(let i=0;i<2;i++){let osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),t=audioCtx.currentTime+i*.19;osc.frequency.value=i?880:659;osc.connect(gain).connect(audioCtx.destination);gain.gain.setValueAtTime(.1,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.55);osc.start(t);osc.stop(t+.6)}}
function toggleSound(){enableAudio();sound=!sound;announced='';if(!sound)window.speechSynthesis?.cancel();toast(sound?'Sound on':'Sound off')}
function leaveFree(){resetCamera();mode='map';zoom=510}
function wander(which,x=center().x,z=center().z){
 const fromWalk=mode==='walk'&&which==='fly',eye=look,gaze=tilt;
 choose(null);$('watch').hidden=true;focus.set(x,0,z);mode=which;alt=fromWalk?2:mode==='fly'?115:2;look=fromWalk?eye:yaw;tilt=fromWalk?gaze:mode==='fly'?-.55:0;
 $('wander').hidden=$('stick').hidden=false;toast('Drag to look · Move with the pad or WASD · E to board')
}
function platform(name){
 const candidates=places.filter(p=>p.name===name&&p.refs.some(r=>r.l.k==='tram'));
 const incoming=candidates.flatMap(p=>arrivals(vehicles,p).filter(a=>a.v.l.k==='tram').map(a=>({...a,p}))).sort((a,b)=>a.distance-b.distance)[0];
 const p=incoming?.p||candidates[0];
 if(!p)return;
 const r=p.refs.find(r=>incoming?r.l===incoming.v.l&&r.dir===incoming.v.dir:r.l.k==='tram');
 const d=r.l.s[r.i][0],at=position(r.l,d),back=position(r.l,d-r.dir*30);
 const angle=Math.atan2(at.x-back.x,at.z-back.z);
 choose(null);$('watch').hidden=true;layers.tram=true;syncLayers();
 mode='walk';alt=1.85;focus.set(at.x+3*Math.cos(angle),0,at.z-3*Math.sin(angle));
 look=angle+.12;tilt=.02;
 return {name:stopName(p),x:focus.x,z:focus.z,id:p.id}
}
function closestRide(){
 const v=vehicles.filter(v=>v.obj.visible&&away(v.obj.position)<65).sort((a,b)=>away(a.obj.position)-away(b.obj.position))[0];
 if(v)boardById(v.id);else toast('Move within 65 m of a vehicle')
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
 const opts=[...(selected?[[cinema?'Exit cinema':'Cinema ride','Follow this vehicle from low to high · C',cinematicRide]]:[]),...(selected&&mode!=='map'?[['Get off','Walk beside this vehicle',()=>{const v=selected,p=v.obj.position;wander('walk',p.x+4*Math.cos(v.obj.rotation.y),p.z-4*Math.sin(v.obj.rotation.y))}]]:[]),['Ride the old 10','Guldheden via Gropegårdsgatan',()=>boardAt(lines.find(l=>l.n==='10H'))],['Surprise ride','R',surprise],['Walk','WASD · Shift to run',()=>wander('walk')],['Fly','Q up · Z down',()=>wander('fly')],['City tour','70 seconds',flyover],['Postcard','Save a picture · P',postcard],['Sound '+(sound?'on':'off'),'Engine and stop announcements',toggleSound],['Automatic lighting',manualLight==null?'Following the sun':'Restore local sunrise and sunset',()=>{manualLight=null;savePref('night',null);updateLight(true);toast('Automatic lighting on')}],['Hide controls','H',fold],['Vehicle data',live?'Västtrafik estimates':'Simulation',feedDialog]];
 dialog('Explore Göteborg','<div class="choices">'+opts.map(([title,desc])=>'<button><span>'+title+'<small>'+desc+'</small></span></button>').join('')+'</div>');
 all('.choices button').forEach((e,i)=>e.onclick=()=>{$('dialog').close();opts[i][2]()})
}
function moveReport(v,t){
 if(v.missing)return;
 const {obj,l}=v,oldX=v.x,oldZ=v.z;
 stepFix(v,t,Date.now(),position);
 let bearing;
 if(v.matched){
  const a=position(l,v.d-v.dir*6),b=position(l,v.d+v.dir*6);
  bearing=Math.atan2(a.x-b.x,a.z-b.z)
 }else if(Math.hypot(v.x-oldX,v.z-oldZ)>.001)bearing=Math.atan2(oldX-v.x,oldZ-v.z);
 if(bearing!=null){
  const diff=bearing-obj.rotation.y;
  obj.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(v.oriented?1-Math.exp(-t*5):1);
  v.oriented=true
 }
 obj.position.set(v.x,l.k==='ferry'?.58:groundAt(v.x,v.z)+.16,v.z);
 obj.visible=layers[l.k]&&!(mode==='driver'&&v===selected);
 obj.scale.setScalar(mode==='map'?clamp(zoom/490,1,1.9):1);
 if(l.k==='bus')bendBus(v,position);
 else if(l.k==='tram'&&v.matched)articulate(v);
 else if(v.articulated){
  for(let i=0;i<3;i++){obj.children[i].position.set(0,0,sectionOffsets[i]);obj.children[i].quaternion.identity()}
 }
 v.articulated=l.k==='tram'&&v.matched;
}
function removeCars(list){for(const v of list){scene.remove(v.obj);v.pin.remove()}}
function feedUI(){
 syncLayers();
 $('source').textContent=live?'VT estimates':'Simulation';$('playback').hidden=live;
 $('feed').title=live?'Västtrafik · operator estimates':'Vehicle data · simulation'
}
function useSimulation(msg){
 sourceEpoch++;clearTimeout(feedTimer);if(!live)return;choose(null);removeCars(vehicles);live=false;vehicles=simVehicles;for(const v of vehicles){scene.add(v.obj);pinbox.append(v.pin)}feedUI();if(msg)toast(msg)
}
function applyReports(data){
 const rows=data.positions.filter(r=>r&&Object.hasOwn(layers,r.type)&&['bus','ferry','tram'].includes(r.type)&&typeof r.line==='string'&&Number.isFinite(r.latitude)&&Number.isFinite(r.longitude)&&allowedProjected(r));
 if(!rows.length&&!live)throw Error('No matching vehicles in the map area.');
 if(!live){if(selected)choose(null);removeCars(simVehicles);vehicles=[];live=true}
 const old=new Map(vehicles.map(v=>[v.id,v])),fleet=[];
 const gap=data.asOf-data.previousAsOf;
 const previous=new Map(gap>0&&gap<=POLL_SECONDS*1500&&Array.isArray(data.previous)?data.previous.map(r=>[r.id,r]):[]);
 if(selected?.missing)old.set(selected.id,selected);
 for(const row of rows){
  let v=old.get(row.id);old.delete(row.id);
  if(!v){
   const l=lines.find(l=>l.n===row.line&&l.k===row.type&&l.n!=='10H')||{n:row.line,k:row.type,d:[row.destination||'Unknown',row.destination||'Unknown'],s:[],p:[],unmapped:true};
   const obj=bodies[modelFor(l)].clone(),pin=document.createElement('button');scene.add(obj);pinbox.append(pin);
   pin.className='pin';pin.style.background=color(l);pin.style.color=ink(l);pin.innerHTML=icon(l.k)+escapeHTML(l.n);
   const reverse=originIndex(l,row.destination)===0||normal(row.destination).includes(normal(l.d[1]));
   v={id:row.id,l,obj,pin,dir:reverse?-1:1,velocity:0,odometer:0,j:0,stop:0};
   pin.onclick=()=>choose(v,true)
  }
  v.missing=false;const firstFix=!v.fix;
  const prev=previous.get(row.id);
  if(firstFix&&prev&&allowedProjected(prev))setFix(v,{...row,latitude:prev.latitude,longitude:prev.longitude},data.previousAsOf);
  setFix(v,row,data.asOf,data.refreshInMs);
  if(firstFix&&v.matched&&!v.rejoin){const p=position(v.l,v.d);v.x=p.x;v.z=p.z}
  moveReport(v,0);fleet.push(v)
 }
 if(selected&&old.has(selected.id)){
  old.delete(selected.id);
  if(!selected.missing)toast('Your vehicle left the Västtrafik feed · Holding its last position');
  selected.missing=true;selected.velocity=0;selected.matched=false
 }
 removeCars(old.values());vehicles=fleet;lastFeed=data;feedUI();
 function allowedProjected(r){const {x,z}=projectReport(r);return x>-10200&&x<9800&&z>-11500&&z<10500}
}
let failure='',sourceEpoch=0;
function expired(){useSimulation((failure||'Estimates out of date')+' · Simulation restored')}
async function connect(requested){
 if(feedBusy)return;feedBusy=true;
 const epoch=sourceEpoch;
 let nextPoll=POLL_SECONDS*1000;
 try{
  const res=await fetch('/api/positions',{cache:'no-store',signal:AbortSignal.timeout(20000)});
  const data=await res.json();
  if(epoch!==sourceEpoch)return;
  if(data.configured===false){
   if(location.hostname==='127.0.0.1'&&location.port!=='18789'&&!requested)location.href='/setup';
   else toast('Västtrafik is not configured · Simulation active');
   return
  }
  if(!res.ok||!Array.isArray(data.positions))throw Error('unreachable');
  if(!Number.isFinite(data.asOf)||Math.abs(Date.now()-data.asOf)>60000)throw Error('stale');
  if(Number.isFinite(data.refreshInMs))nextPoll=clamp(data.refreshInMs,500,POLL_SECONDS*1000);
  if(live&&data.asOf<=lastFeed.asOf)return;
  const first=!live;applyReports(data);failure='';
  if(first){
   if(requested?.line){
    const same=vehicles.find(v=>v.id===requested.id&&v.l.n===requested.line&&v.l.k===requested.type);
    const v=same||vehicles.find(v=>v.l.n===requested.line&&v.l.k===requested.type&&v.dir===requested.dir)||vehicles.find(v=>v.l.n===requested.line&&v.l.k===requested.type);
    if(v){choose(v,true);restoreView(requested);toast(same?'Västtrafik estimate · Shared ride':requested.id?'Shared vehicle unavailable · Showing another estimate':'Västtrafik estimate · '+target(v))}
    else toast('No current estimate for this line')
   }else toast('Västtrafik estimates · '+vehicles.length+' vehicles')
  }
 }catch(e){
  if(epoch!==sourceEpoch)return;
  failure=e.message==='stale'?'Estimates out of date':e.message.startsWith('No matching')?'No vehicles in the map area':'Västtrafik unreachable';
  if(!live)toast(failure+' · Simulation active');
  else if(Date.now()-lastFeed.asOf>60000)expired();
  else toast(failure+' · Retrying')
 }finally{
  feedBusy=false;
  if(live&&epoch===sourceEpoch){
   clearTimeout(feedTimer);
   feedTimer=setTimeout(()=>connect(),nextPoll)
  }
 }
}
function feedDialog(){
 const status=live?vehicles.length+' estimates fetched at '+new Date(lastFeed.asOf).toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm'})+'. '+(lastFeed.unavailableModes?.length?'Unavailable modes include '+lastFeed.unavailableModes.join(', ')+'. ':'')+(lastFeed.truncatedModes?.length?'Results capped for '+lastFeed.truncatedModes.join(', ')+'.':''):'The positions, speeds and clock are simulated. You can switch to Västtrafik estimates when the local server is configured.';
 dialog('Vehicle data','<p>'+escapeHTML(status)+'</p><p>Trams, buses and ferries only. Commuter and regional trains are outside this map. All Västtrafik positions are estimates (0% measured GPS). Arrival times use matched operator reports when available, otherwise route distance and modelled speed. Platform assignments are approximate.</p><p>The map checks for estimates every '+POLL_SECONDS+' seconds. Motion usually trails the estimates by about one update to keep rides smooth. Västtrafik estimates locations between reported stops. These positions can differ from on-board GPS. The companion server needs a registered <a href="https://developer.vasttrafik.se/apis/13/v4" target="_blank" rel="noopener">Planera Resa v4</a> application.</p><button class="cta" id="linkFeed">'+(live?'Return to simulation':'Use Västtrafik estimates')+'</button>');
 click('linkFeed',()=>{$('dialog').close();if(live)useSimulation();else if(selected?.l.n==='10H'&&mode!=='map')toast('Historic 10H is simulation only');else connect(selected&&selected.l.n!=='10H'?{line:selected.l.n,type:selected.l.k,dir:selected.dir,ride:mode,view:seatType}:undefined)})
}
function describe(v){return v&&{id:v.id,line:v.l.n,type:v.l.k,destination:target(v),x:v.obj.position.x,z:v.obj.position.z,speed:v.stop?0:v.velocity,stop:v.stop?v.station:next(v)?.[1]||'',next:next(v)?.[1],distance:v.odometer,offset:deviation(v),at:v.at,source:v.report?'live':'simulation'}}
function advance(t,dt){
 if(tour){if(paused)tour+=dt*1000;else touring(t)}if(free()&&!document.querySelector('dialog[open]'))motionKeys(dt);
 trips.update(dt);
 if(live&&Date.now()-lastFeed.asOf>60000)expired();
 if(selected?.missing&&Date.now()-selected.at>=60000){
  const v=selected;focus.copy(v.obj.position);choose(null);toast('Vehicle no longer available')
 }
 const v=selected,velocity=v&&!v.stop?v.velocity:0;
 if(volume){volume.gain.setTargetAtTime(sound&&v&&mode!=='map'&&(live||!paused)?.028:0,audioCtx.currentTime,.12);hum.frequency.setTargetAtTime(58+velocity*8,audioCtx.currentTime,.16)}
 if(t-lastGraph<500)return;lastGraph=t;refreshBoard();sightings();
 $('alarm').hidden=!reminder||!v||!!(v.report&&!v.matched);
 if(!v)return;
 const station=next(v)?.[1];
 if(sound&&mode!=='map'&&!replay&&station&&station!==announced&&window.speechSynthesis){
  announced=station;
  const message=new SpeechSynthesisUtterance('Nästa hållplats, '+station);
  message.lang='sv-SE';window.speechSynthesis.cancel();window.speechSynthesis.speak(message)
 }
 if(reminder&&(!v.report||v.matched)){
  const dist=Math.abs(reminder.d-v.d);
  if(!reminder.alerted&&dist<180){chime();reminder.alerted=true;toast('Approaching '+reminder.name)}
  $('alarm').textContent=reminder.name+' · '+(dist<25?'Here':metres(dist))+'  ×';
  if(dist>180&&(reminder.dir!==v.dir||reminder.alerted))reminder=null
 }
 if(!paused||live)historyPoints.push(velocity);if(historyPoints.length>80)historyPoints.shift();

 const c=$('speedGraph').getContext('2d');c.clearRect(0,0,216,42);c.beginPath();c.strokeStyle='#7fbaff';c.lineWidth=3;
 historyPoints.forEach((v,i)=>c.lineTo(216-(historyPoints.length-1-i)*2.7,40-2.1*Math.min(18,v)));c.stroke()
}
function initializeTrips(data){
 simVehicles=vehicles;indexStops();feedUI();trips=initActivities({getGeography:()=>data,getVehicles:()=>vehicles.map(describe),getSelected:()=>describe(selected),select:id=>choose(vehicles.find(v=>v.id===id),true),ride:boardById,focus:go,getCenter:center,getStops:()=>places,getTime:()=>document.querySelector('time').textContent,getMode:()=>mode,platform,platformArrivals:id=>{
  const p=places.find(p=>p.id===id);
  return p?arrivals(vehicles,p).filter(a=>a.v.l.k==='tram').map(a=>({...describe(a.v),remaining:a.distance})):[]
 },leavePlatform:leaveFree,setPaused:p=>{if(p!==paused&&!live)$('pause').click()},toast,walk:(x,z)=>wander('walk',x,z)});
 updateLight(true);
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
  const cmd={c:cinematicRide,g:()=>trips.open(),t:()=>trips.open('ticket'),p:postcard,h:fold,r:surprise,'/':searchStops,m:overview,e:()=>{if(free())closestRide();else if(selected&&mode!=='map'){const p=selected.obj.position;wander('walk',p.x+4,p.z)}}};
  if(cmd[k]){e.preventDefault();cmd[k]()}
 });
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
 const q=new URLSearchParams(location.search);
 const l=lines.find(l=>l.n===q.get('line')&&(!q.has('type')||l.k===q.get('type')));
 const p=places.find(p=>p.name===q.get('stop')&&(!q.has('id')||p.id===q.get('id')||p.legacy===Number(q.get('id'))));
 const requested={line:q.get('line'),type:q.get('type')||l?.k,id:q.get('vehicle'),dir:q.get('dir')==='-1'?-1:1,view:q.get('view'),ride:q.get('ride')};
 if(q.has('from')&&(!l||originIndex(l,q.get('from'))<0)){
  choose(null);toast('Unknown stop on this line · '+q.get('from'));return
 }
 if(l){
  if(q.has('from')){
   boardAt(l,originIndex(l,q.get('from')),requested.dir);
   if(l.n!=='10H')toast('Starting in simulation · '+selected.station)
  }else{
   const v=vehicles.find(v=>v.l===l);
   if(q.has('metres'))v.d=clamp(Number(q.get('metres'))||0,0,l.len);
   v.dir=requested.dir;move(v,0);choose(v,true)
  }
  restoreView(requested)
 }else if(p)watchStop(p);
 else if(q.has('line')){choose(null);if(q.get('source')!=='operator')toast('Unknown line · '+q.get('line'))}
 if(q.has('flyover')){
  if(['night','day'].includes(q.get('flyover'))){manualLight=q.get('flyover')==='night';updateLight(true)}
  flyover()
 }
 if(q.get('source')==='operator'&&q.get('line')!=='10H')connect(requested.line?requested:{});
 else if(q.get('source')!=='simulation'&&!q.has('line')&&location.protocol!=='file:'){
  fetch('/api/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(cfg=>{if(cfg?.configured&&mode==='map'&&!live)connect()}).catch(()=>{})
 }
 if(['quiz','spot','race','music','dispatch','ticket','daily','stamps'].includes(q.get('activity')))trips.open(q.get('activity'))
}
function restoreView(r){
 if(r.view==='cinema'&&selected){if(!cinema)cinematicRide()}
 else if(r.view==='passenger')$('passenger').click();
 else if(r.view==='side')$('seat').click();
 else if(['driver','follow'].includes(r.ride))ride(r.ride)
}

async function start(){
 const [data,dem,extra]=await Promise.all([fetch('city.json').then(r=>r.json()),fetch('terrain.bin').then(r=>r.arrayBuffer()).then(buf=>new Int16Array(buf)),fetch('network.json').then(r=>r.json())]);network=extra;lines=[...data.lines,...extra.lines];
 $('status').textContent='Loading municipal imagery…';
 renderer=new T.WebGLRenderer({canvas:el,antialias:true,powerPreference:'high-performance'});scene=new T.Scene();scene.background=new T.Color(0xd9e8ef);scene.fog=new T.Fog(0xd9e8ef,950,2400);cam=new T.PerspectiveCamera(40,1,.35,7300);
 cabin=initCabin(cam,scene);resize();window.addEventListener('resize',resize);
 light=await world(data,scene,renderer,dem);buildVehicles();streets=streetNetwork(lines,position,scene);initLabels();controls();choose(null);home();initializeTrips(data);
 let last=performance.now(),upd=0;
 function animate(t){
  dt=clamp((t-last)/1000,0,.2);last=t;
  const delta=live?dt:paused?0:dt*speed;sim=live?Date.now():sim+delta*1000;
  for(const v of vehicles)move(v,v.report?dt:delta);advance(t,dt);recorder(t);
  if(t>upd){
   upd=t+200;
   const minute=Math.floor(sim/60000);
   if(lastMinute!==minute){
    lastMinute=minute;updateLight();
    document.querySelector('time').textContent=new Date(stockholmTime(new Date(sim))*1000).toISOString().slice(11,16)
   }
   updateCard()
  }
  camera();
  const fleet=replay?[...vehicles,replay.car]:vehicles;
  dressTrams(fleet,cam,night,target,color,ink);dressFleet(fleet,cam,target);
  pins();
  const track=mode==='map'||free()?focus:(replay?.car||selected).obj.position;streets(track.x,track.z,mode!=='map'||zoom<420);light.update(track.x,track.z,mode==='map'?zoom:200,dt,delta,vehicles);light.reflect(cam);renderer.render(scene,cam);requestAnimationFrame(animate)
 }
 animate(last);$('load').hidden=true
}
start().catch(e=>{console.error(e);$('status').textContent='The 3D map could not start. Enable WebGL 2 and reload in a modern browser.'})
