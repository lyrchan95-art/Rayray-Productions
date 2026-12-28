const $=s=>document.querySelector(s),cv=$('#gl'),ov=$('#ov'),g=ov.getContext('2d'),gl=cv.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
if(!gl)throw Error('this browser has WebGL 2 turned off or does not support it');
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();save();lost=true;trouble('The graphics were interrupted','Your progress is saved. Reload to pick up where you left off.')});cv.addEventListener('webglcontextrestored',()=>location.reload());let lost=false;
/* ---------- WebGL ---------- */
const HEAD='#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n';
const SKYF=`uniform vec3 uTop,uHor,uSunC,uEye;uniform float uNight,uT;
vec3 skyc(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uTop,pow(h,.5));return c+uSunC*.35*pow(max(dot(d,normalize(vec3(.5,.13,-1.))),0.),10.);}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 tone(vec3 x){x*=.92;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}`;
const VS=HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 iP;layout(location=3)in vec3 iS;layout(location=4)in vec2 iR;layout(location=5)in vec3 iC;layout(location=6)in vec2 iM;
uniform mat4 uVP,uL;out vec3 vW,vN,vC,vO;out vec4 vS;flat out vec2 vM;
vec3 rot(vec3 p){float c=cos(iR.y),s=sin(iR.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);c=cos(iR.x);s=sin(iR.x);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){vec3 w=rot(aP*iS)+iP;vW=w;vN=rot(normalize(aN/iS));vC=iC;vO=aP;vM=iM;vS=uL*vec4(w,1.);gl_Position=uVP*vec4(w,1.);}`;
/* material codes: >0 glow, 10 window, -1 sea, -2 ground, -3 checker floor, -5 sign */
const FS=HEAD+SKYF+`in vec3 vW,vN,vC,vO;in vec4 vS;flat in vec2 vM;uniform vec3 uSun,uFA,uFB;uniform float uFade[16],uLitY,uCloud,uWarm,uBy;uniform vec4 uBox;uniform sampler2DShadow uSh;uniform sampler2D uSign;out vec4 o;
float dith(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
void main(){int gi=int(vM.y+.5);if(gi>0&&dith(gl_FragCoord.xy)<uFade[gi])discard;
vec3 n=normalize(vN),V=uEye-vW;float dist=length(V);V/=dist;vec3 c=vC;float m=vM.x,em=0.;
if(m<-.5&&m>-1.5){if(uCloud>.5){float f=fb(vW.xz*.022+uT*.02),e=fb(vW.xz*.06-uT*.015);c=mix(uHor*.8,vec3(1.,.97,1.),smoothstep(.25,.75,f*.7+e*.4));c*=mix(1.,.42,uNight);em=1.;}
else{vec2 p=vW.xz*.35;n=normalize(vec3(ns(p+uT*.7)-ns(p.yx*1.3-uT*.6),3.2,ns(p*1.7-uT*.5)-ns(p.yx+uT*.4)));float r=length(vW.xz);c=mix(c*1.7+.06,c,smoothstep(62.,92.,r));float foam=smoothstep(.55,.75,ns(vec2(atan(vW.z,vW.x)*22.,r*.5-uT*.5)))*smoothstep(74.,64.,r);c=mix(c,vec3(.95),foam*.7);}}
else if(m<-1.5&&m>-2.5)c*=.86+.26*fb(vW.xz*.6)+.05*hs(floor(vW.xz*7.));
else if(m<-2.5&&m>-3.5){vec2 q=vW.xz*.5;float k=mod(floor(q.x)+floor(q.y),2.);c=mix(uFA,uFB,k);vec2 e=abs(fract(q)-.5);c*=1.-.2*smoothstep(.47,.5,max(e.x,e.y));}
else if(m<-4.5&&m>-5.5&&vO.z>.49){vec4 t=texture(uSign,vec2(vO.x+.5,1.-vO.y));c=mix(c,t.rgb*t.rgb,t.a);em=t.a*uNight*1.2;}
float sh=1.;vec3 s=vS.xyz*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){float b=s.z-.0016;sh=0.;for(int i=0;i<4;i++)sh+=texture(uSh,vec3(s.xy+(vec2(i&1,i>>1)-.5)*.0011,b))*.25;}
float d=max(dot(n,uSun),0.)*sh;vec3 amb=mix(uHor*.3,uTop*.7+.07,n.y*.5+.5);amb*=mix(.72,1.,smoothstep(-.1,2.2,vW.y))*mix(1.,.62,uNight);
vec3 L=amb+uSunC*d*mix(1.42,.3,uNight);
if(vW.y<uBy&&vW.x>uBox.x&&vW.z>uBox.y&&vW.x<uBox.z&&vW.z<uBox.w)L+=vec3(1.,.66,.36)*uWarm*(.35+.75*uNight);
vec3 col=c*L;float fr=pow(clamp(1.-dot(n,V),0.,1.),4.);col+=skyc(reflect(-V,n))*fr*(m<-.5&&m>-1.5?.75:.13);
if(m<-.5&&m>-1.5&&uCloud<.5){vec3 h=normalize(V+normalize(vec3(.5,.13,-1.)));col+=uSunC*pow(max(dot(n,h),0.),180.)*2.;}
if(m<-2.5&&m>-3.5)col+=skyc(reflect(-V,n))*.1;
if(m>9.){float on=step(vW.y,uLitY)*(.25+.75*uNight);float fl=.7+.3*hs(floor(vW.xz*.7)+floor(vW.y));col=mix(col+skyc(reflect(-V,n))*.35,vec3(1.,.55,.17)*1.25*fl,on);}
else if(m>0.)col=mix(col,c*(.7+m),min(1.,m*(.45+.55*uNight)));
if(em>0.)col=mix(col,c,min(em,.92));
float f=1.-exp(-pow(dist*.0029,1.5));col=mix(col,skyc(normalize(vec3(-V.x,max(-V.y,.0),-V.z))),f);
col=clamp(col,0.,8.);if(!(col.r>=0.&&col.g>=0.&&col.b>=0.))col=uHor;o=vec4(tone(col),1.);}`;
const VD=VS.replace('gl_Position=uVP','gl_Position=uL'),FD=HEAD+`flat in vec2 vM;uniform float uFade[16];void main(){int gi=int(vM.y+.5);if(gi>0&&uFade[gi]>.5||vM.x<-.5&&vM.x>-1.5)discard;}`;
const VQ=HEAD+`out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,1.,1.);}`;
const FQ=HEAD+SKYF+`in vec2 u;uniform vec3 uX,uY,uZ;out vec4 o;void main(){vec3 d=normalize(uX*u.x+uY*u.y+uZ);vec3 c=skyc(d);vec3 sd=normalize(vec3(.5,.13,-1.));float a=dot(d,sd);
c=mix(c,mix(vec3(1.6,1.2,.8),vec3(1.2,1.2,1.35),uNight),smoothstep(.9975,.9982,a));c+=uSunC*.25*pow(max(a,0.),60.);
if(d.y>0.){vec2 p=d.xz/(d.y+.16);float f=fb(p*1.1+uT*.008);float k=smoothstep(.48,.78,f)*smoothstep(0.,.14,d.y);c=mix(c,mix(vec3(1.05,.98,.95),uHor*.7,uNight)+uSunC*.12,k*.8);
vec2 q=d.xz/(d.y+.4)*150.;float s=step(.988,hs(floor(q)))*smoothstep(.4,.0,length(fract(q)-.5));c+=s*uNight*smoothstep(.05,.3,d.y)*(1.-k)*1.3;}
o=vec4(tone(c),1.);}`;
const VPt=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform float uPx;out vec4 v;void main(){gl_Position=uVP*vec4(a.xyz,1.);gl_PointSize=min(220.,abs(a.w)*uPx/gl_Position.w);v=vec4(b.rgb,a.w<0.?-b.a:b.a);}`;
const FPt=HEAD+`in vec4 v;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;if(v.a<0.){if(abs(p.x)>.42||abs(p.y)>.26)discard;o=vec4(v.rgb,1.);return;}float d=max(0.,1.-length(p)*2.);o=vec4(v.rgb*(d*d*d+d*.12)*v.a,0.);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
const PM=prog(VS,FS),PD=prog(VD,FD),PQ=prog(VQ,FQ),PP=prog(VPt,FPt);
/* unit meshes, base at y=0 */
const tri=(o,a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=hypot(...n)||1;for(const p of[a,b,c])o.push(...p,...n.map(v=>v/l))};
const frus=(tx,tz)=>{const o=[],b=[[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]],t=b.map(p=>[p[0]*tx,1,p[2]*tz]);for(let i=0;i<4;i++){const j=(i+1)%4;tri(o,b[i],b[j],t[j]);if(tx||tz)tri(o,b[i],t[j],t[i]);else 0}tri(o,t[0],t[1],t[2]);tri(o,t[0],t[2],t[3]);tri(o,b[2],b[1],b[0]);tri(o,b[3],b[2],b[0]);return o};
const cyl=(n,top)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(t,y,r)=>[cos(t)*r,y,sin(t)*r];const A=p(a,0,.5),B=p(b,0,.5),D=p(a,1,.5*top),E=p(b,1,.5*top),sl=.5*(1-top),nn=t=>{const l=hypot(1,sl);return[cos(t)/l,sl/l,sin(t)/l]};for(const[q,t]of[[A,a],[E,b],[B,b],[A,a],[D,a],[E,b]])o.push(...q,...nn(t));if(top)tri(o,D,[0,1,0],E)}return o};
const sph=()=>{const o=[],n=12,m=8,p=(i,j)=>{const a=i/n*TAU,b=j/m*PI;return[cos(a)*sin(b),cos(b),sin(a)*sin(b)]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)for(const q of[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j),p(i+1,j+1),p(i,j+1)])o.push(q[0]*.5,q[1]*.5+.5,q[2]*.5,...q);return o};
const MESH={box:frus(1,1),hip:frus(.72,.3),pyr:frus(0,0),cyl:cyl(16,1),disc:cyl(72,1),tap:cyl(12,.55),con:cyl(12,0),sph:sph()},KEYS=Object.keys(MESH);
const list=()=>Object.fromEntries(KEYS.map(k=>[k,[]]));
const mkSet=()=>{const s={};for(const k of KEYS){const va=gl.createVertexArray(),ib=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,MESH[k].vb??=(()=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(MESH[k]),gl.STATIC_DRAW);return b})());for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12)}gl.bindBuffer(gl.ARRAY_BUFFER,ib);let off=0;[3,3,2,3,2].forEach((n,j)=>{const i=j+2;gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,off);gl.vertexAttribDivisor(i,1);off+=n*4});s[k]={va,ib,n:0,v:MESH[k].length/6}}return s};
const up=(set,L,use)=>{for(const k of KEYS){const s=set[k];s.n=L[k].length/13;if(!s.n)continue;gl.bindBuffer(gl.ARRAY_BUFFER,s.ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L[k]),use)}};
const draw=set=>{for(const k of KEYS){const s=set[k];if(s.n){gl.bindVertexArray(s.va);gl.drawArraysInstanced(gl.TRIANGLES,0,s.v,s.n)}}};
const stat=mkSet(),dyn=mkSet();
const small=min(screen.width,screen.height)<600,SM=small?1024:2048,shT=gl.createTexture(),shF=gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);
gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
const sgT=gl.createTexture();
const sign=()=>{const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';let s=92;const f=()=>x.font=`700 ${s}px "Bodoni 72",Didot,"Playfair Display",Georgia,serif`;f();while(x.measureText(S.name).width>960){s-=4;f()}x.fillStyle='#ffe7ad';x.fillText(S.name,512,70);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sgT);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)};
const ptV=gl.createVertexArray(),ptB=gl.createBuffer();gl.bindVertexArray(ptV);gl.bindBuffer(gl.ARRAY_BUFFER,ptB);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
const nrm=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t)=>{const z=nrm(e.map((v,i)=>v-t[i])),x=nrm(crs([0,1,0],z)),y=crs(z,x);return{m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]),x,y,z}};
const SUN=nrm([-.55,.8,.62]),SP=new Float32Array([1/40,0,0,0,0,1/40,0,0,0,0,-2/200,0,0,0,-1,1]);
const sunAt=(x,y,z)=>{x=Math.round(x);z=Math.round(z);return mul(SP,look([x+SUN[0]*90,y+SUN[1]*90,z+SUN[2]*90],[x,y,z]).m)};
