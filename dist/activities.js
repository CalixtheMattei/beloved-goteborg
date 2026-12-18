/** Original activities for the Beloved Göteborg map. All progress stays in this browser. */
export function initActivities(api) {
 const places=[
  ['Göteborgsoperan',-223,-523,'Which nearby feature helped inspire the opera house’s design?','The harbour','The football stadium','The botanical garden','Jan Izikowitz drew on both the harbour and the world of opera for this waterfront building.','the-goteborg-opera'],
  ['Götaplatsen',750,983,'Who stands in the fountain at the centre of this square?','Poseidon','Thor','Apollo','The figure of Poseidon faces Avenyn, with the art museum on the steps behind him.','gotaplatsen-cultural-centre'],
  ['Feskekörka',-549,556,'What was this church-shaped hall built to sell?','Fish and seafood','Flowers','Books','The fish market opened in 1874. Its pointed roof gave the “Fish Church” its name.','feskekorka'],
  ['Ullevi',1212,9,'Which event brought this stadium to Göteborg in 1958?','The FIFA World Cup','The Summer Olympics','The European Athletics Championships','Ullevi opened in May 1958 as a World Cup venue. Helsinki’s Olympic Stadium inspired the design.','ullevi-stadium'],
  ['Haga',-433,848,'Which treat made Café Husaren famous?','Giant cinnamon buns','Cardamom ice cream','Almond cakes','A single cinnamon bun at this café in Haga is big enough to share.','cafe-husaren'],
  ['Masthuggskyrkan',-1763,990,'When was this hilltop church completed?','1914','1714','1964','Architect Sigfrid Ericson designed this landmark on Stigberget in the National Romantic style.','masthuggskyrkan'],
  ['Universeum',1327,1164,'Which habitat can you walk through inside this science centre?','A tropical rainforest','An Arctic ice shelf','A salt desert','The warm, humid rainforest is home to monkeys, sloths and tropical birds.','universeum'],
  ['Liseberg',1591,1279,'Which animal is the mascot of this amusement park?','A rabbit','An elk','A seal','Kaninlandet, the park’s children’s area, is home to the Liseberg bunny.','liseberg-amusement-park'],
  ['Göteborgs konstmuseum',819,1051,'Which event was this art museum built for?','The 1923 Jubilee Exhibition','The 1958 World Cup','The 1995 World Athletics Championships','The museum’s monumental arches overlook Götaplatsen. The building dates from the 1923 exhibition.','gothenburg-museum-of-art'],
  ['Göteborgs stadsmuseum',-190,-60,'Whose building became the city museum?','The Swedish East India Company','The tram company','The postal service','The museum occupies an 18th-century trading house beside the canal.','museum-of-gothenburg'],
  ['Gamla Ullevi',782,-29,'What stood on this football ground in the late 1800s?','A cycling track','A railway depot','A concert hall','There was a velodrome here before the football stadium. The current arena opened in 2009.','gamla-ullevi-arena'],
  ['Kronhuset',-158,-191,'What was the original purpose of this 17th-century building?','A military storehouse','A theatre','A courthouse','The brick building once housed military supplies. Craftspeople now work in the neighbouring buildings.','kronhuset-and-kronhusbodarna'],
  ['Maritiman',-389,-383,'What makes this museum float?','Its collection of vessels','A pontoon garden','A converted bridge','At Packhuskajen, you can board historic ships to explore Göteborg’s maritime past.','maritiman-2'],
  ['Stenpiren',-625,-10,'Which landing is across the river on ferry 286?','Lindholmspiren','Klippan','Styrsö Bratten','The 286 shuttle connects Stenpiren and Lindholmspiren on opposite banks of the Göta älv.','https://www.vasttrafik.se/en/travel-planning/timetables/line/9011014528600000/']
 ];
 // Keep the daily locations independent of the named quiz artwork.
 const dailyPlaces=[
  ['Järntorget',-840,658],['Drottningtorget',284,-166],['Korsvägen',1180,1007],
  ['Lindholmen',-1490,-231],['Vasaplatsen',-13,910],['Brunnsparken',-22,-27],
  ['Lilla Bommen',-84,-403],['Domkyrkan',-224,231],['Kungsportsplatsen',63,295],
  ['Nordstan',59,-232],['Göta älv',-660,-424],['Heden',680,453]
 ];
 const points=[['Brunnsparken',-22,-27],['Drottningtorget',284,-166],['Järntorget',-840,658],['Korsvägen',1180,1007]];
 const types={tram:'Tram',bus:'Bus',ferry:'Ferry',train:'Train'};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const path={quiz:'M5 4h14v16H5z M8 8h8M8 12h3m2 3 2 2 4-5',daily:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',spot:'M7 3h10q2 0 2 3v10H5V6q0-3 2-3z M6 11h12M9 16l-4 5m10-5 4 5M8 19h8M8 14h.1m7.9 0h.1',race:'M15 4h-6m3 0v3m6 2 2-2m-8 5-3 3M5 14a7 7 0 1 1 14 0 7 7 0 1 1-14 0Z',music:'M4 10v5m4-8v10m4-14v18m4-13v8m4-6v4',dispatch:'M5 5h14m-14 7h14m-14 7h14M8 3v4m8 3v4m-6 3v4',ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',stamps:'M6 4h12v16l-6-4-6 4z',close:'M6 6l12 12M6 18 18 6',home:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'};
 const glyph=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path[k]+'"/></svg>';
 const list=[['quiz','City quiz','Discover four local landmarks'],['daily','Where in Göteborg?','Pin three aerial views each day'],['spot','Tram watch','Find a ride near four platforms'],['race','The 15-second dash','Pick the vehicle that goes farther'],['music','Harbour radio','Turn vehicle speeds into music'],['dispatch','Dispatch board','Find standouts on the network'],['ticket','Ticket press','Print a souvenir of your ride'],['stamps','My collection','Browse your stamps and tickets']];
 const dialog=document.createElement('dialog');dialog.id='gbg-trips';dialog.setAttribute('aria-labelledby','gt-title');
 dialog.innerHTML='<header class="gt-head"><button type="button" class="gt-icon" data-act="home" aria-label="All side trips">'+glyph('home')+'</button><h2 id="gt-title">Side trips</h2><button type="button" class="gt-icon" data-act="close" aria-label="Close side trips">'+glyph('close')+'</button></header><div class="gt-body"></div>';
 document.body.append(dialog);
 const root=dialog.querySelector('.gt-body'),title=dialog.querySelector('#gt-title'),by=id=>root.querySelector('[data-ui="'+id+'"]');
 const key='gbg-sidetrips-v1';let data={visited:[],tickets:[],high:0,correct:0,played:0,daily:{},race:0,rounds:0},storage=true;
 try{const p=JSON.parse(localStorage.getItem(key));if(p&&Array.isArray(p.visited)&&Array.isArray(p.tickets))data={...data,...p}}catch{storage=false}
 function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{storage=false}}
 let view='',run=null,timer=0,currentTicket=null,sound=null,dailyMap=null;
 function shutSound(){if(sound){clearInterval(sound.timer);sound.ctx?.close().catch(()=>{});sound=null}}
 function close(){if(view==='spot')api.leavePlatform();shutSound();view='';run=null;if(dialog.open)dialog.close()}
 function draw(name,content,refocus=true){
  if(view==='spot'&&name!=='spot')api.leavePlatform();
  dialog.classList.toggle('platform',name==='spot');
  view=name;title.textContent=list.find(item=>item[0]===name)?.[1]||'Side trips';
  dialog.querySelector('[data-act="home"]').hidden=name==='home';
  root.innerHTML=content;
  if(!dialog.open)dialog.showModal();
  if(refocus){dialog.scrollTop=0;root.scrollTop=0;title.tabIndex=-1;title.focus({preventScroll:true})}
 }
 const button=(act,txt,cls='')=>'<button type="button" data-act="'+act+'" class="gt-btn '+cls+'">'+txt+'</button>';
 const label=v=>esc((types[v.type]||v.type)+' '+v.line),name=v=>label(v)+' · '+esc(v.destination||'On route');
 const units=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
 const cars=()=>api.getVehicles().filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.z));
 const source=vs=>!vs.length?'No services':vs.every(v=>v.source==='live')?'Västtrafik estimates':vs.some(v=>v.source==='live')?'Live and simulated vehicles':'Simulated vehicles';
 const row=(head,body)=>'<div class="gt-stat"><small>'+head+'</small><b>'+body+'</b></div>';
 const media=(url,caption)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+caption+'</a>';
 const shuffled=(arr,rng=Math.random)=>{let a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 data.rounds=Math.max(data.rounds,data.race);
 const dkey=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Stockholm'});
 const seeded=s=>{let seed=5381;for(const c of s)seed=(seed*33+c.charCodeAt(0))>>>0;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)};
 const empty=()=>'<p>There are no vehicles in the current view. Try the simulation or check again later.</p>'+button('home','All side trips');
 function pendingQuiz(){
  const q=data.quiz;
  return q&&Array.isArray(q.questions)&&q.questions.length===4&&q.questions.every(i=>Number.isInteger(i)&&places[i])&&Number.isInteger(q.i)&&q.i>0&&q.i<4&&Number.isInteger(q.score)&&q.score>=0&&q.score<=q.i?q:null
 }
 function home(){shutSound();run=null;draw('home','<div class="gt-summary">'+row('Landmarks',data.visited.length+' / '+places.length)+row('Best quiz',data.high+' / 4')+row('Souvenirs',data.tickets.length)+'</div><div class="gt-list">'+list.map(([id,n,d])=>button(id,'<span class="gt-symbol">'+glyph(id)+'</span><span><b>'+n+'</b><small>'+(id==='quiz'&&pendingQuiz()?'Continue at question '+(data.quiz.i+1)+' of 4':d)+'</small></span>','gt-choice')).join('')+'</div><small class="gt-foot">'+(storage?'Progress is saved in this browser.':'Progress is available for this visit only.')+'</small>')}
 // Draw small local map views from the same public orthophoto tiles as the city model.
 const pics=new Map();
 function imageTile(i,j){
  const key='aerial/'+i+'-'+j+'.jpg';if(pics.has(key))return pics.get(key);
  const image=new Image();image.src=document.getElementById('tile-'+key)?.textContent||key;
  const ready=image.decode().then(()=>image).catch(()=>null);
  pics.set(key,ready);if(pics.size>6)pics.delete(pics.keys().next().value);return ready
 }
 async function crop(el,x,z,width){
  const c=el.getContext('2d'),height=width*el.height/el.width,left=x-width/2,top=z-height/2;
  c.fillStyle='#213957';c.fillRect(0,0,el.width,el.height);
  const tasks=[];
  for(let i=0;i<6;i++)for(let j=0;j<5;j++){
   const dx=i*1000-3200-left,dz=j*1000-2500-top;
   if(dx>=width||dz>=height||dx<=-1000||dz<=-1000)continue;
   tasks.push(imageTile(i,j).then(img=>{if(img&&el.isConnected)c.drawImage(img,dx*el.width/width,dz*el.width/width,1000*el.width/width+.5,1000*el.width/width+.5)}))
  }
  await Promise.all(tasks)
 }
 function photo(name){return '<div class="gt-photo"><canvas data-ui="photo" width="780" height="290" role="img" aria-label="'+esc(name)+'"></canvas><small>Göteborgs Stad · 2025</small></div>'}
 function quiz(){
  const p=run.questions[run.i],item=places[p],choices=run.choices=shuffled([4,5,6]);
  draw('quiz','<div class="gt-caption"><span>Question '+(run.i+1)+' of 4</span><span>'+run.score+' correct</span></div>'+photo(item[0])+'<p class="gt-place">'+item[0]+'</p><h3>'+item[3]+'</h3><div class="gt-list">'+choices.map(i=>button('answer-'+i,item[i],'gt-answer')).join('')+'</div><div data-ui="feedback" aria-live="polite"></div>');
  crop(by('photo'),item[1],item[2],item[0]==='Ullevi'?815:530)
 }
 function answer(i){
  if(view!=='quiz'||run.answered)return;
  run.answered=true;const id=run.questions[run.i],p=places[id],correct=i===4,fresh=!data.visited.includes(id);
  if(correct){run.score++;data.correct++}
  data.played++;if(fresh)data.visited.push(id);data.high=Math.max(data.high,run.score);
  data.quiz=run.i<3?{questions:run.questions,i:run.i+1,score:run.score}:null;save();
  for(const el of root.querySelectorAll('.gt-answer')){
   el.disabled=true;if(el.dataset.act==='answer-4'){el.classList.add('gt-right');el.textContent='✓ '+el.textContent}else if(el.dataset.act==='answer-'+i){el.classList.add('gt-wrong');el.textContent='× '+el.textContent}
  }
  root.querySelector('.gt-caption span:last-child').textContent=run.score+' correct';
  by('feedback').innerHTML='<p><b>'+(correct?'Correct!':'The answer is '+p[4]+'.')+'</b> '+p[7]+'</p><div class="gt-caption">'+media(p[8].startsWith('https:')?p[8]:'https://www.goteborg.com/en/places/'+p[8],p[8].startsWith('https:')?'Västtrafik':'Göteborg & Co')+'<span>'+(fresh?'New stamp':'Stamp collected')+'</span></div><div class="gt-actions">'+button('visit-'+id,'See on map')+button('advance',run.i===3?'See results':'Next question','gt-main')+'</div>';
  root.querySelector('[data-act="advance"]').focus()
 }
 function advance(){
  if(!run?.answered)return;
  if(++run.i<4){run.answered=false;quiz();return}
  draw('quiz','<p class="gt-result">'+run.score+' / 4</p><h3>'+['A few places to revisit','One right answer','Halfway there','Great local knowledge','A perfect round'][run.score]+'</h3><p>You’ve visited '+data.visited.length+' of '+places.length+' landmarks. Unseen places come first in your next round.</p>'+run.questions.map(i=>button('visit-'+i,glyph('daily')+places[i][0],'gt-choice')).join('')+'<div class="gt-actions">'+button('stamps','Stamp book')+button('quiz','Play again','gt-main')+'</div>')
 }
 function beginQuiz(){
  const q=pendingQuiz();
  if(q){run={...q,answered:false};quiz();return}
  const pool=shuffled(places.map((_,i)=>i)).sort((a,b)=>Number(data.visited.includes(a))-Number(data.visited.includes(b)));
  run={questions:pool.slice(0,4),i:0,score:0,answered:false};quiz()
 }
 function daily(){
  const d=run,place=dailyPlaces[d.questions[d.i]];
  draw('daily','<div class="gt-caption"><span>'+d.day+' · View '+(d.i+1)+' of 3</span><span>'+d.total+' pts</span></div>'+photo('Mystery location, north at the top')+'<p>Where is the centre of this photo? Set a pin on the map or use the arrow keys.</p><canvas class="gt-map" tabindex="0" aria-label="Map of central Göteborg. Arrow keys move the pin. Press Enter to submit." data-ui="map" width="820" height="452"></canvas><div data-ui="result" aria-live="polite"></div>'+button('guess','Check pin','gt-main'));
  crop(by('photo'),place[1],place[2],720);
  const m=by('map');m.onpointerdown=e=>{if(d.checked)return;const b=m.getBoundingClientRect();d.pin=[(e.clientX-b.left)/b.width*4400-2200,(e.clientY-b.top)/b.height*2425-950];m.focus({preventScroll:true});plot()};
  m.onkeydown=e=>{
   if(d.checked)return;if(e.key==='Enter'){e.preventDefault();guess();return}
   const [dx,dz]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key]||[0,0];
   if(dx||dz){e.preventDefault();const step=e.shiftKey?150:35;d.pin=[Math.max(-2200,Math.min(2200,d.pin[0]+step*dx)),Math.max(-950,Math.min(1475,d.pin[1]+step*dz))];plot()}
  };
  plot()
 }
 function plot(){
  const m=by('map'),c=m.getContext('2d'),d=run;
  const to=(x,z)=>[(x+2200)*820/4400,(z+950)*452/2425];
  if(!dailyMap){
   dailyMap=document.createElement('canvas');dailyMap.width=m.width;dailyMap.height=m.height;
   const c=dailyMap.getContext('2d'),geo=api.getGeography?.();
   c.fillStyle='#162b43';c.fillRect(0,0,820,452);
   c.save();c.scale(820/4400,452/2425);c.translate(2200,950);
   const trace=p=>{for(let j=0;j<p.length;j++)j?c.lineTo(p[j][0],p[j][1]):c.moveTo(p[j][0],p[j][1])};
   if(geo?.w?.length){
    c.fillStyle='#24628b';
    for(const rings of geo.w){c.beginPath();for(const ring of rings){trace(ring);c.closePath()}c.fill('evenodd')}
   }else{
    const route=(p,w)=>{c.beginPath();trace(p);c.strokeStyle='#24628b';c.lineWidth=w;c.lineJoin='round';c.stroke()};
    route([[-2250,410],[-1470,388],[-890,108],[-635,-93],[-501,-359],[-160,-614],[205,-969]],275);
    route([[-600,-11],[-300,20],[-64,-14],[280,-135],[695,-125],[1090,-142]],42);
    route([[-326,-73],[-606,42],[-722,407],[-522,585],[-140,506],[221,298],[368,42],[354,-144]],53)
   }
   for(const kind of [0,1]){
    c.beginPath();for(const [k,path] of geo?.paths||[])if(k===kind)trace(path);
    c.strokeStyle=kind?'#506b85':'#334e69';c.lineWidth=kind?9:5;c.lineJoin='round';c.stroke()
   }
   const stops=api.getStops?.()||[];
   c.fillStyle='#7fa4c4';for(const st of stops){c.beginPath();c.arc(st.x,st.z,8,0,Math.PI*2);c.fill()}
   c.restore();
   c.font='600 20px system-ui';c.fillStyle='#e3f2ff';c.textAlign='center';c.strokeStyle='#0f2239';c.lineWidth=5;c.lineJoin='round';
   for(const [name,x,z] of [['Lindholmen',-1450,-280],['Nordstan',35,-400],['Haga',-540,930],['Heden',680,453],['Gårda',1690,154],['Korsvägen',1250,1090],['Masthugget',-1705,875]]){
    c.strokeText(name,...to(x,z));c.fillText(name,...to(x,z))
   }
   c.fillStyle='#d3ebff';c.fillText('N',790,36);c.font='500 17px system-ui';c.fillText('Göta älv',...to(-1080,195))
  }
  c.drawImage(dailyMap,0,0);
  let p=to(...d.pin);const drawPin=(p,col)=>{c.beginPath();c.arc(...p,13,0,2*Math.PI);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke()};
  if(d.checked){const item=dailyPlaces[d.questions[d.i]],q=to(item[1],item[2]);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle='#f9de8e';c.lineWidth=3;c.setLineDash([6,5]);c.stroke();c.setLineDash([]);drawPin(q,'#12b594')}
  drawPin(p,'#ffb833')
 }
 function guess(){
  if(view!=='daily'||run.checked)return;
  const d=run,i=d.questions[d.i],p=dailyPlaces[i],dist=Math.hypot(p[1]-d.pin[0],p[2]-d.pin[1]),pts=Math.round(1000*Math.exp(-dist/490));
  d.total+=pts;d.checked=true;d.results.push([i,Math.round(dist),pts]);plot();
  by('result').innerHTML='<p><b>'+p[0]+'</b> · '+units(dist)+' away · +'+pts+' pts</p>';
  const b=root.querySelector('[data-act="guess"]');b.dataset.act='nextpin';b.textContent=d.i===2?'See results':'Next view';b.focus()
 }
 function nextPin(){
  if(!run?.checked)return;
  if(++run.i<3){run.checked=false;run.pin=[0,0];daily();return}
  const d=run;data.daily[d.day]=Math.max(d.total,data.daily[d.day]||0);save();
  draw('daily','<p class="gt-result">'+d.total+' / 3,000</p><p>'+d.day+' · Personal best '+data.daily[d.day]+' pts</p>'+d.results.map(([i,m,pts])=>button('land-'+i,'<span><b>'+dailyPlaces[i][0]+'</b><small>'+units(m)+' away · '+pts+' pts</small></span>','gt-choice')).join('')+'<div class="gt-actions">'+button('retry','Try again')+button('share','Copy challenge','gt-main')+'</div><small class="gt-foot">The link includes only the challenge date. Site access is required.</small><div data-ui="link"></div>')
 }
 function beginDaily(day=dkey()){
  run={day,questions:shuffled(dailyPlaces.map((_,i)=>i),seeded(day)).slice(0,3),i:0,pin:[0,0],checked:false,total:0,results:[]};daily()
 }
 async function share(){
  if(location.protocol==='file:'){by('link').textContent='Open the hosted site to copy a shareable challenge link.';return}
  const url=new URL(location.origin+location.pathname);url.searchParams.set('gbgDay',run.day);
  try{await navigator.clipboard.writeText(url.href);root.querySelector('[data-act="share"]').textContent='Link copied'}catch{if(by('link')){by('link').innerHTML='<input aria-label="Challenge link" readonly>';let f=by('link').firstChild;f.value=url.href;f.select()}}
 }
 function spot(n=0,existing){
  const pt=points[n],platform=existing||api.platform(pt[0]);
  const vs=api.platformArrivals(platform?.id).slice(0,3);
  run={n,ids:vs.map(v=>v.id),platform};
  draw('spot','<div class="gt-tabs">'+points.map(([s],i)=>button('platform-'+i,s,i===n?'gt-active':'')).join('')+'</div><p class="gt-place">'+esc(platform?.name||pt[0])+' · '+source(vs)+'</p>'+vs.map((v,i)=>button('ride-'+i,'<span><b>'+name(v)+'</b><small data-ui="near'+i+'">'+units(v.remaining)+' away</small></span><b>Ride</b>','gt-choice')).join('')+(!vs.length?'<p>No tram approaching this stop.</p>':'')+'<div class="gt-actions">'+button('platform-'+n,'Recenter')+button('walk','Walk here','gt-main')+'</div>')
 }
 function dispatch(){
  const vs=cars().filter(v=>v.source!=='live'||Date.now()-v.at<=30000),p=api.getCenter(),used=new Set();
  const categories=[['Closest to schedule',v=>Number.isFinite(v.offset)?-Math.abs(v.offset):-Infinity,v=>v.offset===0?'On time':Math.abs(v.offset)+' s '+(v.offset>0?'late':'early')],['Fastest now',v=>v.speed,v=>Math.round(v.speed*3.6)+' km/h'],['Closest to the camera',v=>-Math.hypot(v.x-p.x,v.z-p.z),v=>units(Math.hypot(v.x-p.x,v.z-p.z))],['Farthest north',v=>-v.z,v=>v.stop||v.destination],['Farthest west',v=>-v.x,v=>v.stop||v.destination],['Slowest moving',v=>v.speed>.1?-v.speed:-Infinity,v=>Math.round(v.speed*3.6)+' km/h']];
  run={ids:[]};let rows='';
  for(const [what,score,val] of categories){
   const v=vs.filter(v=>!used.has(v.id)&&Number.isFinite(score(v))).sort((a,b)=>score(b)-score(a))[0];if(!v)continue;
   used.add(v.id);run.ids.push(v.id);rows+=button('ride-'+(run.ids.length-1),'<span><small>'+what+' · '+esc(val(v))+'</small><b>'+name(v)+'</b></span><b>Ride</b>','gt-choice')
  }
  draw('dispatch',(rows?'<p>'+source(vs)+' · '+esc(api.getTime())+'</p>'+rows:'<p>No fresh reports available.</p>')+button('dispatch','Refresh snapshot','gt-main'))
 }
 function race(){
  let vs=shuffled(cars().filter(v=>v.speed>.25&&Number.isFinite(v.distance)));
  if(vs.length<2){run=null;draw('race','<p>Waiting for two moving services. Operator speed needs two position reports.</p>'+button('race','Check again'));return}
  const pair=[vs[0],vs.find(v=>v.line!==vs[0]?.line)||vs[1]].filter(Boolean);
  run={ids:pair.map(v=>v.id),pair,elapsed:0};
  draw('race','<p class="gt-place">'+source(pair)+'</p><h3>Which ride will travel farther in 15 seconds?</h3><p>Choose one to begin. The race uses movement along each route.</p>'+pair.map((v,i)=>button('pick-'+i,'<span><b>'+name(v)+'</b><small>'+Math.round(v.speed*3.6)+' km/h</small></span>','gt-choice')).join('')+button('race','New pairing'))
 }
 function pick(i){
  const pool=cars(),vs=run.ids.map(id=>pool.find(v=>v.id===id));if(vs.some(v=>!v)){race();return}
  run.pick=i;run.elapsed=0;run.began=performance.now();run.start=vs.map(v=>v.distance);run.sources=vs.map(v=>v.source);run.vs=vs;run.d=[0,0];run.running=true;api.setPaused(false);
  draw('race','<p class="gt-result" data-ui="clock">15.0 s</p>'+vs.map((v,j)=>'<p><b>'+name(v)+'</b>'+(i===j?' · Your pick':'')+'</p><progress data-ui="bar'+j+'" max="100" value="0"></progress><small data-ui="metres'+j+'">0 m</small>').join('')+'<div aria-live="polite" data-ui="winner"></div>')
 }
 function finishRace(text){
  run.running=false;run.result=text;by('winner').innerHTML='<h3>'+text+'</h3><p>'+data.race+' wins in '+data.rounds+' completed rounds</p>'+button('race','Race again','gt-main')+button('copyrace','Copy result')
 }
 function raceUpdate(dt){
  run.elapsed=(performance.now()-run.began)/1000;
  const vs=cars(),both=run.ids.map(id=>vs.find(v=>v.id===id));
  for(let i=0;i<2;i++){
   const v=both[i],d=v?.distance-run.start[i];
   if(!v||v.source!==run.sources[i]||!Number.isFinite(d)||d<run.d[i]-.2||(!Number.isFinite(v.at)&&v.source==='live')){finishRace('The route changed. This round is void.');return}
   run.d[i]=d
  }
  by('clock').textContent=Math.max(0,15-run.elapsed).toFixed(1)+' s';
  for(let i=0;i<2;i++){const m=by('bar'+i);m.max=Math.max(80,...run.d);m.value=run.d[i];by('metres'+i).textContent=units(run.d[i])}
  if(run.elapsed>=15){
   const diff=run.d[run.pick]-run.d[1-run.pick];
   data.rounds++;if(diff>3)data.race++;save()
   finishRace(Math.abs(diff)<=3?'Photo finish · Draw':(diff>0?'Your ride won':'Your ride lost')+' by '+units(Math.abs(diff)))
  }
 }
 function music(){
  shutSound();const vs=cars(),selected=api.getSelected(),band=['tram','bus','ferry'].map(k=>selected?.type===k?selected:shuffled(vs.filter(v=>v.type===k))[0]).filter(Boolean);
  run={band,muted:new Set()};
  draw('music',band.length?'<p>Each vehicle plays a different part. Faster rides add more notes. Tap a part to mute it.</p>'+band.map((v,i)=>button('mute-'+i,'<span class="gt-symbol">'+glyph('music')+'</span><span><b>'+label(v)+'</b><small data-ui="tone'+i+'">'+esc(v.destination)+'</small></span><b data-ui="part'+i+'">On</b>','gt-choice')).join('')+'<div class="gt-actions">'+button('music','Reshuffle')+button('playmusic','Play','gt-main')+'</div><p data-ui="audio" aria-live="polite"></p>':empty())
 }
 function play(){
  const btn=root.querySelector('[data-act="playmusic"]');
  if(sound){shutSound();btn.textContent='Play';return}
  try{
   const ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});
   sound={ctx,beat:0,timer:null};btn.textContent='Stop';
   const tick=()=>{if(!sound||document.hidden)return;let a=sound.beat++%16,pool=cars();
    run.band.forEach((v,i)=>{
     let now=pool.find(o=>o.id===v.id);
     if(!now){by('tone'+i).textContent='Waiting for signal';return}
     const n=now.speed>10?8:now.speed>5?4:now.speed>.1?2:1;
     by('tone'+i).textContent=Math.round(now.speed*3.6)+' km/h · '+n+(n===1?' note':' notes')+' per bar';
     if(run.muted.has(i)||(a+i)%(16/n)!==0)return;
     let wave=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
     wave.type=i===1?'triangle':'sine';wave.frequency.value=[220,110,330][i]*[1,1.125,1.5,1.25][(Math.floor(a/4)+Math.floor(sound.beat/32))%4]*Math.pow(2,Math.min(12,Math.floor(now.speed))/12);
     gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.062,t+.016);gain.gain.exponentialRampToValueAtTime(.0001,t+.43);
     wave.connect(gain);gain.connect(ctx.destination);wave.start(t);wave.stop(t+.45)
    })
   };tick();sound.timer=setInterval(tick,160)
  }catch{shutSound();btn.textContent='Play';by('audio').textContent='Audio is unavailable in this browser.'}
 }
 function ticket(saved){
  const v=api.getSelected()||cars()[0];
  if(!saved&&!v){draw('ticket',empty());return}
  const t=currentTicket=saved||{n:String(v.line),type:v.type,to:v.destination||'Göteborg',time:api.getTime(),day:dkey(),source:v.source,ref:Math.random().toString(36).slice(2,8).toUpperCase()};
  if(!saved){data.tickets.unshift(t);data.tickets.length=Math.min(30,data.tickets.length);save()}
  draw('ticket','<canvas class="gt-ticket" data-ui="card" width="1000" height="640" role="img" aria-label="'+esc('Souvenir of '+t.type+' '+t.n+' towards '+t.to)+'"></canvas><div class="gt-actions">'+button('stamps','My tickets')+button('download','Save PNG','gt-main')+'</div><small class="gt-foot">The latest 30 souvenirs are kept in this browser. These are not travel passes.</small>');
  let c=by('card').getContext('2d');
  function text(s,x,y,size,weight=600,colour='#15283c',max=900){c.fillStyle=colour;c.font=weight+' '+size+'px DM, sans-serif';c.fillText(String(s),x,y,max)}
  c.fillStyle='#ffdc87';c.fillRect(0,0,1000,640);
  text('BELOVED GÖTEBORG',48,72,37,850);text(t.day,744,70,34,600);
  c.fillStyle='#295580';c.fillRect(0,112,1000,199);c.fillStyle='#f9c978';c.beginPath();c.arc(757,193,52,0,Math.PI*2);c.fill();
  c.fillStyle='#142c47';const rng=seeded(t.ref);
  for(let i=0;i<40;i++){const h=20+rng()*60;c.fillRect(i*26,287-h,25,h)}
  c.fillStyle='#72afc3';c.fillRect(0,282,1000,29);c.strokeStyle='#e7e1ca';c.lineWidth=7;
  c.beginPath();c.moveTo(0,235);c.lineTo(1000,235);for(let x of [180,483]){c.moveTo(x,282);c.lineTo(x,130);c.lineTo(x-125,235);c.moveTo(x,130);c.lineTo(x+125,235)}c.stroke();
  c.fillStyle='#f5ecd0';c.fillRect(244,186,188,43);c.fillStyle='#297dc2';c.fillRect(244,217,188,13);c.fillStyle='#25435a';for(let j=0;j<10;j++)c.fillRect(250+j*18,192,14,19);
  text((types[t.type]||t.type)+' '+t.n,48,388,36,700);text(t.time,814,390,40,700);text(t.to,45,474,70,800,'#14283e',900);
  c.strokeStyle='#544934';c.lineWidth=2;c.setLineDash([12,10]);c.beginPath();c.moveTo(0,524);c.lineTo(1000,524);c.stroke();
  text('SOUVENIR ONLY   ·   '+(t.source==='live'?'ESTIMATED':'SIMULATED')+' RIDE',48,592,29,700);text('#'+t.ref,792,592,30,650)
 }
 function stamps(){
  const chosen=new Set(data.visited);
  draw('stamps','<p class="gt-place">Landmarks · '+chosen.size+' / '+places.length+'</p><div class="gt-stamps">'+places.map((p,i)=>chosen.has(i)?button('visit-'+i,glyph('stamps')+p[0],'gt-collected'):'<span>Unvisited</span>').join('')+'</div>'+button('quiz','Collect more stamps','gt-main')+'<p class="gt-place">Souvenirs · '+data.tickets.length+'</p>'+(data.tickets.map((t,i)=>button('kept-'+i,'<span><b>'+esc((types[t.type]||'Ride')+' '+t.n+' · '+t.to)+'</b><small>'+esc(t.day+' · '+t.time)+'</small></span>','gt-choice')).join('')||button('ticket','Make a ticket')))
 }
 function open(name='home'){
  shutSound();run=null;
  ({quiz:beginQuiz,daily:beginDaily,race,dispatch,spot,music,stamps,ticket,home}[name]||home)()
 }
 function update(dt){
  if(!dialog.open)return;
  if(view==='race'&&run?.running){raceUpdate(dt);return}
  if(view==='spot'&&run){
   timer+=dt;if(timer<.5)return;timer=0;
   const vs=api.platformArrivals(run.platform?.id).slice(0,3);
   if(run.ids.join()!==vs.map(v=>v.id).join()){spot(run.n,run.platform);return}
   vs.forEach((v,i)=>by('near'+i).textContent=units(v.remaining)+' away')
  }
 }
 dialog.addEventListener('click',e=>{
  if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();return}
  const el=e.target.closest('button[data-act]');if(!el)return;
  const [a,s]=el.dataset.act.split('-'),i=Number(s);
  if(a==='close')close();
  else if(a==='answer')answer(i);
  else if(a==='advance')advance();
  else if(a==='visit'){const p=places[i];close();api.focus(p[1],p[2],340);api.toast(p[0])}
  else if(a==='land'){const p=dailyPlaces[i];close();api.focus(p[1],p[2],340);api.toast(p[0])}
  else if(a==='retry')beginDaily(run.day);
  else if(a==='copyrace'){
   const text='Göteborg · 15-second dash · '+run.result+' · '+run.pair.map((v,i)=>v.line+' '+units(run.d[i])).join(' vs ');
   if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>el.textContent='Copied').catch(()=>prompt('Copy result',text));else prompt('Copy result',text)
  }
  else if(a==='guess')guess();
  else if(a==='nextpin')nextPin();
  else if(a==='share')share();
  else if(a==='pick')pick(i);
  else if(a==='ride'){const id=run.ids[i];if(cars().some(v=>v.id===id)){close();api.ride(id)}else{el.disabled=true;el.textContent='No longer available'}}
  else if(a==='walk'){const p=run.platform;close();if(p)api.walk(p.x,p.z)}
  else if(a==='platform')spot(i);
  else if(a==='playmusic')play();
  else if(a==='mute'){if(run.muted.has(i))run.muted.delete(i);else run.muted.add(i);el.setAttribute('aria-pressed',String(run.muted.has(i)));by('part'+i).textContent=run.muted.has(i)?'Muted':'On'}
  else if(a==='download'){const link=document.createElement('a');link.download='Goteborg-'+currentTicket.ref+'.png';link.href=by('card').toDataURL('image/png');link.click()}
  else if(a==='kept')ticket(data.tickets[i]);
  else open(a)
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});dialog.addEventListener('close',()=>{if(!dialog.open)shutSound()});
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 const challenge=new URLSearchParams(location.search).get('gbgDay');if(challenge&&/^\d{4}-\d{2}-\d{2}$/.test(challenge))beginDaily(challenge);
 return {open,close,update}
}
