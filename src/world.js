// Landscape, lakes, sky, clouds and foliage. Everything scrolls past the camera and repeats every 8192 m both ways, so it has no edge.
import * as THREE from 'three';

export const World = (() => {
 const T=THREE, P=8192, K=Math.PI*2/P;
 const SUN=new T.Vector3(), SUNS=[new T.Vector3(-.36,.235,-.9).normalize(),new T.Vector3(-.33,.225,-.92).normalize(),new T.Vector3(-.46,.56,-.69).normalize()]; SUN.copy(SUNS[1]);
 // Same height function in JS and GLSL
 const wrap=v=>((v+P/2)%P+P)%P-P/2, sm=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v);};
 // Lakes: centre x, centre z, radius, water level
 const LAKES=[[-2100,7168,820,28],[2200,3200,820,28],[3200,1024,820,112]];
 const lake=(x,z,L)=>Math.hypot(wrap(x-L[0]),wrap(z-L[1]))+70*Math.sin(K*11*x+1)+60*Math.sin(K*14*z)+26*Math.sin(K*37*x+K*29*z);
 // Levelled ground: centre x, centre z, half width, half length, height. The airfield, then the hotel terrace
 const PADS=[[330,900,104,430,5],[1454,2734,44,44,67]];
 const padD=(x,z,A)=>Math.max(Math.abs(wrap(x-A[0]))-A[2],Math.abs(wrap(z-A[1]))-A[3]);
 function height(x,z){ const s=Math.sin, a=Math.abs(wrap(x)+60*s(K*3*z)), X=K*x; let m=sm(420,3000,a);
  let h=3.2*s(K*9*z+X*8)+2.4*s(K*17*z-X*12)+1.3*s(K*31*z+X*26)+m*(230+110*s(K*5*z+X)+70*s(K*11*z-X*3)+45*s(K*23*z+X*5)+22*s(K*41*z+X*14)+90*(1-Math.abs(s(K*7*z+X*2))));
  for(const L of LAKES){const q=1-sm(L[2]*.55,L[2],lake(x,z,L));h+=(L[3]-22-h)*q;} for(const A of PADS)h+=(A[4]-h)*(1-sm(0,70,padD(x,z,A))); return h; }
 const COMMON=`
 precision highp float; precision highp sampler2D;
 #define K ${K.toFixed(10)}
 uniform vec2 uO; uniform vec3 uSun; uniform float uT; uniform sampler2D uNoise; uniform sampler2D uSh; uniform mat4 uSM; uniform float uN; uniform float uAlt; uniform vec4 uFl; // uN: 0 sunset, 1 night. uFl: lightning
 uniform float uD,uCl; // uD: daylight. uCl: how solid the cloud deck is
 float wx(float x){return mod(x+4096.,8192.)-4096.;}
 float lakeD(vec2 p,vec2 c){vec2 d=mod(p-c+4096.,8192.)-4096.;return length(d)+70.*sin(K*11.*p.x+1.)+60.*sin(K*14.*p.y)+26.*sin(K*37.*p.x+K*29.*p.y);}
 float lakeQ(vec2 p){float q=0.;${LAKES.map(L=>`q=max(q,1.-smoothstep(${(L[2]*.55).toFixed(1)},${L[2].toFixed(1)},lakeD(p,vec2(${L[0].toFixed(1)},${L[1].toFixed(1)}))));`).join('')}return q;}
 float lakeY(vec2 p){float y=-99.;${LAKES.map(L=>`if(lakeD(p,vec2(${L[0].toFixed(1)},${L[1].toFixed(1)}))<${L[2].toFixed(1)})y=${L[3].toFixed(1)};`).join('')}return y;}
 float padD(vec2 p,vec4 a){vec2 d=abs(mod(p-a.xy+4096.,8192.)-4096.)-a.zw;return max(d.x,d.y);}
 float padQ(vec2 p){return min(${PADS.map(A=>`padD(p,vec4(${A.slice(0,4).map(v=>v.toFixed(1)).join(',')}))`).join(',')});}
 float H(vec2 p){float x=p.x,z=p.y,X=K*x;float a=abs(wx(x)+60.*sin(K*3.*z));float m=smoothstep(420.,3000.,a);
  float h=3.2*sin(K*9.*z+X*8.)+2.4*sin(K*17.*z-X*12.)+1.3*sin(K*31.*z+X*26.)+m*(230.+110.*sin(K*5.*z+X)+70.*sin(K*11.*z-X*3.)+45.*sin(K*23.*z+X*5.)+22.*sin(K*41.*z+X*14.)+90.*(1.-abs(sin(K*7.*z+X*2.))));
  ${LAKES.map(L=>`h=mix(h,${(L[3]-22).toFixed(1)},1.-smoothstep(${(L[2]*.55).toFixed(1)},${L[2].toFixed(1)},lakeD(p,vec2(${L[0].toFixed(1)},${L[1].toFixed(1)}))));`).join('')}
  ${PADS.map(A=>`h=mix(h,${A[4].toFixed(1)},1.-smoothstep(0.,70.,padD(p,vec4(${A.slice(0,4).map(v=>v.toFixed(1)).join(',')}))));`).join('')}return h;}
 float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec2 wp(vec2 p){return p+vec2(7.*sin(p.y*K*24.)+3.*sin(p.y*K*67.),6.*sin(p.x*.021));}
 // field type, distance to its edge, random
 vec3 field(vec2 p){p.x=wx(p.x);vec2 c=vec2(160.,256.),q=wp(p),id=floor(q/c),f=q-id*c;id.y=mod(id.y,32.);float r=h21(id+7.);
  float e=min(min(f.x,c.x-f.x),min(f.y,c.y-f.y));
  float t=r<.34?0.:r<.56?1.:r<.76?2.:r<.93?3.:4.; if(abs(p.x)>620.)t=4.; return vec3(t,e,h21(id+31.));}
 vec3 skyBase(vec3 d){float h=max(d.y,0.);float mu=max(dot(d,uSun),0.);
  vec3 hor=mix(vec3(.27,.23,.37),vec3(1.05,.42,.15),pow(mu*.5+.5*max(dot(normalize(d.xz+1e-4),normalize(uSun.xz)),0.),2.2));
  vec3 zen=vec3(.035,.085,.27); vec3 c=mix(hor,zen,1.-exp(-h*3.6)); c+=vec3(1.3,.62,.22)*pow(mu,9.)*.42+vec3(1.6,1.,.5)*pow(mu,90.)*.9;
  if(uD>.5){c=mix(vec3(.50,.66,.88),vec3(.055,.17,.52),1.-exp(-h*3.1));c+=vec3(1.,.86,.62)*(pow(mu,10.)*.20+pow(mu,90.)*.55);}
  if(uN>.5){float az=max(dot(normalize(d.xz+1e-4),normalize(vec2(.42,-.9))),0.);vec3 g=mix(vec3(.020,.034,.070),vec3(.62,.17,.085),pow(az,5.)*exp(-h*15.));g=mix(g,vec3(.10,.09,.19),pow(az,2.5)*exp(-abs(h-.10)*13.)*.6);
   c=mix(g,vec3(.0035,.007,.021),1.-exp(-h*3.4));c+=vec3(.20,.27,.46)*pow(mu,26.)*.30+vec3(.4,.5,.75)*pow(mu,260.)*.35;}
  return c;}
 vec3 fogged(vec3 c,vec3 v){float d=length(v);vec3 n=v/d;float f=1.-exp(-pow(d/7200.,1.5));n.y=max(n.y,.0)*.4;return mix(c,skyBase(normalize(n)),clamp(f,0.,1.));}
 float planeSh(vec3 p){vec4 q=uSM*vec4(p,1.);if(q.x<.01||q.y<.01||q.x>.99||q.y>.99)return 1.;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)*.0011;s+=texture2D(uSh,q.xy+o).r;}return mix(1.,s*.25,.72);}
 float cloudSh(vec2 w){return mix(.5,1.,smoothstep(.36,.6,texture2D(uNoise,w/2048.+vec2(uT*.0012,0.)).g));}
 `;
 const SUNC='mix(mix(vec3(2.75,1.75,.98),vec3(2.55,2.32,1.95),uD),vec3(.34,.46,.78),uN)', SKYC='mix(mix(vec3(.50,.52,.70),vec3(.44,.58,.86),uD),vec3(.060,.085,.16),uN)';
 let U, renderer, scene, scatter=[], cloudMesh, cloudSort, water=[], flies, terrain, tilesLeft=32, skyRT, bake;

 function noiseTex(){ const n=256, d=new Uint8Array(n*n*4), R=[]; let s=11; const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const oct=(f,seed)=>{ const g=new Float32Array(f*f).map(r); return (x,y)=>{const X=x/n*f,Y=y/n*f,i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),G=(p,q)=>g[(p%f)+(q%f)*f];return (G(i,j)*(1-u)+G(i+1,j)*u)*(1-v)+(G(i,j+1)*(1-u)+G(i+1,j+1)*u)*v;};};
  for(let c=0;c<4;c++) R.push((c<2?[4,8,16,32,64]:[32,64,128,256]).map((f,i)=>[oct(f),Math.pow(.55,i)]));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let c=0;c<4;c++){let v=0,w=0;for(const[f,a]of R[c]){v+=f(x,y)*a;w+=a;}d[(y*n+x)*4+c]=255*Math.max(0,Math.min(1,(v/w-.5)*1.7+.5));}
  const t=new T.DataTexture(d,n,n,T.RGBAFormat); t.wrapS=t.wrapT=T.RepeatWrapping; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.anisotropy=4; t.needsUpdate=true; return t; }

 // Hand-drawn plant atlas, 4 x 4 cells
 function atlas(C){ const N=4,c=document.createElement('canvas');c.width=c.height=C*N;const x=c.getContext('2d',{willReadFrequently:true});let s=5;const r=(a=1,b)=>{s=(s*16807)%2147483647;const v=s/2147483647;return b===undefined?v*a:a+v*(b-a);};
  const hsl=(h,S,l,a=1)=>`hsla(${h},${S}%,${l}%,${a})`;
  const cell=(i,f)=>{x.save();x.beginPath();x.rect(i%N*C,Math.floor(i/N)*C,C,C);x.clip();x.translate(i%N*C,Math.floor(i/N)*C);x.scale(C/512,C/512);x.lineCap='round';f();x.restore();};
  const stem=(x0,x1,y1,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(x0,512);x.quadraticCurveTo(x0+(x1-x0)*.2,(512+y1)/2,x1,y1);x.stroke();};
  const leaf=(X,Y,a,l,w,col)=>{x.save();x.translate(X,Y);x.rotate(a);x.fillStyle=col;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.45,-w,l,0);x.quadraticCurveTo(l*.45,w,0,0);x.fill();x.restore();};
  const blades=(n,top,h,S,l)=>{for(let i=0;i<n;i++){const X=r(30,482),t=r(top,460);stem(X,X+r(-60,60),t,r(2.5,6),hsl(h+r(-12,12),S,r(l-14,l+10)));}};
  const petals=(X,Y,R0,n,w,cols,jit=.1)=>{for(let i=0;i<n;i++){const a=i/n*6.283+r(-jit,jit);leaf(X,Y,a,R0*r(.88,1.05),w,cols[i%cols.length]);}};
  cell(0,()=>{for(let i=0;i<60;i++){const X=r(150,362);stem(X,X+(X-256)*r(.4,1),r(250,420),5,hsl(95+r(20),22,r(26,42)));}for(let i=0;i<74;i++){const X=r(140,372),x1=X+(X-256)*r(.45,1.15),y=r(30,240);stem(X,x1,y+70,2.6,hsl(100,20,38));for(let k=0;k<17;k++){const yy=y+k*6.5;const h=r(258,276);x.fillStyle=hsl(h,r(38,60),r(38,68));x.beginPath();x.ellipse(x1+r(-9,9)*(1-.45*Math.abs(k-9)/9),yy,r(4,7),r(4,8),r(3),0,7);x.fill();}}});
  cell(1,()=>{for(const X0 of[256]){stem(X0,X0+6,8,15,hsl(88,38,34));stem(X0-3,X0+2,8,5,hsl(84,45,50));for(let i=0;i<13;i++){const y=470-i*34,d=i%2?1:-1,l=r(120,200)*(1-i*.028),a=d>0?r(-.5,.15):Math.PI-r(-.5,.15);x.save();x.translate(X0+3,y);x.rotate(a);const g=x.createLinearGradient(0,-60,0,60);g.addColorStop(0,hsl(84,44,46));g.addColorStop(1,hsl(96,42,24));x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.bezierCurveTo(l*.35,-8,l*.35,-l*.42,l,0);x.bezierCurveTo(l*.45,l*.4,l*.35,8,0,0);x.fill();x.strokeStyle=hsl(76,40,58,.8);x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.lineTo(l*.92,0);x.stroke();for(let k=2;k<7;k++){x.lineWidth=1.4;x.beginPath();x.moveTo(l*k/8,0);x.lineTo(l*(k+1)/8,-l*.13);x.moveTo(l*k/8,0);x.lineTo(l*(k+1)/8,l*.13);x.stroke();}x.restore();}}});
  cell(2,()=>{for(let i=0;i<130;i++){const X=r(12,500),x1=X+r(-34,34),y=r(20,190);stem(X,x1,y+50,2.4,hsl(42+r(-5,6),r(45,60),r(44,62)));for(let k=0;k<10;k++){leaf(x1,y+k*8,-1.57+(k%2?.45:-.45),20,4.5,hsl(40+r(-4,5),62,r(48,70)));}for(let k=0;k<4;k++){x.strokeStyle=hsl(45,60,70,.7);x.lineWidth=1;x.beginPath();x.moveTo(x1,y+k*8);x.lineTo(x1+r(-26,26),y-r(20,50));x.stroke();}}});
  const poppy=(X,Y,q)=>{x.save();x.translate(X,Y);for(let i=0;i<4;i++){x.rotate(1.57+r(-.12,.12));const g=x.createRadialGradient(0,0,2*q,0,-38*q,60*q);g.addColorStop(0,'#5a0a10');g.addColorStop(.25,'#c81a17');g.addColorStop(1,'#f0492e');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.bezierCurveTo(-62*q,-16*q,-50*q,-78*q,-8*q,-70*q);x.bezierCurveTo(12*q,-82*q,64*q,-64*q,48*q,-22*q);x.closePath();x.fill();x.strokeStyle='rgba(110,8,12,.28)';x.lineWidth=1.3*q;for(let k=-3;k<4;k++){x.beginPath();x.moveTo(0,0);x.lineTo(k*12*q,-62*q);x.stroke();}}x.fillStyle='#1c1218';x.beginPath();x.arc(0,0,13*q,0,7);x.fill();for(let i=0;i<26;i++){const a=r(6.3);x.fillStyle='#120c14';x.beginPath();x.arc(Math.cos(a)*19*q,Math.sin(a)*19*q,2.4*q,0,7);x.fill();}x.fillStyle='#8c9a58';x.beginPath();x.arc(0,0,7*q,0,7);x.fill();x.restore();};
  const daisy=(X,Y,q)=>{petals(X,Y,74*q,22,10*q,['#ffffff','#eceaf0','#f7f5f2']);const g=x.createRadialGradient(X-5*q,Y-5*q,2,X,Y,24*q);g.addColorStop(0,'#ffe04a');g.addColorStop(1,'#d08a08');x.fillStyle=g;x.beginPath();x.arc(X,Y,23*q,0,7);x.fill();};
  const corn=(X,Y,q)=>{for(let i=0;i<12;i++){x.save();x.translate(X,Y);x.rotate(i/12*6.283+r(-.1,.1));x.fillStyle=hsl(226+r(-8,8),78,r(46,62));x.beginPath();x.moveTo(0,0);x.lineTo(50*q,-17*q);x.lineTo(76*q,-15*q);x.lineTo(64*q,-4*q);x.lineTo(80*q,2*q);x.lineTo(64*q,6*q);x.lineTo(74*q,17*q);x.lineTo(48*q,15*q);x.fill();x.restore();}for(let i=0;i<40;i++){const a=r(6.3),d=r(22)*q;x.fillStyle=hsl(268,50,r(20,48));x.fillRect(X+Math.cos(a)*d,Y+Math.sin(a)*d,5*q,5*q);}};
  const butter=(X,Y,q)=>{for(let i=0;i<5;i++){const a=i/5*6.283;const g=x.createRadialGradient(X,Y,3,X,Y,72*q);g.addColorStop(0,'#c98e00');g.addColorStop(.4,'#ffd000');g.addColorStop(1,'#ffee5a');x.fillStyle=g;x.beginPath();x.ellipse(X+Math.cos(a)*38*q,Y+Math.sin(a)*38*q,37*q,31*q,a,0,7);x.fill();}for(let i=0;i<34;i++){const a=r(6.3),d=r(18)*q;x.fillStyle=hsl(46,95,r(42,66));x.beginPath();x.arc(X+Math.cos(a)*d,Y+Math.sin(a)*d,3*q,0,7);x.fill();}};
  cell(3,()=>{blades(110,130,92,40,36);for(let i=0;i<30;i++){const X=r(40,472),y=r(40,250),x1=X+r(-25,25);stem(X,x1,y,2.6,hsl(95,35,36));x.save();x.translate(x1,y);x.scale(1,.62);x.translate(-x1,-y);[poppy,daisy,corn,butter,poppy][i%5](x1,y,r(.24,.34));x.restore();}});
  cell(4,()=>blades(150,90,88,40,38));
  cell(5,()=>{petals(256,256,238,30,30,['#f5a700','#ffbf12','#ffce35'],.09);petals(256,256,205,26,27,['#ffc91f','#ffb400','#ffdb4d'],.1);const g=x.createRadialGradient(240,240,10,256,256,122);g.addColorStop(0,'#6b4a17');g.addColorStop(.45,'#3c210e');g.addColorStop(.8,'#5e3510');g.addColorStop(1,'#8f5a12');x.fillStyle=g;x.beginPath();x.arc(256,256,120,0,7);x.fill();for(let i=0;i<620;i++){const a=i*2.39996,d=4.75*Math.sqrt(i);x.fillStyle=hsl(d>88?40:28,d>88?80:45,d>88?r(40,58):r(12,30));x.beginPath();x.arc(256+Math.cos(a)*d,256+Math.sin(a)*d,3.1,0,7);x.fill();}});
  cell(6,()=>poppy(256,256,2.9)); cell(7,()=>corn(256,256,2.9)); cell(8,()=>daisy(256,256,3)); cell(9,()=>butter(256,256,3));
  const cluster=(n,h,S,l,len,w,spread=215)=>{for(let i=0;i<n;i++){const a=r(6.283),d=Math.sqrt(r())*spread,q=i/n;leaf(256+Math.cos(a)*d,256+Math.sin(a)*d,r(6.283),r(len*.7,len*1.25),w,hsl(h+r(-9,9),S+r(-8,8),l*.6+q*l*.65+r(-4,4)));}};
  cell(10,()=>cluster(330,88,38,36,52,15)); cell(11,()=>{for(let i=0;i<520;i++){const a=r(6.283),d=Math.sqrt(r())*205;stemless(256+Math.cos(a)*d,256+Math.sin(a)*d*1.05,i/520);}function stemless(X,Y,q){x.strokeStyle=hsl(105+r(-12,12),28,14+q*22);x.lineWidth=r(3,7);x.beginPath();x.moveTo(X,Y);x.lineTo(X+r(-13,13),Y-r(18,46));x.stroke();}});
  cell(12,()=>{for(let i=0;i<60;i++){const a=r(6.283),d=Math.sqrt(r())*185,X=256+Math.cos(a)*d,Y=256+Math.sin(a)*d;for(let k=0;k<26;k++){const b=r(6.283);x.strokeStyle=hsl(92+r(-10,12),34,16+i/60*24+r(-4,4));x.lineWidth=2.6;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(b)*44,Y+Math.sin(b)*44);x.stroke();}}});
  cell(13,()=>cluster(420,80,16,48,44,7)); cell(14,()=>cluster(360,82,34,33,34,11)); cell(15,()=>{x.fillStyle='#fff';x.fillRect(0,0,512,512);});
  const im=x.getImageData(0,0,C*N,C*N),d=im.data; // colour under transparent pixels, so edges do not darken in the distance
  for(let i=0;i<16;i++){const X=i%N*C,Y=Math.floor(i/N)*C;let a=[0,0,0],n=0;for(let v=0;v<C;v+=3)for(let u=0;u<C;u+=3){const q=((Y+v)*C*N+X+u)*4;if(d[q+3]>200){a[0]+=d[q];a[1]+=d[q+1];a[2]+=d[q+2];n++;}}a=a.map(v=>v/n);for(let v=0;v<C;v++)for(let u=0;u<C;u++){const q=((Y+v)*C*N+X+u)*4;if(d[q+3]<60){d[q]=a[0];d[q+1]=a[1];d[q+2]=a[2];}}}
  const t=new T.DataTexture(new Uint8Array(d.buffer),C*N,C*N,T.RGBAFormat);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t; }

 const FOL_FS=COMMON+`varying vec2 vUv;varying vec3 vP,vN,vC;varying float vFade,vTr;uniform sampler2D uTex;
  void main(){vec4 t=texture2D(uTex,vUv);vec2 q=vUv*2048.;float l=.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))+1e-6);float a=t.a*(1.+max(l,0.)*.28);
  a=clamp((a-.42)/max(fwidth(a),.0001)+.5,0.,1.);if(a<.12)discard;
  vec3 c=pow(t.rgb,vec3(2.2))*vC,V=normalize(vP-cameraPosition);float nl=dot(normalize(vN),uSun);float sh=planeSh(vP)*cloudSh(vP.xz+vec2(0.,uO.y));
  float back=pow(max(dot(V,uSun),0.),3.);vec3 L=${SUNC}*sh*(max(nl*.6+.4,0.)*.85+vTr*(.35+1.5*back))+${SKYC}*(.55+.45*normalize(vN).y);
  c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),uN*.42);vec3 col=c*L;col*=1.-.28*uN;if(vC.r>1.3&&vTr<.01)col=mix(col,vec3(1.9,.95,.32),uN);gl_FragColor=vec4(fogged(col,vP-cameraPosition),a);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`;
 const SCAT=`attribute vec4 aB;uniform vec2 uC;uniform float uS;
  vec2 around(vec2 b){return mod(b-uC,uS)-.5*uS+uC;} // world position of this plant, wrapped round the view centre
  float rim(vec2 w){return 1.-smoothstep(.40,.5,max(abs(w.x-uC.x),abs(w.y-uC.y))/uS);}`;
 function inst(geo,base){ const g=new T.InstancedBufferGeometry(); g.index=geo.index; for(const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); g.setAttribute('aB',new T.InstancedBufferAttribute(base,4)); g.instanceCount=base.length/4; return g; }
 function addScatter(geo,base,S,vs,fs,extra={},opt={}){ const u=Object.assign({uS:{value:S},uC:{value:new T.Vector2()}},U,extra); const m=new T.Mesh(inst(geo,base),new T.ShaderMaterial(Object.assign({uniforms:u,vertexShader:COMMON+SCAT+vs,fragmentShader:fs,side:T.DoubleSide,alphaToCoverage:true,extensions:{derivatives:true}},opt))); m.frustumCulled=false; scene.add(m); const o={mesh:m,S,uC:u.uC,shift:opt2(extra)}; scatter.push(o); return o; }
 const opt2=e=>e.shift?e.shift.value:.4;

 function cropGeo(){ const P=[],Q=[],I=[]; for(let q=0;q<3;q++){const b=q*4;[[-.5,0],[.5,0],[.5,1],[-.5,1]].forEach(v=>{P.push(v[0],v[1],q);Q.push(v[0]+.5,v[1]);});I.push(b,b+1,b+2,b,b+2,b+3);} const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(I);return g; }
 const CROP_VS=`uniform float uK,uMin,uNear;varying vec2 vUv;varying vec3 vP,vN,vC;varying float vFade,vTr;
  void main(){vec2 w=around(aB.xy);float r1=aB.z,r2=aB.w;vec2 ww=vec2(w.x,w.y);vec3 f=field(ww);float ty=f.x,q=position.z;
  if(ty>1.5||uNear>.5)w+=(vec2(r1,r2)-.5)*2.2*uK;
  float cell=0.;vec2 sz=vec2(1.3,.74);vec3 tint=vec3(1.);float head=0.;float hc=0.,hs=0.;
  if(ty<.5){cell=0.;}else if(ty<1.5){cell=1.;sz=vec2(.95,1.45);head=1.;hc=5.;hs=.46;}else if(ty<2.5){cell=2.;sz=vec2(1.9,.85);if(r2>.72){head=1.;hc=6.;hs=.15;}}
  else if(ty<3.5){cell=3.;sz=vec2(1.55,.7);head=step(.62,r1);hc=6.+floor(r2*3.99);hs=.12;}else{cell=4.;sz=vec2(1.35,.42);}
  if(uNear>.5){cell=r1<.35?3.:4.;sz=vec2(.62,.34);head=0.;if(ty<1.5)sz*=.7;}
  float d=length(w-vec2(cameraPosition.x,uO.y));
  float s=(.8+.42*r1)*rim(w)*step(2.6,f.y)*smoothstep(uMin,uMin*1.25+.01,d);if(abs(wx(w.x))>640.&&uNear<.5)s*=step(.5,r2);if(abs(wx(w.x))>640.)s*=step(lakeQ(w),.3);if(uNear<.5)s*=step(8.,padQ(w));else if(padQ(w)<8.){s*=.55*step(-1.,padQ(w));}
  tint*=.82+.36*r2;if(ty<.5&&uNear<.5)tint*=vec3(.86,.9,.82);
  float y0=H(w);vec3 c=vec3(w.x,y0-.03,w.y-uO.y),p;vec2 cu=uv;
  float sway=(sin(uT*1.9+w.x*.13+w.y*.09)+.5*sin(uT*4.3+r1*40.))*.05;
  if(head>.5&&q>1.5){vec3 n=normalize(vec3(.25+(r1-.5)*.5,.42,.85));if(ty>1.5)n=normalize(vec3(r1-.5,1.6,r2-.3));vec3 rt=normalize(cross(vec3(0,1,0),n)),u2=cross(n,rt);
   float k=hs*(1.+(uK-1.)*.55);p=c+vec3(sway*sz.y*2.,sz.y*s*1.02*(1.+(uK-1.)*.22),sway)+(rt*position.x+u2*(position.y-.5))*k*2.*s;cell=hc;vN=normalize(n+uSun*.6);vTr=.55;tint*=1.15;}
  else{float a=r1*6.283+q*1.047;p=c+vec3(cos(a)*position.x*sz.x*uK*s,position.y*sz.y*s*(1.+(uK-1.)*.22),sin(a)*position.x*sz.x*uK*s);p.x+=sway*2.*uv.y*sz.y;vN=normalize(vec3(0.,1.,0.)+vec3(cos(a),0.,sin(a))*position.x*.8);vTr=.5*uv.y;tint*=mix(.42,1.08,uv.y);}
  vC=tint;vP=p;vFade=s;cu=clamp(cu,.012,.988);vUv=(vec2(mod(cell,4.),floor(cell/4.))+vec2(cu.x,1.-cu.y))/4.;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

 // Trees: many leaf cards round a crown, normals pointing outwards
 function treeGeo(o){ let s=o.seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;const Pp=[],N=[],Uv=[],C=[],I=[];const v=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
  const cu=(cell,a,b)=>[(cell%4+.012+a*.976)/4,(Math.floor(cell/4)+1-(.012+b*.976))/4];
  const tr=(x0,y0,z0,x1,y1,z1,r0,r1,col)=>{const n=7,b=Pp.length/3;for(let k=0;k<2;k++)for(let i=0;i<=n;i++){const a=i/n*6.283;Pp.push((k?x1:x0)+Math.cos(a)*(k?r1:r0),k?y1:y0,(k?z1:z0)+Math.sin(a)*(k?r1:r0));N.push(Math.cos(a),0,Math.sin(a));Uv.push(...cu(15,.5,.5));C.push(...col);}for(let i=0;i<n;i++)I.push(b+i,b+i+1,b+i+n+1,b+i+1,b+i+n+2,b+i+n+1);};
  if(o.trunk){tr(0,-1,0,0,o.trunk,0,o.tr,o.tr*.6,[.12,.075,.045]);for(let i=0;i<(o.limbs||0);i++){const a=i/o.limbs*6.283+r();tr(0,o.trunk*.85,0,Math.cos(a)*o.rx*.6,o.trunk+o.ry*.8,Math.sin(a)*o.rx*.6,o.tr*.5,o.tr*.15,[.12,.075,.045]);}}
  for(let i=0;i<o.n;i++){let y=r()*2-1,a=r()*6.283,k=Math.sqrt(1-y*y);if(o.flat&&y<-.2)y*=.3;const d=o.fill+(1-o.fill)*r();v.set(Math.cos(a)*k*o.rx*d,y*o.ry*d,Math.sin(a)*k*o.rx*d);if(o.cone){const t=(y+1)/2,rr=o.rx*Math.pow(1-t,.55)*Math.min(1,.45+t*5);v.set(Math.cos(a)*rr*d,y*o.ry,Math.sin(a)*rr*d);}
   const n=v.clone().divide(new T.Vector3(o.rx,o.cone?o.ry*3:o.ry,o.rx)).normalize();n.y+=.25;n.normalize();u.set(r()-.5,(r()-.5)*(o.cone?.2:1),r()-.5).normalize();w.crossVectors(n,u).normalize();u.crossVectors(w,n).normalize();if(o.cone){u.set(0,1,0);}u.addScaledVector(n,(r()-.5)*1.1).normalize();const sz=o.sz*(.75+r()*.55),b=Pp.length/3,ao=(.38+.75*Math.min(1,v.length()/Math.max(o.rx,.1)*.6+.4*(v.y/o.ry*.5+.5)))*(.85+r()*.3);
   [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([p,q])=>{Pp.push(v.x+(w.x*p+u.x*q)*sz*.5,o.cy+v.y+(w.y*p+u.y*q)*sz*.5,v.z+(w.z*p+u.z*q)*sz*.5);N.push(n.x,n.y,n.z);Uv.push(...cu(o.cell,p*.5+.5,q*.5+.5));C.push(ao,ao,ao);});I.push(b,b+1,b+2,b,b+2,b+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(Pp,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g; }
 function houseGeo(){ const P=[],N=[],C=[],Uv=[],I=[];const quad=(a,b,c,d,col)=>{const u=new T.Vector3(...b).sub(new T.Vector3(...a)),v=new T.Vector3(...d).sub(new T.Vector3(...a)),n=u.cross(v).normalize(),k=P.length/3;[a,b,c,d].forEach(q=>{P.push(...q);N.push(n.x,n.y,n.z);C.push(...col);Uv.push(.875,.875);});I.push(k,k+1,k+2,k,k+2,k+3);};
  const W=[.72,.55,.36],Rf=[.42,.13,.06],Sh=[.16,.3,.42];const box=(x,z,w,d,h,rh)=>{const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,o=.5;quad([x0,-3,z1],[x1,-3,z1],[x1,h,z1],[x0,h,z1],W);quad([x1,-3,z0],[x0,-3,z0],[x0,h,z0],[x1,h,z0],W);quad([x1,-3,z1],[x1,-3,z0],[x1,h,z0],[x1,h,z1],W);quad([x0,-3,z0],[x0,-3,z1],[x0,h,z1],[x0,h,z0],W);quad([x1,h,z1],[x1,h,z0],[x1,h+rh,z],[x1,h+rh,z],W);quad([x0,h,z0],[x0,h,z1],[x0,h+rh,z],[x0,h+rh,z],W);quad([x0-o,h-.25,z1+o],[x1+o,h-.25,z1+o],[x1+o,h+rh+.1,z],[x0-o,h+rh+.1,z],Rf);quad([x1+o,h-.25,z0-o],[x0-o,h-.25,z0-o],[x0-o,h+rh+.1,z],[x1+o,h+rh+.1,z],Rf);for(let i=0;i<Math.floor(w/3);i++)for(let y=1.2;y<h-1.4;y+=2.7){const X=x0+1.3+i*3;quad([X,y,z1+.04],[X+.9,y,z1+.04],[X+.9,y+1.4,z1+.04],[X,y+1.4,z1+.04],[1.5,.8,.3]);quad([X-.5,y,z1+.06],[X-.03,y,z1+.06],[X-.03,y+1.4,z1+.06],[X-.5,y+1.4,z1+.06],Sh);quad([X+.93,y,z1+.06],[X+1.4,y,z1+.06],[X+1.4,y+1.4,z1+.06],[X+.93,y+1.4,z1+.06],Sh);}};
  box(0,0,15,8,6,2.2);box(11,1,8,6.5,3.6,1.7);box(-10,-1.5,6,6,4.4,1.6);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g;}
 const PLACE=`uniform float uMode;
  // xy = place, z = scale. Rows of trees follow field edges, scrub grows on the hills, the race corridor stays open
  vec3 place(){vec2 w=around(aB.xy);float r1=aB.z,r2=aB.w,X=wx(w.x),ax=abs(X),s=0.;float hill=smoothstep(560.,760.,ax);
   if(uMode>4.5){s=step(230.,ax)*step(ax,640.)*step(.35,r1);}
   else{ if(r1<.62&&hill<.5){float q=wp(vec2(X,w.y)).x,dl=floor(q/160.+.5)*160.-q;w.x+=dl+(r2-.5)*(uMode>3.5?4.:1.2);ax=abs(wx(w.x));s=step(150.,ax)*step(field(w).z,uMode<.5?.55:uMode<1.5?.7:.6);}
    else{s=step(170.,ax)*mix(step(.93,r1),step(texture2D(uNoise,w/1024.).r,.50+.12*r2),hill);} s*=.7+.55*fract(r1*37.+r2*11.);}
   if(ax>560.)s*=step(lakeQ(w),.22);s*=step(uMode>4.5?26.:9.,padQ(w));return vec3(w,s*rim(w));}`;
 const TREE_VS=PLACE+`attribute vec3 color;varying vec2 vUv;varying vec3 vP,vN,vC;varying float vFade,vTr;uniform float uTr;
  void main(){vec3 o=place();float a=aB.w*6.283,c=cos(a),s=sin(a);if(uMode>4.5){a=floor(aB.w*4.)*.4-.6;c=cos(a);s=sin(a);}vec3 p=position*o.z;p.xz=mat2(c,s,-s,c)*p.xz;vN=normal;vN.xz=mat2(c,s,-s,c)*vN.xz;
   if(uMode<4.5)p.xz+=sin(uT*1.4+o.x*.1+position.y*.6)*.012*position.y;vP=vec3(o.x,H(o.xy),o.y-uO.y)+p;vC=color*(uMode>4.5?vec3(1.):vec3(.82,.70,.74)*(.72+.5*vec3(aB.w,.35+.4*fract(aB.w*7.),aB.z)));vTr=uTr;vFade=1.;vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
 const SHD_VS=PLACE+`varying vec2 vQ;varying vec3 vP;uniform vec2 uSz;void main(){vec3 o=place();vec2 d=-normalize(uSun.xz),n=vec2(-d.y,d.x);float len=min(uSz.y*uSun.y>0.?uSz.y/uSun.y*.98:1.,uSz.y*3.2)*o.z,wd=uSz.x*o.z*1.15;vec2 q=o.xy+d*(position.x*len-wd*.5)+n*position.y*wd;vQ=vec2(position.x,position.y);vP=vec3(q.x,H(q)+.14,q.y-uO.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
 const SHD_FS=COMMON+`varying vec2 vQ;varying vec3 vP;void main(){float n=texture2D(uNoise,(vP.xz+vec2(0.,uO.y))/16.).b;float e=length(vec2((vQ.x-.5)*2.,vQ.y));float a=smoothstep(1.,.55,e+(n-.5)*.5)*.5*exp(-length(vP-cameraPosition)/1500.);gl_FragColor=vec4(.05,.04,.09,a);}`;

 function init(rn,sc,q){ renderer=rn; scene=sc; const phone=q<1;
  U={uO:{value:new T.Vector2()},uSun:{value:SUN},uT:{value:0},uNoise:{value:noiseTex()},uSh:{value:null},uSM:{value:new T.Matrix4()},uN:{value:1},uAlt:{value:1},uFl:{value:new T.Vector4(0,0,700,0)},uD:{value:0},uCl:{value:1}};
  // sky with ray-marched clouds, baked once
  const SW=phone?3072:4096,SH=phone?768:1024; skyRT=new T.WebGLRenderTarget(SW,SH,{type:T.HalfFloatType,wrapS:T.RepeatWrapping}); skyRT.texture.wrapS=T.RepeatWrapping;
  const bs=new T.Scene(),bc=new T.OrthographicCamera(-1,1,1,-1,0,1); bs.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:COMMON+`varying vec2 v;
   float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float dens(vec3 p){float h=(p.y-1500.)/1300.;if(h<0.||h>1.)return 0.;vec3 q=p/1500.;float n=n3(q)*.5+n3(q*2.1)*.26+n3(q*4.3)*.14+n3(q*9.)*.085+n3(q*19.)*.045+n3(q*41.)*.024;float cov=n3(p/5200.+4.);return clamp((n-.672-uN*.02+cov*.17-abs(h-.24)*.26)*8.5,0.,1.);}
   void main(){float az=(v.x-.5)*6.2831853,el=v.y*v.y*1.5708;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));vec3 c=skyBase(d);float mu=dot(d,uSun),T=1.;
    float ci=n3(vec3(d.xz/(d.y+.12)*vec2(1.2,4.)+3.,1.))*.6+n3(vec3(d.xz/(d.y+.12)*vec2(4.,13.),2.))*.4;c+=mix(mix(vec3(1.1,.7,.5),vec3(1.),uD),vec3(.035,.045,.075),uN)*smoothstep(.55,.95,ci)*.35*smoothstep(.02,.25,d.y)*(.5+.6*max(mu,0.));
    if(d.y>.025){float a=1500./d.y,b=2800./d.y;b=min(b,a+9000.);float st=(b-a)/64.,tr=1.;vec3 L=vec3(0.);float j=h21(gl_FragCoord.xy);for(int i=0;i<64;i++){vec3 p=d*(a+(float(i)+j)*st);float n=dens(p);if(n>.01){float s=0.;for(int k=1;k<6;k++)s+=dens(p+uSun*float(k*k)*34.);float ex=exp(-n*st*.0042);float ph=.55+1.9*pow(max(mu,0.),6.);vec3 li=${SUNC}*(exp(-s*1.05)*.8+exp(-s*.28)*.2)*ph*.74+mix(mix(vec3(.36,.29,.38),vec3(.50,.60,.78),uD),vec3(.030,.040,.078),uN)*(.6+.5*(p.y-1500.)/1300.);L+=tr*(1.-ex)*li;tr*=ex;if(tr<.015)break;}}
     float far=exp(-a/26000.);float m=far*smoothstep(.025,.09,d.y);c=mix(c,c*tr+L,m);T=mix(1.,tr,m);}
    gl_FragColor=vec4(min(c,vec3(12.)),T);}`})));
  bake=i=>{const w=SW/32;skyRT.scissorTest=true;skyRT.scissor.set(i*w,0,w,SH);const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(skyRT);renderer.render(bs,bc);renderer.setRenderTarget(null);renderer.autoClear=ac;};
  const sky=new T.Mesh(new T.SphereGeometry(9000,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:Object.assign({uSky:{value:skyRT.texture}},U),vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:COMMON+`varying vec3 d;uniform sampler2D uSky;void main(){vec3 n=normalize(d);float el=max(asin(clamp(n.y,-1.,1.)),0.);vec2 q=vec2(atan(n.x,-n.z)/6.2831853+.5,sqrt(el/1.5708));vec4 k=texture2D(uSky,q);vec3 c=k.rgb;float mu=max(dot(n,uSun),0.);float cl=.12+.88*k.a*k.a;
   if(uN<.5)c+=(vec3(30.,21.,11.)*smoothstep(.99955,.99985,mu)+vec3(3.,1.7,.7)*pow(mu,1400.)+vec3(.55,.26,.09)*pow(mu,60.)*(1.-.7*uD))*cl;
   else{ // moon with its dark seas, then stars and the milky way
    vec3 r=normalize(cross(vec3(0.,1.,0.),uSun)),u=cross(uSun,r);vec2 m=vec2(dot(n,r),dot(n,u))/.030;float md=length(m);float disc=smoothstep(1.,.96,md)*step(0.,dot(n,uSun));float sea=texture2D(uNoise,m*.16+.37).r*.65+texture2D(uNoise,m*.42+.1).g*.35;float limb=sqrt(max(1.-md*md,0.));
    vec3 moon=vec3(1.75,1.85,2.0)*mix(.42,1.,smoothstep(.36,.62,sea))*(.55+.45*limb);
    vec3 an=abs(n);float mx=max(an.x,max(an.y,an.z));vec2 fc=mx==an.y?n.xz/an.y:mx==an.x?n.zy/an.x+vec2(7.*sign(n.x),0.):n.xy/an.z+vec2(0.,9.*sign(n.z));vec2 g=fc*62.;vec2 id=floor(g),f=fract(g)-.5;float h=h21(id+91.);vec2 o=vec2(h21(id+3.),h21(id+17.))*.7-.35;float px=clamp(length(fwidth(n))*62.,.02,.16);float st=step(.62,h)*exp(-dot(f-o,f-o)/(px*px*.42+.0003))*(.10+pow(fract(h*57.),7.)*2.6)*(.75+.25*sin(uT*(1.5+h*3.)+h*90.));
    float band=exp(-pow(dot(n,normalize(vec3(.75,.25,.6)))*3.4,2.));float mw=band*(texture2D(uNoise,n.xy*.55+.2).r*.6+texture2D(uNoise,n.xy*1.7).g*.4);
    float up=smoothstep(.03,.30,n.y)*pow(k.a,5.);c+=(vec3(.8,.9,1.15)*st+vec3(.030,.034,.062)*smoothstep(.35,.8,mw))*up*(1.-disc);c=mix(c,moon,disc*cl);c+=vec3(.10,.14,.24)*pow(mu,900.)*cl;}
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <encodings_fragment>
  }`})); sky.frustumCulled=false; sky.renderOrder=-10; scene.add(sky); World.sky=sky;

  // terrain, finer near the camera
  const n=phone?150:210,R=7600,pw=2.7,Pp=[],I=[]; for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1;Pp.push(Math.sign(u)*Math.pow(Math.abs(u),pw)*R,0,Math.sign(v)*Math.pow(Math.abs(v),pw)*R);if(i<n&&j<n){const a=j*(n+1)+i;I.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(Pp,3));tg.setIndex(I);
  terrain=new T.Mesh(tg,new T.ShaderMaterial({uniforms:U,extensions:{derivatives:true},vertexShader:COMMON+`varying vec3 vP;void main(){vec2 w=vec2(position.x+uO.x,position.z+uO.y);vP=vec3(w.x,H(w),position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
   fragmentShader:COMMON+`varying vec3 vP;
   void main(){vec2 w=vec2(vP.x,vP.z+uO.y);float dist=length(vP-cameraPosition);float e=.6+dist*.004;vec3 N=normalize(vec3(H(w-vec2(e,0.))-H(w+vec2(e,0.)),2.*e,H(w-vec2(0.,e))-H(w+vec2(0.,e))));
    vec4 n1=texture2D(uNoise,w/8.),n2=texture2D(uNoise,w/64.),n3=texture2D(uNoise,w/512.);vec3 f=field(w);float t=f.x;
    float fw=fwidth(w.x)/1.6,k=smoothstep(.7,.16,fw),row=cos(w.x/1.6*6.28318);float rw=mix(.62,smoothstep(-.35,.5,row),k);
    vec3 soil=vec3(.17,.105,.055)*(.7+.6*n1.b),grass=mix(vec3(.085,.115,.026),vec3(.17,.16,.045),n2.r)*(.62+.7*n1.b),c;
    if(t<.5)c=mix(mix(soil,grass,.35),mix(vec3(.12,.085,.21),vec3(.21,.14,.32),n1.a)*(.72+.5*n2.g),rw);
    else if(t<1.5)c=mix(mix(soil,grass,.6),mix(vec3(.12,.14,.03),vec3(.62,.38,.03),smoothstep(.42,.62,n1.a)*.8),rw);
    else if(t<2.5){c=vec3(.42,.29,.115)*(.66+.6*n1.b)*(.85+.3*n2.r);c=mix(c,vec3(.52,.05,.02),smoothstep(.56,.72,n1.a*.55+n2.g*.5)*.7);}
    else if(t<3.5){c=grass*1.15;c=mix(c,vec3(.5,.05,.03),smoothstep(.63,.72,n1.a*.6+n2.r*.42)*.75);c=mix(c,vec3(.62,.6,.55),smoothstep(.65,.74,n1.r*.45+n1.b*.55)*.55);c=mix(c,vec3(.55,.38,.02),smoothstep(.62,.72,n1.g*.4+n1.a*.6)*.5);c=mix(c,vec3(.09,.12,.5),smoothstep(.66,.74,n1.a*.5+n2.b*.5)*.5);}
    else c=grass;
    float tr=1.-smoothstep(1.4,2.4,f.y+(n1.b-.5)*.8);c=mix(c,vec3(.44,.34,.22)*(.75+.5*n1.a),tr);
    float lq=lakeQ(w),hill=smoothstep(540.,800.,abs(wx(w.x)));float cover=smoothstep(.44,.56,n2.r*.45+n3.r*.55);vec3 g=mix(mix(vec3(.30,.25,.13),vec3(.17,.16,.06),n2.g)*(.7+.5*n1.b),vec3(.035,.055,.02)*(.7+.8*n1.r),cover);float st=smoothstep(.93,.80,N.y+(n2.a-.5)*.1);if(st>.01){float k=smoothstep(.36,.64,abs(N.x)/(abs(N.x)+abs(N.z)+1e-4));vec2 ta=vec2(w.x,vP.y),tb=vec2(w.y,vP.y);
     vec4 r1=mix(texture2D(uNoise,ta/vec2(56.,230.)),texture2D(uNoise,tb/vec2(56.,230.)),k),r2=mix(texture2D(uNoise,ta/vec2(300.,520.)),texture2D(uNoise,tb/vec2(300.,520.)),k),r3=mix(texture2D(uNoise,ta/vec2(13.,34.)),texture2D(uNoise,tb/vec2(13.,34.)),k);
     float band=sin(vP.y*.11+r2.r*5.+r1.g*1.6)*.5+.5,gully=smoothstep(.22,.70,r1.r*.6+r1.b*.4);vec3 rock=mix(vec3(.225,.205,.185),vec3(.36,.325,.28),band*.35+r2.g*.5);rock*=mix(.66,1.10,gully)*(.84+.32*mix(.5,r3.b,exp(-dist/600.)));rock=mix(rock,vec3(.15,.17,.075)*(.7+.6*n2.b),smoothstep(.50,.74,r2.a*.5+n3.b*.5)*smoothstep(.60,.88,N.y)*.7);g=mix(g,rock,st);N=normalize(N+vec3(r1.r-.5,(r3.b-.5)*.3,r1.b-.5)*.8*st*exp(-dist/3500.));}c=mix(c,g,hill);if(lq>.01){float up=vP.y-lakeY(w);c=mix(c,vec3(.50,.41,.27)*(.7+.5*n1.b),smoothstep(5.,1.5,up+(n2.r-.5)*4.)*smoothstep(.0,.2,lq));c*=mix(1.,.45,smoothstep(.6,-.4,up));}
    float pq=padQ(w);if(pq<14.){vec3 mown=vec3(.105,.135,.045)*(.75+.5*n1.b)*(1.+.10*sin(w.x*.55));vec3 pc=mix(mown,vec3(.30,.255,.19)*(.7+.6*n1.b),.35*smoothstep(.45,.7,n2.g));vec2 l=vec2(wx(w.x-330.),mod(w.y-900.+4096.,8192.)-4096.);
     if(abs(l.x)<140.){float aa=fwidth(l.x)+.02;vec3 tar=vec3(.060,.060,.064)*(.75+.55*n1.b)*(.85+.3*n2.r),con=vec3(.27,.262,.245)*(.80+.35*n1.b)*(.88+.24*n2.g);vec2 sl=abs(fract(l/6.)-.5)*6.;con*=mix(1.,.62,(1.-smoothstep(.03,.03+aa,min(3.-sl.x,3.-sl.y)))*step(aa,.6));
      float rx=l.x+62.;float run=(1.-smoothstep(18.,18.+aa,abs(rx)))*step(abs(l.y),405.);pc=mix(pc,tar*(1.-.25*exp(-pow(abs(rx)-3.4,2.)*.5)),run);
      float paint=(1.-smoothstep(.45,.45+aa,abs(rx)))*step(.5,fract(l.y/50.))+(1.-smoothstep(.3,.3+aa,abs(abs(rx)-16.8)));paint+=step(abs(abs(l.y)-385.),14.)*step(.5,fract(rx/3.6+.25))*step(abs(rx),15.);pc=mix(pc,vec3(.62,.61,.57)*(.75+.3*n1.b),clamp(paint,0.,1.)*run*.8);
      float ap=step(-34.,l.x)*step(l.x,98.)*step(-205.,l.y)*step(l.y,34.);ap=max(ap,step(-46.,l.x)*step(l.x,-20.)*max(step(abs(l.y+150.),10.),step(abs(l.y-20.),10.)));ap=max(ap,step(abs(l.x-28.),4.5)*step(30.,l.y)*step(l.y,175.));ap=max(ap,step(4.,l.x)*step(l.x,66.)*step(215.,l.y)*step(l.y,300.));pc=mix(pc,con,ap*(1.-run));}
     else pc=mix(pc,vec3(.40,.35,.27)*(.75+.5*n1.b),1.-smoothstep(16.,18.,length(vec2(wx(w.x-1454.),mod(w.y-2734.+4096.,8192.)-4096.)-vec2(-6.,20.))));c=mix(pc,c,smoothstep(2.,14.,pq+(n1.b-.5)*8.));}
    N=normalize(N+vec3(n1.r-.5,0.,n1.g-.5)*.5*exp(-dist/300.));float nl=max(dot(N,uSun),0.);float sh=planeSh(vP)*cloudSh(w);vec3 V=normalize(vP-cameraPosition);float bk=pow(max(dot(V,uSun),0.),4.);
    vec3 L=${SUNC}*sh*(nl*1.15+.12+bk*.35)+${SKYC}*(.5+.5*N.y);c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),uN*.42);vec3 col=c*L;col=mix(col,mix(mix(vec3(.30,.21,.30),vec3(.36,.50,.72),uD),vec3(.012,.018,.040),uN),mix(.72,.34,uD)*uAlt);
    if(uN*uAlt>.5){float town=smoothstep(.50,.70,texture2D(uNoise,w/4096.+.31).r*.6+texture2D(uNoise,w/1024.+.12).g*.4)*(1.-smoothstep(700.,1500.,abs(wx(w.x)))*.75);float fp=max(fwidth(w.x),fwidth(w.y));
     vec2 cg=w/32.,id=floor(cg);id=mod(id,256.);vec2 f=(fract(cg)-.5)*32.;float hh=h21(id+5.);vec2 o=(vec2(h21(id+1.),h21(id+2.))-.5)*20.;float r0=2.2+fp*.8;float p=exp(-dot(f-o,f-o)/(r0*r0))*step(1.-.75*town,hh)*(4.84/(r0*r0))*7.;
     vec2 rd=abs(fract(w/vec2(256.,256.)+.5)-.5)*256.;float ln=min(rd.x,rd.y);float al=ln==rd.x?w.y:w.x;float rw=2.+fp;float lamp=.55+.45*cos(al/32.*6.283);float road=exp(-ln*ln/(rw*rw))*(2./rw)*mix(lamp,.55,smoothstep(4.,16.,fp))*smoothstep(.05,.5,town)*3.;
     vec3 amber=mix(vec3(1.,.48,.14),vec3(.75,.85,1.),step(.72,fract(hh*31.)));col+=(amber*p+vec3(1.,.52,.18)*road+vec3(.10,.05,.02)*town*.6);}
    gl_FragColor=vec4(fogged(col,vP-cameraPosition),1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
   }`})); terrain.frustumCulled=false; scene.add(terrain);

  // lakes: ripples, sky reflection, sun glitter, shallows and a thin line of foam
  const wm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({uSky:{value:skyRT.texture}},U),vertexShader:COMMON+'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:COMMON+`varying vec3 vP;uniform sampler2D uSky;
   void main(){vec2 w=vec2(vP.x,vP.z+uO.y);vec3 V=vP-cameraPosition;float dist=length(V);V/=dist;float dep=vP.y-H(w);if(dep<-.3)discard;
    vec2 a=texture2D(uNoise,w/16.+uT*vec2(.021,.013)).ba-.5,b=texture2D(uNoise,w/64.-uT*vec2(.008,.011)).ba-.5,c0=texture2D(uNoise,w/256.+uT*.004).ba-.5;
    float near=exp(-dist/260.),mid=exp(-dist/1500.);vec3 N=normalize(vec3((a*.34*near+b*.26*mid+c0*.10).x,1.,(a*.34*near+b*.26*mid+c0*.10).y));
    vec3 r=reflect(V,N);r.y=abs(r.y)+.01;r=normalize(r);vec2 q=vec2(atan(r.x,-r.z)/6.2831853+.5,sqrt(asin(clamp(r.y,0.,1.))/1.5708));vec3 sky=min(texture2D(uSky,q).rgb,vec3(3.));
    float fr=.03+.97*pow(1.-max(dot(-V,N),0.),5.);fr=min(fr,.92);float sh=planeSh(vP)*cloudSh(w);float sh0=exp(-max(dep,0.)*.22);
    vec3 body=mix(vec3(.006,.030,.045),vec3(.05,.16,.15),sh0)*(${SUNC}*sh*.55+${SKYC}*.6);vec3 col=mix(body,sky,fr);
    float g=max(dot(r,uSun),0.);col+=${SUNC}*sh*(pow(g,900.)*14.+pow(g,120.)*1.1);
    float foam=smoothstep(1.5,.1,dep+(a.x+b.y)*1.6)*smoothstep(-.3,.1,dep);col=mix(col,(${SUNC}*sh*.35+${SKYC}*.5)*.9,foam*.55);
    gl_FragColor=vec4(fogged(col,V*dist),mix(.55,.97,smoothstep(0.,2.5,dep))*smoothstep(-.3,.25,dep));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
   }`}); for(const L of LAKES){const g=new T.CircleGeometry(L[2]+170,72);g.rotateX(-Math.PI/2);for(let i=0;i<4;i++){const m=new T.Mesh(g,wm);m.renderOrder=2;m.frustumCulled=false;scene.add(m);water.push({m,L,i});}}

  const tex={uTex:{value:atlas(512)}};
  let s=99;const r=()=>(s=(s*16807)%2147483647)/2147483647; const cg=cropGeo();
  const grid=(S,dx,dz)=>{const a=[];for(let x=0;x<S-.01;x+=dx)for(let z=0;z<S-.01;z+=dz)a.push(x,z,r(),r());return new Float32Array(a);};
  const cv=(k,m,nr,sh)=>Object.assign({uK:{value:k},uMin:{value:m},uNear:{value:nr},shift:{value:sh}},tex);
  World.low=[ addScatter(cg,grid(128,1.6,1),128,CROP_VS,FOL_FS,cv(1,0,0,.36)), addScatter(cg,grid(512,phone?4.8:3.2,phone?4:3.2),512,CROP_VS,FOL_FS,cv(phone?2.9:2.3,46,0,.4)), addScatter(cg,grid(32,.5,.5),32,CROP_VS,FOL_FS,cv(1,0,1,.3)) ];
  const rnd=(S,n)=>{const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([r()*S,r()*S,r(),r()],i*4);return a;}; const pq=new T.PlaneGeometry(1,2,3,1); pq.translate(.5,0,0);
  const D=phone?.55:1; [[treeGeo({seed:3,cell:11,n:70,rx:1.35,ry:6.4,cy:7,sz:2.3,fill:.75,cone:1,trunk:1.4,tr:.22}),900,0,.25,2.6,14],[treeGeo({seed:8,cell:10,n:96,rx:4.6,ry:3.9,cy:7,sz:3.3,fill:.62,trunk:4,tr:.42,limbs:4}),800,1,.75,9.5,11],[treeGeo({seed:21,cell:12,n:74,rx:4.8,ry:1.9,cy:10.2,sz:3.1,fill:.55,flat:1,trunk:9,tr:.34,limbs:5}),420,2,.45,9.5,12],[treeGeo({seed:33,cell:13,n:54,rx:2.3,ry:1.9,cy:3.2,sz:1.9,fill:.55,trunk:1.8,tr:.3,limbs:3}),520,3,.6,4.6,5],[treeGeo({seed:44,cell:14,n:20,rx:1.3,ry:.9,cy:.8,sz:1.6,fill:.45}),2400,4,.6,2.8,1.7]].forEach(([g,n,m,tr,w,h])=>{ const b=rnd(1024,Math.round(n*D)),e=()=>Object.assign({uMode:{value:m},uTr:{value:tr},uSz:{value:new T.Vector2(w/2,h)},shift:{value:.42}},tex); World.low.push(addScatter(g,b,1024,TREE_VS,FOL_FS,e())); if(m<4) World.low.push(addScatter(pq,b,1024,SHD_VS,SHD_FS,e(),{transparent:true,depthWrite:false,alphaToCoverage:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); });
  World.low.push(addScatter(houseGeo(),rnd(2048,34),2048,TREE_VS,FOL_FS,Object.assign({uMode:{value:5},uTr:{value:0},shift:{value:.42}},tex)));

  // cloud deck: soft lit puffs, sorted far to near by wrapping rows
  const pc=document.createElement('canvas');pc.width=pc.height=512;const px=pc.getContext('2d');px.scale(2,2);const blobs=[];for(let i=0;i<230;i++){const a=r()*6.283,d=Math.pow(r(),.6)*74;blobs.push([128+Math.cos(a)*d*1.25,142+Math.sin(a)*d*.8,9+r()*26*(1-d/100)]);}blobs.sort((p,q)=>q[2]-p[2]+(p[1]-q[1])*-.02);for(const[X,Y,R0]of blobs){const l=Math.max(0,Math.min(1,1.12-(Y-60)/135));const g=px.createRadialGradient(X-R0*.2,Y-R0*.35,0,X,Y,R0);const hi=Math.round(255*Math.min(1,l+.16)),lo=Math.round(255*l*.62);g.addColorStop(0,`rgba(${hi},${hi},${hi},.55)`);g.addColorStop(.55,`rgba(${Math.round((hi+lo)/2)},0,0,.36)`.replace(/,0,0,/,`,${Math.round((hi+lo)/2)},${Math.round((hi+lo)/2)},`));g.addColorStop(1,`rgba(${lo},${lo},${lo},0)`);px.fillStyle=g;px.beginPath();px.arc(X,Y,R0,0,7);px.fill();}
  const ct=new T.CanvasTexture(pc); const nz=phone?58:82,cb=[]; // clumps
  const S=4096; for(let j=0;j<nz;j++){const z=S-(j+.5)/nz*S; for(let i=0;i<(phone?14:17);i++){cb.push(r()*S,z+(r()-.5)*40,r(),r());}}
  World.CLOUD=1500; const co=addScatter(new T.PlaneGeometry(1,1),new Float32Array(cb),S,`varying vec2 vQ;varying vec3 vP;varying float vA,vH,vR;
   void main(){vec2 w=around(aB.xy);float r1=aB.z,r2=aB.w;float cl=texture2D(uNoise,w/4096.).r;float big=smoothstep(.40,.72,cl+r1*.1);float y=${(1500).toFixed(1)}+(r2-.5)*150.+big*(r1*330.)-60.;float sz=(290.+320.*r1)*(.55+.75*big)*smoothstep(.25,.42,cl);
    vec3 c=vec3(w.x,y,w.y-uO.y);vec4 mv=viewMatrix*vec4(c,1.);float a=(r2-.5)*.7;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;if(fract(r1*13.)>.5)q.x=-q.x;mv.xy+=q*sz*vec2(1.35,.95);
    vA=uCl*rim(w)*smoothstep(40.,300.,-mv.z);vP=c+vec3(0.,position.y*sz*.5,0.);vH=q.y+.5;vR=r1;vQ=uv;gl_Position=projectionMatrix*mv;}`,
   COMMON+`varying vec2 vQ;varying vec3 vP;varying float vA,vH,vR;uniform sampler2D uTex;void main(){vec2 nq=vQ*.55+vR*7.;vec4 nn=texture2D(uNoise,nq),n2=texture2D(uNoise,nq*2.7);vec4 n3=texture2D(uNoise,nq*7.3);vec2 wq=clamp(vQ+(nn.rg-.5)*.17+(n2.rg-.5)*.075+(n3.rg-.5)*.03,.01,.99);vec4 tx=texture2D(uTex,wq);float er=(nn.b*.45+n2.a*.38+n3.b*.17);float a=smoothstep(.10+er*.42,.95,tx.a)*vA;tx.r=tx.r/max(tx.a,.01)*min(tx.a,1.)+(n2.r-.5)*.34+(n3.g-.5)*.16;if(a<.004)discard;vec3 V=normalize(vP-cameraPosition);float mu=max(dot(V,uSun),0.);float thin=1.-smoothstep(.1,.8,a);
    vec3 c=mix(mix(mix(vec3(.13,.105,.21),vec3(.36,.45,.62),uD),vec3(.0055,.009,.022),uN),mix(mix(vec3(1.15,.62,.38),vec3(1.55,1.50,1.42),uD),vec3(.15,.20,.34),uN),smoothstep(.22,.92,tx.r*.8+vH*.3));c+=mix(mix(vec3(1.7,.85,.35),vec3(1.3,1.15,.95),uD)*pow(mu,5.),vec3(.30,.40,.68)*pow(mu,7.),uN)*(.10+thin*.75);float az=max(dot(normalize(V.xz),normalize(vec2(.42,-.9))),0.);c+=uN*vec3(.30,.075,.045)*pow(az,6.)*smoothstep(.3,.95,tx.r)*.35;vec2 ld=vP.xz-uFl.xy;c+=vec3(.62,.66,1.)*uFl.w*exp(-dot(ld,ld)/(uFl.z*uFl.z))*(.35+tx.r);gl_FragColor=vec4(fogged(c,vP-cameraPosition),a*.9);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
   }`,{uTex:{value:ct},shift:{value:.44}},{transparent:true,depthWrite:false,alphaToCoverage:false}); co.mesh.renderOrder=5; cloudMesh=co; {const n=cb.length/4;cloudSort={src:Float32Array.from(cb),at:co.mesh.geometry.getAttribute('aB'),key:new Float32Array(n),ix:Array.from({length:n},(_,i)=>i),t:0};cloudSort.at.setUsage(T.DynamicDrawUsage);}

  // fireflies
  const fb=rnd(160,phone?420:800); flies=addScatter(new T.PlaneGeometry(1,1),fb,160,`varying vec2 vQ;varying float vG;void main(){vec2 w=around(aB.xy);float r1=aB.z,r2=aB.w;w+=vec2(sin(uT*.6+r1*40.),cos(uT*.5+r2*40.))*2.2;vec3 c=vec3(w.x,H(w)+.6+r2*5.+sin(uT*.8+r1*20.)*.6,w.y-uO.y);vG=rim(w)*pow(.5+.5*sin(uT*(1.4+r1*2.)+r2*60.),3.);vec4 mv=viewMatrix*vec4(c,1.);float s=max(.16,-mv.z*.006);mv.xy+=position.xy*s*2.;vQ=uv*2.-1.;gl_Position=projectionMatrix*mv;}`,
   COMMON+`varying vec2 vQ;varying float vG;void main(){float d=length(vQ);float a=exp(-d*d*5.)+exp(-d*d*60.)*2.;gl_FragColor=vec4(vec3(1.,.86,.25)*a*vG*smoothstep(1.,.7,d),1.);}`,{shift:{value:.36}},{transparent:true,depthWrite:false,alphaToCoverage:false,blending:T.AdditiveBlending}); flies.mesh.renderOrder=6;
 }
 let night=true,nextFl=3; const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches; const dir=new T.Vector3();
 function setNight(n,day){ night=n; U.uN.value=n?1:0; U.uD.value=day&&!n?1:0; SUN.copy(SUNS[n?1:day?2:0]); tilesLeft=32; }
 // alt is given when the player may be at any height: the land hazes over and the cloud deck forms as they climb
 function update(cam,camZ,t,low,alt){ const z=((camZ%P)+P)%P; U.uO.value.set(cam.position.x,z); U.uT.value=t; U.uAlt.value=alt===undefined?(low?0:1):sm(900,2300,alt)*.8; U.uCl.value=alt===undefined?1:sm(820,1250,alt); const fl=U.uFl.value; if(night&&!calm&&!low){fl.w*=.90;if(t>nextFl){nextFl=t+3.5+Math.random()*7;fl.set(cam.position.x+(Math.random()-.5)*3200,-700-Math.random()*1500,380+Math.random()*420,.75);}}else fl.w=0; cam.getWorldDirection(dir); const l=Math.hypot(dir.x,dir.z)||1; for(const s of scatter) s.uC.value.set(cam.position.x+dir.x/l*s.S*s.shift, z+dir.z/l*s.S*s.shift); World.low.forEach(o=>o.mesh.visible=low); const sky=alt===undefined?!low:U.uCl.value>.01; cloudMesh.mesh.visible=sky; flies.mesh.visible=low&&U.uD.value<.5&&cam.fov>20;
  if(sky&&--cloudSort.t<0){const q=cloudSort,S=cloudMesh.S,cx=cloudMesh.uC.value.x,cy=cloudMesh.uC.value.y;q.t=5;for(let i=0;i<q.key.length;i++){const a=(((q.src[i*4]-cx)%S)+S)%S,b=(((q.src[i*4+1]-cy)%S)+S)%S;q.key[i]=a*dir.x+b*dir.z;}q.ix.sort((a,b)=>q.key[b]-q.key[a]);const o=q.at.array;for(let i=0;i<q.ix.length;i++){const k=q.ix[i]*4;o[i*4]=q.src[k];o[i*4+1]=q.src[k+1];o[i*4+2]=q.src[k+2];o[i*4+3]=q.src[k+3];}q.at.needsUpdate=true;}
  for(const{m,L,i}of water){const nx=Math.floor((cam.position.x-L[0])/P)+(i&1),nz=Math.floor((z-L[1])/P)+(i>>1);m.position.set(L[0]+nx*P,L[3],L[1]+nz*P-z);m.visible=Math.hypot(m.position.x-cam.position.x,m.position.z)<7600;} }
 return {init,update,setNight,height,LAKES,PADS,wrap,SUN,get U(){return U;},bakeTile(){if(tilesLeft>0)bake(32-tilesLeft--);return tilesLeft;},P};
})();
