// The race itself: rules, cameras, controls and sound. Loaded the first time someone takes off.
import * as T from 'three';
import { byId as spec, FLEET } from './fleet.js';
import { build } from './airliner.js';
import { World } from './world.js';
import { S, $, esc, fmt, save, isNight, onChange } from './state.js';
import { hangar } from './hangar.js';
import { post } from './post.js';
import { sound } from './sound.js';
import { rings, burst, toLink } from './challenge.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let ready=false, exit=()=>{};

// ---------- 3D ----------
let R=null; const cv=$('gl'), phone=Math.min(innerWidth,innerHeight)<600||/Mobi|Android/i.test(navigator.userAgent);
try{ R=new T.WebGLRenderer({canvas:cv,antialias:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__test}); }catch(e){ throw new Error('no-webgl'); }
R.outputEncoding=T.sRGBEncoding; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=.82; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, DPR=devicePixelRatio||1, LOW=Math.min(DPR,phone?1.3:1); let pr=2,samples=4; const P=post(R); if(P)R.toneMapping=T.NoToneMapping;
// Sharp keeps every pixel, Smooth favours frame rate, Auto starts sharp and only steps down if that really helps
function grade(){ pr=window.__test?DPR:S.gfx==='sharp'?Math.min(DPR,2.5):S.gfx==='smooth'?LOW:Math.min(DPR,2); samples=S.gfx==='smooth'?2:4; if(P)samples=Math.min(samples,P.max); auto={t:0,n:0,last:0,from:0,done:S.gfx!=='auto'}; } let auto={}; grade();
const scene=new T.Scene(), cam=new T.PerspectiveCamera(55,1,.4,16000);
const size=()=>{const w=innerWidth,h=innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);P&&P.size(w*pr,h*pr,samples);cam.aspect=w/h;cam.fov=w<h?64:52;cam.updateProjectionMatrix();}; addEventListener('resize',size); size();
const sun=new T.DirectionalLight(0xffc48a,3.4); sun.castShadow=true; sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.06; scene.add(sun,sun.target);
const hemi=new T.HemisphereLight(0x9fa8e0,0xd9805a,.55), key=new T.DirectionalLight(0xbcd2ff,0); scene.add(hemi,key,key.target);
const shRT=new T.WebGLRenderTarget(1024,1024), shCam=new T.OrthographicCamera(-1,1,1,-1,1,3000), blk=new T.MeshBasicMaterial({color:0,side:T.DoubleSide}), BIAS=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1); shCam.layers.set(1);

// Glowing trails
const trailVS='attribute float aS;varying float vS,vT;uniform float uL,uW,uT;void main(){vT=uv.y;vS=position.x;vec3 p=vec3(0.,sin(vT*9.-uT*3.)*.35*vT,vT*uL);vec4 a=modelViewMatrix*vec4(p,1.),b=modelViewMatrix*vec4(p+vec3(0.,0.,1.),1.);vec2 d=b.xy/max(-b.z,.1)-a.xy/max(-a.z,.1);d=normalize(d+1e-6);float w=max(uW*(.55+vT*3.2),-a.z*.0020);a.xy+=vec2(-d.y,d.x)*vS*w;gl_Position=projectionMatrix*a;}';
const trailFS='varying float vS,vT;uniform vec3 c;uniform float uT;uniform vec3 uV;void main(){float e=exp(-vS*vS*4.5),core=exp(-vS*vS*70.);float f=smoothstep(0.,.006,vT)*pow(1.-vT,1.5);float glow=exp(-vT*7.);float puff=.75+.25*sin(vT*61.-uT*2.+sin(vT*23.));vec3 q=c*c*(e*.5+core*2.6)*glow+uV*(e*.34+core*.2)*puff*(1.-exp(-vT*16.));gl_FragColor=vec4(q*f,1.);}';
const tg=(()=>{const g=new T.PlaneGeometry(2,1,2,48);g.translate(0,.5,0);return g;})();
const spr=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'rgba(255,250,210,.9)');g.addColorStop(.35,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const VAP=new T.Color(.5,.45,.45); let planes=[],pool=new Map(),env=[null,null]; let runT=0;
const isN=isNight;
function lamp(m,c,s,x,y,z,k){const q=new T.Sprite(new T.SpriteMaterial({map:spr,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));q.scale.setScalar(s);q.position.set(x,y,z);q.renderOrder=7;q.userData.k=k;m.add(q);return q;}
function addPlane(d,i){ const o=new T.Group(),m=build(d); o.add(m); m.traverse(k=>{if(k.isMesh&&k.castShadow)k.layers.enable(1);});
 const col=new T.Color(d.glow),tr=[]; m.userData.tips.forEach(q=>{ const M=new T.ShaderMaterial({uniforms:{uL:{value:60},uW:{value:.05+d.span*.008},uT:{value:0},uV:{value:VAP},c:{value:col}},vertexShader:trailVS,fragmentShader:trailFS,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}); const t=new T.Mesh(tg,M); t.position.set(q[0],q[1],q[2]); t.frustumCulled=false; t.renderOrder=7; m.add(t); tr.push(M); const s=new T.Sprite(new T.SpriteMaterial({map:spr,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false})); s.scale.setScalar(.25+d.span*.05); s.position.copy(t.position); s.renderOrder=7; m.add(s); });
 const lamps=[]; if(d.year>1925){const t=m.userData.tips,s=.9+d.span*.035;if(t[1]){lamps.push(lamp(m,0x3dff8a,s,t[0][0],t[0][1],t[0][2]-.3,0),lamp(m,0xff2a2a,s,-Math.abs(t[0][0]),t[0][1],t[0][2]-.3,0));}const q=m.userData.tailTop||[0,d.D*.9,d.L*.48];lamps.push(lamp(m,0xffffff,s*3.2,q[0],q[1],q[2],1),lamp(m,0xff3020,s*2.2,0,-d.D*.72,0,2));}
 const mats=new Set();m.traverse(k=>{if(k.material&&k.material.isMeshStandardMaterial)mats.add(k.material);});
 scene.add(o); const p={...d,lamps,mats:[...mats],o,m,tr,i,size:Math.max(d.L,d.span),x:0,y:0,alt:0,z:0,d:0,v:0,bank:0,pitch:0,ox:0,oy:0,vx:0,vy:0,ph:i*1.7,lane:0,done:0,delay:0,fac:1}; pool.set(d.id,p); return p; }
function grid(){ planes.forEach(p=>p.o.visible=false); planes=S.on.map((id,i)=>{let p=pool.get(id);if(p)pool.delete(id),pool.set(id,p);else p=addPlane(spec(id),i);p.i=i;p.o.visible=true;return p;});
 for(const [id,p] of pool){if(pool.size<=18)break;if(S.on.includes(id))continue;pool.delete(id);scene.remove(p.o);p.m.traverse(k=>{if(k.geometry&&k.geometry!==tg&&k.geometry.type!=='PlaneGeometry'&&!k.isSprite)k.geometry.dispose();});p.mats.forEach(m=>{m.map&&m.map.dispose();m.emissiveMap&&m.emissiveMap.dispose();m.dispose();});} look(); }
function look(){ const n=isN(); planes.forEach(p=>{p.mats.forEach(m=>m.envMapIntensity=n?1.7:1.05);p.lamps.forEach(l=>l.material.opacity=1);}); }
function setTime(){ const n=isN(); World.setNight(n); sun.color.set(n?0xa9c4ff:0xffc48a); sun.intensity=n?1.9:3.1; VAP.setRGB(...(n?[.10,.13,.22]:[.62,.44,.34])); hemi.color.set(n?0x6f8fd6:0x9fa8e0); hemi.groundColor.set(n?0x2a2f55:0xd9805a); hemi.intensity=n?.42:.55; key.intensity=n?.5:0; R.toneMappingExposure=n?1.12:.82; expo=n?1.12:.80; }
let expo=1,rush=0;

// ---------- Race ----------
const byId=id=>planes.find(p=>p.id===id); let me=null,state='show',clock=-4,ffw=1,view=0,said={},shown=false;
const sim=p=>S.mode==='close'?66*Math.pow(p.kmh/650,.13):p.kmh/3.6;
function lanes(){ const a=planes.filter(p=>S.on.includes(p.id)); const mid=[...a].sort((x,y)=>x.kmh-y.kmh); // my plane in the middle, others alternate outwards
 const rest=mid.filter(p=>p!==me).sort((x,y)=>Math.abs(x.kmh/me.kmh>1?x.kmh/me.kmh:me.kmh/x.kmh)-Math.abs(y.kmh/me.kmh>1?y.kmh/me.kmh:me.kmh/y.kmh)); let l=-me.span/2,r=me.span/2; me.lane=0; rest.forEach((p,i)=>{const g=5+p.span*.12;if(-l<r){p.lane=l-g-p.span/2;l=p.lane-p.span/2;}else{p.lane=r+g+p.span/2;r=p.lane+p.span/2;}}); const c=Math.max(-l,r)>125?125/Math.max(-l,r):1; planes.forEach(p=>{p.lane*=c;p.alt=(p.i%3)*5+p.size*.42;}); }
// Rings: only side by side, where the squeezed speeds leave room for flying to matter
let course=[],took=0,row=0,left=0,nextR=0,beat=null; export const target=b=>{beat=b;};
const ringG=new T.TorusGeometry(1,.022,10,72),ringM=[[1.0,.62,.18],[3.4,2.1,.55],[.5,2.6,3.6]].map(c=>new T.MeshBasicMaterial({color:new T.Color(...c),transparent:true,toneMapped:false})),hoops=Array.from({length:5},()=>{const m=new T.Mesh(ringG,ringM[0]);m.visible=false;scene.add(m);return m;}); let flashR=null;
const surge=()=>burst(left,row), base=(x,z)=>S.route==='low'?(World.height(x,z)+World.height(x,z-60)+World.height(x,z+60))/3+9+me.alt:2010+me.alt*1.4;
function gates(d0,h){ left=Math.max(0,left-h); while(nextR<course.length&&me.d>=course[nextR].d){const g=course[nextR++];if(Math.hypot(me.x-g.x,me.y-base(g.x,-g.d)-g.y)<g.r){took++;row++;left=Math.min(4.5,left+2.8);flashR={g,t:0};}else row=0;} }
function hang(cz,dt){ hoops.forEach((m,i)=>{const g=i<4?course[nextR+i]:flashR&&flashR.g;m.visible=!!g&&state==='run';if(!g)return;let k=1;if(i===4){flashR.t+=dt;k=1+flashR.t*1.6;if(flashR.t>.7){flashR=null;m.visible=false;return;}}m.material=ringM[i===4?2:i?0:1];const s=g.r*k*(i===0?1+Math.sin(runT*5)*.015:1);m.scale.setScalar(s);m.position.set(g.x,base(g.x,-g.d)+g.y,-g.d-cz);}); ringM[2].opacity=flashR?1-flashR.t/.7:1; }
function reset(){ grid(); me=byId(S.sel); course=S.mode==='close'?rings(S.dist,me.size):[];took=row=left=nextR=0;flashR=null; const D=S.dist*1000,a=planes.filter(p=>S.on.includes(p.id)); const slow=Math.max(...a.map(p=>D/sim(p))); lanes(); clock=-4; state='run'; said={}; shown=false; $('res').hidden=true;
 planes.forEach(p=>{p.v=sim(p);p.fac=S.mode==='true'||p===me?1:1+(Math.random()-.5)*.012;p.delay=S.mode==='hand'?slow-D/p.v:0;p.d=S.mode==='close'?-4*66:-p.v*(p.delay+4);p.done=0;p.ox=p.oy=p.vx=p.vy=0;}); if(S.mode==='hand'&&me.delay>15){} dots(); label(); chat('start'); }
onChange(w=>{ if(!ready)return; if(w==='grid'&&!S.site)reset(); if(w==='theme'&&S.time==='auto')dusk(); });
function dots(){ $('line').innerHTML=planes.map(p=>`<i data-i="${p.i}" class="${p===me?'me':''}" style="background:${p.glow}"></i>`).join(''); }
function label(){ $('nm').textContent=me.name; $('sub').textContent=''; }
const LINES={start:()=>`Tower: ${S.call}, cleared for a flying start. ${course.length?'Fly through the gold rings for a burst of speed.':(isN()?'Moon':'Sun')+' is dead ahead.'}`,go:()=>`${S.call}: Crossing the line. ${me.name} is away.`,half:()=>`Tower: ${S.call}, halfway. ${rank()===1?'You have clear sky in front.':'You are running '+ord(rank())+'.'}`,end:()=>rank()===1?`Tower: ${S.call}, that is the win. Every window on the ground is watching.`:`Tower: ${S.call}, you are home, ${ord(rank())}. Good flying, ${S.role.toLowerCase()}.`};
const ord=n=>n+(['th','st','nd','rd'][n%100>10&&n%100<14?0:n%10]||'th');
function chat(k){ if(said[k])return; said[k]=1; $('radio').textContent=LINES[k](); }
const eta=p=>p.done||clock+(S.dist*1000-p.d)/(sim(p)*p.fac*(p===me?thr():1));
function rank(){ const e=eta(me); if(me.done) return 1+planes.filter(p=>p.o.visible&&p!==me&&eta(p)<me.done).length; return 1+planes.filter(p=>p.o.visible&&p!==me&&p.d>me.d).length; }
const thr=()=>$('thr').value/100, tm=s=>s<60?s.toFixed(2)+' s':Math.floor(s/60)+' min '+(s%60).toFixed(2).padStart(5,'0')+' s';
const bests=()=>{try{return JSON.parse(localStorage.getItem('firefly-best')||'{}');}catch{return{};}};
function record(){ const k=[S.sel,S.dist].join('|'),b=bests(),old=b[k]; if(!(old<=me.done)){b[k]=+me.done.toFixed(2);try{localStorage.setItem('firefly-best',JSON.stringify(b));}catch{/* private mode */}} return !old?'Your first time in this plane over '+S.dist+' km. Beat it next time.':me.done<old?'New best, '+(old-me.done).toFixed(2)+' s faster than before.':'Your best is '+tm(old)+'.'; }
$('share').onclick=async()=>{const url=toLink(S,location.origin+location.pathname,me.done),text=S.call+' flew the '+me.name+' over '+S.dist+' km in '+tm(me.done)+'. Beat that.';try{if(navigator.share&&phone)await navigator.share({title:'Firefly Air Race',text,url});else{await navigator.clipboard.writeText(text+' '+url);$('share').textContent='Link copied';}}catch(e){if(e.name!=='AbortError')prompt('Copy this link',url);}};
function results(){ shown=true; $('share').textContent='Challenge a friend'; const a=planes.filter(p=>p.o.visible).sort((x,y)=>eta(x)-eta(y)); const by=[...a].sort((x,y)=>y.kmh-x.kmh),fast=by[0],slowp=by[by.length-1]; $('resT').textContent=S.call+' finished '+ord(a.indexOf(me)+1); $('resB').innerHTML='<table>'+a.map((p,i)=>`<tr class="${p===me?'me':''}"><td>${i+1}</td><td>${p.name}</td><td>${tm(eta(p))}</td></tr>`).join('')+`</table>${beat?`<p class="say">${me.done<beat.time?'You beat '+esc(beat.by)+' by '+(beat.time-me.done).toFixed(2)+' s.':esc(beat.by)+' keeps it, by '+(me.done-beat.time).toFixed(2)+' s.'}</p>`:''}${course.length?`<p class="say">${took} of ${course.length} rings. ${record()}</p>`:''}<p>${S.mode==='close'?'Speeds were squeezed for this race. At true speed the '+fast.name+' covers '+S.dist+' km in '+tm(S.dist*3600/fast.kmh)+' and the '+slowp.name+' needs '+tm(S.dist*3600/slowp.kmh)+'.':'Real top speeds over '+S.dist+' km. Planes still flying show their predicted time.'}</p>`; if(!anyOpen())$('res').hidden=false; }

// ---------- Input ----------
const keys={},stick={x:0,y:0}; let orb={yaw:0,pit:0,zoom:1};
addEventListener('keydown',e=>{ if(S.site||/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return; keys[e.key.toLowerCase()]=1; if(/^Arrow/.test(e.key))e.preventDefault(); if(e.key==='c')$('view').click(); if(e.key==='r')reset(); }); addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0;}); addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});
const st=$('stick'),kn=$('knob'); const mv=e=>{const b=st.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/r,y=(e.clientY-b.top-r)/r;const l=Math.hypot(x,y);if(l>.8){x*=.8/l;y*=.8/l;}stick.x=x/.8;stick.y=-y/.8;kn.style.transform=`translate(${x*r}px,${y*r}px)`;}; st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);mv(e);}); st.addEventListener('pointermove',e=>{if(st.hasPointerCapture(e.pointerId))mv(e);}); const off=()=>{stick.x=stick.y=0;kn.style.transform='';}; st.addEventListener('pointerup',off); st.addEventListener('pointercancel',off);
const pts=new Map(); cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);}); cv.addEventListener('pointermove',e=>{const q=pts.get(e.pointerId);if(!q)return;const dx=e.clientX-q[0],dy=e.clientY-q[1];if(pts.size===2){const o=[...pts].find(([k])=>k!==e.pointerId)[1];orb.zoom=clamp(orb.zoom*Math.hypot(q[0]-o[0],q[1]-o[1])/Math.max(20,Math.hypot(e.clientX-o[0],e.clientY-o[1])),.45,3);}else{orb.yaw-=dx*.006;orb.pit=clamp(orb.pit+dy*.005,-.5,1.1);}q[0]=e.clientX;q[1]=e.clientY;}); const up=e=>pts.delete(e.pointerId); cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up); cv.addEventListener('wheel',e=>{e.preventDefault();orb.zoom=clamp(orb.zoom*Math.exp(e.deltaY*.001),.45,3);},{passive:false});
const VIEWS=['Chase','Side','Nose','Fly-by']; $('view').onclick=()=>{view=(view+1)%4;orb={yaw:0,pit:0,zoom:1};fly=null;$('view').textContent=VIEWS[view];};
$('ff').onclick=()=>{ffw=ffw===1?4:1;$('ff').textContent='Time '+ffw+'×';$('ff').setAttribute('aria-pressed',ffw>1);};
const sheets=['shPlanes','shRace','res'],anyOpen=()=>sheets.some(i=>!$(i).hidden),open=i=>{sheets.forEach(k=>$(k).hidden=k!==i);}; document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>open(null));
let built=false;  $('bPlanes').onclick=()=>{if(!built){built=true;hangar($('hang2'),{small:true,done:()=>open(null)});}open('shPlanes');}; $('bRace').onclick=()=>{const f=$('setup');f.mode.value=S.mode;f.route.value=S.route;f.time.value=S.time;f.dist.value=S.dist;f.gfx.value=S.gfx;open('shRace');}; $('bGo').onclick=$('again').onclick=()=>{open(null);reset();};
$('setup').onsubmit=async e=>{e.preventDefault();const f=e.target,t=S.time;S.mode=f.mode.value;S.route=f.route.value;S.time=f.time.value;S.dist=+f.dist.value;if(S.gfx!==f.gfx.value){S.gfx=f.gfx.value;grade();size();}save();open(null);if(t!==S.time)await dusk();reset();};
$('home').onclick=()=>{open(null);S.site=true;$('hud').hidden=true;cv.hidden=true;state='show';sound.hide();exit();};
let was=null;
async function enter(){ S.site=false;$('hud').hidden=false;cv.hidden=false;size();if(was!==isN())await dusk();orb={yaw:0,pit:0,zoom:1};fly=null;reset(); }

// ---------- Sound ----------
const mute=()=>{$('snd').textContent=S.snd?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',S.snd);}; $('snd').onclick=()=>{S.snd=!S.snd;save();sound.turn(S.snd);mute();}; mute();
const right=new T.Vector3(),heard=new Map(); let beep=9,cut=null,flash=0;
// Tell the mixer where every plane is from the camera, and how fast it is coming or going
function listen(dt){ if(!sound.live)return; const M=sound.mixer; M.grid(planes); right.setFromMatrixColumn(cam.matrixWorld,0); const now=view===3?fly:view,jump=now!==cut; cut=now;
 M.set(planes.map(p=>{V.copy(p.o.position).sub(cam.position);const d=Math.max(1,V.length()),h=heard.get(p.id),was=h?h.d:d;let near=jump||!h?0:(was-d)/Math.max(dt,.004);if(ffw>1)near/=ffw;if(Math.abs(near)>4000)near=0;near=h&&!jump?h.n+(near-h.n)*.5:near;heard.set(p.id,{d,n:near});return{id:p.id,dist:d,side:V.dot(right)/d,behind:-V.z/d,near,thr:p===me?thr()*(1+(surge()-1)*.8):.9,me:p===me};}),{speed:view===3?18:me.v,low:S.route==='low',night:isN(),still:view===3});
 const n=clock<0?Math.ceil(-clock):0; if(n!==beep){if(n===0&&beep===1&&me.kmh>1235&&view!==3)sound.play('sonic-boom',.85,.05);beep=n;}
 const f=World.U.uFl.value; if(f.w>.6&&flash<.6)sound.play(Math.random()>.5?'thunder-1':'thunder-2',.35+Math.random()*.4,.7+Math.random()*2.2,Math.random()*1.2-.6,.8+Math.random()*.35); flash=f.w; }

// ---------- Pylons ----------
const pB=new T.SphereGeometry(1.4,20,14),pL=new T.MeshStandardMaterial({color:0xffb13d,emissive:0xff8a1e,emissiveIntensity:.9,roughness:.5}),pyl=[],pyT=(a,b)=>{const c=document.createElement('canvas');c.width=64;c.height=256;const x=c.getContext('2d');for(let i=0;i<8;i++){if(b){for(let k=0;k<4;k++){x.fillStyle=(i+k)%2?'#fff':'#2b1033';x.fillRect(k*16,i*32,16,32);}}else{x.fillStyle=i%2?'#fff6ea':'#e8452f';x.fillRect(0,i*32,64,32);}}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;};
const pM=new T.MeshStandardMaterial({map:pyT(),roughness:.6}),pF=new T.MeshStandardMaterial({map:pyT(0,1),roughness:.6}),pG=new T.CylinderGeometry(.7,3.2,24,20); for(let i=0;i<14;i++){const m=new T.Mesh(pG,pM);scene.add(m);pyl.push(m);const s=new T.Sprite(new T.SpriteMaterial({map:spr,color:0xffd84d,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));s.scale.setScalar(14);s.position.y=13;m.add(s);m.userData.s=s;}

// ---------- Air rushing past, and the cone of vapour round a plane going supersonic ----------
const air=(()=>{const n=phone?90:170,a=[],k=[];for(let i=0;i<n;i++){const x=(Math.random()-.5)*150,y=(Math.random()-.5)*80,z=Math.random()*420;if(Math.hypot(x,y)<9){i--;continue;}a.push(x,y,z,x,y,z);k.push(0,1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('e',new T.Float32BufferAttribute(k,1));
 const m=new T.LineSegments(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{z:{value:0},l:{value:4},c:{value:VAP},k:{value:0}},vertexShader:'attribute float e;varying float a;uniform float z,l;void main(){vec3 p=position;p.z=mod(p.z+z,420.)-380.+e*l;a=(1.-e)*smoothstep(-360.,-120.,p.z)*smoothstep(30.,-10.,p.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c*a*k,1.);}'}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);return m;})();
const cone=(()=>{const g=new T.CylinderGeometry(.16,1,1,64,16,true);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{k:{value:0},t:{value:0},c:{value:VAP}},vertexShader:'varying vec2 v;varying float f;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;varying float f;uniform float k,t;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}void main(){float s=v.y;float a=smoothstep(0.,.6,s)*smoothstep(1.,.7,s)*(.25+.75*n(vec2(v.x*40.,s*5.-t*9.)))*(1.-.55*f);gl_FragColor=vec4(c*1.9+.10,a*k*.8);}'}));m.frustumCulled=false;m.renderOrder=7;m.visible=false;scene.add(m);return m;})();

// ---------- Frame ----------
let last=0,fly=null,shake=new T.Vector3(),tgt=new T.Vector3(),cp=new T.Vector3(),camX=0,camY=0,kick=0,frames=0; const V=new T.Vector3();
function step(dt){ runT+=dt; const low=S.route==='low', D=S.dist*1000, show=state==='show';
 if(!show){const h=dt*ffw,c0=clock;clock+=h;planes.forEach(p=>{if(!p.o.visible)return;let v=sim(p)*p.fac*(p===me?thr()*surge():1);if(S.mode==='close'&&clock<0)v=66;p.v=v;const d0=p.d;p.d+=v*h;if(!p.done&&p.d>=D)p.done=c0+(D-d0)/v;});}
 else planes.forEach(p=>{p.v=66;p.d+=66*dt;});
 if(show) planes.forEach(p=>{const k=(p.i-me.i);p.d+=((me.d-Math.sin(k*2.1)*46-Math.abs(k)*9)-p.d)*(p===me?0:1);});
 const kx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0)+stick.x, ky=(keys.arrowup||keys.w?1:0)-(keys.arrowdown||keys.s?1:0)+stick.y;
 planes.forEach(p=>{ if(!p.o.visible)return; const mine=p===me&&!show, z=-p.d, ax=mine?clamp(kx,-1,1):0, ay=mine?clamp(ky,-1,1):0;
  p.vx+=(ax*34-p.vx)*Math.min(1,dt*2.2); p.vy+=(ay*20-p.vy)*Math.min(1,dt*2.2); p.ox=clamp(p.ox+p.vx*dt,-150,150); p.oy=clamp(p.oy+p.vy*dt,low?-p.size*.22-4:-90,low?140:260);
  const w1=Math.sin(runT*.7+p.ph)*.9,w2=Math.sin(runT*.53+p.ph*2.3)*.7; p.x=p.lane+p.ox+w1*(p===me?.5:1.6);
  const g=low?(World.height(p.x,z)+World.height(p.x,z-60)+World.height(p.x,z+60))/3+9+p.alt:2010+p.alt*1.4; p.y=g+p.oy+w2; if(low)p.y=Math.max(p.y,World.height(p.x,z)+p.size*.16+3); if(mine&&course.length)gates(0,dt*ffw);
  p.bank+=(-p.vx/34*.75-Math.cos(runT*.7+p.ph)*.045-p.bank)*Math.min(1,dt*4); p.pitch+=(p.vy/20*.2+Math.cos(runT*.53+p.ph)*.012-p.pitch)*Math.min(1,dt*3);
  p.m.rotation.set(p.pitch+.02,-p.vx/34*.09,p.bank,'YXZ'); p.m.userData.props.forEach(q=>q.rotation.z+=dt*q.userData.rpm*(ffw>1?1.3:1)); p.m.userData.burn.forEach(b=>{b.material.uniforms.t.value=runT;b.scale.z=p===me?.35+thr()*.75:1;}); const L=clamp(26+p.v*.55,30,900); p.tr.forEach(M=>{M.uniforms.uL.value=L;M.uniforms.uT.value=runT;}); p.lamps.forEach(l=>{const k=l.userData.k,t=runT+p.ph;l.material.opacity=k===0?.9:k===1?(t%1.3<.07?1:0):.12+.88*Math.pow(Math.max(0,Math.sin(t*2.6)),12);}); });
 // camera
 const sz=me.size, mz=-me.d; let yaw,pit,dist=(sz*1.18+6.5)*orb.zoom*(cam.aspect<.8?1.18:1), cz;
 if(show){ yaw=.62+Math.sin(runT*.07)*.5; pit=.16+Math.sin(runT*.11)*.05; dist*=cam.aspect<.8?1.3:1.02; } else { yaw=[0.12,1.45,2.75][view]||0; pit=[.2,.09,.1][view]||0; yaw+=orb.yaw; pit+=orb.pit; }
 if(!show&&view===3){ const ahead=clamp(me.v*2.1,70,1500); if(!fly||fly.z-mz>ahead*.8||fly.z-mz<-ahead*1.6){fly={z:mz-ahead,x:me.x+(Math.random()>.5?1:-1)*(sz*.45+9),h:Math.random()*1.4+1.7};} const y=low?World.height(fly.x,fly.z)+fly.h:me.y-sz*.12-5; cp.set(fly.x,y,fly.z); tgt.set(me.x,me.y,mz); cam.fov=clamp(Math.atan(sz*1.1/Math.max(30,cp.distanceTo(tgt)))*114.6,24,70)/orb.zoom**-1; }
 else { camX+=(me.x-camX)*Math.min(1,dt*5); camY+=(me.y-camY)*Math.min(1,dt*5); if(Math.abs(camY-me.y)>60||Math.abs(camX-me.x)>80){camX=me.x;camY=me.y;} cp.set(camX+Math.sin(yaw)*Math.cos(pit)*dist,camY+Math.sin(pit)*dist,mz+Math.cos(yaw)*Math.cos(pit)*dist); if(low)cp.y=Math.max(cp.y,World.height(cp.x,cp.z)+1.1); tgt.set(camX,camY+(show?-sz*(cam.aspect<.8?.12:.05):sz*.05),mz-(view===0&&!show?sz*.35:0)); kick+=((show||calm||view!==0?0:(thr()-.5)*7+(surge()-1)*48+(clock>0&&clock<3?(3-clock)*2.2:0))-kick)*Math.min(1,dt*1.8); cam.fov=(cam.aspect<.8?64:52)+kick; if(!show&&!calm&&view===0){const b=.0016*sz*(low?1.6:1);cp.x+=Math.sin(runT*23.1)*b+Math.sin(runT*37.7)*b*.6;cp.y+=Math.sin(runT*29.3)*b;} }
 {const w=innerWidth,H=innerHeight,q=cam.aspect<.8;if(show)cam.setViewOffset(w,H,q?0:-w*.2,q?H*.2:H*.08,w,H);else cam.clearViewOffset();} cam.updateProjectionMatrix(); cz=cp.z; cam.position.set(cp.x,cp.y,0); cam.up.set(0,1,0); cam.lookAt(V.set(tgt.x,tgt.y,tgt.z-cz)); if(!show&&view===0)cam.rotateZ(-me.bank*.18);
 planes.forEach(p=>{p.o.position.set(p.x,p.y,-p.d-cz);p.m.visible=Math.abs(p.o.position.z)<9000;});
 {const fast=me.kmh>1235&&!show&&clock>-.2&&clock<2.6;cone.visible=fast;if(fast){const q=clock+.2,u=cone.material.uniforms;u.k.value=Math.min(1,q*4)*Math.max(0,1-q/2.8);u.t.value=runT;cone.position.copy(me.o.position);cone.rotation.copy(me.m.rotation);cone.position.z+=me.L*(.02+q*.05);const r=me.span*.5*(.8+q*.1);cone.scale.set(r,r,me.L*.42);}
 air.visible=!show;air.position.set(cam.position.x,cam.position.y,0);air.material.uniforms.z.value=-cz%420;air.material.uniforms.l.value=clamp(me.v*.07,3,24);air.material.uniforms.k.value=clamp((me.v-40)/120,0,.5)*(low?.5:1);
 const push=show||calm?0:clamp((me.v-45)/260,0,1);rush+=((view===0?.012+push*.05+(surge()-1)*.07:0)*(show||calm?0:1)-rush)*Math.min(1,dt*2);}
 hang(cz,dt);
 // course markers
 const gap=250,n0=Math.floor(-cz/gap)-1; pyl.forEach((m,i)=>{const n=n0+(i>>1),d=n*gap,x=(i%2?1:-1)*138;m.visible=!show&&d>=0&&d<=D;if(!m.visible)return;m.material=d===0||d===D?pF:pM;const k=d===0||d===D?1.8:1;m.scale.setScalar(low?k:k*1.1);m.geometry=low?pG:pB;if(!low)m.material=pL;m.userData.s.position.y=low?13:0;m.userData.s.scale.setScalar(low?14:22);m.position.set(x,low?World.height(x,-d)+11*k:1996,-d-cz);});
 World.update(cam,cz,runT,low); const f=me.o.position; sun.position.copy(f).addScaledVector(World.SUN,sz*3+40); sun.target.position.copy(f); key.target.position.copy(f); key.position.copy(f).add(V.set(60,45,95)); const c=sun.shadow.camera,h=sz*.8+3; if(c.right!==h){c.left=c.bottom=-h;c.right=c.top=h;c.near=1;c.far=sz*6+90;sun.shadow.normalBias=2*h/sun.shadow.mapSize.x*2.4;sun.shadow.bias=-.0016;c.updateProjectionMatrix();}
 if(low){ const r=sz*.8+24; shCam.left=shCam.bottom=-r;shCam.right=shCam.top=r;shCam.updateProjectionMatrix(); shCam.position.copy(f).addScaledVector(World.SUN,900); shCam.lookAt(f); shCam.updateMatrixWorld(); World.U.uSM.value.copy(BIAS).multiply(shCam.projectionMatrix).multiply(shCam.matrixWorldInverse); }
 return low; }
function draw(low){ World.U.uSh.value=null; if(low){ scene.overrideMaterial=blk; const a=R.shadowMap.autoUpdate; R.shadowMap.autoUpdate=false; R.setRenderTarget(shRT); R.setClearColor(0xffffff,1); R.clear(); R.render(scene,shCam); R.setRenderTarget(null); R.shadowMap.autoUpdate=a; scene.overrideMaterial=null; } World.U.uSh.value=shRT.texture; if(!low){World.U.uSM.value.makeScale(0,0,0);World.U.uSM.value.elements[12]=-1;} if(!P){R.render(scene,cam);return;} R.setRenderTarget(P.target); R.render(scene,cam); P.finish({exposure:expo,rush,centre:[.5,.52]}); }
let hudT=0; function hud(){ if(clock<0){$('count').textContent=Math.ceil(-clock)<4?Math.ceil(-clock):'';}else if(clock<1){$('count').textContent='Go';chat('go');}else $('count').textContent=''; if(performance.now()-hudT<90)return; hudT=performance.now(); const D=S.dist*1000,w=$('line').clientWidth; document.querySelectorAll('#line i').forEach(e=>{const p=planes[e.dataset.i];e.style.transform=`translateX(${clamp(p.d/D,0,1)*w}px)`;});
 $('spd').textContent=fmt(me.kmh*thr()); $('sub').textContent=fmt(me.mph*thr())+' mph'+(left>0?', ring burst'+(row>1?', '+row+' in a row':''):S.mode==='close'?', scenery slowed to match the pack':me.d<0&&clock>0?', on its run-in to the start':''); $('clock').textContent=clock<0?'':tm(me.done||clock); $('pos').textContent=me.d<0?S.call:ord(rank())+' of '+S.on.length+(course.length&&clock>0?' · '+took+' of '+course.length+' rings':''); if(me.d>D/2)chat('half'); if(me.done){chat('end');if(!shown&&clock>me.done+1.2)results();} }
function loop(t){ requestAnimationFrame(loop); const dt=anyOpen()&&state==='run'&&!me.done?0:Math.min(.05,(t-last)/1000||.016),raw=t-last; last=t; if(S.site||document.hidden||busy)return; draw(step(dt)); if(!S.site){hud();listen(dt);} frames++; if(!auto.done&&frames>60&&raw<200){auto.t+=raw;if(++auto.n>=80){const a=auto.t/auto.n;auto.t=auto.n=0;
  if(auto.last&&a>auto.last*.93){pr=auto.from;auto.done=true;size();} // fewer pixels did not help, so give them back
  else if(a>25&&pr>LOW){auto.last=a;auto.from=pr;pr=Math.max(LOW,pr*.85);size();}else auto.done=a<=25||pr<=LOW;}} }

// ---------- Start-up, one job per frame so the page stays responsive ----------
let tell=()=>{}; const msg=(s,k)=>tell(s,k); const next=()=>new Promise(r=>window.__test||document.hidden?setTimeout(r,0):requestAnimationFrame(()=>setTimeout(r,0)));
let busy=null; async function dusk(){ while(busy)await busy; let done; busy=new Promise(r=>done=r); try{ setTime(); const n=isN()?1:0; was=isN(); let left; do{ left=World.bakeTile(); if(!ready)msg('Building the sky',.1+(32-left)/32*.4); await next(); }while(left);
 if(!env[n]){const es=new T.Scene();es.add(World.sky);const pm=new T.PMREMGenerator(R);env[n]=pm.fromScene(es,.02,1,20000).texture;scene.add(World.sky);} scene.environment=env[n]; look(); }finally{busy=null;done();} }
export async function boot(opts){ tell=opts.tell; exit=opts.exit; msg('Growing the fields',.05); await next(); World.init(R,scene,phone?.6:1);
 World.U.uO.value.set(0,0); await dusk(); let i=0;
 for(const id of S.on){ msg('Rolling out the '+spec(id).name,.5+.5*i++/S.on.length); await next(); if(!pool.has(id))addPlane(spec(id),0); if(S.snd&&sound.mixer)sound.mixer.warm(spec(id)); }
 reset(); state='show'; ready=true; msg('Ready',1); if(window.__test)window.__sim={S,step,draw,get planes(){return planes},reset,hud,dusk,FLEET,World,R,listen,sound,get me(){return me},get course(){return course},get game(){return{took,row,left,clock,nextR}},results,set:(o)=>{if('view'in o)view=o.view;if('state'in o)state=o.state;if('orb'in o)orb=o.orb;if('clock'in o)clock=o.clock;}}; else requestAnimationFrame(loop); return enter; }
