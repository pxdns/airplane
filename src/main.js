// Page, race logic, cameras and controls
import * as T from 'three';
import { FLEET, KINDS, byId as spec, planform } from './fleet.js';
import { build } from './airliner.js';
import { World } from './world.js';

const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), fmt=n=>Math.round(n).toLocaleString('en-AU');
const SETS={'Long haul now':['a388','b77w','a35k','b78x','a339','b748','b789','a359','b763','a346'],'Jet age':['comet','caravelle','b707','dc8','cv990','vc10','trident','b727','il62','tu104'],'Propliners':['trimotor','ju52','dc3','b307','dc4','connie','dc6','b377','dc7','viscount'],'Supersonic':['conc','tu144','sr71','x15','f16'],'Three engines':['b727','trident','tu154','l1011','dc10','md11','yak40','yak42','trislander','ju52'],'Turboprops':['q400','atr72','s2000','tu114','electra','il18','britannia','d328','f50','twotter'],'1903 to now':['wright','trimotor','dc3','connie','comet','b707','b744','conc','a388','a21n']};
const S={v:2,sel:'conc',mode:'close',route:'sky',time:'night',dist:5,call:'Firefly 7',role:'Airline captain',on:['conc','b744','a388','b707','connie','dc3','a359','b727','sr71','atr72'],site:true};
try{const o=JSON.parse(localStorage.getItem('firefly2')||'{}');Object.assign(S,o,{site:true});S.on=S.on.filter(spec);if(!spec(S.sel))S.sel='conc';if(!S.on.includes(S.sel))S.on=[S.sel,...S.on].slice(0,10);}catch(e){}
const save=()=>{try{localStorage.setItem('firefly2',JSON.stringify(S));}catch(e){}};
let onGrid=()=>{}, ready=false, wantIn=false;

// ---------- Hangar, used on the front page and inside the race ----------
const esc=s=>s.replace(/&/g,'&amp;');
const DESC=p=>`<div class="det"><h3>${esc(p.name)}</h3><dl><dt>Maker</dt><dd>${esc(p.maker)}, ${esc(p.country||'')}</dd><dt>First flew</dt><dd>${p.year}</dd><dt>Top speed</dt><dd>${fmt(p.kmh)} km/h, ${fmt(p.mph)} mph</dd><dt>Size</dt><dd>${p.L.toFixed(1)} m long, ${p.span.toFixed(1)} m span</dd><dt>Power</dt><dd>${esc(p.eng)}</dd><dt>Seats</dt><dd>${p.kind==='Legend'?p.seats:'Up to '+p.seats}</dd></dl></div>`;
const hangars=[];
function hangar(root,small){ const st={q:'',kind:'All',sort:'big',det:null}, VB='-41 -41 82 82';
 root.innerHTML=`<div class="sets">${Object.keys(SETS).map(k=>`<button type="button" data-set="${k}">${k}</button>`).join('')}</div><div class="tools"><input type="search" placeholder="Search name, maker, country" aria-label="Search aircraft" id="${root.id}-q"><select aria-label="Sort by" id="${root.id}-s"><option value="big">Biggest first</option><option value="speed">Fastest first</option><option value="new">Newest first</option><option value="old">Oldest first</option><option value="name">Name</option></select><div class="chips">${['All',...KINDS].map(k=>`<button type="button" data-k="${k}">${{All:'All',Jet:'Jets',Turboprop:'Turboprops',Propliner:'Propliners',Supersonic:'Supersonic',Legend:'Legends'}[k]} ${k==='All'?FLEET.length:FLEET.filter(p=>p.kind===k).length}</button>`).join('')}</div></div><div class="dt"></div><div class="grid"></div><div class="tray glass"><span class="n"></span><button type="button" class="fly">${small?'Race these':'Board'}</button><div class="names"></div></div>`;
 const g=root.querySelector('.grid');
 function list(){ const q=st.q.toLowerCase(), f={speed:(a,b)=>b.kmh-a.kmh,new:(a,b)=>b.year-a.year,old:(a,b)=>a.year-b.year,big:(a,b)=>b.span*b.L-a.span*a.L,name:(a,b)=>a.name.localeCompare(b.name)}[st.sort];
  const a=FLEET.filter(p=>(st.kind==='All'||p.kind===st.kind)&&(!q||(p.name+' '+p.maker+' '+p.country).toLowerCase().includes(q))).sort(f);
  g.innerHTML=a.map(p=>`<button type="button" class="ac" data-id="${p.id}" style="--g:${p.glow}"><svg viewBox="${VB}" aria-hidden="true"><path d="${planform(p)}"/></svg><b>${esc(p.name)}</b><small>${p.year}, ${fmt(p.kmh)} km/h</small></button>`).join('')||'<p class="none">Nothing matches that. Try a maker such as Boeing or Tupolev.</p>'; marks(); }
 function marks(){ g.querySelectorAll('.ac').forEach(b=>b.setAttribute('aria-pressed',S.on.includes(b.dataset.id))); root.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===st.kind)); root.querySelector('.n').textContent=S.on.length+' of 10 on the grid. You fly the yellow one.'; root.querySelector('.names').innerHTML=S.on.map(i=>`<button type="button" data-me="${i}" aria-pressed="${i===S.sel}">${esc(spec(i).name)}</button>`).join(''); root.querySelector('.dt').innerHTML=st.det?DESC(spec(st.det)):''; }
 root.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b)return; const d=b.dataset;
  if(d.id){ st.det=d.id; if(S.on.includes(d.id)){ if(S.on.length>1){S.on=S.on.filter(i=>i!==d.id); if(S.sel===d.id)S.sel=S.on[0];} } else { if(S.on.length>=10){ const k=S.on.findIndex(i=>i!==S.sel); S.on.splice(k,1); } S.on.push(d.id); } onGrid(); }
  else if(d.me){ S.sel=d.me; st.det=d.me; onGrid(); } else if(d.set){ S.on=[...SETS[d.set]]; S.sel=S.on[0]; st.det=null; onGrid(); } else if(d.k){ st.kind=d.k; list(); return; } else if(b.classList.contains('fly')){ small?closeAll():$('board').scrollIntoView(); return; } else return; save(); syncAll(); });
 $(root.id+'-q').addEventListener('input',e=>{st.q=e.target.value.trim();list();}); $(root.id+'-s').addEventListener('change',e=>{st.sort=e.target.value;list();}); list(); hangars.push(marks); }
const syncAll=()=>{hangars.forEach(f=>f());stubUp();};
let closeAll=()=>{};
$('nAll').textContent=FLEET.length;
const acOpts=()=>{ $('ac').innerHTML=S.on.map(i=>`<option value="${i}">${esc(spec(i).name)}</option>`).join(''); $('ac').value=S.sel; };
function stubUp(){ acOpts(); $('stubName').textContent=S.call; const p=spec(S.sel); $('stubInfo').textContent=S.role+', '+p.name+', top speed '+fmt(p.kmh)+' km/h'; }
function readPass(){ S.call=$('call').value.trim()||'Firefly 7'; S.role=$('role').value; S.sel=$('ac').value||S.sel; S.route=$('rt').value; S.mode=$('md').value; S.time=$('tm').value; save(); }
$('call').value=S.call; $('role').value=S.role; if(!$('role').value)$('role').selectedIndex=0; $('rt').value=S.route; $('md').value=S.mode; $('tm').value=S.time;
hangar($('hang1'),false); syncAll();
$('pass').addEventListener('input',()=>{const o=S.sel,t=S.time;readPass();if(o!==S.sel)onGrid();if(t!==S.time)onTime();syncAll();});
$('pass').addEventListener('submit',e=>{e.preventDefault();readPass();if(!ready){$('enter').textContent='Loading…';wantIn=true;return;}enter();});
let onTime=()=>{}, enter=()=>{};

// ---------- 3D ----------
let R=null; const cv=$('gl'), phone=Math.min(innerWidth,innerHeight)<600||/Mobi|Android/i.test(navigator.userAgent);
try{ R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__test}); }catch(e){ $('load').textContent='This browser cannot show 3D graphics, so the race will not run here. Everything else on the page still works.'; }
if(R){
R.outputEncoding=T.sRGBEncoding; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=.82; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
let pr=Math.min(devicePixelRatio||1,phone?1.6:1.75); if(window.__test)pr=1;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(55,1,.4,16000);
const size=()=>{const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?64:52;cam.updateProjectionMatrix();}; addEventListener('resize',size); size();
const sun=new T.DirectionalLight(0xffc48a,3.4); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.06; scene.add(sun,sun.target);
const hemi=new T.HemisphereLight(0x9fa8e0,0xd9805a,.55), key=new T.DirectionalLight(0xbcd2ff,0); scene.add(hemi,key,key.target);
const shRT=new T.WebGLRenderTarget(1024,1024), shCam=new T.OrthographicCamera(-1,1,1,-1,1,3000), blk=new T.MeshBasicMaterial({color:0,side:T.DoubleSide}), BIAS=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1); shCam.layers.set(1);

// Glowing trails
const trailVS='attribute float aS;varying float vS,vT;uniform float uL,uW,uT;void main(){vT=uv.y;vS=position.x;vec3 p=vec3(0.,sin(vT*9.-uT*3.)*.35*vT,vT*uL);vec4 a=modelViewMatrix*vec4(p,1.),b=modelViewMatrix*vec4(p+vec3(0.,0.,1.),1.);vec2 d=b.xy/max(-b.z,.1)-a.xy/max(-a.z,.1);d=normalize(d+1e-6);float w=max(uW*(1.-vT*.55),-a.z*.0022);a.xy+=vec2(-d.y,d.x)*vS*w;gl_Position=projectionMatrix*a;}';
const trailFS='varying float vS,vT;uniform vec3 c;uniform float uT;void main(){float e=exp(-vS*vS*5.);float core=exp(-vS*vS*60.);float f=pow(1.-vT,1.7)*smoothstep(0.,.01,vT+.004);float q=vT*150.-uT*4.,id=floor(q);float sp=step(.8,fract(sin(id*91.7)*4375.5))*exp(-pow((fract(q)-.5)*5.,2.))*1.4;gl_FragColor=vec4((c*c*e*(.8+sp)+core*mix(c,vec3(1.,.93,.7),.45)*.9)*f,1.);}';
const tg=(()=>{const g=new T.PlaneGeometry(2,1,2,48);g.translate(0,.5,0);return g;})();
const spr=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'rgba(255,250,210,.9)');g.addColorStop(.35,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
let planes=[],pool=new Map(),env=[null,null]; let runT=0;
const isN=()=>S.time==='night';
function lamp(m,c,s,x,y,z,k){const q=new T.Sprite(new T.SpriteMaterial({map:spr,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));q.scale.setScalar(s);q.position.set(x,y,z);q.renderOrder=7;q.userData.k=k;m.add(q);return q;}
function addPlane(d,i){ const o=new T.Group(),m=build(d); o.add(m); m.traverse(k=>{if(k.isMesh&&k.castShadow)k.layers.enable(1);});
 const col=new T.Color(d.glow),tr=[]; m.userData.tips.forEach(q=>{ const M=new T.ShaderMaterial({uniforms:{uL:{value:60},uW:{value:.05+d.span*.008},uT:{value:0},c:{value:col}},vertexShader:trailVS,fragmentShader:trailFS,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}); const t=new T.Mesh(tg,M); t.position.set(q[0],q[1],q[2]); t.frustumCulled=false; t.renderOrder=7; m.add(t); tr.push(M); const s=new T.Sprite(new T.SpriteMaterial({map:spr,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false})); s.scale.setScalar(.25+d.span*.05); s.position.copy(t.position); s.renderOrder=7; m.add(s); });
 const lamps=[]; if(d.year>1925){const t=m.userData.tips,s=.9+d.span*.035;if(t[1]){lamps.push(lamp(m,0x3dff8a,s,t[0][0],t[0][1],t[0][2]-.3,0),lamp(m,0xff2a2a,s,-Math.abs(t[0][0]),t[0][1],t[0][2]-.3,0));}const q=m.userData.tailTop||[0,d.D*.9,d.L*.48];lamps.push(lamp(m,0xffffff,s*3.2,q[0],q[1],q[2],1),lamp(m,0xff3020,s*2.2,0,-d.D*.72,0,2));}
 const mats=new Set();m.traverse(k=>{if(k.material&&k.material.isMeshStandardMaterial)mats.add(k.material);});
 scene.add(o); const p={...d,lamps,mats:[...mats],o,m,tr,i,size:Math.max(d.L,d.span),x:0,y:0,alt:0,z:0,d:0,v:0,bank:0,pitch:0,ox:0,oy:0,vx:0,vy:0,ph:i*1.7,lane:0,done:0,delay:0,fac:1}; pool.set(d.id,p); return p; }
function grid(){ planes.forEach(p=>p.o.visible=false); planes=S.on.map((id,i)=>{let p=pool.get(id);if(p)pool.delete(id),pool.set(id,p);else p=addPlane(spec(id),i);p.i=i;p.o.visible=true;return p;});
 for(const [id,p] of pool){if(pool.size<=18)break;if(S.on.includes(id))continue;pool.delete(id);scene.remove(p.o);p.m.traverse(k=>{if(k.geometry&&k.geometry!==tg&&k.geometry.type!=='PlaneGeometry'&&!k.isSprite)k.geometry.dispose();});p.mats.forEach(m=>{m.map&&m.map.dispose();m.emissiveMap&&m.emissiveMap.dispose();m.dispose();});} look(); }
function look(){ const n=isN(); planes.forEach(p=>{p.mats.forEach(m=>m.envMapIntensity=n?2.6:1.2);p.lamps.forEach(l=>l.material.opacity=1);}); }
function setTime(){ const n=isN(); World.setNight(n); sun.color.set(n?0xa9c4ff:0xffc48a); sun.intensity=n?2.3:3.4; hemi.color.set(n?0x6f8fd6:0x9fa8e0); hemi.groundColor.set(n?0x2a2f55:0xd9805a); hemi.intensity=n?.42:.55; key.intensity=n?.5:0; R.toneMappingExposure=n?1.12:.82; }

// ---------- Race ----------
const byId=id=>planes.find(p=>p.id===id); let me=null,state='show',clock=-4,ffw=1,view=0,said={},shown=false;
const sim=p=>S.mode==='close'?66*Math.pow(p.kmh/650,.13):p.kmh/3.6;
function lanes(){ const a=planes.filter(p=>S.on.includes(p.id)); const mid=[...a].sort((x,y)=>x.kmh-y.kmh); // my plane in the middle, others alternate outwards
 const rest=mid.filter(p=>p!==me).sort((x,y)=>Math.abs(x.kmh/me.kmh>1?x.kmh/me.kmh:me.kmh/x.kmh)-Math.abs(y.kmh/me.kmh>1?y.kmh/me.kmh:me.kmh/y.kmh)); let l=-me.span/2,r=me.span/2; me.lane=0; rest.forEach((p,i)=>{const g=5+p.span*.12;if(-l<r){p.lane=l-g-p.span/2;l=p.lane-p.span/2;}else{p.lane=r+g+p.span/2;r=p.lane+p.span/2;}}); const c=Math.max(-l,r)>125?125/Math.max(-l,r):1; planes.forEach(p=>{p.lane*=c;p.alt=(p.i%3)*5+p.size*.42;}); }
function reset(){ grid(); me=byId(S.sel); const D=S.dist*1000,a=planes.filter(p=>S.on.includes(p.id)); const slow=Math.max(...a.map(p=>D/sim(p))); lanes(); clock=-4; state='run'; said={}; shown=false; $('res').hidden=true;
 planes.forEach(p=>{p.v=sim(p);p.fac=S.mode==='true'||p===me?1:1+(Math.random()-.5)*.012;p.delay=S.mode==='hand'?slow-D/p.v:0;p.d=S.mode==='close'?-4*66:-p.v*(p.delay+4);p.done=0;p.ox=p.oy=p.vx=p.vy=0;}); if(S.mode==='hand'&&me.delay>15){} dots(); label(); chat('start'); }
onGrid=()=>{ if(!ready)return; reset(); if(S.site)state='show'; };
function dots(){ $('line').innerHTML=planes.map(p=>`<i data-i="${p.i}" class="${p===me?'me':''}" style="background:${p.glow}"></i>`).join(''); }
function label(){ $('nm').textContent=me.name; $('sub').textContent=''; }
const LINES={start:()=>`Tower: ${S.call}, you are cleared for a flying start. ${isN()?'Moon':'Sun'} is dead ahead.`,go:()=>`${S.call}: Crossing the line. ${me.name} is away.`,half:()=>`Tower: ${S.call}, halfway. ${rank()===1?'You have clear sky in front.':'You are running '+ord(rank())+'.'}`,end:()=>rank()===1?`Tower: ${S.call}, that is the win. Every window on the ground is watching.`:`Tower: ${S.call}, you are home, ${ord(rank())}. Good flying, ${S.role.toLowerCase()}.`};
const ord=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
function chat(k){ if(said[k])return; said[k]=1; $('radio').textContent=LINES[k](); }
const eta=p=>p.done||clock+(S.dist*1000-p.d)/(sim(p)*p.fac*(p===me?thr():1));
function rank(){ const e=eta(me); if(me.done) return 1+planes.filter(p=>p.o.visible&&p!==me&&eta(p)<me.done).length; return 1+planes.filter(p=>p.o.visible&&p!==me&&p.d>me.d).length; }
const thr=()=>$('thr').value/100, tm=s=>s<60?s.toFixed(2)+' s':Math.floor(s/60)+' min '+(s%60).toFixed(2).padStart(5,'0')+' s';
function results(){ shown=true; const a=planes.filter(p=>p.o.visible).sort((x,y)=>eta(x)-eta(y)); const by=[...a].sort((x,y)=>y.kmh-x.kmh),fast=by[0],slowp=by[by.length-1]; $('resT').textContent=S.call+' finished '+ord(a.indexOf(me)+1); $('resB').innerHTML='<table>'+a.map((p,i)=>`<tr class="${p===me?'me':''}"><td>${i+1}</td><td>${p.name}</td><td>${tm(eta(p))}</td></tr>`).join('')+`</table><p style="font-size:15px;margin-top:10px">${S.mode==='close'?'Speeds were squeezed for this race. At true speed the '+fast.name+' covers '+S.dist+' km in '+tm(S.dist*3600/fast.kmh)+' and the '+slowp.name+' needs '+tm(S.dist*3600/slowp.kmh)+'.':'Real top speeds over '+S.dist+' km. Planes still flying show their predicted time.'}</p>`; if(!anyOpen())$('res').hidden=false; }

// ---------- Input ----------
const keys={},stick={x:0,y:0}; let orb={yaw:0,pit:0,zoom:1};
addEventListener('keydown',e=>{ if(S.site||/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return; keys[e.key.toLowerCase()]=1; if(/^Arrow/.test(e.key))e.preventDefault(); if(e.key==='c')$('view').click(); if(e.key==='r')reset(); }); addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;}); addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});
const st=$('stick'),kn=$('knob'); const mv=e=>{const b=st.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/r,y=(e.clientY-b.top-r)/r;const l=Math.hypot(x,y);if(l>.8){x*=.8/l;y*=.8/l;}stick.x=x/.8;stick.y=-y/.8;kn.style.transform=`translate(${x*r}px,${y*r}px)`;}; st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);mv(e);}); st.addEventListener('pointermove',e=>{if(st.hasPointerCapture(e.pointerId))mv(e);}); const off=()=>{stick.x=stick.y=0;kn.style.transform='';}; st.addEventListener('pointerup',off); st.addEventListener('pointercancel',off);
const pts=new Map(); cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);}); cv.addEventListener('pointermove',e=>{const q=pts.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];if(pts.size===2){const o=[...pts].find(([k])=>k!==e.pointerId)[1];orb.zoom=clamp(orb.zoom*Math.hypot(q[0]-o[0],q[1]-o[1])/Math.max(20,Math.hypot(e.clientX-o[0],e.clientY-o[1])),.45,3);}else{orb.yaw-=dx*.006;orb.pit=clamp(orb.pit+dy*.005,-.5,1.1);}q[0]=e.clientX;q[1]=e.clientY;}); const up=e=>pts.delete(e.pointerId); cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('wheel',e=>{e.preventDefault();orb.zoom=clamp(orb.zoom*Math.exp(e.deltaY*.001),.45,3);},{passive:false});
const VIEWS=['Chase','Side','Nose','Fly-by']; $('view').onclick=()=>{view=(view+1)%4;orb={yaw:0,pit:0,zoom:1};fly=null;$('view').textContent=VIEWS[view];};
$('ff').onclick=()=>{ffw=ffw===1?4:1;$('ff').textContent='Time '+ffw+'×';$('ff').setAttribute('aria-pressed',ffw>1);};
const sheets=['shPlanes','shRace','res'],anyOpen=()=>sheets.some(i=>!$(i).hidden),open=i=>{sheets.forEach(k=>$(k).hidden=k!==i);}; document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>open(null));
let built=false; closeAll=()=>open(null); $('bPlanes').onclick=()=>{if(!built){built=true;hangar($('hang2'),true);}syncAll();open('shPlanes');}; $('bRace').onclick=()=>{const f=$('setup');f.mode.value=S.mode;f.route.value=S.route;f.time.value=S.time;f.dist.value=S.dist;open('shRace');}; $('bGo').onclick=$('again').onclick=()=>{open(null);reset();};
onTime=()=>{ if(ready)dusk(); };
$('setup').onsubmit=async e=>{e.preventDefault();const f=e.target,t=S.time;S.mode=f.mode.value;S.route=f.route.value;S.time=f.time.value;S.dist=+f.dist.value;save();open(null);if(t!==S.time)await dusk();reset();};
$('home').onclick=()=>{open(null);S.site=true;$('hud').hidden=true;$('site').hidden=false;$('md').value=S.mode;$('rt').value=S.route;$('tm').value=S.time;syncAll();scrollTo(0,0);state='show';sound(false);};
enter=()=>{S.site=false;$('site').hidden=true;$('hud').hidden=false;scrollTo(0,0);orb={yaw:0,pit:0,zoom:1};fly=null;$('enter').textContent='Take off';reset();};

// ---------- Sound ----------
let ac=null,au=null; function sound(on){ if(on&&!ac){ac=new (window.AudioContext||webkitAudioContext)();const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.2;}n.buffer=b;n.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';const g=ac.createGain(),o=ac.createOscillator(),og=ac.createGain(),m=ac.createGain();o.type='sawtooth';const of=ac.createBiquadFilter();of.type='lowpass';of.frequency.value=420;n.connect(f).connect(g).connect(m);o.connect(of).connect(og).connect(m);m.connect(ac.destination);n.start();o.start();au={f,g,o,og,m};} if(ac){on?ac.resume():ac.suspend();} $('snd').textContent=on?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',on); }
$('snd').onclick=()=>sound($('snd').getAttribute('aria-pressed')!=='true');
function tune(){ if(!au||ac.state!=='running')return;const jet=!me.m.userData.props.length,t=thr(),n=ac.currentTime;au.f.frequency.setTargetAtTime(jet?900+me.kmh*.35*t:420,n,.2);au.g.gain.setTargetAtTime(jet?.5:.16,n,.2);au.o.frequency.setTargetAtTime((32+Math.sqrt(me.kmh)*2.4)*t,n,.2);au.og.gain.setTargetAtTime(jet?0:.11,n,.2); }

// ---------- Pylons ----------
const pB=new T.SphereGeometry(1.4,20,14),pL=new T.MeshStandardMaterial({color:0xffb13d,emissive:0xff8a1e,emissiveIntensity:.9,roughness:.5}),pyl=[],pyT=(a,b)=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');for(let i=0;i<8;i++){if(b){for(let k=0;k<4;k++){x.fillStyle=(i+k)%2?'#fff':'#2b1033';x.fillRect(k*16,i*32,16,32);}}else{x.fillStyle=i%2?'#fff6ea':'#e8452f';x.fillRect(0,i*32,64,32);}}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;};
const pM=new T.MeshStandardMaterial({map:pyT(),roughness:.6}),pF=new T.MeshStandardMaterial({map:pyT(0,1),roughness:.6}),pG=new T.CylinderGeometry(.7,3.2,24,20); for(let i=0;i<14;i++){const m=new T.Mesh(pG,pM);scene.add(m);pyl.push(m);const s=new T.Sprite(new T.SpriteMaterial({map:spr,color:0xffd84d,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));s.scale.setScalar(14);s.position.y=13;m.add(s);m.userData.s=s;}

// ---------- Frame ----------
let last=0,fly=null,shake=new T.Vector3(),tgt=new T.Vector3(),cp=new T.Vector3(),camX=0,camY=0,slow=0,frames=0; const V=new T.Vector3();
function step(dt){ runT+=dt; const low=S.route==='low', D=S.dist*1000, show=state==='show';
 if(!show){const h=dt*ffw,c0=clock;clock+=h;planes.forEach(p=>{if(!p.o.visible)return;let v=sim(p)*p.fac*(p===me?thr():1);if(S.mode==='close'&&clock<0)v=66;p.v=v;const d0=p.d;p.d+=v*h;if(!p.done&&p.d>=D)p.done=c0+(D-d0)/v;});}
 else planes.forEach(p=>{p.v=66;p.d+=66*dt;});
 if(show) planes.forEach(p=>{const k=(p.i-me.i);p.d+=((me.d-Math.sin(k*2.1)*46-Math.abs(k)*9)-p.d)*(p===me?0:1);});
 const kx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)+stick.x, ky=(keys.arrowup||keys.w?1:0)-(keys.arrowdown||keys.s?1:0)+stick.y;
 planes.forEach(p=>{ if(!p.o.visible)return; const mine=p===me&&!show, z=-p.d, ax=mine?clamp(kx,-1,1):0, ay=mine?clamp(ky,-1,1):0;
  p.vx+=(ax*34-p.vx)*Math.min(1,dt*2.2); p.vy+=(ay*20-p.vy)*Math.min(1,dt*2.2); p.ox=clamp(p.ox+p.vx*dt,-150,150); p.oy=clamp(p.oy+p.vy*dt,low?-p.size*.22-4:-90,low?140:260);
  const w1=Math.sin(runT*.7+p.ph)*.9,w2=Math.sin(runT*.53+p.ph*2.3)*.7; p.x=p.lane+p.ox+w1*(p===me?.5:1.6);
  const g=low?(World.height(p.x,z)+World.height(p.x,z-60)+World.height(p.x,z+60))/3+9+p.alt:2010+p.alt*1.4; p.y=g+p.oy+w2; if(low)p.y=Math.max(p.y,World.height(p.x,z)+p.size*.16+3);
  p.bank+=(-p.vx/34*.75-Math.cos(runT*.7+p.ph)*.045-p.bank)*Math.min(1,dt*4); p.pitch+=(p.vy/20*.2+Math.cos(runT*.53+p.ph)*.012-p.pitch)*Math.min(1,dt*3);
  p.m.rotation.set(p.pitch+.02,-p.vx/34*.09,p.bank,'YXZ'); p.m.userData.props.forEach(q=>q.rotation.z+=dt*q.userData.rpm*(ffw>1?1.3:1)); p.m.userData.burn.forEach(b=>{b.material.uniforms.t.value=runT;b.scale.z=p===me?.35+thr()*.75:1;}); const L=clamp(26+p.v*.55,30,900); p.tr.forEach(M=>{M.uniforms.uL.value=L;M.uniforms.uT.value=runT;}); p.lamps.forEach(l=>{const k=l.userData.k,t=runT+p.ph;l.material.opacity=k===0?.9:k===1?(t%1.3<.07?1:0):.12+.88*Math.pow(Math.max(0,Math.sin(t*2.6)),12);}); });
 // camera
 const sz=me.size, mz=-me.d; let yaw,pit,dist=(sz*1.35+7)*orb.zoom*(cam.aspect<.8?1.18:1), cz;
 if(show){ yaw=.62+Math.sin(runT*.07)*.5; pit=.16+Math.sin(runT*.11)*.05; dist*=cam.aspect<.8?1.3:1.02; } else { yaw=[0.12,1.45,2.75][view]||0; pit=[.2,.09,.1][view]||0; yaw+=orb.yaw; pit+=orb.pit; }
 if(!show&&view===3){ const ahead=clamp(me.v*2.1,70,1500); if(!fly||fly.z-mz>ahead*.8||fly.z-mz<-ahead*1.6){fly={z:mz-ahead,x:me.x+(Math.random()>.5?1:-1)*(sz*.45+9),h:Math.random()*1.4+1.7};} const y=low?World.height(fly.x,fly.z)+fly.h:me.y-sz*.12-5; cp.set(fly.x,y,fly.z); tgt.set(me.x,me.y,mz); cam.fov=clamp(Math.atan(sz*1.1/Math.max(30,cp.distanceTo(tgt)))*114.6,24,70)/orb.zoom**-1; }
 else { camX+=(me.x-camX)*Math.min(1,dt*5); camY+=(me.y-camY)*Math.min(1,dt*5); if(Math.abs(camY-me.y)>60||Math.abs(camX-me.x)>80){camX=me.x;camY=me.y;} cp.set(camX+Math.sin(yaw)*Math.cos(pit)*dist,camY+Math.sin(pit)*dist,mz+Math.cos(yaw)*Math.cos(pit)*dist); if(low)cp.y=Math.max(cp.y,World.height(cp.x,cp.z)+1.1); tgt.set(camX,camY+(show?-sz*(cam.aspect<.8?.12:.05):sz*.05),mz-(view===0&&!show?sz*.35:0)); cam.fov=cam.aspect<.8?64:52; }
 {const w=innerWidth,H=innerHeight,q=cam.aspect<.8;if(show)cam.setViewOffset(w,H,q?0:-w*.2,q?H*.2:H*.08,w,H);else cam.clearViewOffset();} cam.updateProjectionMatrix(); cz=cp.z; cam.position.set(cp.x,cp.y,0); cam.up.set(0,1,0); cam.lookAt(V.set(tgt.x,tgt.y,tgt.z-cz)); if(!show&&view===0)cam.rotateZ(-me.bank*.18);
 planes.forEach(p=>{p.o.position.set(p.x,p.y,-p.d-cz);p.m.visible=Math.abs(p.o.position.z)<9000;});
 // course markers
 const gap=250,n0=Math.floor(-cz/gap)-1; pyl.forEach((m,i)=>{const n=n0+(i>>1),d=n*gap,x=(i%2?1:-1)*138;m.visible=!show&&d>=0&&d<=D;if(!m.visible)return;m.material=d===0||d===D?pF:pM;const k=d===0||d===D?1.8:1;m.scale.setScalar(low?k:k*1.1);m.geometry=low?pG:pB;if(!low)m.material=pL;m.userData.s.position.y=low?13:0;m.userData.s.scale.setScalar(low?14:22);m.position.set(x,low?World.height(x,-d)+11*k:1996,-d-cz);});
 World.update(cam,cz,runT,low); const f=me.o.position; sun.position.copy(f).addScaledVector(World.SUN,sz*3+40); sun.target.position.copy(f); key.target.position.copy(f); key.position.copy(f).add(V.set(60,45,95)); const c=sun.shadow.camera,h=sz*.8+3; if(c.right!==h){c.left=c.bottom=-h;c.right=c.top=h;c.near=1;c.far=sz*6+90;c.updateProjectionMatrix();}
 if(low){ const r=sz*.8+24; shCam.left=shCam.bottom=-r;shCam.right=shCam.top=r;shCam.updateProjectionMatrix(); shCam.position.copy(f).addScaledVector(World.SUN,900); shCam.lookAt(f); shCam.updateMatrixWorld(); World.U.uSM.value.copy(BIAS).multiply(shCam.projectionMatrix).multiply(shCam.matrixWorldInverse); }
 return low; }
function draw(low){ World.U.uSh.value=null; if(low){ scene.overrideMaterial=blk; const a=R.shadowMap.autoUpdate; R.shadowMap.autoUpdate=false; R.setRenderTarget(shRT); R.setClearColor(0xffffff,1); R.clear(); R.render(scene,shCam); R.setRenderTarget(null); R.shadowMap.autoUpdate=a; scene.overrideMaterial=null; } World.U.uSh.value=shRT.texture; if(!low){World.U.uSM.value.makeScale(0,0,0);World.U.uSM.value.elements[12]=-1;} R.render(scene,cam); }
let hudT=0; function hud(){ if(clock<0){$('count').textContent=Math.ceil(-clock)<4?Math.ceil(-clock):'';}else if(clock<1){$('count').textContent='Go';chat('go');}else $('count').textContent=''; if(performance.now()-hudT<90)return; hudT=performance.now(); const D=S.dist*1000,w=$('line').clientWidth; document.querySelectorAll('#line i').forEach(e=>{const p=planes[e.dataset.i];e.style.transform=`translateX(${clamp(p.d/D,0,1)*w}px)`;});
 $('spd').textContent=fmt(me.kmh*thr()); $('sub').textContent=fmt(me.mph*thr())+' mph'+(S.mode==='close'?', scenery slowed to match the pack':me.d<0&&clock>0?', on its run-in to the start':''); $('clock').textContent=clock<0?'':tm(me.done||clock); $('pos').textContent=me.d<0?S.call:ord(rank())+' of '+S.on.length; if(me.d>D/2)chat('half'); if(me.done){chat('end');if(!shown&&clock>me.done+1.2)results();} tune(); }
function loop(t){ requestAnimationFrame(loop); const dt=Math.min(.05,(t-last)/1000||.016),raw=t-last; last=t; if(S.site&&scrollY>innerHeight||document.hidden)return; draw(step(dt)); if(!S.site)hud(); if(++frames>40&&raw<200){slow=slow*.95+raw*.05;if(slow>27&&pr>.8&&frames%60===0){pr=Math.max(.8,pr*.85);size();}} }

// ---------- Start-up, one job per frame so the page stays responsive ----------
const msg=s=>$('load').textContent=s; const next=()=>new Promise(r=>window.__test||document.hidden?setTimeout(r,0):requestAnimationFrame(()=>setTimeout(r,0)));
let busy=null; async function dusk(){ while(busy)await busy; let done; busy=new Promise(r=>done=r); try{ setTime(); const n=isN()?1:0; let left; do{ left=World.bakeTile(); if(!ready)msg('Building the sky, '+Math.round((16-left)/16*100)+'%'); await next(); }while(left);
 if(!env[n]){const es=new T.Scene();es.add(World.sky);const pm=new T.PMREMGenerator(R);env[n]=pm.fromScene(es,.02,1,20000).texture;scene.add(World.sky);} scene.environment=env[n]; look(); }finally{busy=null;done();} }
(async()=>{ await next(); msg('Growing the fields…'); await next(); World.init(R,scene,phone?.6:1);
 World.U.uO.value.set(0,0); await dusk();
 for(const id of S.on){ msg('Rolling out the '+spec(id).name); await next(); if(!pool.has(id))addPlane(spec(id),0); }
 reset(); state='show'; ready=true; msg('Live view: '+me.name);  if(window.__test){window.__sim={S,step,draw,get planes(){return planes},reset,hud,dusk,enter,spec,FLEET,World,R,set:(o)=>{if('view'in o)view=o.view;if('state'in o)state=o.state;if('orb'in o)orb=o.orb;if('clock'in o)clock=o.clock;}};document.title='ready';return;} if(wantIn)enter(); requestAnimationFrame(loop); })().catch(e=>{console.error(e);msg('The 3D view could not start on this device.');if(window.__test)document.title='fail '+e.message;});
}