/** A north-up, metre-based view of the same routes used by the 3D scene. */
export function openOverview({lines, selected, vehicles = [], focus, board, position}) {
  const prior = document.getElementById('gbg-overview');
  if (prior?.open) return;
  if (prior) prior.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'gbg-overview';
  dialog.setAttribute('aria-labelledby', 'go-title');
  dialog.innerHTML = `
  <style>
    #gbg-overview{margin:auto;padding:0;inset:0;position:fixed;color-scheme:dark;box-sizing:border-box;
      width:min(1090px,96vw);max-width:100vw;height:min(840px,91vh);height:min(840px,91dvh);max-height:100dvh;
      overflow:auto;overscroll-behavior:contain;background:#101b2f;color:#f7fbff;border:1px solid #405069;
      border-radius:20px;box-shadow:0 12px 64px #01081777;font:500 14px/1.35 DM,system-ui,sans-serif}
    #gbg-overview[open]{display:grid;grid-template-rows:auto minmax(185px,1fr) auto}
    #gbg-overview::backdrop{background:#09142788;backdrop-filter:blur(4px)}
    #gbg-overview *{box-sizing:border-box}
    #gbg-overview [hidden]{display:none!important}
    #gbg-overview :is(button,select){font:650 14px/1.2 DM,system-ui,sans-serif;height:44px;
      border-radius:11px;padding:0 14px;color:#f6faff;background:#233550;min-width:0;
      border:1px solid #ffffff12;cursor:pointer;white-space:nowrap;margin:0}
    #gbg-overview button{display:inline-flex;align-items:center;justify-content:center;flex:none}
    #gbg-overview select{max-width:100%;text-overflow:ellipsis}
    #gbg-overview :is(button,select):hover{background:#304969}
    #gbg-overview :is(button,select,canvas,a):focus-visible{outline:3px solid #7ac5ff;outline-offset:1px}
    #gbg-overview canvas:focus-visible{outline-offset:-3px}
    #gbg-overview .go-top,#gbg-overview .go-bottom{display:flex;align-items:center;gap:10px;padding:14px 17px}
    #gbg-overview #go-title{font:720 21px/1.2 DM,system-ui,sans-serif;letter-spacing:-.4px;margin:0 auto 0 0}
    #gbg-overview #go-line{width:min(42vw,420px)}
    #gbg-overview .go-icon{padding:0;width:44px;font-size:23px}
    #gbg-overview .go-stage{position:relative;overflow:hidden;isolation:isolate;min-width:0;background:#233950}
    #gbg-overview canvas{display:block;width:100%;height:100%;position:absolute;inset:0;cursor:crosshair;touch-action:none}
    #gbg-overview canvas:active{cursor:grabbing}
    #gbg-overview .go-zoom{position:absolute;right:13px;top:13px;display:grid;gap:5px}
    #gbg-overview .go-zoom button{background:#101b2ff5;box-shadow:0 2px 6px #0003}
    #gbg-overview .go-zoom button:hover{background:#345277}
    #gbg-overview .go-key,#gbg-overview .go-credit{position:absolute;background:#0c192ded;font-size:12px;
      padding:6px 9px;border-radius:8px;display:flex;align-items:center;gap:6px;max-width:calc(100% - 18px);flex-wrap:wrap}
    #gbg-overview .go-key{top:13px;left:13px;pointer-events:none;max-width:calc(100% - 84px)}
    #gbg-overview .go-key span{display:inline-flex;align-items:center;gap:5px}
    #gbg-overview .go-key i{width:13px;height:4px;background:var(--swatch);border-radius:8px}
    #gbg-overview .go-credit{bottom:7px;right:8px;font-size:11px;gap:3px 6px;background:#0c192dd9}
    #gbg-overview .go-credit a{color:inherit;text-decoration:underline;text-underline-offset:2px}
    #gbg-overview #go-detail{flex:1;min-width:0;color:#bdcce0;font:500 13px/1.4 DM,system-ui,sans-serif}
    #gbg-overview #go-stop{flex:1;max-width:330px}
    #gbg-overview #go-board{background:#176ee7}
    #gbg-overview #go-board:hover{background:#267ff6}
    @media(max-width:750px){
      #gbg-overview{width:100%;height:100vh;height:100dvh;border:0;border-radius:0}
      #gbg-overview .go-top,#gbg-overview .go-bottom{flex-wrap:wrap;gap:8px;padding:10px 12px}
      #gbg-overview .go-top{padding-top:max(9px,env(safe-area-inset-top))}
      #gbg-overview .go-bottom{padding-bottom:max(11px,env(safe-area-inset-bottom))}
      #gbg-overview #go-line{order:4;flex:0 0 100%;width:100%}
      #gbg-overview #go-stop{flex:0 0 100%;width:100%;max-width:none}
      #gbg-overview #go-detail{flex:0 0 100%}
      #gbg-overview :is(#go-focus,#go-board){flex:1}
      #gbg-overview #go-title{font-size:19px}
      #gbg-overview :is(button,select){padding:0 10px}
      #gbg-overview .go-credit{font-size:10px}
    }
    @media(max-height:510px) and (orientation:landscape){
      #gbg-overview{height:100dvh;width:100vw;border:0;border-radius:0}
      #gbg-overview .go-top,#gbg-overview .go-bottom{flex-wrap:nowrap;padding:6px 10px}
      #gbg-overview #go-line,#gbg-overview #go-stop{flex:1;width:auto;order:0}
      #gbg-overview #go-title{font-size:17px}
      #gbg-overview #go-detail{flex:1;font-size:12px}
      #gbg-overview .go-bottom:has(#go-stop:not([hidden])) #go-detail{display:none}
    }
  </style>
  <div class="go-top">
    <h2 id="go-title">City overview</h2>
    <select id="go-line" aria-label="Choose a line"><option value="">All lines</option></select>
    <button id="go-all" type="button">All lines</button>
    <button class="go-icon" type="button" id="go-close" aria-label="Close overview" title="Close overview" autofocus>×</button>
  </div>
  <div class="go-stage">
    <canvas tabindex="0" aria-label="Göteborg transit map. Drag or use arrow keys to pan. Use plus and minus to zoom. Enter opens the centre in 3D."></canvas>
    <div class="go-key"></div>
    <div class="go-zoom">
      <button class="go-icon" id="go-plus" type="button" aria-label="Zoom in" title="Zoom in">+</button>
      <button class="go-icon" id="go-minus" type="button" aria-label="Zoom out" title="Zoom out">−</button>
      <button class="go-icon" id="go-fit" type="button" aria-label="Fit to view" title="Fit to view"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13"/></svg></button>
    </div>
    <div class="go-credit"><a href="https://catalog.goteborg.se/store/6/resource/2689" target="_blank" rel="noopener">Göteborgs Stad 2025</a> · Västtrafik / Trafiklab · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></div>
  </div>
  <div class="go-bottom">
    <div id="go-detail" role="status"></div>
    <select id="go-stop" aria-label="Choose a stop"></select>
    <button id="go-focus" type="button">View in 3D</button>
    <button id="go-board" type="button">Board approaching</button>
  </div>`;
  document.body.append(dialog);
  const el = q => dialog.querySelector(q);
  const canvas = el('canvas'), ctx = canvas.getContext('2d');
  const linePicker = el('#go-line'), stopPicker = el('#go-stop');
  const key = el('.go-key'), detail = el('#go-detail'), stage = el('.go-stage');
  const modeNames = {tram:'Tram', bus:'Bus', ferry:'Ferry'};
  const colors = {tram:'#8cceff', bus:'#ffbe66', ferry:'#50f5cd'};
  const tiles = new Map(), pointers = new Map();
  const limits = (n,lo,hi) => Math.min(hi, Math.max(lo,n));
  let active = lines.find(l => l === selected?.l || (l.n===selected?.l?.n && l.k===selected?.l?.k));
  let w=0,h=0,ratio=1,cx=0,cz=0,scale=1,minimum=.01,frame=0,fitOnResize=true;
  let index=0, stops=[], labelHits=[], clickStart=null, closing=false;
  const px = x => w/2+(x-cx)*scale, py = z => h/2+(z-cz)*scale;
  const world = (u,v) => ({x:cx+(u-w/2)/scale,z:cz+(v-h/2)/scale});
  const ranges = new Map();
  function bounds(list) {
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
    for (const l of list) for (const [x,z] of l.p) {
      a=Math.min(a,x); b=Math.min(b,z); c=Math.max(c,x); d=Math.max(d,z);
    }
    return [a,b,c,d];
  }
  ranges.set(null,bounds(lines));
  lines.forEach((l,i) => {
    ranges.set(l,bounds([l]));
    const title = l.historical ? 'Historic 10 · Guldheden – Biskopsgården' :
      modeNames[l.k]+' '+l.n+(l.segment?' · Local segment':'')+' · '+l.d[1]+' – '+l.d[0];
    linePicker.add(new Option(title,String(i)));
  });
  function redraw() {
    if (!frame && !closing) frame=requestAnimationFrame(draw);
  }
  function fit() {
    const [a,b,c,d]=ranges.get(active || null);
    cx=(a+c)*.5; cz=(b+d)*.5;
    scale=limits(Math.min(Math.max(100,w-118)/Math.max(1,c-a),Math.max(65,h-121)/Math.max(1,d-b)),minimum,1.7);
    fitOnResize=true;
    redraw();
  }
  function resize() {
    w=stage.clientWidth;h=stage.clientHeight;
    if (!w || !h) return;
    ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    minimum=Math.min(w/24500,h/26000);
    if(fitOnResize) fit(); else redraw();
  }
  function move(x,z) {
    cx=limits(x,-10200,9800);cz=limits(z,-11500,10500);fitOnResize=false;redraw();
  }
  function zoom(factor,u=w/2,v=h/2) {
    const p=world(u,v);
    scale=limits(scale*factor,minimum,2);
    move(p.x-(u-w/2)/scale,p.z-(v-h/2)/scale);
  }
  function aerial() {
    ctx.fillStyle='#192e43';ctx.fillRect(0,0,w,h);
    const size=2000*scale;
    for(let i=0;i<10;i++) for(let j=0;j<11;j++) {
      const x=px(-10200+i*2000), y=py(-11500+j*2000);
      if (x>w || y>h || x+size<0 || y+size<0) continue;
      const path='region/'+i+'-'+j+'.jpg';
      let img=tiles.get(path);
      if(!img) {
        img=new Image(); tiles.set(path,img); img.onload=redraw;
        img.src=document.getElementById('tile-'+path)?.textContent||path;
      }
      if(img.complete && img.naturalWidth) ctx.drawImage(img,x,y,size+.6,size+.6);
    }
    ctx.fillStyle='rgba(6,23,44,.39)';ctx.fillRect(0,0,w,h);
  }
  function drawLine(l,main) {
    const [a,b,c,d]=ranges.get(l);
    if(px(c)<-5||py(d)<-5||px(a)>w+5||py(b)>h+5) return;
    ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';
    for (const [x,z] of l.p) ctx.lineTo(px(x),py(z));
    if (main || !active) {
      ctx.lineWidth=main ? 8 : 4;
      ctx.strokeStyle='#07162bce';ctx.stroke();
    }
    ctx.lineWidth=main?4.7:active?1.15:2.05;
    ctx.strokeStyle=main?(l.historical?'#c3ee67':'#61bdff'):active?'#daeaff53':colors[l.k];
    ctx.stroke();
  }
  function dot(x,y,r,fill,border,weight=2) {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=weight;ctx.stroke();
  }
  function draw() {
    frame=0;labelHits=[];if(!w||!h||closing)return;
    aerial();
    for(const l of lines) if(l!==active&&!l.historical) drawLine(l,false);
    if (!active) return;
    drawLine(active,true);
    const labels=[], blocked=[[0,0,Math.min(w-66,key.offsetWidth+22),key.offsetHeight+22],[w-65,0,w,158],[0,h-34,w,h]];
    const last=stops.length-1;
    stops.forEach(({x,z},i)=>{
      const u=px(x),v=py(z);
      if(u<-10||v<-10||u>w+10||v>h+10)return;
      if(i!==index) dot(u,v,i===0||i===last?5.4:3.9,'white','#12243f');
      labels.push({i,u,v,priority:i===index?0:i===0||i===last?1:active.s[i][1]==='Gropegårdsgatan'?2:3});
    });
    for(const v of vehicles) {
      if(v.l!==active)continue;
      const p=v.obj?.position||position(v.l,v.d);
      const u=px(p.x),y=py(p.z);
      if(v===selected)dot(u,y,11,'#1679ff6b','#ebf5ff8a',1);
      dot(u,y,6,'#1479ff','#fff');
    }
    const here=stops[index];
    if(here)dot(px(here.x),py(here.z),7,'#ffb438','#0f2039',2.4);
    ctx.font='650 12px DM, system-ui, sans-serif';ctx.textBaseline='middle';
    labels.sort((a,b)=>a.priority-b.priority);
    for(const {i,u,v,priority} of labels) {
      const name=active.s[i][1],tw=ctx.measureText(name).width+14;
      for(const [x,y] of [[u+11,v-11],[u-11-tw,v-11],[u-tw/2,v-33],[u-tw/2,v+11]]) {
        if(x<4||y<4||x+tw>w-4||y+22>h-4||blocked.some(([a,b,c,d])=>x<c+4&&y<d+3&&x+tw>a-4&&y+22>b-3))continue;
        if(priority===3&&labels.some(p=>p.i!==i&&p.u>x-5&&p.u<x+tw+5&&p.v>y-5&&p.v<y+27))continue;
        blocked.push([x,y,x+tw,y+22]);
        labelHits.push([x,y,x+tw,y+22,i]);
        ctx.fillStyle=i===index?'#ffcd70':'#0a1a31ec';
        ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,tw,22,6);else ctx.rect(x,y,tw,22);ctx.fill();
        ctx.fillStyle=i===index?'#10213b':'#fff';ctx.fillText(name,x+7,y+11);break;
      }
    }
  }
  function chooseStop(i,centre) {
    index=i; stopPicker.value=String(i);
    const p=stops[index];
    if(centre) move(p.x,p.z);
    redraw();
  }
  function chooseLine(l) {
    active=l;
    linePicker.value=l?String(lines.indexOf(l)):'';
    el('#go-all').hidden=!l;
    stopPicker.hidden=el('#go-board').hidden=!l;
    stopPicker.replaceChildren();stops=[];
    if(l) {
      stops=l.s.map(([d,n],i)=>{stopPicker.add(new Option((i+1)+' · '+n,String(i)));return position(l,d)});
      let near=0;
      if(l===selected?.l) l.s.forEach(([d],i)=>{if(Math.abs(d-selected.d)<Math.abs(l.s[near][0]-selected.d))near=i});
      chooseStop(near,false);
      detail.textContent=(l.historical?'Historic · ':l.segment?'Local segment · ':'')+(l.len/1000).toFixed(1)+' km · '+l.s.length+' stops';
      key.textContent='Select a stop to find an approaching ride';
    } else {
      detail.textContent='Choose a route on the map or tap elsewhere to open the city in 3D.';
      key.innerHTML=Object.entries(modeNames).map(([k,n])=>'<span><i style="--swatch:'+colors[k]+'"></i>'+n+'</span>').join('');
    }
    fit();
  }
  function leave(action) {
    if(closing)return;
    closing=true; dialog.close(); cleanup();
    if(action)action();
  }
  function reveal({x,z}) {leave(()=>focus(x,z,520))}
  function tap(u,v) {
    const p=world(u,v);
    if(active) {
      const hit=labelHits.find(([left,top,right,bottom])=>u>=left&&u<=right&&v>=top&&v<=bottom);
      if(hit){chooseStop(hit[4],false);return}
      let nearest=-1, threshold=20;
      stops.forEach(({x,z},i)=>{
        const d=Math.hypot(u-px(x),v-py(z));
        if(d<threshold){threshold=d;nearest=i}
      });
      if(nearest>=0){chooseStop(nearest,false);return}
    } else {
      let closest=null,best=13/scale;
      for(const l of lines) {
        if(l.historical) continue;
        for(let i=1;i<l.p.length;i++) {
          const [a,b]=l.p[i-1],[x,z]=l.p[i],dx=x-a,dz=z-b;
          const t=limits(((p.x-a)*dx+(p.z-b)*dz)/(dx*dx+dz*dz||1),0,1);
          const d=Math.hypot(p.x-a-dx*t,p.z-b-dz*t);
          if(d<best){best=d;closest=l}
        }
      }
      if(closest){chooseLine(closest);return}
    }
    if(p.x>=-10200&&p.x<=9800&&p.z>=-11500&&p.z<=10500)reveal(p);
  }
  function local(e) {
    const rect=canvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    const p=local(e);canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,p);clickStart=pointers.size===1?p:null;
  };
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const [x,y]=local(e);pointers.set(e.pointerId,[x,y]);
    if(clickStart&&Math.hypot(x-clickStart[0],y-clickStart[1])>5)clickStart=null;
    const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
    if(other) {
      const [a,b]=other;
      zoom(Math.hypot(x-a,y-b)/Math.max(1,Math.hypot(prev[0]-a,prev[1]-b)),a,b);
    } else if(!clickStart) move(cx-(x-prev[0])/scale,cz-(y-prev[1])/scale);
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(clickStart)tap(...local(e));
    clickStart=null;
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);clickStart=null};
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(limits(-e.deltaY*.0025,-.6,.6)),...local(e))};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(e.target!==canvas)return;
    const commands={ArrowLeft:()=>move(cx-65/scale,cz),ArrowRight:()=>move(cx+65/scale,cz),
      ArrowUp:()=>move(cx,cz-65/scale),ArrowDown:()=>move(cx,cz+65/scale),
      '+':()=>zoom(1.5),'=':()=>zoom(1.5),'-':()=>zoom(1/1.5),Home:fit,Enter:()=>reveal({x:cx,z:cz})};
    if(Object.hasOwn(commands,e.key)){e.preventDefault();commands[e.key]()}
  };
  linePicker.onchange=()=>chooseLine(linePicker.value===''?null:lines[+linePicker.value]);
  stopPicker.onchange=()=>chooseStop(+stopPicker.value,true);
  el('#go-plus').onclick=()=>zoom(1.5);
  el('#go-minus').onclick=()=>zoom(1/1.5);
  el('#go-fit').onclick=fit;
  el('#go-all').onclick=()=>chooseLine(null);
  el('#go-close').onclick=()=>leave();
  el('#go-focus').onclick=()=>reveal(active?stops[index]:{x:cx,z:cz});
  el('#go-board').onclick=()=>{if(active)leave(()=>board(active,index))};
  const observer=new ResizeObserver(resize);
  const interval=setInterval(()=>{if(active && !document.hidden)redraw()},400);
  function cleanup() {
    closing=true;observer.disconnect();clearInterval(interval);cancelAnimationFrame(frame);
    for (const img of tiles.values())img.onload=null;
    tiles.clear();dialog.remove();
  }
  dialog.onclose=cleanup;
  dialog.showModal();chooseLine(active);resize();observer.observe(stage);
}
