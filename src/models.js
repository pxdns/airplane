// Hand-built airframes and shared modelling tools. Units are metres; nose points to -Z.
import * as THREE from 'three';

export const LEGENDS = [
 {id:'wright',D:.4,sweep:0,layout:'n1',country:'USA',seats:1,kind:'Legend',name:'Wright Flyer',maker:'Wright brothers, USA',kmh:48,mph:30,L:6.4,span:12.29,first:'17 Dec 1903',year:1903,mach:'0.04',peak:'Top speed about 30 mph. It flew four times in one day and never again.',eng:'One 12 hp petrol engine, two pusher propellers',ceil:'Stayed near the ground',range:'260 m (longest flight)',crew:'1, lying down',src:'https://pimaair.org/museum-aircraft/wright-1903-flyer',srcn:'Pima Air & Space Museum',glow:'#ffe9a8'},
 {id:'cub',D:.8,sweep:0,layout:'n1h',country:'USA',seats:2,kind:'Legend',name:'Piper J-3 Cub',maker:'Piper, USA',kmh:140,mph:87,L:6.83,span:10.74,first:'1938',year:1938,mach:'0.11',peak:'Top speed 87 mph at 3,000 ft, from a 65 hp engine.',eng:'One 65 hp Continental A-65',ceil:'11,500 ft',range:'354 km',crew:'2, one behind the other',src:'https://www.univair.com/content/PIP_SM041.pdf',srcn:'Piper service memo 41',glow:'#ffd23f'},
 {id:'cessna',D:1.05,sweep:0,layout:'n1h',country:'USA',seats:4,kind:'Legend',name:'Cessna 172S',maker:'Cessna, USA',kmh:233,mph:145,L:8.28,span:11.0,first:'1955',year:1955,mach:'0.19',peak:'126 knots flat out. More have been built than any other aircraft.',eng:'One 180 hp Lycoming IO-360',ceil:'14,000 ft',range:'1,185 km',crew:'4 seats',src:'https://aerocorner.com/aircraft/cessna-172-skyhawk/',srcn:'AeroCorner',glow:'#ffffff'},
 {id:'dc3',D:2.5,sweep:8,layout:'lp2',country:'USA',seats:32,kind:'Propliner',name:'Douglas DC-3',maker:'Douglas, USA',kmh:370,mph:230,L:19.66,span:28.96,first:'17 Dec 1935',year:1935,mach:'0.31',peak:'230 mph at 8,500 ft, with 21 to 32 passengers aboard.',eng:'Two 1,200 hp radial engines',ceil:'23,200 ft',range:'2,770 km',crew:'2 pilots, up to 32 passengers',src:'https://all-andorra.com/douglas-dc-3a-super-dc-3-civil-version/',srcn:'DC-3A specification',glow:'#bfe6ff'},
 {id:'spit',D:.9,sweep:0,layout:'n1',country:'UK',seats:1,kind:'Legend',name:'Spitfire Mk IX',maker:'Supermarine, UK',kmh:657,mph:408,L:9.54,span:11.23,first:'1942 (Mk IX)',year:1942,mach:'0.61',peak:'408 mph at 25,000 ft. Rushed out as an answer to the Fw 190.',eng:'One Rolls-Royce Merlin 61 V12',ceil:'43,000 ft',range:'698 km',crew:'1',src:'https://www.historyofwar.org/articles/weapons_spitfire_mkIX.html',srcn:'History of War',glow:'#9dffb0'},
 {id:'conc',D:2.88,sweep:57,layout:'delta',country:'UK and France',seats:100,kind:'Supersonic',name:'Concorde',maker:'BAC and Aérospatiale, UK and France',kmh:2179,mph:1354,L:61.66,span:25.56,first:'2 Mar 1969',year:1969,mach:'2.04',peak:'Mach 2.04. The airframe stretched 6 to 10 inches as it heated up.',eng:'Four Olympus 593 turbojets',ceil:'60,000 ft',range:'7,220 km',crew:'3 on the flight deck, 100 passengers',src:'https://www.heritageconcorde.com/airframe-performance',srcn:'Heritage Concorde',glow:'#ffb37a'},
 {id:'f16',D:1.3,sweep:40,layout:'delta',country:'USA',seats:1,kind:'Legend',name:'F-16 Fighting Falcon',maker:'General Dynamics, USA',kmh:2414,mph:1500,L:15.06,span:9.96,first:'8 Dec 1976 (F-16A)',year:1976,mach:'2+',peak:'1,500 mph, or Mach 2 at altitude, on a single engine.',eng:'One afterburning turbofan',ceil:'Above 50,000 ft',range:'3,220 km (ferry)',crew:'1 (F-16C)',src:'https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104505/f-16-fighting-falcon/',srcn:'US Air Force',glow:'#ff8a5c'},
 {id:'sr71',D:1.6,sweep:55,layout:'delta',country:'USA',seats:2,kind:'Legend',name:'SR-71 Blackbird',maker:'Lockheed, USA',kmh:3530,mph:2193,L:32.74,span:16.94,first:'22 Dec 1964',year:1964,mach:'3.3',peak:'Absolute speed record set 28 July 1976: 2,193 mph.',eng:'Two Pratt & Whitney J58s',ceil:'85,069 ft (record)',range:'4,670 km',crew:'2',src:'https://www.airandspace.si.edu/stories/editorial/setting-records-sr-71-blackbird',srcn:'Smithsonian',glow:'#ff6f91'},
 {id:'x15',D:1.8,sweep:25,layout:'n1',country:'USA',seats:1,kind:'Legend',name:'North American X-15',maker:'North American, USA',kmh:7274,mph:4520,L:15.24,span:6.7,first:'8 Jun 1959',year:1959,mach:'6.7',peak:'3 October 1967, Pete Knight, 4,520 mph. The fastest crewed aeroplane.',eng:'One XLR99 rocket',ceil:'354,200 ft (record)',range:'Dropped from a B-52, about 10 minutes',crew:'1',src:'https://www.nasa.gov/missions/x-15/',srcn:'NASA',glow:'#c89bff'}
];

export const Models = (() => {
 const T = THREE, PI = Math.PI;
 const cache = {};
 const std = (o) => new T.MeshStandardMaterial(Object.assign({side:T.DoubleSide, roughness:.45, metalness:.1}, o));
 const cr = (a,b,c,d,t) => .5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);

 // Body from cross sections [s, centreY, halfWidth, top, bottom, squareness]
 function loft(st, mat, L, ox=0, oy=0, n=36, sub=7) {
  const rows = [];
  for (let i=0;i<st.length-1;i++) for (let k=0;k<sub;k++) {
   const t=k/sub, g=j=>st[Math.max(0,Math.min(st.length-1,j))];
   rows.push([0,1,2,3,4,5].map(q=>{
    const d=q==5?2:0, v=j=>g(j)[q]??d, lin=v(i)+(v(i+1)-v(i))*t;
    if(q==0) return lin;
    const c=cr(v(i-1),v(i),v(i+1),v(i+2),t), lo=Math.min(v(i),v(i+1)), hi=Math.max(v(i),v(i+1));
    return Math.max(lo,Math.min(hi,c));
   }));
  }
  const z=st[st.length-1]; rows.push([z[0],z[1],z[2],z[3],z[4],z[5]??2]);
  const s0=rows[0][0], s1=z[0], P=[],U=[],I=[];
  rows.forEach(r=>{ for(let j=0;j<=n;j++){ const a=j/n*2*PI, sn=Math.sin(a), cs=-Math.cos(a), e=2/r[5];
   const X=Math.sign(sn)*Math.pow(Math.abs(sn),e)*r[2], Y=Math.sign(cs)*Math.pow(Math.abs(cs),e)*(cs>0?r[3]:r[4]);
   P.push(ox+X, oy+r[1]+Y, r[0]-L*.45); U.push((r[0]-s0)/(s1-s0), j/n); }});
  const w=n+1;
  for(let i=0;i<rows.length-1;i++) for(let j=0;j<n;j++){ const a=i*w+j; I.push(a,a+w,a+1,a+1,a+w,a+w+1); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
  const N=g.attributes.normal;
  for(let i=0;i<rows.length;i++){ const a=i*w,b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),zz=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,zz)||1; N.setXYZ(a,x/l,y/l,zz/l); N.setXYZ(b,x/l,y/l,zz/l); }
  const m=new T.Mesh(g,mat); m.castShadow=m.receiveShadow=true; return m;
 }
 const foil = (x,t)=>5*t*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x*x*x-.1036*x*x*x*x);
 // Wing from stations [span, leadingEdge, chord, height, thickness]. mode: 1 right, -1 left, 0 vertical fin
 function surf(st, mat, L, side, ox=0, cant=0) {
  const n=12, P=[],U=[],I=[], prof=[];
  for(let i=0;i<=n;i++) prof.push([.5+.5*Math.cos(i/n*PI),1]);
  for(let i=1;i<=n;i++) prof.push([.5-.5*Math.cos(i/n*PI),-1]);
  const last=st[st.length-1], all=st.concat([[last[0]+last[2]*.012,last[1]+last[2]*.03,last[2]*.94,last[3],.002]]);
  all.forEach(s=>prof.forEach(p=>{ const th=foil(p[0],s[4])*s[2]*p[1], camber=side?.025*s[2]*4*p[0]*(1-p[0])*(s[4]>.06?1:0):0, z=s[1]+p[0]*s[2]-L*.45;
   if(side) P.push(ox+side*s[0], s[3]+th+camber, z); else P.push(ox+th+cant*(s[0]-st[0][0]), s[0], z);
   U.push(p[0], (s[0]-st[0][0])/(last[0]-st[0][0]+.01)); }));
  const w=prof.length; for(let i=0;i<all.length-1;i++) for(let j=0;j<w-1;j++){const a=i*w+j; I.push(a,a+w,a+1,a+1,a+w,a+w+1);}
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
  const m=new T.Mesh(g,mat); m.castShadow=m.receiveShadow=true; return m;
 }
 const wings=(G,st,mat,L)=>{G.add(surf(st,mat,L,1),surf(st,mat,L,-1));};
 function rod(G,a,b,r,mat,flat=1){ const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A); const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),mat); m.scale.z=1; m.scale.x=flat; m.position.copy(A).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()); m.castShadow=true; G.add(m); return m; }
 function wheel(G,x,y,z,r,w=.35){ const m=new T.Mesh(new T.TorusGeometry(r*.68,r*.32,10,20),std({color:0x17171a,roughness:.9})); m.rotation.y=PI/2; m.position.set(x,y,z); m.castShadow=true; const h=new T.Mesh(new T.CylinderGeometry(r*.5,r*.5,r*w,14),std({color:0xb8bcc2,metalness:.6})); h.rotation.z=PI/2; m.add(h); h.rotation.set(PI/2,0,0); G.add(m); }
 function prop(G,x,y,z,r,blades,opt={}){ const p=new T.Group(), bm=std({color:opt.color||0x1c1c1f,transparent:!opt.solid,opacity:opt.solid?1:.42});
  for(let i=0;i<blades;i++){ const b=new T.Mesh(new T.BoxGeometry(r*.12,r*.92,r*.022),bm); b.geometry.translate(0,r*.52,0); const q=b.geometry.attributes.position; for(let k=0;k<q.count;k++){const yy=q.getY(k)/r; const tw=.9-yy*.7, X=q.getX(k), Z=q.getZ(k); q.setXYZ(k,X*Math.cos(tw)-Z*Math.sin(tw),q.getY(k),X*Math.sin(tw)+Z*Math.cos(tw));} b.geometry.computeVertexNormals(); b.rotation.z=i/blades*2*PI; p.add(b);}
  if(!opt.solid){ const d=new T.Mesh(new T.CircleGeometry(r,48),new T.MeshBasicMaterial({color:0xd9d2c8,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false})); p.add(d); const t=new T.Mesh(new T.RingGeometry(r*.94,r,48),new T.MeshBasicMaterial({color:0xffd766,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false})); p.add(t); }
  if(opt.spin){ const c=new T.Mesh(new T.SphereGeometry(opt.spin,18,12),opt.spinMat||std({color:0xdddddd,metalness:.7,roughness:.3})); c.scale.z=1.7; p.add(c); }
  p.position.set(x,y,z); p.userData.rpm=opt.rpm||26; G.add(p); G.userData.props.push(p); }
 function burner(G,x,y,z,r,len,col='#ff9a4a'){ const g=new T.CylinderGeometry(r*.12,r*.92,len,20,8,true); g.rotateX(PI/2); g.translate(0,0,len/2); const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(col)},t:{value:0}},
   vertexShader:'varying float v;void main(){v=1.-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float v;uniform vec3 c;uniform float t;void main(){float k=v;float d=.65+.35*sin(k*34.-t*60.);vec3 q=mix(vec3(.45,.6,1.6),c*2.2,smoothstep(0.,.35,k));gl_FragColor=vec4(q*d*pow(1.-k,1.6),1.);}'})); m.position.set(x,y,z); G.add(m); G.userData.burn.push(m);
  const d=new T.Mesh(new T.CircleGeometry(r*.85,24),new T.MeshBasicMaterial({color:0xffd9a0})); d.position.set(x,y,z-.02); G.add(d); }
 function glass(st,L,ox=0){ return loft(st,new T.MeshPhysicalMaterial({color:0x1b2430,roughness:.06,metalness:.2,clearcoat:1,side:T.DoubleSide}),L,ox); }

 // Painted skins. y is distance round the body: 0 belly, .5 spine
 function skin(w,h,fn){ const c=document.createElement('canvas'); c.width=w;c.height=h; const x=c.getContext('2d'); fn(x,w,h,(v,t,col,a=0,b=1)=>{x.fillStyle=col; for(const q of [v,1-v]) x.fillRect(a*w,(1-q-t/2)*h,(b-a)*w,t*h);}); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; t.anisotropy=8; return t; }
 let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 function panels(x,w,h,nx,ny,col='rgba(20,22,30,.28)',grime=.05){ x.strokeStyle=col; x.lineWidth=Math.max(1,w/1400);
  for(let i=1;i<nx;i++){const X=Math.round((i+(R()-.5)*.3)/nx*w)+.5; x.beginPath();x.moveTo(X,0);x.lineTo(X,h);x.stroke();}
  for(let j=1;j<ny;j++){const Y=Math.round(j/ny*h)+.5; x.beginPath();x.moveTo(0,Y);x.lineTo(w,Y);x.stroke();}
  for(let i=0;i<nx*ny*2;i++){ x.fillStyle=`rgba(${R()>.5?'0,0,0':'255,255,255'},${R()*grime})`; x.fillRect(Math.floor(R()*nx)/nx*w,Math.floor(R()*ny)/ny*h,w/nx,h/ny);}
  for(let i=0;i<90;i++){ x.fillStyle=`rgba(30,25,20,${R()*grime*.6})`; x.fillRect(R()*w,R()*h,w*(.02+R()*.12),1+R()*2);} }
 const plain=(col,nx,ny,g=.05,line)=>skin(1024,512,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);panels(x,w,h,nx,ny,line,g);});
 function roundel(x,cx,cy,rx,ry){ [['#1d2c5b',1],['#e9e6da',.7],['#a5202c',.42]].forEach(([c,k])=>{x.fillStyle=c;x.beginPath();x.ellipse(cx,cy,rx*k,ry*k,0,0,7);x.fill();}); }
 function lights(w,h,draw){const t=skin(w,h,(x,W,H,b)=>{x.fillStyle='#000';x.fillRect(0,0,W,H);draw(b);});return {emissiveMap:t,emissive:0xffffff,emissiveIntensity:1.5};}
 const warm=()=>R()<.12?'#000':['#ffd9a0','#ffe6c2','#ffcf8c','#fff0d8'][Math.floor(R()*4)];
 const mk=()=>{const G=new T.Group(); G.userData={props:[],burn:[],tips:[]}; return G;};

 const B={
 wright(p){ const G=mk(),L=p.L, cloth=std({map:skin(512,1024,(x,w,h)=>{x.fillStyle='#e9dfc6';x.fillRect(0,0,w,h);for(let i=0;i<40;i++){x.fillStyle='rgba(120,90,50,.28)';x.fillRect(0,i/40*h,w,3);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,i/40*h+4,w,6);}}),roughness:.95,metalness:0}), wood=std({color:0xb98d57,roughness:.7}), wire=std({color:0x777777,metalness:.7});
  const zo=L*.45, W=(y,h)=>[[0,2.3,1.98,h,.05],[4,2.3,1.98,h-.05,.05],[6.14,2.35,1.85,h-.16,.05]];
  wings(G,W(0,0),cloth,L); wings(G,W(0,1.88),cloth,L);
  for(const s of[-1,1]) for(const X of[.7,2.2,3.7,5.2,6]) for(const S of[2.45,3.95]) rod(G,[s*X,-.02-.03*X/6,S-zo],[s*X,1.86-.03*X/6,S-zo],.022,wood);
  for(const s of[-1,1]) [[.7,2.2],[2.2,3.7],[3.7,5.2]].forEach(([a,b])=>{rod(G,[s*a,0,2.45-zo],[s*b,1.86,2.45-zo],.006,wire);rod(G,[s*b,0,2.45-zo],[s*a,1.86,2.45-zo],.006,wire);});
  const E=h=>[[0,.1,.75,h,.05],[1.7,.12,.7,h,.05]]; wings(G,E(.35),cloth,L); wings(G,E(1.0),cloth,L);
  for(const s of[-1,1]){ rod(G,[s*.65,-.35,.2-zo],[s*.65,-.35,4.3-zo],.035,wood); rod(G,[s*.65,-.35,.5-zo],[s*.65,1.0,.4-zo],.02,wood); rod(G,[s*.65,-.35,2.5-zo],[s*.65,0,2.5-zo],.02,wood); rod(G,[s*.65,-.3,.6-zo],[s*.65,1.8,2.5-zo],.02,wood); rod(G,[s*.3,.1,4.2-zo],[s*.25,.5,6-zo],.018,wood); rod(G,[s*.3,1.8,4.2-zo],[s*.25,1.4,6-zo],.018,wood);
   const f=surf([[0,5.75,.62,0,.03],[1.95,5.75,.62,0,.03]],cloth,L,0,s*.25); f.position.y=-.02; G.add(f); prop(G,s*1.55,.95,4.55-zo,1.29,2,{solid:1,color:0xc7a06a,rpm:11}); rod(G,[s*1.55,.95,3-zo],[s*1.55,.95,4.55-zo],.03,wire);}
  const en=new T.Mesh(new T.BoxGeometry(.5,.36,.75),std({color:0x3b3b3d,metalness:.7})); en.position.set(.55,.28,2.95-zo); G.add(en);
  const body=std({color:0x2b2a30,roughness:.9}); const c=new T.Mesh(new T.CylinderGeometry(.17,.13,1.5,12),body); c.rotation.x=PI/2; c.position.set(-.35,.26,3.05-zo); G.add(c); const hd=new T.Mesh(new T.SphereGeometry(.13,14,10),std({color:0xc99a7c})); hd.position.set(-.35,.38,2.18-zo); G.add(hd); const cap=new T.Mesh(new T.CylinderGeometry(.15,.15,.07,14),body); cap.position.set(-.35,.49,2.2-zo); G.add(cap);
  G.userData.tips=[[6.1,.8,1.2],[-6.1,.8,1.2]]; return G; },
 cub(p){ const G=mk(),L=p.L, y='#f7b500', sk=std({map:skin(1024,512,(x,w,h,b)=>{x.fillStyle=y;x.fillRect(0,0,w,h);b(.33,.022,'#16161a',.02,.9);b(.42,.12,'#1b2530',.2,.52);panels(x,w,h,14,1,'rgba(120,70,0,.25)',.02);}),roughness:.5}), wg=std({map:skin(512,1024,(x,w,h)=>{x.fillStyle=y;x.fillRect(0,0,w,h);for(let i=0;i<18;i++){x.fillStyle='rgba(120,70,0,.22)';x.fillRect(0,i/18*h,w,3);}}),roughness:.55}), dk=std({color:0x1a1a1c,roughness:.6}), zo=L*.45;
  G.add(loft([[.1,0,.12,.14,.14],[.25,0,.32,.3,.32,3],[1.1,0,.38,.42,.42,4],[1.5,.05,.4,.85,.5,4],[3.2,.05,.4,.85,.5,4],[4,0,.32,.5,.42,4],[5.6,.05,.14,.26,.22,3],[6.6,.12,.03,.14,.12]],sk,L));
  wings(G,[[0,1.45,1.6,.93,.13],[4.6,1.45,1.6,1.0,.13],[5.1,1.55,1.4,1.02,.11],[5.35,1.85,.85,1.03,.08]],wg,L);
  wings(G,[[0,5.5,1.0,.15,.05],[1.1,5.6,.95,.15,.05],[1.45,5.85,.55,.15,.05]],wg,L); G.add(surf([[.1,5.5,1.3,0,.05],[.8,5.7,1.1,0,.05],[1.2,6.05,.6,0,.05]],wg,L,0));
  for(const s of[-1,1]){ rod(G,[s*.4,-.4,1.9-zo],[s*2.7,.92,1.75-zo],.035,wg,2); rod(G,[s*.4,-.4,1.9-zo],[s*2.7,.94,2.6-zo],.03,wg,2); for(const q of[.45,.75]){const e=new T.Mesh(new T.CylinderGeometry(.11,.11,.3,12),dk);e.rotation.z=PI/2;e.position.set(s*.4,.02,q-zo);G.add(e);} rod(G,[s*.35,-.45,1.5-zo],[s*.9,-1.02,1.4-zo],.03,wg); rod(G,[s*.35,-.45,2.2-zo],[s*.9,-1.02,1.4-zo],.03,wg); wheel(G,s*.95,-1.02,1.4-zo,.26);}
  prop(G,0,0,.08-zo,.91,2,{spin:.08,color:0x6b4424}); G.userData.tips=[[5.35,1,.1],[-5.35,1,.1]]; return G; },
 cessna(p){ const G=mk(),L=p.L,zo=L*.45, sk=std({map:skin(2048,512,(x,w,h,b)=>{x.fillStyle='#f4f4f1';x.fillRect(0,0,w,h);b(.3,.05,'#a51d2d',0,.96);b(.345,.014,'#23407a',0,.96);b(.41,.1,'#1a2530',.25,.33);b(.41,.1,'#1a2530',.345,.44);b(.41,.09,'#1a2530',.455,.53);panels(x,w,h,16,6,'rgba(40,40,60,.22)',.03);}),roughness:.28}), wg=std({map:plain('#f4f4f1',5,12,.03),roughness:.3});
  G.add(loft([[.25,-.05,.2,.2,.2],[.4,-.05,.42,.32,.36,3],[1.5,-.05,.52,.42,.5,3.5],[2,0,.55,.72,.55,3.5],[2.5,0,.56,.95,.56,3.5],[4,0,.55,.93,.52,3.5],[5,.05,.4,.55,.35,3],[7,.15,.17,.26,.18],[8.1,.25,.04,.1,.08]],sk,L));
  G.add(glass([[1.55,.38,.35,.02,.02,3],[1.95,.38,.48,.3,.1,3.5],[2.4,.4,.52,.5,.1,3.5],[2.6,.4,.52,.52,.1,3.5]],L));
  wings(G,[[0,2.35,1.63,.95,.12],[2.6,2.35,1.63,1.02,.12],[5.3,2.5,1.14,1.1,.11],[5.5,2.65,.8,1.11,.08]],wg,L); wings(G,[[0,7,1.15,.22,.08],[1.72,7.2,.75,.22,.07]],wg,L); G.add(surf([[.15,5.9,2,0,.06],[.55,6.75,1.4,0,.08],[1.75,7.45,.8,0,.08]],wg,L,0));
  for(const s of[-1,1]){ rod(G,[s*.5,-.45,2.75-zo],[s*2.65,.98,2.75-zo],.04,wg,2.2); rod(G,[s*.45,-.45,3.4-zo],[s*1.25,-1.2,3.5-zo],.05,wg); wheel(G,s*1.27,-1.2,3.5-zo,.23);} rod(G,[0,-.4,.95-zo],[0,-1.15,.85-zo],.045,wg); wheel(G,0,-1.18,.85-zo,.19);
  prop(G,0,-.05,.2-zo,.96,2,{spin:.17,spinMat:sk}); G.userData.tips=[[5.5,1.1,0],[-5.5,1.1,0]]; return G; },
 dc3(p){ const G=mk(),L=p.L,zo=L*.45, al={metalness:.85,roughness:.28}, sk=std({map:skin(2048,512,(x,w,h,b)=>{x.fillStyle='#d5d9de';x.fillRect(0,0,w,h);b(.5,.2,'#f3f1ea',.05,.95);b(.385,.014,'#1f5c4d',.03,.95);for(let i=0;i<8;i++){b(.345,.05,'#16202a',.27+i*.052,.296+i*.052);}panels(x,w,h,26,10,'rgba(40,45,60,.3)',.07);}),...lights(2048,256,b=>{for(let i=0;i<8;i++)b(.345,.05,warm(),.27+i*.052,.296+i*.052);}),...al,metalness:.6}), wg=std({map:plain('#cfd4da',8,18,.09),...al}), dk=std({color:0x222226,metalness:.5});
  G.add(loft([[0,-.1,.05,.05,.05],[.5,-.1,.65,.55,.6],[1.6,0,1.05,.9,1.05],[2.3,.05,1.18,1.25,1.15],[4,.05,1.25,1.3,1.25],[11.5,.05,1.25,1.3,1.25],[15,.25,.85,1,.95],[18.5,.55,.25,.45,.4],[19.5,.65,.04,.08,.1]],sk,L));
  G.add(glass([[1.15,.65,.45,.05,.1],[1.7,.75,.85,.42,.2],[2.4,.85,1.02,.47,.2]],L));
  wings(G,[[0,4.7,4.5,-.85,.15],[4.3,4.9,4.3,-.85,.15],[13.2,7.35,1.75,.05,.1],[14.2,7.95,1.05,.13,.08],[14.48,8.4,.45,.16,.05]],wg,L); wings(G,[[.2,16.2,2.4,.7,.09],[3.3,17,1.5,.75,.08],[4.05,17.6,.7,.76,.06]],wg,L); G.add(surf([[1,14.4,4.2,0,.05],[1.7,16.1,3.2,0,.08],[3.4,17.1,2.3,0,.08],[4.1,17.8,1.2,0,.06]],wg,L,0));
  for(const s of[-1,1]){ G.add(loft([[2.75,-.55,.62,.62,.62],[2.9,-.55,.72,.72,.72],[3.9,-.55,.74,.74,.74],[4.4,-.6,.66,.66,.72],[7,-.8,.45,.35,.6],[8.8,-.75,.05,.05,.1]],wg,L,s*2.85)); const d=new T.Mesh(new T.CircleGeometry(.62,24),dk); d.rotation.y=PI; d.position.set(s*2.85,-.55,2.78-zo); G.add(d); for(let i=0;i<9;i++){const a=i/9*2*PI;rod(G,[s*2.85,-.55,2.74-zo],[s*2.85+Math.cos(a)*.55,-.55+Math.sin(a)*.55,2.74-zo],.07,dk);} prop(G,s*2.85,-.55,2.45-zo,1.76,3,{spin:.14}); G.userData.tips.push([s*14.4,.16,0]); }
  return G; },
 spit(p){ const G=mk(),L=p.L,zo=L*.45, camo=(x,w,h,a,b,n)=>{x.fillStyle=a;x.fillRect(0,0,w,h);x.fillStyle=b;for(let i=0;i<n;i++){const X=R()*w,Y=R()*h;x.beginPath();x.moveTo(X,Y);for(let k=0;k<4;k++)x.bezierCurveTo(X+(R()-.5)*w*.45,Y+(R()-.5)*h*.4,X+(R()-.5)*w*.4,Y+(R()-.5)*h*.4,X+(R()-.5)*w*.3,Y+(R()-.5)*h*.3);x.fill();}};
  const sk=std({map:skin(2048,512,(x,w,h,b)=>{camo(x,w,h,'#5b6266','#46503a',26);b(.1,.22,'#98a3a8');b(.3,.36,'#d9d2a0',.76,.785);for(const q of[.29,.71])roundel(x,.68*w,q*h,.026*w,.075*h);panels(x,w,h,20,8,'rgba(10,12,16,.35)',.07);x.fillStyle='rgba(30,20,15,.5)';for(const q of[.36,.64])x.fillRect(.17*w,q*h-4,.13*w,8);}),roughness:.6}), wg=std({map:skin(1024,1024,(x,w,h)=>{camo(x,w,h,'#5b6266','#46503a',18);roundel(x,.5*w,.27*h,.22*w,.085*h);panels(x,w,h,7,14,'rgba(10,12,16,.32)',.06);}),roughness:.6}), under=std({color:0x98a3a8,roughness:.6});
  G.add(loft([[.45,0,.3,.3,.3],[.8,0,.37,.38,.42],[2.6,0,.42,.5,.55],[4,.02,.44,.6,.55],[5.6,.05,.4,.6,.5],[7.2,.12,.24,.36,.34],[9,.2,.07,.16,.14],[9.35,.22,.02,.05,.05]],sk,L));
  G.add(glass([[3.85,.55,.1,.03,.05],[4.25,.52,.26,.32,.1],[4.9,.5,.29,.42,.1],[5.5,.52,.26,.32,.1],[6.1,.52,.08,.08,.05]],L));
  const st=[]; for(let i=0;i<=14;i++){const y=5.58*Math.sin(i/14*PI/2), c=2.55*Math.sqrt(Math.max(0,1-(y/5.615)**2)); st.push([y,3.42-.33*c,c,-.42+y*.1,.13-.06*y/5.6]);} wings(G,st,wg,L);
  const tp=[];for(let i=0;i<=8;i++){const y=1.6*Math.sin(i/8*PI/2),c=1.35*Math.sqrt(Math.max(0,1-(y/1.62)**2))+.05;tp.push([y,8.05-.5*c+.3,c,.2,.08]);} wings(G,tp,wg,L); G.add(surf([[.2,7.7,1.6,0,.07],[.9,8.15,1.25,0,.08],[1.35,8.5,.85,0,.07],[1.55,8.75,.45,0,.05]],sk,L,0));
  for(const s of[-1,1]){ const r=new T.Mesh(new T.BoxGeometry(.62,.2,1),under); r.position.set(s*1.75,-.48,4-zo); G.add(r); rod(G,[s*2.05,-.2,3.2-zo],[s*2.05,-.2,1.75-zo],.035,std({color:0x222222})); for(let i=0;i<6;i++) rod(G,[s*.38,.14,1.15+i*.23-zo],[s*.5,.16,1.25+i*.23-zo],.04,std({color:0x4a3a30,metalness:.6})); G.userData.tips.push([s*5.6,.14,0]); }
  prop(G,0,0,.3-zo,1.63,4,{spin:.3,spinMat:std({color:0xd9d2a0,roughness:.5})}); return G; },
 conc(p){ const G=mk(),L=p.L,zo=L*.45, sk=std({map:skin(4096,512,(x,w,h,b)=>{x.fillStyle='#fbfbf9';x.fillRect(0,0,w,h);for(let i=0;i<78;i++)if(i%26>1)b(.33,.022,'#222a36',.17+i*.0078,.1728+i*.0078);b(.27,.03,'#1c2a5e',.1,.86);b(.235,.012,'#d3242f',.1,.86);x.strokeStyle='rgba(40,40,60,.45)';x.lineWidth=2;[.155,.42,.69].forEach(q=>{for(const v of[.33,.67])x.strokeRect(q*w,(v-.07)*h,.012*w,.13*h);});panels(x,w,h,34,8,'rgba(60,60,80,.15)',.02);}),...lights(4096,256,b=>{for(let i=0;i<78;i++)if(i%26>1)b(.33,.03,warm(),.17+i*.0078,.1728+i*.0078);}),roughness:.2}), wg=std({map:plain('#f3f3f0',12,16,.03),roughness:.25}), fin=std({map:skin(1024,512,(x,w,h)=>{x.fillStyle='#fbfbf9';x.fillRect(0,0,w,h);[['#1c2a5e',.0],['#d3242f',.12],['#ff9b3d',.2]].forEach(([c,o])=>{x.fillStyle=c;x.beginPath();x.moveTo(w*(.45+o),h);x.lineTo(w,h*(.25+o));x.lineTo(w,h*(.4+o));x.lineTo(w*(.62+o),h);x.fill();});}),roughness:.25}), dk=std({color:0x54575e,metalness:.7,roughness:.4});
  G.add(loft([[0,-.55,.03,.03,.03],[2.5,-.45,.4,.4,.42],[6,-.2,.95,1,1],[8.5,0,1.25,1.45,1.35],[12,0,1.44,1.65,1.65],[44,0,1.44,1.65,1.65],[53,.35,1,1.2,1.3],[60,.9,.3,.38,.45],[61.6,1,.03,.05,.05]],sk,L,0,0,44));
  G.add(glass([[5.6,.62,.35,.03,.1],[6.8,.72,.8,.32,.2],[8.1,.95,1,.42,.2]],L));
  wings(G,[[1.1,15.5,38,-.95,.028],[1.7,19,34.3,-.95,.028],[2.6,24,29.2,-.95,.028],[3.8,28.4,24.6,-.95,.028],[5.5,32.8,20,-.98,.028],[7.5,37,15.5,-1.05,.028],[9.5,41,11.2,-1.15,.028],[11.3,44.8,7,-1.3,.028],[12.3,47.4,4.1,-1.42,.028],[12.78,49.6,1.7,-1.48,.028]],wg,L);
  G.add(surf([[1.1,40.5,14,0,.03],[1.9,44.5,11.2,0,.04],[4.5,47.6,8.3,0,.04],[8.2,53,3.6,0,.04]],fin,L,0));
  for(const s of[-1,1]) for(const X of[4.65,6.45]){ G.add(loft([[39,-2.1,.86,.82,.86,8],[46,-2.05,.86,.85,.85,8],[52,-1.85,.82,.78,.78,5],[54,-1.75,.66,.66,.66,2.4]],wg,L,s*X)); const f=new T.Mesh(new T.PlaneGeometry(1.6,1.5),std({color:0x101216}));f.rotation.y=PI;f.position.set(s*X,-2.12,39.02-zo);G.add(f); burner(G,s*X,-1.75,54-zo,.6,7);}
  G.userData.tips=[[12.7,-1.45,22],[-12.7,-1.45,22]]; return G; },
 f16(p){ const G=mk(),L=p.L,zo=L*.45, sk=std({map:skin(2048,512,(x,w,h,b)=>{x.fillStyle='#7f8a94';x.fillRect(0,0,w,h);b(.5,.42,'#616c77',.2,.8);b(.4,.3,'#6f7a85',0,.12);panels(x,w,h,26,9,'rgba(20,24,30,.35)',.07);}),roughness:.5,metalness:.15}), wg=std({map:plain('#6d7883',8,10,.08),roughness:.5}), dk=std({color:0x2c2d31,metalness:.8,roughness:.4});
  G.add(loft([[0,0,.02,.02,.02],[.9,0,.2,.2,.2],[2.2,.02,.42,.42,.42],[3.6,.05,.52,.55,.55],[5.6,.05,.62,.62,.6],[8.5,.05,.78,.55,.62,2.4],[11,.05,.75,.5,.6,2.4],[13.3,.05,.56,.52,.55],[14.1,.05,.5,.5,.5]],sk,L));
  G.add(loft([[4.6,-.72,.48,.3,.36,3],[5.4,-.74,.52,.34,.38,3],[8,-.7,.56,.4,.36,3],[11,-.5,.5,.3,.3,2.5],[13,-.3,.3,.2,.2]],sk,L)); const inl=new T.Mesh(new T.CircleGeometry(.4,24),std({color:0x0c0d10}));inl.scale.y=.68;inl.rotation.y=PI;inl.position.set(0,-.75,4.58-zo);G.add(inl);
  const gl=glass([[2.7,.4,.1,.03,.05],[3.4,.42,.36,.45,.1],[4.2,.45,.42,.65,.1],[5.1,.48,.36,.5,.1],[6,.5,.1,.12,.05]],L); gl.material=gl.material.clone(); gl.material.color.set(0x5a4a22); G.add(gl);
  wings(G,[[.4,4.4,8.4,.05,.03],[.8,5.6,7.1,.05,.035],[1.2,7.1,5.1,.05,.04],[4.75,10.4,1.25,.05,.04]],wg,L); wings(G,[[.7,11.7,2.7,-.02,.04],[2.8,13.5,1.2,-.12,.04]],wg,L); G.add(surf([[.4,9.4,4.6,0,.05],[1,10.6,3.3,0,.05],[3.4,12.9,1.5,0,.05]],wg,L,0));
  for(const s of[-1,1]){ G.add(surf([[-1.35,11.2,1.3,0,.04],[-.5,11,1.8,0,.04]],wg,L,0,s*.4)); rod(G,[s*4.85,.05,10-zo],[s*4.85,.05,12-zo],.06,sk); G.userData.tips.push([s*4.9,.05,4.5]); }
  const nz=new T.Mesh(new T.CylinderGeometry(.42,.52,1,24,1,true),dk); nz.rotation.x=PI/2; nz.position.set(0,.05,14.5-zo); G.add(nz); burner(G,0,.05,14.9-zo,.42,4.5); return G; },
 sr71(p){ const G=mk(),L=p.L,zo=L*.45, sk=std({map:plain('#24252c',30,8,.12,'rgba(120,125,150,.16)'),roughness:.42,metalness:.35}), wg=std({map:plain('#22232a',12,12,.13,'rgba(120,125,150,.18)'),roughness:.42,metalness:.35}), dk=std({color:0x3a3a42,metalness:.8,roughness:.35});
  G.add(loft([[0,0,.03,.02,.02],[2,0,.75,.28,.26,1.5],[5,.02,1.35,.55,.42,1.45],[8,.05,1.55,.78,.55,1.45],[14,.05,1.6,.8,.6,1.45],[20,.05,1.35,.78,.65,1.6],[27,.05,.85,.6,.6,2],[32.5,.1,.04,.05,.05]],sk,L,0,0,44));
  G.add(glass([[5,.42,.2,.03,.05],[5.9,.52,.42,.32,.1],[6.8,.62,.4,.28,.1],[8.4,.68,.38,.24,.1],[9.6,.7,.1,.05,.05]],L));
  wings(G,[[1.2,16.5,13.2,0,.035],[3.4,19.8,9.7,0,.035],[5.9,22.9,6.3,-.03,.035],[7.8,25.6,3.1,-.1,.03],[8.45,27.4,1.1,-.14,.03]],wg,L);
  for(const s of[-1,1]){ const X=s*4.75; G.add(loft([[14.6,0,.76,.76,.76],[15,0,.84,.84,.84],[19,0,.9,.9,.9],[25,0,.88,.88,.88],[28.6,0,.7,.7,.7]],sk,L,X)); const sp=new T.Mesh(new T.ConeGeometry(.6,2.6,28),dk); sp.rotation.x=-PI/2; sp.position.set(X,0,14.4-zo); G.add(sp); const f=new T.Mesh(new T.RingGeometry(.5,.76,28),std({color:0x09090b}));f.rotation.y=PI;f.position.set(X,0,14.9-zo);G.add(f); G.add(surf([[.5,23.2,4.6,0,.04],[1.2,24,4,0,.04],[3.3,26.1,2.1,0,.04]],wg,L,0,X,-s*.27)); burner(G,X,0,28.6-zo,.66,9); G.userData.tips.push([s*8.4,-.12,14]); }
  return G; },
 x15(p){ const G=mk(),L=p.L,zo=L*.45, sk=std({map:skin(2048,512,(x,w,h,b)=>{x.fillStyle='#1c1c21';x.fillRect(0,0,w,h);x.fillStyle='rgba(220,225,235,.55)';x.fillRect(.36*w,0,.012*w,h);x.fillRect(.62*w,0,.02*w,h);panels(x,w,h,24,8,'rgba(170,160,150,.2)',.1);}),roughness:.45,metalness:.55}), wg=std({map:plain('#1f1f25',6,8,.12,'rgba(170,160,150,.2)'),roughness:.45,metalness:.5}), yel=std({map:skin(512,512,(x,w,h)=>{x.fillStyle='#1f1f25';x.fillRect(0,0,w,h);x.fillStyle='#f0b429';x.fillRect(0,h*.3,w,h*.16);}),roughness:.45,metalness:.3}), dk=std({color:0x3c3a3a,metalness:.8,roughness:.4});
  G.add(loft([[0,0,.16,.16,.16],[.5,0,.32,.32,.32],[2,0,.55,.55,.55],[3.6,0,.68,.72,.68],[6,0,.71,.71,.71],[14.3,0,.71,.71,.71],[14.9,0,.55,.55,.55]],sk,L));
  G.add(glass([[2.2,.42,.12,.03,.05],[2.8,.45,.32,.28,.1],[3.6,.52,.36,.28,.1],[4.8,.6,.1,.1,.05]],L));
  for(const s of[-1,1]) G.add(loft([[4.5,0,.03,.05,.05],[5.8,0,.36,.3,.3,3],[14,0,.4,.34,.34,3],[14.8,0,.3,.25,.25,3]],sk,L,s*.72));
  wings(G,[[.9,7.9,3.3,0,.05],[3.35,9.9,.75,0,.05]],wg,L); wings(G,[[.9,11.7,2.4,-.05,.05],[2.75,13.5,.9,-.55,.05]],wg,L);
  const wedge=(y0,y1)=>{const g=new T.BufferGeometry(),h=.24,P=[],a=11.4-zo,b=14.8-zo,c=12.6-zo; const v=[[0,y0,a],[h,y0,b],[-h,y0,b],[0,y1,c],[h,y1,b],[-h,y1,b]]; [[0,1,4],[0,4,3],[0,3,5],[0,5,2],[1,2,5],[1,5,4],[3,4,5]].forEach(f=>f.forEach(i=>P.push(...v[i]))); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(P.length?Array.from({length:P.length/3},(_,i)=>[(P[i*3+2]-a)/(b-a),Math.abs((P[i*3+1]-y0)/(y1-y0))]).flat():[],2)); g.computeVertexNormals(); const m=new T.Mesh(g,yel); m.castShadow=true; G.add(m);}; wedge(.6,2.35); wedge(-.6,-1.9);
  const nz=new T.Mesh(new T.CylinderGeometry(.5,.36,.8,24,1,true),dk); nz.rotation.x=PI/2; nz.position.set(0,0,15.1-zo); G.add(nz); burner(G,0,0,15.4-zo,.46,11,'#ffc27a'); G.userData.tips=[[3.35,0,4],[-3.35,0,4]]; return G; }
 };
 const kit={T,mk,std,loft,surf,wings,rod,wheel,prop,glass,skin,panels,lights,warm,plain,R,reseed:n=>{seed=n;}};
 return {kit,has:id=>!!B[id],build:p=>B[p.id](p)};
})();
