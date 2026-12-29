// The camera's own look: the race is drawn in high dynamic range with multisampling, then bloom,
// a little lens softness at speed, film tone curve, vignette and dither are applied in one pass.
import * as T from 'three';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DOWN = `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float first,ex;
 vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.));if(first>.5){c*=ex;float l=max(c.r,max(c.g,c.b));float k=max(l-2.,0.);c*=k/max(l,1e-4);c=c/(1.+max(c.r,max(c.g,c.b))*.10);}return c;}
 void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;gl_FragColor=vec4(c,1.);}`;
const UP = `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float k;
 void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;gl_FragColor=vec4(c/16.*k,1.);}`;
const END = `varying vec2 v;uniform sampler2D t,b;uniform vec2 c0,px;uniform float ex,rush,asp,look,rk;uniform sampler2D ry,vt,ot,dz;uniform float mb,aok;uniform vec2 dof;uniform vec3 le;float far(vec2 p){float d=texture2D(dz,p).r;return le.y*le.z/(le.z-(le.z-le.y)*d);}float coc(float z){return clamp(abs(z-dof.x)/max(z,.1)*1.25-.10,0.,1.);}
 vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
 vec3 aces(vec3 c){c*=1./.6;c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=fit(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 // Colour grade, in display space. 0 natural, 1 cinematic (cool shadows, warm highlights), 2 vivid
 vec3 grade(vec3 c){float con=look<.5?.12:look<1.5?.42:.34,sat=look<.5?.04:look<1.5?.20:.52,ton=look<.5?0.:look<1.5?1.:.3;c=mix(c,c*c*(3.-2.*c),con);float l=dot(c,vec3(.2126,.7152,.0722));
  c+=ton*(vec3(-.030,.004,.034)*(1.-l)*(1.-l)*smoothstep(0.,.12,l)+vec3(.030,.008,-.034)*smoothstep(.35,.95,l));float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));l=dot(c,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),c,1.+sat*(1.-s)),0.,1.);}
 void main(){vec2 d=v-c0;float r=length(d*vec2(asp,1.));float k=rush*smoothstep(.55,1.2,r);vec3 c=texture2D(t,v).rgb;
  if(dof.y>0.){float z0=far(v),r0=coc(z0),j=h(gl_FragCoord.xy)*6.283,w=1.;for(int i=1;i<27;i++){float f=sqrt(float(i)/27.),a=float(i)*2.39996+j;vec2 o=vec2(cos(a)/asp,sin(a))*f*dof.y;float z=far(v+o),r=coc(z);float k0=smoothstep(f-.25,f+.05,z<z0-.4?r:min(r,r0*1.6));c+=min(texture2D(t,v+o).rgb,vec3(9.))*k0;w+=k0;}c/=w;}
  if(aok>.5){float a=0.;for(int i=0;i<4;i++)a+=texture2D(ot,v+(vec2(mod(float(i),2.),floor(float(i)*.5))-.5)*px*4.).r;a*=.25;float lm=dot(c,vec3(.3,.6,.1));c*=mix(1.,a,.9*(1.-smoothstep(1.2,3.,lm)));}
  vec2 u=mb>.5?texture2D(vt,v).rg:vec2(0.);float ul=length(u*vec2(asp,1.));
  if(ul>.0009){float j=h(gl_FragCoord.xy)-.5,w=1.;for(int i=0;i<12;i++){vec2 q=v+u*((float(i)+.5+j)/12.-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;float a=smoothstep(.12,.6,length(texture2D(vt,q).rg*vec2(asp,1.))/ul);c+=min(texture2D(t,q).rgb,vec3(9.))*a;w+=a;}c/=w;}
  if(k>.0005){float j=h(gl_FragCoord.xy);float w=1.;for(int i=1;i<7;i++){float f=(float(i)-.5+j*.6)/6.;c+=min(texture2D(t,v-d*k*f).rgb,vec3(6.));w+=1.;}c/=w;}
  {vec3 q=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;vec3 e=c-q;c=max(c+clamp(e,-.12*(c+.02),.12*(c+.02))*1.1*(1.-smoothstep(0.,.01,k))*(1.-smoothstep(.0009,.004,ul)),0.);}
  c=c*ex+texture2D(b,v).rgb*.5+texture2D(ry,v).rgb*rk;c=aces(c);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c*=1.-.26*smoothstep(.45,1.25,r);
  c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c=grade(clamp(c,0.,1.));c+=(h(gl_FragCoord.xy+17.)+h(gl_FragCoord.xy+91.)-1.)/255.;gl_FragColor=vec4(c,1.);}`;

// Sun shafts: bright sky smeared away from the sun, so clouds, hills and wings cut real gaps in it
const RAYS = `varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float asp;float h(vec2 p){return fract(52.9829*fract(dot(p,vec2(.06711,.00584))));}
 void main(){vec2 d=(s-v)*.92/28.;vec2 p=v+d*h(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.;for(int i=0;i<28;i++){vec2 q=clamp(p,.002,.998);float m=exp(-dot((q-s)*vec2(asp,1.),(q-s)*vec2(asp,1.))*9.);c+=min(texture2D(t,q).rgb,vec3(3.))*w*m;w*=.955;p+=d;}gl_FragColor=vec4(c/28.,1.);}`;

// How far each pixel moved while the shutter was open. The ground and sky move with the camera; each aircraft
// carries its own movement, so the one being followed stays sharp while the land streaks past
const MOVE = `precision highp float;varying vec2 v;uniform highp sampler2D z;uniform mat4 iv,pv;uniform mat4 oi[10],op[10];uniform vec3 ob[10];uniform float n,k,asp;
 void main(){vec4 c=vec4(v*2.-1.,texture2D(z,v).r*2.-1.,1.),p=iv*c;p/=p.w;vec4 q=pv*vec4(p.xyz,1.);for(int i=0;i<10;i++){if(float(i)>=n)break;vec3 l=abs((oi[i]*vec4(p.xyz,1.)).xyz);if(l.x<ob[i].x&&l.y<ob[i].y&&l.z<ob[i].z){q=op[i]*vec4(p.xyz,1.);break;}}
  vec2 u=q.w>.01&&dot(p.xyz,p.xyz)>5.?(v-(q.xy/q.w*.5+.5))*k:vec2(0.);float l=length(u*vec2(asp,1.));gl_FragColor=vec4(u*min(1.,.075/max(l,1e-5)),0.,1.);}`;

// Contact shadow: how closed-in each point is, worked out from depth
const SHADE = `precision highp float;varying vec2 v;uniform highp sampler2D z;uniform vec3 le;uniform float asp;float Z(vec2 p){float d=texture2D(z,p).r;return le.y*le.z/(le.z-(le.z-le.y)*d);}vec3 P(vec2 p){float q=Z(p);return vec3((p*2.-1.)*vec2(asp*le.x,le.x)*q,q);}
 void main(){float z0=Z(v);if(z0>1400.){gl_FragColor=vec4(1.);return;}vec3 p=P(v),dx=dFdx(p),dy=dFdy(p),n=normalize(cross(dx,dy));if(n.z>0.)n=-n;float R=.55+z0*.022,s=min(.12,R/(z0*le.x*2.)),j=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))*6.283,o=0.;for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,a=f*14.6+j;vec2 q=v+vec2(cos(a)/asp,sin(a))*s*f;vec3 d=P(q)-p;float l=length(d);o+=max(0.,dot(n,d)/max(l,.001)-.10)*(1.-smoothstep(R*.6,R*1.6,l));}
  float a=pow(clamp(1.-o/12.*2.1,0.,1.),1.35);gl_FragColor=vec4(mix(a,1.,smoothstep(700.,1400.,z0)));}`;

export function post(R) {
  const gl = R.getContext(), ok = R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')); if (!ok) return null;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const mat = (fs, u, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const down = mat(DOWN, { t: null, px: new T.Vector2(), first: 0, ex: 1 }), up = mat(UP, { t: null, px: new T.Vector2(), k: 1 }, { blending: T.AdditiveBlending, transparent: true }), end = mat(END, { t: null, b: null, c0: new T.Vector2(.5, .5), px: new T.Vector2(), ex: 1, rush: 0, asp: 1, look: 1, rk: 0, ry: null, vt: null, mb: 0, ot: null, dz: null, aok: 0, dof: new T.Vector2(), le: new T.Vector3(1, 1, 2) }), move = mat(MOVE, { z: null, iv: new T.Matrix4(), pv: new T.Matrix4(), oi: Array.from({ length: 10 }, () => new T.Matrix4()), op: Array.from({ length: 10 }, () => new T.Matrix4()), ob: Array.from({ length: 10 }, () => new T.Vector3()), n: 0, k: 1, asp: 1 }), shade = mat(SHADE, { z: null, le: new T.Vector3(), asp: 1 }, { extensions: { derivatives: true } }), ray = mat(RAYS, { t: null, s: new T.Vector2(), asp: 1 });
  let main = null, beam = null, flow = null, dim = null, chain = [], W = 0, H = 0, S = -1; const N = 6;
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(sc, cam); };
  function size(w, h, samples) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === W && h === H && samples === S) return; W = w; H = h; S = samples; main?.dispose(); beam?.dispose(); flow?.dispose(); dim?.dispose(); main?.depthTexture?.dispose(); chain.forEach((c) => c.dispose());
    // a stencil is requested only because it brings a 24-bit depth buffer with it
    main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples, stencilBuffer: true, depthBuffer: true, depthTexture: new T.DepthTexture(w, h, T.UnsignedInt248Type, undefined, undefined, undefined, undefined, undefined, undefined, T.DepthStencilFormat) }); dim = new T.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { type: T.HalfFloatType, depthBuffer: false }); flow = new T.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), { type: T.HalfFloatType, depthBuffer: false }); beam = new T.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), { type: T.HalfFloatType, depthBuffer: false }); chain = []; for (let i = 0; i < N; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); chain.push(new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false })); } }
  return { size, get target() { return main; }, get max() { return gl.getParameter(gl.MAX_SAMPLES); },
    finish({ exposure = 1, rush = 0, centre = [.5, .5], look = 'cine', sun = [0, 0], rays = 0, moved = null, ao = false, eye = [1, .4, 16000], dof = null }) { const auto = R.autoClear; R.autoClear = false; let src = main; chain.forEach((c, i) => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; down.uniforms.ex.value = exposure; pass(down, c); src = c; });
      if (ao) { const m = shade.uniforms; m.z.value = main.depthTexture; m.le.value.set(...eye); m.asp.value = W / H; pass(shade, dim); }
      if (moved) { const m = move.uniforms; m.z.value = main.depthTexture; m.asp.value = W / H; m.k.value = moved.k; m.iv.value.copy(moved.iv); m.pv.value.copy(moved.pv); m.n.value = moved.objs.length; moved.objs.forEach((o, i) => { m.oi.value[i].copy(o.i); m.op.value[i].copy(o.p); m.ob.value[i].copy(o.b); }); pass(move, flow); }
      if (rays > 0) { ray.uniforms.t.value = chain[1].texture; ray.uniforms.s.value.set(...sun); ray.uniforms.asp.value = W / H; pass(ray, beam); }
      for (let i = N - 1; i > 0; i--) { up.uniforms.t.value = chain[i].texture; up.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); up.uniforms.k.value = .82; pass(up, chain[i - 1]); }
      const u = end.uniforms; u.t.value = main.texture; u.b.value = chain[0].texture; u.ex.value = exposure; u.rush.value = rush; u.c0.value.set(...centre); u.asp.value = W / H; u.px.value.set(1 / W, 1 / H); u.look.value = look === 'plain' ? 0 : look === 'vivid' ? 2 : 1; u.rk.value = rays; u.ry.value = beam.texture; u.vt.value = flow.texture; u.mb.value = moved ? 1 : 0; u.ot.value = dim.texture; u.aok.value = ao ? 1 : 0; u.dz.value = main.depthTexture; u.le.value.set(...eye); dof ? u.dof.value.set(...dof) : u.dof.value.set(0, 0); pass(end, null); R.autoClear = auto; } };
}
