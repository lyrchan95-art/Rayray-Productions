let parts=[];
const HAIR=[0x2a1c18,0x5a3420,0x9a5a2a,0xd9a452,0x3a3a44,0x8a3a22].map(rgb),LIP=rgb(0x9a3038),BLUSH=rgb(0xf09a8a),RED=rgb(0xc8242c),NAVY=rgb(0x24425e),SHOE=rgb(0x2c2228);
/* one figure: turned body or skirt, sleeves with hands, hair, a face that shows the mood, and what the job or the century wears */
function person(L,o,t){const{x,z,a=0,c,sk,hat,boss,vip}=o,w=o.mv||0,ph=t*11+(o.ph||0),sw=sin(ph)*.7*w,y=(o.by??0)+(o.y||0)+abs(cos(ph))*.08*w,sa=sin(a),ca=cos(a),h=o.h||1,c2=o.c2||C.ink,id=floor((o.ph||0)*7)+(o.n?o.n.length:0),
 q=(k,dx,dy,dz,sx,sy,sz,col,rx=0,m=0)=>add(L,k,x+ca*dx+sa*dz,y+dy,z-sa*dx+ca*dz,sx,sy,sz,col,m,a,rx);
 if(o.lie){const r=o.r,p=loc(r,0,S.era==3?-3:-3.2);add(L,'sph',p[0],r.by+.25,p[1],.6,.55,.58,sk);add(L,'hair',p[0]-sin(r.a)*.1,r.by+.42,p[1]-cos(r.a)*.1,.66,.42,.64,HAIR[id%6],0,r.a);return}
 const maid=hat=='maid',bell=hat=='bell',robe=!boss&&!bell&&(maid||S.era>0||hat=='cloche'&&id%2),long=robe&&(S.era==1||S.era==3)&&!maid,top=1.4*h,pant=boss?C.white:bell?NAVY:c2,coat=bell?RED:maid?NAVY:c;
 for(const s of[-1,1]){const l=.66*h,f=long?.35:1;if(!long)q('cyl',s*.16,l,0,.2,-l,.2,robe?sk:pant,sw*s);q('sph',s*.16,l-l*cos(sw*s*f)-.02,-l*sin(sw*s*f)+.07,.25,.2,.42,SHOE)}
 if(robe){q('skirt',0,long?.1*h:.36*h,0,1.02,(long?1:.74)*h,.9,coat);q('bod',0,.72*h,0,.72,.72*h,.56,coat);q('cyl',0,.86*h,0,.66,long?.2:.09,.56,maid?C.white:S.era==2||S.era==3?C.gold:c2)}else{q('bod',0,.5*h,0,.86,.94*h,.66,coat);q('cyl',0,.62*h,0,.79,.09,.63,boss?C.ink:SHOE)}
 if(boss){for(const s of[-1,1])q('box',s*.09,.86,.25,.1,.44,.07,C.ink,-.14);q('sph',0,1.24,.24,.16,.12,.1,RED);q('sph',.22,1.08,.25,.12,.12,.1,RED)}
 if(bell){for(const s of[-1,1])for(let i=0;i<3;i++)q('sph',s*.12,.78+i*.17,.31-i*.02,.075,.075,.06,C.gold,0,.25);for(const s of[-1,1])q('sph',s*.35,1.25*h,0,.3,.14,.32,C.gold)}
 if(maid){q('box',0,.42*h,.36,.5,.5*h,.05,C.white,-.12);q('box',0,.92*h,.27,.34,.34,.05,C.white,-.1);if(!o.carry&&!o.lie&&w>.2){q('cyl',.5,.8*h,.32,.05,.6,.05,C.wood,.5);q('leaf',.5,1.2*h,.55,.42,.5,.42,E.cl[2])}}
 for(const s of[-1,1]){const r=o.cheer?2.7+sin(t*9+s+(o.ph||0))*.35:-sw*s*.9-(o.carry?1.15:.06),l=.56*h;q('sph',s*.37,1.12*h,0,.27,.27,.27,coat);q('tap',s*.41,1.27*h,0,.25,-l,.25,coat,r);q('sph',s*.41,1.27*h-l*cos(r)-.09,-l*sin(r),.18,.18,.18,boss||bell?C.white:sk)}
 const hy=top-(o.bow?.14:.02),hr=HAIR[boss?0:id%6];q('cyl',0,top-.12,0,.2,.2,.2,sk);q('sph',0,hy,0,.68,.68,.64,sk);
 q('hair',0,hy+.33,-.045,.75,.41,.72,hr);q('sph',0,hy+.06,-.14,robe?.76:.68,robe?.62:.46,.5,hr);if(robe&&id%3==0)q('sph',0,hy+.5,-.3,.3,.3,.3,hr);
 const blink=sin(t*1.7+id)>.985?.15:1,sad=o.m!=null&&o.m<38;for(const s of[-1,1]){q('sph',s*.135,hy+.3+(1-blink)*.05,.285,.085,.13*blink,.05,C.ink);if(blink==1)q('sph',s*.135+.02,hy+.375,.312,.03,.035,.02,C.white,0,.3);q('sph',s*.225,hy+.21,.235,.11,.07,.05,BLUSH);q('sph',s*.34,hy+.26,0,.1,.14,.1,sk)}
 q('sph',0,hy+.23,.31,.07,.06,.06,sk);if(sad)q('sph',0,hy+.14,.29,.11,.03,.03,LIP);else{q('sph',0,hy+.125,.285,.13,.045,.04,LIP);for(const s of[-1,1])q('sph',s*.065,hy+.145,.28,.04,.035,.03,LIP)}
 if(boss){q('cyl',0,hy+.52,0,.98,.06,.98,C.ink);q('tap',0,hy+1.14,0,.72,-.6,.72,C.ink);q('cyl',0,hy+.56,0,.56,.14,.56,C.gold,0,.2);q('box',0,hy+.17,.31,.24,.05,.06,hr)}
 else if(bell){q('cyl',0,hy+.6,.02,.5,.22,.5,RED);q('cyl',0,hy+.6,.02,.52,.06,.52,C.gold,0,.1);q('sph',0,hy+.79,.02,.1,.1,.1,C.gold)}
 else if(maid){q('leaf',0,hy+.5,.06,.6,.26,.34,C.white);q('sph',0,hy+.44,-.34,.3,.3,.2,C.white)}
 else if(hat=='cloche'){q('hair',0,hy+.36,-.03,.82,.42,.8,c2);q('cyl',0,hy+.36,.01,.94,.05,.94,c2,.06);q('cyl',0,hy+.4,-.01,.83,.09,.81,c);q('leaf',.36,hy+.36,.14,.28,.26,.26,c)}
 else if(hat=='straw')q('con',0,hy+.44,0,1.2,.42,1.2,rgb(0xd9b56a));
 else if(hat=='band'){q('cyl',0,hy+.42,-.02,.755,.07,.72,C.gold,0,.2);q('sph',0,hy+.42,.33,.1,.13,.06,RED,0,.3)}
 else if(hat=='cone'){q('cyl',0,hy+.46,0,1.06,.05,1.06,c);q('con',0,hy+.48,0,.66,.95,.66,c,-.12);q('cyl',0,hy+.5,0,.63,.09,.63,C.gold,0,.2);q('sph',0,hy+1.34,-.14,.14,.14,.14,C.glow,0,.8)}
 if(o.bag){q('box',.66,.14,0,.26,.5,.75,o.bc);for(const s of[-1,1])q('box',.66,.13,s*.2,.28,.52,.07,C.dark);q('box',.66,.64,0,.06,.1,.25,C.dark)}
 if(vip)q('sph',0,hy+1.6+sin(t*3)*.08,0,.26,.26,.26,C.gold,0,1)}
/* particles: size<0 paper flake, size>0 additive glow */
const spark=(x,y,z,vx,vy,vz,sz,c,life,gv=-9,dr=1.5)=>{if(parts.length<1100)parts.push({x,y,z,vx,vy,vz,s:sz,c,l:life,m:life,g:gv,d:dr})};
const burst=(x,y,z,c,n=70,s=13)=>{for(let i=0;i<n;i++){const a=R(0,TAU),b=Math.acos(R(-1,1)),v=s*R(.75,1);spark(x,y,z,v*sin(b)*cos(a),v*cos(b),v*sin(b)*sin(a),R(1,1.9),c,R(1.1,2),-4,1.3)}};
const confetti=(x,y,z,n)=>{for(let i=0;i<n;i++)spark(x,y,z,R(-6,6),R(6,13),R(-6,6),-.32,pick([...E.cl,C.gold]),R(2,4),-6,1.6)};

