// WebGL2 drawing: instanced simple solids, one shadow map, Sims-style cut-away walls. No libraries.
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(f, as, n, r) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); },
  ortho(w, h, n, r) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]); },
  look(e, t) { const n = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const f = n([t[0] - e[0], t[1] - e[1], t[2] - e[2]]), s = n(x(f, [0, 1, 0])), u = x(s, f), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { m: new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -d(s, e), -d(u, e), d(f, e), 1]), s, u, f }; }
};
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(v => v ** 2.2);
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// unit solids: footprint -0.5..0.5, height 0..1
const SOLIDS = (() => {
  const out = {}, tri = (L, a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) L.push(...p, n[0] / l, n[1] / l, n[2] / l); }, quad = (L, a, b, c, d) => { tri(L, a, b, c); tri(L, a, c, d); };
  const frus = (tx, tz) => { const L = [], b = [[-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5]], t = [[-tx, 1, tz], [tx, 1, tz], [tx, 1, -tz], [-tx, 1, -tz]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(L, b[i], b[j], t[j], t[i]); } quad(L, t[0], t[1], t[2], t[3]); return L; };
  const lathe = (pts, seg, smooth) => { const L = []; for (let i = 0; i < seg; i++) { const a = i / seg * 6.28319, b = (i + 1) / seg * 6.28319, P = (r, y, t) => [Math.sin(t) * r, y, Math.cos(t) * r]; for (let k = 0; k < pts.length - 1; k++) { const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], s = L.length; quad(L, P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a)); if (smooth) for (let q = s; q < L.length; q += 6) { const x = L[q], y = L[q + 1] - .5, z = L[q + 2], l = Math.hypot(x, y, z) || 1; L[q + 3] = x / l; L[q + 4] = y / l; L[q + 5] = z / l; } else { const ny = (r0 - r1), nh = y1 - y0, l = Math.hypot(ny, nh) || 1; if (nh) for (let q = s; q < L.length; q += 6) { const x = L[q], z = L[q + 2], h = Math.hypot(x, z) || 1e-6, m = h < 1e-4 ? (a + b) / 2 : Math.atan2(x, z); L[q + 3] = Math.sin(m) * nh / l; L[q + 4] = ny / l; L[q + 5] = Math.cos(m) * nh / l; } } } } return L; };
  out.box = frus(.5, .5); out.tap4 = frus(.36, .36); out.pyr = frus(0, 0); out.hip = frus(.3, .06); out.gable = frus(.5, 0);
  out.cyl = lathe([[.5, 0], [.5, 1], [0, 1]], 14); out.tap = lathe([[.5, 0], [.3, 1], [0, 1]], 12); out.cone = lathe([[.5, 0], [0, 1]], 12);
  out.ball = lathe(Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI; return [Math.sin(a) * .5, .5 - Math.cos(a) * .5]; }), 12, 1);
  out.dome = lathe(Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [Math.cos(a) * .5, Math.sin(a)]; }), 16, 0);
  { const L = [], n = 8, r = .36, sp = .5, C = []; C.push([-r, 0]); for (let i = 0; i <= n; i++) { const a = Math.PI - i / n * Math.PI; C.push([Math.cos(a) * r, sp + Math.sin(a) * .36]); } C.push([r, 0]); // arch: a panel with a round-headed opening
    const O = C.map(([x, y], i) => i === 0 ? [-.5, 0] : i === C.length - 1 ? [.5, 0] : [x <= -r + .01 ? -.5 : x >= r - .01 ? .5 : x / r * .5, y > sp + .01 ? 1 : i < C.length / 2 ? .75 : .75]); O[1] = [-.5, 1]; O[C.length - 2] = [.5, 1];
    for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], c = O[i + 1], d = O[i]; quad(L, [d[0], d[1], .5], [a[0], a[1], .5], [b[0], b[1], .5], [c[0], c[1], .5]); quad(L, [a[0], a[1], -.5], [d[0], d[1], -.5], [c[0], c[1], -.5], [b[0], b[1], -.5]); quad(L, [a[0], a[1], .5], [a[0], a[1], -.5], [b[0], b[1], -.5], [b[0], b[1], .5]); }
    quad(L, [-.5, 0, -.5], [-.5, 0, .5], [-.5, 1, .5], [-.5, 1, -.5]); quad(L, [.5, 0, .5], [.5, 0, -.5], [.5, 1, -.5], [.5, 1, .5]); quad(L, [-.5, 1, .5], [.5, 1, .5], [.5, 1, -.5], [-.5, 1, -.5]); out.arch = L; }
  return out;
})();
const SN = Object.keys(SOLIDS);

class Batch { // growable instance lists, one per solid
  constructor() { this.d = {}; this.n = {}; for (const k of SN) { this.d[k] = new Float32Array(16 * 64); this.n[k] = 0; } this.org = [0, 0, 0]; this.yaw = 0; this.lv = -1; this.lit = 0; this.ax = 0; this.occ = 0; }
  clear() { for (const k of SN) this.n[k] = 0; this.org = [0, 0, 0]; this.yaw = 0; this.lv = -1; this.lit = 0; this.ax = 0; this.occ = 0; }
  at(x, y, z, yaw = 0) { this.org = [x, y, z]; this.yaw = yaw; return this; }
  add(s, x, y, z, sx, sy, sz, c, m = 0, yaw = 0, pitch = 0) {
    let d = this.d[s], n = this.n[s]; if ((n + 1) * 16 > d.length) { const e = new Float32Array(d.length * 2); e.set(d); d = this.d[s] = e; }
    const a = this.yaw, C = Math.cos(a), S = Math.sin(a), o = this.org; if (typeof c === 'number') c = hex(c);
    d.set([o[0] + x * C + z * S, o[1] + y, o[2] - x * S + z * C, a + yaw, sx, sy, sz, pitch, c[0], c[1], c[2], m, this.lv, this.ax, this.occ, this.lit], n * 16); this.n[s] = n + 1;
  }
}

const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
`, VERT = COMMON + `
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 a;layout(location=3)in vec4 b;layout(location=4)in vec4 c;layout(location=5)in vec4 d;
uniform mat4 uVP;uniform vec3 uCam;uniform float uLv,uTilt,uT;uniform vec2 uMid;uniform float uY[9];
out vec3 W,N,C;out vec3 O;flat out vec4 M;
void main(){
  vec3 q=p*b.xyz,m=n/max(b.xyz,vec3(.001));float cp=cos(b.w),sp=sin(b.w);q.yz=vec2(q.y*cp-q.z*sp,q.y*sp+q.z*cp);m.yz=vec2(m.y*cp-m.z*sp,m.y*sp+m.z*cp);
  float cy=cos(a.w),sy=sin(a.w);q.xz=vec2(q.x*cy+q.z*sy,-q.x*sy+q.z*cy);m.xz=vec2(m.x*cy+m.z*sy,-m.x*sy+m.z*cy);
  vec3 w=a.xyz+q;float dead=0.;
  if(d.x>=0.){ if(d.x>uLv+.5)dead=1.;
    if(d.y>.5){float t=d.y<1.5?uCam.x:uCam.z;float far=t>0.?floor(d.z/2.):mod(d.z,2.);float f=uY[int(d.x)];if(far>.5&&abs(t)>.12){if(a.y>f+.3)dead=1.;w.y=min(w.y,f+.32);}}}
  if(uTilt!=0.&&d.x>-1.5){float s=sin(uTilt),k=cos(uTilt);vec2 r=w.xy-uMid;w.xy=uMid+vec2(r.x*k+r.y*s,-r.x*s+r.y*k);}
  W=w;N=normalize(m);C=c.rgb;O=p*b.xyz;M=vec4(c.a,d.w,a.x*3.1+a.z*7.7+a.y,d.x);gl_Position=dead>.5?vec4(2.,2.,2.,1.):uVP*vec4(w,1.);}`,
FRAG = COMMON + `
in vec3 W,N,C,O;flat in vec4 M;out vec4 o;uniform vec3 uSun,uSC,uAm,uAg,uFog,uEye;uniform float uNight,uT,uAl,uSnow,uFd;uniform mat4 uLP;uniform sampler2DShadow uS;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  vec3 n=normalize(N),c=C;float m=M.x,e=0.;vec3 v=normalize(uEye-W);
  vec2 q=abs(n.y)>.5?W.xz:abs(n.x)>.5?W.zy:W.xy;float sp=0.;
  if(m>=.95&&m<1.9){e=m*(.35+uNight*.95);}
  else if(m<.5){c*=.96+.08*ns(q*5.);}
  else if(m<2.5){float w=ns(q*2.2+uT*.35)+ns(q*4.7-uT*.5)*.5;c=mix(c*.8,c*1.08,smoothstep(.35,1.15,w));c+=.16*smoothstep(.06,.0,abs(w-.8))*smoothstep(.5,.8,ns(q*.7));sp=smoothstep(1.,1.15,w)*.6;n=normalize(n+vec3(w-.7,0.,w-.75)*.2);c=mix(c,uFog,.35*pow(1.-max(dot(n,v),0.),2.));}
  else if(m<4.5){vec2 g=fract(q*2.5)-.5;float k=abs(abs(g.x)+abs(g.y)-.34);c=mix(c,vec3(.92),smoothstep(.09,.05,k)*.75);c*=.9+.1*step(.04,min(.5-abs(g.x),.5-abs(g.y)));sp=.1;}
  else if(m<5.5){float r=floor(q.y*4.);float k=fract(q.y*4.);c*=.86+.22*h(vec2(r,floor(q.x*.45+r*.37)));c*=.93+.1*ns(vec2(q.x*2.,q.y*22.));c*=smoothstep(0.,.06,k)*.25+.75;}
  else if(m<6.5){c*=.9+.16*ns(q*1.7)*ns(q*9.);}
  else if(m<7.5){c*=.95+.09*ns(W.xz*1.3+W.y);sp=.05;}
  else if(m<8.5){float r=h(vec2(floor(M.z*13.),3.));e=uNight*step(.28,r)*1.15;c=mix(mix(vec3(.16,.24,.3),uFog,.45),vec3(1.,.72,.36),clamp(e,0.,1.));sp=.25;}
  else if(m<9.5){vec2 g=floor(q);float k=mod(g.x+g.y,2.);c*=mix(.8,1.12,k);sp=.08;}
  else if(m<10.5){vec2 g=fract(q*vec2(.5,1.));c*=.93+.1*ns(vec2(q.x*30.,q.y*3.));c*=smoothstep(0.,.03,g.x)*smoothstep(0.,.05,g.y)*.35+.65;}
  else if(m<11.5){float s=ns(vec2(W.y*4.+ns(W.xz*.6)*3.,W.x*.2));c*=.76+.42*s;c*=.92+.14*ns(W.xz*3.);}
  else if(m<12.5){c*=.74+.45*ns(W.xz*1.4)*(.7+.6*ns(W.xz*11.));}
  else if(m<13.5){c*=.93+.1*smoothstep(.3,.7,sin(W.z*5.+ns(W.xz*.5)*7.)*.5+.5);}
  else if(m<14.5){float s=step(.5,fract((W.x+W.z)*1.4));c=mix(c,c*.72,s*.5);}
  else {c*=.95;}
  vec4 lp=uLP*vec4(W+n*.05,1.);vec3 s=lp.xyz*.5+.5;float sh=0.;
  if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)-.5;sh+=texture(uS,vec3(s.xy+k*.0011,s.z-.0016));}sh*=.25;}else sh=1.;
  float nl=max(dot(n,uSun),0.);float in1=M.y;vec3 warm=vec3(1.,.72,.42);
  vec3 L=uAm*(.62+.38*n.y)+uAg*(.5-.5*n.y)+uSC*nl*sh*mix(1.,.8,in1);
  L+=warm*in1*uNight*(.55+.22*n.y+.12*n.z);L+=vec3(1.,.93,.82)*in1*(1.-uNight)*.16;
  vec3 col=c*L+c*e*1.1;col+=sp*(uSC*sh+warm*in1*uNight*.5)*.35*pow(max(dot(reflect(-uSun,n),v),0.),12.);
  if(uSnow>0.&&n.y>.6&&M.w<-.5&&m<1.)col=mix(col,vec3(.93,.96,1.)*L,uSnow);
  float f=1.-exp(-pow(max(length(uEye-W)-uFd,0.)*.011,1.4));col=mix(col,uFog,clamp(f,0.,.92));
  col=col/(col*.42+.72);o=vec4(pow(max(col,0.),vec3(1./2.2)),uAl);}`,
SKYV = COMMON + `out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,.9999,1.);}`,
SKYF = COMMON + `in vec2 u;out vec4 o;uniform vec3 uTop,uHor,uX,uYv,uZ,uSun,uSC;uniform float uNight,uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(uX*u.x+uYv*u.y+uZ);float y=d.y;vec3 c=mix(uHor,uTop,smoothstep(-.12,.55,y));vec2 p=d.xz/(abs(y)+.25)*2.2;float k=ns(p+uT*.01)*.6+ns(p*2.3-uT*.013)*.4;c=mix(c,mix(vec3(1.),uHor,.35)*(1.-uNight*.75),smoothstep(.52,.86,k)*.55*smoothstep(-.05,.2,y));
c+=uSC*pow(max(dot(d,uSun),0.),60.)*.35;vec2 g=vec2(atan(d.x,d.z)*60.,y*90.);float s=h(floor(g));c+=step(.988,s)*uNight*smoothstep(.45,.0,length(fract(g)-.5))*(.6+.4*sin(uT*2.+s*99.));c+=uNight*.10*vec3(.7,.6,1.)*smoothstep(.25,0.,abs(d.x*.6+d.y-.7+ns(p)*.2));
c=c/(c*.42+.72);o=vec4(pow(c,vec3(1./2.2)),1.);}`,
SHF = COMMON + `void main(){}`;

class View {
  constructor(canvas) {
    this.cv = canvas; const g = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('This game needs WebGL 2, and this browser doesn’t offer it.');
    this.P = this.prog(VERT, FRAG); this.PS = this.prog(VERT, SHF); this.PK = this.prog(SKYV, SKYF);
    this.vb = {}; this.cnt = {}; for (const k of SN) { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(SOLIDS[k]), g.STATIC_DRAW); this.vb[k] = b; this.cnt[k] = SOLIDS[k].length / 6; }
    this.stat = this.gpu(); this.dyn = this.gpu(); this.B = new Batch(); this.D = new Batch(); this.empty = g.createVertexArray();
    this.sz = 2048; const t = this.sm = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, this.sz, this.sz); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
    this.fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); this.c = { yaw: .5, pitch: .7, dist: 30, x: 0, y: 0, z: 0 }; this.level = 9; this.q = 1;
  }
  prog(v, f) { const g = this.gl, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.linkProgram(p); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = g.getUniformLocation(p, k); } return { p, u }; }
  gpu() { const g = this.gl, o = {}; for (const k of SN) { const va = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(va); g.bindBuffer(g.ARRAY_BUFFER, this.vb[k]); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 24, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 24, 12); g.bindBuffer(g.ARRAY_BUFFER, b); for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(2 + i); g.vertexAttribPointer(2 + i, 4, g.FLOAT, false, 64, i * 16); g.vertexAttribDivisor(2 + i, 1); } o[k] = { va, b, n: 0, cap: 0 }; } g.bindVertexArray(null); return o; }
  upload(G, B) { const g = this.gl; for (const k of SN) { const o = G[k], n = B.n[k]; o.n = n; if (!n) continue; g.bindBuffer(g.ARRAY_BUFFER, o.b); const v = B.d[k].subarray(0, n * 16); if (n > o.cap) { o.cap = Math.ceil(n * 1.4); g.bufferData(g.ARRAY_BUFFER, o.cap * 64, g.DYNAMIC_DRAW); } g.bufferSubData(g.ARRAY_BUFFER, 0, v); } }
  draw(G) { const g = this.gl; for (const k of SN) if (G[k].n) { g.bindVertexArray(G[k].va); g.drawArraysInstanced(g.TRIANGLES, 0, this.cnt[k], G[k].n); } }
  resize() { const d = Math.min(devicePixelRatio || 1, 2) * this.q, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  cam() { const c = this.c, as = innerWidth / innerHeight, k = Math.max(1, .95 / Math.min(as, 1.1) * .95), D = c.dist * k * (this.fit || 1); this.fog = D + 10; const e = [c.x + Math.sin(c.yaw) * Math.cos(c.pitch) * D, c.y + Math.sin(c.pitch) * D, c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * D]; const L = M4.look(e, [c.x, c.y, c.z]); this.f = .62; this.eye = e; this.L = L; this.as = as; const P = M4.persp(this.f, as, .5, 400); P[8] = -(this.ox || 0); P[9] = -(this.oy || 0); this.vp = M4.mul(P, L.m); }
  project(x, y, z) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 * innerWidth + innerWidth / 2, innerHeight / 2 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5 * innerHeight, w]; }
  ray(px, py) { const t = Math.tan(this.f / 2), a = (px / innerWidth * 2 - 1 - (this.ox || 0)) * t * this.as, b = (1 - py / innerHeight * 2 - (this.oy || 0)) * t, { s, u, f } = this.L; return [0, 1, 2].map(i => f[i] + s[i] * a + u[i] * b); }
  hit(px, py, y) { const d = this.ray(px, py), k = (y - this.eye[1]) / d[1]; return k > 0 ? [this.eye[0] + d[0] * k, this.eye[2] + d[2] * k] : null; }
  render(env, dyn, water) {
    const g = this.gl; this.resize(); this.cam(); this.upload(this.dyn, dyn);
    const c = this.c, R = env.reach || 26, sun = env.sun, sl = Math.hypot(...sun), S = sun.map(v => v / sl), lv = M4.look([c.x + S[0] * 70, c.y + S[1] * 70, c.z + S[2] * 70], [c.x, c.y, c.z]).m, LP = M4.mul(M4.ortho(R, R, 1, 150), lv);
    const set = (P, vp) => { g.useProgram(P.p); const u = P.u; g.uniformMatrix4fv(u.uVP, false, vp); g.uniform3f(u.uCam, Math.sin(c.yaw), 0, Math.cos(c.yaw)); g.uniform1f(u.uLv, this.level); g.uniform1f(u.uTilt, env.tilt || 0); g.uniform2f(u.uMid, env.mid ? env.mid[0] : 0, 0); g.uniform1fv(u.uY, env.ys); if (u.uT) g.uniform1f(u.uT, env.t); };
    g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.sz, this.sz); g.clear(g.DEPTH_BUFFER_BIT); g.disable(g.CULL_FACE); set(this.PS, LP); this.draw(this.stat); this.draw(this.dyn);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE);
    set(this.P, this.vp); const u = this.P.u; g.uniform3fv(u.uSun, S); g.uniform3fv(u.uSC, env.sc); g.uniform3fv(u.uAm, env.am); g.uniform3fv(u.uAg, env.ag); g.uniform3fv(u.uFog, env.hor); g.uniform3fv(u.uEye, this.eye); g.uniform1f(u.uNight, env.night); g.uniform1f(u.uAl, 1); g.uniform1f(u.uFd, this.fog); g.uniform1f(u.uSnow, env.snow || 0); g.uniformMatrix4fv(u.uLP, false, LP); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.sm); g.uniform1i(u.uS, 0);
    this.draw(this.stat); this.draw(this.dyn);
    g.useProgram(this.PK.p); g.bindVertexArray(this.empty); const k = this.PK.u, t = Math.tan(this.f / 2); g.uniform3fv(k.uTop, env.top); g.uniform3fv(k.uHor, env.hor); g.uniform3fv(k.uX, this.L.s.map(v => v * t * this.as)); g.uniform3fv(k.uYv, this.L.u.map(v => v * t)); g.uniform3fv(k.uZ, this.L.f.map((v, i) => v - this.L.s[i] * (this.ox || 0) * t * this.as - this.L.u[i] * (this.oy || 0) * t)); g.uniform3fv(k.uSun, S); g.uniform3fv(k.uSC, env.sc); g.uniform1f(k.uNight, env.night); g.uniform1f(k.uT, env.t); g.depthFunc(g.LEQUAL); g.drawArrays(g.TRIANGLES, 0, 3); g.depthFunc(g.LESS);
    if (water) { this.W = this.W || this.gpu(); this.upload(this.W, water); g.useProgram(this.P.p); g.uniform1f(u.uAl, .62); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); this.draw(this.W); g.disable(g.BLEND); }
  }
}
