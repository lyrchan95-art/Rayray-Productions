let parts=[];
function person(L,o,t){const{x,z,a=0,c,sk,hat,boss,vip}=o,w=o.mv||0,ph=t*11+(o.ph||0),sw=sin(ph)*.7*w,y=(o.by??0)+(o.y||0)+abs(cos(ph))*.08*w,sa=sin(a),ca=cos(a),q=(k,dx,dy,dz,sx,sy,sz,col,rx=0,m=0)=>add(L,k,x+ca*dx+sa*dz,y+dy,z-sa*dx+ca*dz,sx,sy,sz,col,m,a,rx),h=o.h||1,c2=o.c2||C.ink;
 if(o.lie){const r=o.r,p=loc(r,0,S.era==3?-3:-3.2);add(L,'sph',p[0],r.by+.25,p[1],.55,.55,.55,sk);return}
 for(const s of[-1,1]){q('cyl',s*.17,.72*h,0,.22,-.72*h,.22,boss?C.white:c2,sw*s);q('box',s*.17+0,.72*h-.72*h*cos(sw*s),-.72*h*sin(sw*s)+.06,.24,.13,.38,C.dark)}
 q('tap',0,.62*h,0,.86,.95*h,.62,c);if(boss){q('box',0,.75,.2,.13,.72,.12,C.ink);q('box',0,.45,-.2,.6,.6,.12,c);q('sph',.22,1.2,.24,.13,.13,.13,rgb(0xd9482b))}
 for(const s of[-1,1])q('cyl',s*.4,1.42*h,0,.18,-.66*h,.18,c,o.cheer?2.7+sin(t*9+s+(o.ph||0))*.35:-sw*s*.9-(o.carry?.9:0));
 const hy=(1.5-(o.bow?.16:0))*h;q('sph',0,hy,0,.62,.64,.6,sk);for(const s of[-1,1])q('sph',s*.13,hy+.3,.27,.07,.1,.06,C.ink);
 if(boss){q('cyl',0,hy+.48,0,.95,.07,.95,C.ink);q('cyl',0,hy+.5,0,.58,.62,.58,C.ink);q('cyl',0,hy+.53,0,.6,.13,.6,C.gold,0,.2)}
 else if(hat=='cloche'){q('sph',0,hy+.14,-.04,.74,.6,.74,c2);q('con',0,hy+.3,0,.98,.14,.98,c2,.08);q('cyl',0,hy+.38,-.02,.75,.08,.75,c);q('sph',.33,hy+.36,.12,.2,.2,.2,c)}else if(hat=='straw')q('con',0,hy+.4,0,1.15,.42,1.15,rgb(0xd9b56a));else if(hat=='band'){q('sph',0,hy+.12,-.06,.7,.58,.66,C.ink);q('cyl',0,hy+.38,0,.7,.08,.7,C.gold,0,.2)}else if(hat=='cone'){q('cyl',0,hy+.42,0,1,.06,1,c);q('con',0,hy+.45,0,.62,1.05,.62,c,-.12)}
 else if(hat=='maid'){q('sph',0,hy+.14,-.05,.68,.54,.66,C.wood);q('box',0,hy+.5,.05,.5,.2,.1,C.white);q('box',0,.7,.3,.5,.7,.05,C.white)}else if(hat=='bell'){q('cyl',0,hy+.46,0,.5,.3,.5,rgb(0xd9482b));q('cyl',0,hy+.48,0,.52,.07,.52,C.gold)}
 if(o.bag){q('box',.62,.12,0,.24,.55,.75,o.bc);q('box',.62,.67,0,.06,.1,.25,C.dark)}
 if(vip)q('sph',0,hy+1.6+sin(t*3)*.08,0,.26,.26,.26,C.gold,0,1)}
/* particles: size<0 paper flake, size>0 additive glow */
const spark=(x,y,z,vx,vy,vz,sz,c,life,gv=-9,dr=1.5)=>{if(parts.length<1100)parts.push({x,y,z,vx,vy,vz,s:sz,c,l:life,m:life,g:gv,d:dr})};
const burst=(x,y,z,c,n=70,s=13)=>{for(let i=0;i<n;i++){const a=R(0,TAU),b=Math.acos(R(-1,1)),v=s*R(.75,1);spark(x,y,z,v*sin(b)*cos(a),v*cos(b),v*sin(b)*sin(a),R(1,1.9),c,R(1.1,2),-4,1.3)}};
const confetti=(x,y,z,n)=>{for(let i=0;i<n;i++)spark(x,y,z,R(-6,6),R(6,13),R(-6,6),-.32,pick([...E.cl,C.gold]),R(2,4),-6,1.6)};

