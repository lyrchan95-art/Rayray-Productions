const $=s=>document.querySelector(s),cv=$('#gl'),ov=$('#ov'),g=ov.getContext('2d'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl)throw Error('this browser has WebGL 2 turned off or does not support it');
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();save();lost=true;trouble('The graphics were interrupted','Your progress is saved. Reload to pick up where you left off.')});cv.addEventListener('webglcontextrestored',()=>location.reload());let lost=false;
/* ---------- WebGL ---------- */
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const SKYF=`uniform vec3 uTop,uHor,uSunC,uEye;uniform float uNight,uT;
vec3 skyc(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uTop,pow(h,.5));return c+uSunC*.35*pow(max(dot(d,normalize(vec3(.5,.13,-1.))),0.),10.);}
float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 tone(vec3 x){x*=.9;x=pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,.98);return clamp(mix(x,x*x*(3.-2.*x),.2),0.,1.);}`;
const VS=HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 iP;layout(location=3)in vec3 iS;layout(location=4)in vec2 iR;layout(location=5)in vec3 iC;layout(location=6)in vec2 iM;layout(location=7)in vec2 aU;
uniform mat4 uVP,uL;uniform int uK;uniform float uT;out vec2 vU;flat out vec3 vZ;flat out vec2 vR;out vec3 vW,vN,vC,vO;out vec4 vS;flat out vec2 vM;
vec3 rot(vec3 p){float c=cos(iR.y),s=sin(iR.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);c=cos(iR.x);s=sin(iR.x);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){vec3 w=rot(aP*iS)+iP;if(uK>1&&uK<5){float k=uK==4?aU.y*aU.y:uK==3?aU.y:.35+aP.y;w.xz+=vec2(sin(uT*1.5+iP.x*.35+iP.z*.2),cos(uT*1.2+iP.z*.4))*.055*k*iS.y+vec2(sin(uT*4.+aP.x*9.+iP.x),0.)*.012*iS.x;}vU=aU;vZ=abs(iS);vR=iR;vW=w;vN=rot(normalize(aN/iS));vC=iC;vO=aP;vM=iM;vS=uL*vec4(w,1.);gl_Position=uVP*vec4(w,1.);}`;
/* material codes: >0 glow, 10 window, -1 sea, -2 ground, -3 checker floor, -5 sign, -7 still water, -8 tiled roof, -9 wood, -10 plaster and stone, -11 cloth.
   uK is the mesh being drawn: 1 box, 2 leaf cluster, 3 palm frond, 4 grass. Leaves are flat cards cut to shape here; boxes get soft bevelled edges here.
   Alpha carries how much a pixel shines, which feeds the bloom. */
const CUT=`bool cut(){if(uK==2){float a=atan(vU.y,vU.x),r=length(vU);return r>.42+.56*abs(cos(a*2.5));}if(uK==3){float x=abs(vU.x),e=sin(clamp(vU.y*1.02+.03,0.,1.)*3.14);return x>.12&&(x>.25+.8*e||fract(vU.y*13.-x*1.5)>.66);}return false;}`;
const small=min(screen.width,screen.height)<600;
const FS=HEAD+SKYF+`in vec3 vW,vN,vC,vO;in vec4 vS;flat in vec2 vM;in vec2 vU;flat in vec3 vZ;flat in vec2 vR;uniform int uK;uniform float uDyn;uniform vec3 uSun,uFA,uFB;uniform float uFade[16],uLitY,uCloud,uWarm,uBy;uniform vec4 uBox;uniform sampler2DShadow uSh;uniform sampler2D uSign;out vec4 o;
vec3 rot(vec3 p){float c=cos(vR.y),s=sin(vR.y);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);c=cos(vR.x);s=sin(vR.x);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
`+CUT+`
float dith(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
void main(){int gi=int(vM.y+.5);if(gi>0&&dith(gl_FragCoord.xy)<uFade[gi])discard;if(cut())discard;
vec3 n=normalize(vN),V=uEye-vW;float dist=length(V);V/=dist;vec3 c=vC;float m=vM.x,em=0.,wet=0.,near=smoothstep(95.,30.,dist);
if(uK==1&&m>-5.6&&m<-4.4||uK==1&&(m<-5.6||m==0.)){vec3 ob=vec3(vO.x,vO.y-.5,vO.z),ds=(.5-abs(ob))*vZ,on=step(ds,min(ds.yzx,ds.zxy));vec3 r=vec3(min(.11,.3*min(vZ.x,min(vZ.y,vZ.z))));vec3 k=smoothstep(r,vec3(0.),ds)*(1.-on);n=normalize(n+rot(sign(ob)*k)*.75);c*=1.+.16*max(k.x,max(k.y,k.z))*near;}
vec2 tp=abs(vN.y)>.7?vW.xz:abs(vN.x)>abs(vN.z)?vW.zy:vW.xy;
if(uK==2){float d=length(vO-vec3(0.,.5,0.))*2.;c*=mix(.42,1.18,smoothstep(.1,1.,vO.y*.7+d*.35))*(.86+.28*hs(floor(vU*3.)+floor(vO.xz*9.)));c=mix(c,c*vec3(1.22,1.12,.7),.35*hs(floor(vW.xz*3.+vW.y*2.)));}
else if(uK==3)c*=mix(.6,1.15,vU.y)*(1.-.25*smoothstep(.1,.0,abs(vU.x)));
else if(uK==4)c*=mix(.62,1.32,vU.y);
else if(uDyn<.5&&near>0.){vec3 c0=c;
if(m==-8.){float v=vW.y*2.6,a=uK==5?atan(vO.z,vO.x)*7.:tp.x*1.9+floor(v)*.5;float f=fract(v),g=fract(a)-.5;c*=(.74+.36*f)*(1.-.5*g*g*2.)*(.9+.2*hs(vec2(floor(a),floor(v))));n=normalize(n+vec3(0.,-.25*(f-.5),0.));}
else if(m==-9.){vec2 w=vZ.y>max(vZ.x,vZ.z)?tp.yx:vZ.x>vZ.z==(abs(vN.x)<.7)?tp.xy:tp.yx;c*=.78+.24*ns(w*vec2(1.3,15.))+.14*ns(w*vec2(4.,42.));}
else if(m==-10.){c*=.9+.15*ns(tp*1.1)+.07*ns(tp*7.);if(abs(vN.y)<.5)c*=mix(.86,1.,smoothstep(0.,1.3,vO.y*vZ.y));}
else if(m==-11.)c*=.88+.12*sin(tp.x*48.)*sin(tp.y*48.)+.1*ns(tp*2.);
c=mix(c0,c,near);}
if(m==-7.){vec2 p=vW.xz*1.1;float a=ns(p+vec2(uT*.35,uT*.2)),b2=ns(p*1.7-vec2(uT*.3,-uT*.25));float ca=pow(1.-abs(a-b2),9.);c=mix(c*.62,c*1.15+.05,ca)+vec3(.55,.75,.7)*ca*.28;n=normalize(vec3((a-.5)*.22,1.,(b2-.5)*.22));wet=.5;}
if(m<-.5&&m>-1.5){if(uCloud>.5){float f=fb(vW.xz*.022+uT*.02),e=fb(vW.xz*.06-uT*.015);c=mix(uHor*.8,vec3(1.,.97,1.),smoothstep(.25,.75,f*.7+e*.4));c*=mix(1.,.42,uNight);em=1.;}
else{vec2 p=vW.xz*.35;n=normalize(vec3(ns(p+uT*.7)-ns(p.yx*1.3-uT*.6),5.,ns(p*1.7-uT*.5)-ns(p.yx+uT*.4)));float r=length(vW.xz);c=mix(c*1.7+.06,c,smoothstep(62.,92.,r));float foam=smoothstep(.55,.75,ns(vec2(atan(vW.z,vW.x)*22.,r*.5-uT*.5)))*smoothstep(74.,64.,r);c=mix(c,vec3(.95),foam*.7);}}
else if(m<-1.5&&m>-2.5){float f=fb(vW.xz*.16),f2=ns(vW.xz*2.3);c*=.74+.42*f+.13*f2+.07*hs(floor(vW.xz*9.));if(c.g>c.r)c=mix(c,c*vec3(1.16,1.07,.66),smoothstep(.45,.7,ns(vW.xz*.23+9.))*.5);}
else if(m<-2.5&&m>-3.5){vec2 q=vW.xz*.5;float k=mod(floor(q.x)+floor(q.y),2.);c=mix(uFA,uFB,k);vec2 e=abs(fract(q)-.5);c*=1.-.26*smoothstep(.475,.495,max(e.x,e.y))*near;float vn=abs(ns(vW.xz*.9+3.*ns(vW.xz*.7+k*7.))-.5);c*=(1.-.06*smoothstep(.06,.0,vn)*near)*(.95+.09*hs(floor(q)));wet=.12;}
else if(m<-4.5&&m>-5.5&&vO.z>.49){vec4 t=texture(uSign,vec2(vO.x+.5,1.-vO.y));c=mix(c,t.rgb*t.rgb,t.a);em=t.a*uNight*1.2;}
float sh=1.;vec3 s=vS.xyz*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){float b=s.z-.0017;sh=0.;float a=6.28*dith(gl_FragCoord.xy);mat2 rr=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS);sh+=texture(uSh,vec3(s.xy+rr*vec2(cos(float(i)*2.4),sin(float(i)*2.4))*sqrt(f)*.0015,b));}sh/=float(TAPS);}
float nd=dot(n,uSun);if(uK>1&&uK<5)nd=mix(nd,abs(nd),.6)*.8+.2;float d=max(nd,0.)*sh;vec3 amb=mix(uHor*.36+uSunC*.07,uTop*.62+vec3(.1,.09,.1),n.y*.5+.5);amb*=mix(.72,1.,smoothstep(-.1,2.2,vW.y))*mix(1.,.62,uNight);
vec3 L=amb*.92+uSunC*vec3(1.04,.98,.88)*d*mix(1.7,.32,uNight);if(uK>1&&uK<4)L+=uSunC*vec3(.5,.62,.1)*pow(max(dot(-V,uSun),0.),3.)*sh*mix(.6,.1,uNight);
if(vW.y<uBy&&vW.x>uBox.x&&vW.z>uBox.y&&vW.x<uBox.z&&vW.z<uBox.w)L+=vec3(1.,.66,.36)*uWarm*(.35+.75*uNight);
vec3 col=c*L;float fr=pow(clamp(1.-dot(n,V),0.,1.),4.);col+=skyc(reflect(-V,n))*fr*(m<-.5&&m>-1.5?.75:.13);
if(m<-.5&&m>-1.5&&uCloud<.5){vec3 h=normalize(V+normalize(vec3(.5,.13,-1.)));col+=uSunC*pow(max(dot(n,h),0.),180.)*2.;}
if(wet>0.){vec3 h=normalize(V+uSun);col+=skyc(reflect(-V,n))*(wet*.45+wet*1.4*fr)+uSunC*pow(max(dot(n,h),0.),90.)*sh*wet*2.;}
if(m==0.&&uDyn>.5){float rm=pow(clamp(1.-dot(n,V),0.,1.),2.5);col+=c*uSunC*rm*.35;}
float gl2=0.;
if(m>9.){float on=step(vW.y,uLitY)*(.25+.75*uNight);float fl=.7+.3*hs(floor(vW.xz*.7)+floor(vW.y));col=mix(col+skyc(reflect(-V,n))*.35,vec3(1.,.55,.17)*1.25*fl,on);gl2=on*.55*uNight;}
else if(m>0.){col=mix(col,c*(.7+m),min(1.,m*(.45+.55*uNight)));gl2=m>.45?min(1.,m)*mix(.22,.95,uNight):0.;}
if(em>0.)col=mix(col,c,min(em,.92));
float f=1.-exp(-pow(dist*.0023,1.7));col=mix(col,skyc(normalize(vec3(-V.x,max(-V.y,.0),-V.z))),f);
col=clamp(col,0.,8.);if(!(col.r>=0.&&col.g>=0.&&col.b>=0.))col=uHor;o=vec4(tone(col),gl2*(1.-f));}`.replace(/TAPS/g,small?'5':'9');
const VD=VS.replace('gl_Position=uVP','gl_Position=uL'),FD=HEAD+`flat in vec2 vM;in vec2 vU;uniform int uK;`+CUT+`uniform float uFade[16];void main(){int gi=int(vM.y+.5);if(gi>0&&uFade[gi]>.5||vM.x<-.5&&vM.x>-1.5||cut())discard;}`;
const VQ=HEAD+`out vec2 u;void main(){u=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(u,1.,1.);}`;
const FQ=HEAD+SKYF+`in vec2 u;uniform vec3 uX,uY,uZ;out vec4 o;void main(){vec3 d=normalize(uX*u.x+uY*u.y+uZ);vec3 c=skyc(d);vec3 sd=normalize(vec3(.5,.13,-1.));float a=dot(d,sd);
c=mix(c,mix(vec3(1.6,1.2,.8),vec3(1.2,1.2,1.35),uNight),smoothstep(.9975,.9982,a));c+=uSunC*.25*pow(max(a,0.),60.);
if(d.y>0.){vec2 p=d.xz/(d.y+.16);float f=fb(p*1.1+uT*.008);float k=smoothstep(.48,.78,f)*smoothstep(0.,.14,d.y);c=mix(c,mix(vec3(1.05,.98,.95),uHor*.7,uNight)+uSunC*.12,k*.8);
vec2 q=d.xz/(d.y+.4)*150.;float s=step(.988,hs(floor(q)))*smoothstep(.4,.0,length(fract(q)-.5));c+=s*uNight*smoothstep(.05,.3,d.y)*(1.-k)*1.3;}
o=vec4(tone(c),.35*smoothstep(.997,.999,a));}`;
const VPt=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 uVP;uniform float uPx;out vec4 v;void main(){gl_Position=uVP*vec4(a.xyz,1.);gl_PointSize=min(220.,abs(a.w)*uPx/gl_Position.w);v=vec4(b.rgb,a.w<0.?-b.a:b.a);}`;
const FPt=HEAD+`in vec4 v;out vec4 o;void main(){vec2 p=gl_PointCoord-.5;if(v.a<0.){if(abs(p.x)>.42||abs(p.y)>.26)discard;o=vec4(v.rgb,1.);return;}float d=max(0.,1.-length(p)*2.);o=vec4(v.rgb*(d*d*d+d*.12)*v.a,0.);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
const PM=prog(VS,FS),PD=prog(VD,FD),PQ=prog(VQ,FQ),PP=prog(VPt,FPt);
/* unit meshes, base at y=0 */
const tri=(o,a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=hypot(...n)||1;for(const p of[a,b,c])o.push(...p,...n.map(v=>v/l))};
const frus=(tx,tz)=>{const o=[],b=[[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]],t=b.map(p=>[p[0]*tx,1,p[2]*tz]);for(let i=0;i<4;i++){const j=(i+1)%4;tri(o,b[i],b[j],t[j]);if(tx||tz)tri(o,b[i],t[j],t[i]);else 0}tri(o,t[0],t[1],t[2]);tri(o,t[0],t[2],t[3]);tri(o,b[2],b[1],b[0]);tri(o,b[3],b[2],b[0]);return o};
const cyl=(n,top)=>{const o=[];for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(t,y,r)=>[cos(t)*r,y,sin(t)*r];const A=p(a,0,.5),B=p(b,0,.5),D=p(a,1,.5*top),E=p(b,1,.5*top),sl=.5*(1-top),nn=t=>{const l=hypot(1,sl);return[cos(t)/l,sl/l,sin(t)/l]};for(const[q,t]of[[A,a],[E,b],[B,b],[A,a],[D,a],[E,b]])o.push(...q,...nn(t));if(top)tri(o,D,[0,1,0],E)}return o};
const sph=()=>{const o=[],n=16,m=10,p=(i,j)=>{const a=i/n*TAU,b=j/m*PI;return[cos(a)*sin(b),cos(b),sin(a)*sin(b)]};for(let i=0;i<n;i++)for(let j=0;j<m;j++)for(const q of[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j),p(i+1,j+1),p(i,j+1)])o.push(q[0]*.5,q[1]*.5+.5,q[2]*.5,...q);return o};
/* the planted things: a ball of leaf cards, an arching frond, a tuft of grass. 8 numbers a corner: place, normal, uv */
let ms=7;const mr=()=>(ms=(ms*16807)%2147483647)/2147483647;
const leafBall=n=>{const o=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=sqrt(1-y*y),a=i*2.39996,d=[cos(a)*r,y,sin(a)*r],k=.33+.13*mr(),c=d.map((v,j)=>v*k+(j==1?.5:0)),u0=[mr()-.5,mr()-.5,mr()-.5],m=d.map((v,j)=>v+u0[j]*1.3),ln=v=>{const l=hypot(...v)||1;return v.map(x=>x/l)},cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],X=ln(cr(m,[u0[1],1,u0[2]])),Y=ln(cr(m,X)),s=.2+.07*mr();const nn=ln([d[0],d[1]+.25,d[2]]);for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])o.push(...c.map((q,j)=>q+(X[j]*u+Y[j]*v)*s),...nn,u,v)}return o};
const frondM=()=>{const o=[],n=7,p=(s,u)=>[u*.5,.62*s-1.05*s*s-abs(u)*.1*(1-s*.4),s-.12*s*s];for(let i=0;i<n;i++)for(const u of[-1,0]){const s=i/n,e=(i+1)/n;for(const[a,b]of[[s,u],[s,u+1],[e,u+1],[s,u],[e,u+1],[e,u]]){const l=hypot(.35*b,1,.9*a-.4);o.push(...p(a,b),.35*b/l,1/l,(.9*a-.4)/l,b,a)}}return o};
const tuftM=()=>{const o=[];for(let i=0;i<9;i++){const a=i*2.4,r=.12+.34*mr(),x=cos(a)*r,z=sin(a)*r,h=.55+.45*mr(),w=.07,dx=cos(a)*.22,dz=sin(a)*.22,sx=-sin(a)*w,sz=cos(a)*w;for(const[px,py,pz,v]of[[x-sx,0,z-sz,0],[x+sx,0,z+sz,0],[x+dx,h,z+dz,1]])o.push(px,py,pz,cos(a)*.3,.95,sin(a)*.3,0,v)}return o};
/* a boulder: a ball pushed in and out, with flat faces */
const rockM=()=>{const q=(i,j)=>{const a=i/9*TAU,b=j/6*PI,k=.42+.11*sin(i%9*2.3+j*1.7)+.05*sin(i%9*5.1);return[cos(a)*sin(b)*k,cos(b)*k+.45,sin(a)*sin(b)*k]},o=[];for(let i=0;i<9;i++)for(let j=0;j<6;j++){if(j<5)tri(o,q(i,j),q(i+1,j+1),q(i,j+1));if(j)tri(o,q(i,j),q(i+1,j),q(i+1,j+1))}return uv0(o)};
/* a turned shape from [radius, height] pairs, smooth all round: bodies, skirts, hair */
const lathe=(P,n=14)=>{const o=[],N=P.map((p,i)=>{const a=P[max(0,i-1)],b=P[min(P.length-1,i+1)],l=hypot(b[1]-a[1],a[0]-b[0])||1;return[(b[1]-a[1])/l,(a[0]-b[0])/l]});for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++){const v=(k,m)=>{const t=(j+m)/n*TAU;o.push(cos(t)*P[k][0],P[k][1],sin(t)*P[k][0],cos(t)*N[k][0],N[k][1],sin(t)*N[k][0],0,0)};v(i,0);v(i+1,1);v(i,1);v(i,0);v(i+1,0);v(i+1,1)}return o};
function uv0(a){const o=[];for(let i=0;i<a.length;i+=6)o.push(a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],0,0);return o}
const MESH={box:uv0(frus(1,1)),hip:uv0(frus(.72,.3)),pyr:uv0(frus(0,0)),cyl:uv0(cyl(20,1)),disc:uv0(cyl(72,1)),tap:uv0(cyl(14,.55)),con:uv0(cyl(24,0)),sph:uv0(sph()),leaf:leafBall(46),rock:rockM(),frond:frondM(),tuft:tuftM(),
 bod:lathe([[0,0],[.4,.01],[.46,.08],[.5,.22],[.47,.42],[.4,.6],[.36,.72],[.35,.82],[.28,.93],[.14,.99],[0,1]]),skirt:lathe([[0,.02],[.49,0],[.5,.06],[.42,.4],[.31,.75],[.25,1]]),hair:lathe([[.5,0],[.52,.22],[.49,.5],[.38,.79],[.2,.95],[0,1]])},KEYS=Object.keys(MESH),KIND={box:1,leaf:2,frond:3,tuft:4,con:5};
const list=()=>Object.fromEntries(KEYS.map(k=>[k,[]]));
const mkSet=()=>{const s={};for(const k of KEYS){const va=gl.createVertexArray(),ib=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,MESH[k].vb??=(()=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(MESH[k]),gl.STATIC_DRAW);return b})());for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,32,i*12)}gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,2,gl.FLOAT,false,32,24);gl.bindBuffer(gl.ARRAY_BUFFER,ib);let off=0;[3,3,2,3,2].forEach((n,j)=>{const i=j+2;gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,off);gl.vertexAttribDivisor(i,1);off+=n*4});s[k]={va,ib,n:0,v:MESH[k].length/8}}return s};
const up=(set,L,use)=>{for(const k of KEYS){const s=set[k];s.n=L[k].length/13;if(!s.n)continue;gl.bindBuffer(gl.ARRAY_BUFFER,s.ib);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L[k]),use)}};
const draw=(set,u)=>{for(const k of KEYS){const s=set[k];if(s.n){gl.uniform1i(u,KIND[k]||0);gl.bindVertexArray(s.va);gl.drawArraysInstanced(gl.TRIANGLES,0,s.v,s.n)}}};
const stat=mkSet(),dyn=mkSet();
const SM=small?1536:2048,shT=gl.createTexture(),shF=gl.createFramebuffer();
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

/* ---------- finishing: the frame is drawn into a texture, then gets contact shade in the corners, a glow round lamps and a soft edge.
   Any failure here, or a slow phone, falls back to drawing straight to the screen ---------- */
const FA=HEAD.replace('#version 300 es\n','#version 300 es\n')+`in vec2 u;uniform highp sampler2D uD;uniform vec2 uA;uniform vec2 uPix;out vec4 o;
float z(vec2 p){float d=texture(uD,p).r*2.-1.;return 2.*.6*900./(900.6-d*899.4);}
vec3 at(vec2 p){float k=z(p);return vec3((p*2.-1.)*uA*k,k);}
void main(){vec2 p=u*.5+.5;vec3 c=at(p);if(c.z>240.){o=vec4(1);return;}
vec3 a=at(p+vec2(uPix.x,0.))-c,a2=c-at(p-vec2(uPix.x,0.)),b=at(p+vec2(0.,uPix.y))-c,b2=c-at(p-vec2(0.,uPix.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(b,a));
float r=.95/c.z,s=0.,h=6.28*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));for(int i=0;i<9;i++){float f=(float(i)+.6)/9.;float t=h+float(i)*2.4;vec3 v=at(p+vec2(cos(t),sin(t))*r*f/uA*.5)-c;float d2=dot(v,v);s+=max(0.,dot(v,n)-.02*c.z*.1-.02)/(d2+.06)*smoothstep(4.,1.,d2);}
o=vec4(clamp(1.-s*.17,0.,1.));}`;
const FB=HEAD+`in vec2 u;uniform sampler2D uS;uniform vec2 uDir;uniform float uFirst;out vec4 o;void main(){vec2 p=u*.5+.5;vec3 s=vec3(0);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.09);vec4 t=texture(uS,p+uDir*float(i));s+=t.rgb*(uFirst>.5?t.a:1.)*k;w+=k;}o=vec4(s/w,1.);}`;
const FC=HEAD+`in vec2 u;uniform sampler2D uS,uO,uB;uniform vec2 uPix;uniform float uAO,uNight;out vec4 o;void main(){vec2 p=u*.5+.5;vec4 c=texture(uS,p);float a=1.;if(uAO>.5){a=0.;for(int i=0;i<9;i++)a+=texture(uO,p+(vec2(i%3,i/3)-1.)*2.8*uPix).r/9.;a=mix(a,1.,c.a);}
vec3 x=c.rgb*mix(vec3(.3,.24,.32),vec3(1),a);x+=texture(uB,p).rgb*mix(.7,1.25,uNight);x*=1.-.2*smoothstep(.55,1.5,length(u));o=vec4(x,1.);}`;
let PA,PB,PC,post=null,fx=2;
const tex2=(w,h,f,fl)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,fl],[gl.TEXTURE_MAG_FILTER,fl],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return x};
function postSize(w,h){if(post&&post.w==w&&post.h==h)return post;try{PA??=prog(VQ,FA);PB??=prog(VQ,FB);PC??=prog(VQ,FC);
 if(post){post.t.forEach(x=>gl.deleteTexture(x));post.f.forEach(x=>gl.deleteFramebuffer(x));post.r.forEach(x=>gl.deleteRenderbuffer(x))}gl.activeTexture(gl.TEXTURE0);
 const aw=max(1,w>>1),ah=max(1,h>>1),bw=max(1,w>>2),bh=max(1,h>>2),t=[tex2(w,h,gl.RGBA8,gl.LINEAR),tex2(w,h,gl.DEPTH_COMPONENT24,gl.NEAREST),tex2(aw,ah,gl.RGBA8,gl.LINEAR),tex2(bw,bh,gl.RGBA8,gl.LINEAR),tex2(bw,bh,gl.RGBA8,gl.LINEAR)],f=[],r=[gl.createRenderbuffer(),gl.createRenderbuffer()],n=min(4,gl.getParameter(gl.MAX_SAMPLES));
 const fb=fn=>{const x=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,x);fn();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)throw Error('fbo');f.push(x)},col=x=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);
 fb(()=>[[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]].forEach(([k,a],i)=>{gl.bindRenderbuffer(gl.RENDERBUFFER,r[i]);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,k,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r[i])}));
 fb(()=>{col(t[0]);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t[1],0)});for(const i of[2,3,4])fb(()=>col(t[i]));gl.bindFramebuffer(gl.FRAMEBUFFER,null);return post={w,h,aw,ah,bw,bh,t,f,r,tried:0}}catch{fx=0;post=null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return null}}
function finish(nn){const p=post,bt=(u,x,l)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(l,u)},pass=(f,w,h,P)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);gl.useProgram(P.p)},tri3=()=>gl.drawArrays(gl.TRIANGLES,0,3);
 if(!p.tried)while(gl.getError());gl.bindFramebuffer(gl.READ_FRAMEBUFFER,p.f[0]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,p.f[1]);gl.blitFramebuffer(0,0,p.w,p.h,0,0,p.w,p.h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);if(!p.tried){p.tried=1;if(gl.getError()){fx=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return}}
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(ptE);
 if(fx>1){pass(p.f[2],p.aw,p.ah,PA);bt(0,p.t[1],PA.u.uD);const k=Math.tan(.42);gl.uniform2f(PA.u.uA,k*p.w/p.h,k);gl.uniform2f(PA.u.uPix,1.5/p.w,1.5/p.h);tri3()}
 pass(p.f[3],p.bw,p.bh,PB);bt(0,p.t[0],PB.u.uS);gl.uniform2f(PB.u.uDir,1.3/p.bw,0);gl.uniform1f(PB.u.uFirst,1);tri3();pass(p.f[4],p.bw,p.bh,PB);bt(0,p.t[3],PB.u.uS);gl.uniform2f(PB.u.uDir,0,1.3/p.bh);gl.uniform1f(PB.u.uFirst,0);tri3();
 pass(null,cv.width,cv.height,PC);bt(0,p.t[0],PC.u.uS);bt(1,p.t[2],PC.u.uO);bt(2,p.t[4],PC.u.uB);gl.uniform2f(PC.u.uPix,1/p.w,1/p.h);gl.uniform1f(PC.u.uAO,fx>1?1:0);gl.uniform1f(PC.u.uNight,nn);tri3();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST)}
