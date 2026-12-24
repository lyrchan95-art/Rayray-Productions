/* HOUSE 3. Living Room + Pool, Music / Star Room, Beach Deck at Sunset */
const recIt=(i,j,p)=>{let s='';['#F9AEBB','#8FD8D2','#FFE08A','#C3B1F0','#F2955E','#BFE6F7'].forEach((c,k)=>{if((i*2+j+k)%5)s+=p(-.42+k*.15,rr(-5,-42,10,42,2,c,3.5))});return s};
const lounger=(S,c,cu)=>{let s=[[-.45,1.5],[.45,1.5],[.45,-1]].map(q=>bx(S,q[0]-.08,q[0]+.08,q[1]-.08,q[1]+.08,0,.6,c,3,{w:5,hl:2})).join('');
  s+=pa(poly([pt(S,-.62,-1.85,2),pt(S,.62,-1.85,2),pt(S,.62,-.55,.7),pt(S,-.62,-.55,.7)]),cu[0])+[.33,.66].map(t=>{const y=-1.85+1.3*t,z=2-1.3*t;return pa(`M${pt(S,-.55,y,z).join(' ')}L${pt(S,.55,y,z).join(' ')}`,'none',9,cu[2])}).join('');
  return s+bx(S,-.65,.65,-.6,1.8,.5,.82,cu,10)+[0,.6,1.2].map(y=>pa(poly([pt(S,-.6,y,.82),pt(S,.6,y,.82),pt(S,.6,y+.25,.82),pt(S,-.6,y+.25,.82)]),cu[2],0)).join('')};
const drink=(f,x='')=>pa('M10-44L22-72','none',9)+pa('M10-44L22-72','none',4,'#FFFDF6')+sh('M-18-50H18L13-2Q0 6-13-2Z',f,lite('M-10-40L-8-14',5,.7),5.5)+el(0,-50,18,6,'#FFFDF6',5)+x;
const parasol=(a,b,H=250)=>pa(`M0 0V${-H}`,'none',15)+pa(`M0 0V${-H}`,'none',6,'#FFFDF6')+sh(`M-104 ${-H+42}C-84 ${-H-14}-36 ${-H-26} 0 ${-H-26}S84 ${-H-14} 104 ${-H+42}Q78 ${-H+58} 52 ${-H+46}Q26 ${-H+62} 0 ${-H+48}Q-26 ${-H+62}-52 ${-H+46}Q-78 ${-H+58}-104 ${-H+42}Z`,a,pa(`M-52 ${-H+46}C-46 ${-H}-18 ${-H-26} 0 ${-H-28}C18 ${-H-26} 46 ${-H} 52 ${-H+46}Q26 ${-H+62} 0 ${-H+48}Q-26 ${-H+62}-52 ${-H+46}Z`,b,0)+pa(`M0 ${-H+48}C-8 ${-H+10}-4 ${-H-20} 0 ${-H-28}C18 ${-H-26} 46 ${-H} 52 ${-H+46}Q26 ${-H+62} 0 ${-H+48}Z`,a,0)+dark(`M40 ${-H-30}H120V${-H+70}H60Q86 ${-H+20} 40 ${-H-30}Z`,.1))+el(0,-H-28,8,8,b,5);
const guitar=(c,d)=>pa('M0-60V-150','none',19)+pa('M0-60V-150','none',8,WOOD[1])+rr(-12,-172,24,28,6,d,5.5)+sh('M0-78C-24-80-28-58-20-46C-40-36-40 4 0 6S40-36 20-46C28-58 24-80 0-78Z',c,dark('M10-84H50V20H-6Q34-10 10-84Z',.1),6)+el(0,-34,12,12,'#8B5850',4.5)+pa('M-4-34V-150M4-34V-150','none',1.8,'#FFFDF6')+rr(-13,-14,26,7,3,d,3.5);
const drumK=(x,y,rx,h,c,t='#FFFDF6')=>put([x,y],cyl(0,0,rx,rx*.46,h,t,c,pa(`M${-rx} -8Q0 ${rx*.46-4} ${rx} -8`,'none',5,'#FFE39A')));
const cymb=(x,y,h)=>pa(`M${x} ${y}V${y-h}`,'none',6)+el(x,y-h,34,10,'#FFDF7E',5.5)+el(x,y-h-2,7,4,'#EDC566',3.5);
const trophy=(k=1)=>G(`scale(${k})`,pa('M-18-50C-40-50-36-28-14-28M18-50C40-50 36-28 14-28','none',6)+sh('M-20-58H20C20-34 12-24 5-22V-10H-5V-22C-12-24-20-34-20-58Z','#FFDF7E',lite('M-11-50V-40',5,.8),5.5)+star(0,-42,9,'#FFFDF6')+rr(-16,-10,32,14,4,'#8E7CC9',5));
const surf=(a,b)=>sh('M0-214C34-160 34-40 14 4Q0 12-14 4C-34-40-34-160 0-214Z',a,pa('M-40-70L40-94V-60L-40-36Z',b,0)+pa('M0-210V8','none',4,'#FFFDF6')+flower(0,-136,20,'#FFFDF6','#FFE39A',0)+dark('M12-220H50V20H4Q26-90 12-220Z',.1));
Object.assign(ART,{
moonsofa:floorS(sofa('L',4.7,PAL.lilac,['#F6EFFF','#E6DAFA','#CDBCEE'],{n:2,h:3}),fsh('L',4.7,2.7)),
glasst:floorS(roundT(PAL.white,82,48,'#D9F1FB'),()=>soft(4,6,86,44)),
tvunit:floorS(cab({w:3.6,d:1.1,h:1.4,c:PAL.white,top:PAL.lilac,legs:.15,f:[['D'],['S'],['D']],knob:'#C3B1F0',items:(i,j,p)=>p(0,books(['#F9AEBB','#8FD8D2']),.7)}),fsh('R',3.6,1.1)),
tv:wallS(RWALL(rr(-82,-52,164,104,12,'#6B5A7A',6.5)+sh('M-70-40H70V40H-70Z','#8C93D6',el(30,46,90,30,'#5F64AB',0)+pa(moonD(38,-14,15),'#FFF0B0',0)+star(-40,-20,7,'#FFF6D2')+star(-10,-28,5,'#FFF6D2')+note(-30,20,1,'#FFFDF6'),4)+lite('M-60 28V-30H-20',5,.35))),
seawin:wallS(win('L',220,190,{sky:['#A9C8F6','#D9E8FF','#FFE3EE'],in:pa('M-130 26H130V110H-130Z','#8FC9E8',0)+pa('M-110 44H-60M-20 56H40M60 40H100M-70 74H-20','none',5,'#D9F1FB')+cloud(-50,-44,1)+pa('M40 26L60-20V26ZM66 26V-10L88 26Z','#FFFDF6',0)+pa('M34 28H94L84 42H44Z','#F9AEBB',0),c:'#D3C2F0'})),
moonrug:floorS(ringRug(PAL.lilac,184,()=>star(0,0,17,'#FFFDF6')),()=>soft(6,12,212,108,.26)),
moonlamp:floorS(el(0,2,32,14,PAL.lilac[2])+pa('M0 0V-150','none',15)+pa('M0 0V-150','none',6,'#FFFDF6')+pa(moonD(0,-194,44),'#FFF0B0')+face0(-26,-190),blob(40,20),{glow:[0,-190,340]}),
bigpalm:floorS(palm(.92)+pot(PAL.lilac,42,40),blob(60,28)),
vposter:wallS(frame('R',74,100,'#C3B1F0',el(0,30,50,40,'#8E7CC9',0)+star(0,-28,17,'#FFDF7E')+G('translate(0 22) scale(.42)',mug('rabbit',0,0,1,{fur:'#FFFAF6'})))),
pouf:floorS(sh('M-44-34C-52-12-44 8 0 10S52-12 44-34Z',PAL.rose[0],pa('M-20-40Q-28-12-16 10M20-40Q28-12 16 10','none',4.5,PAL.rose[2])+dark('M16-50H60V20H4Z',.1))+el(0,-36,45,17,'#FFD3D8')+el(0,-37,6,4,PAL.rose[2],3.5),blob(52,24)),
plounger:floorS(lounger('L',PAL.white,PAL.pink),fsh('L',1.4,3.6)),
pparasol:floorS(el(0,2,34,15,'#E4DAEA')+parasol('#C3B1F0','#FFFDF6',236),blob(46,22)),
floatring:floorS(sh('M-62-8A62 30 0 1 0 62-8A62 30 0 1 0-62-8Z','#FBB9C3',[0,1,2,3].map(i=>{const a=i*1.571+.4;return pa(`M0-8L${Math.cos(a)*90} ${-8+Math.sin(a)*46}L${Math.cos(a+.55)*90} ${-8+Math.sin(a+.55)*46}Z`,'#FFFDF6',0)}).join('')+dark('M-70-2Q0 40 70-2V40H-70Z',.1))+el(0,-10,27,12,'#8ED3EC',5.5)+lite('M-46-20Q-32-31-10-33',6,.8),()=>el(4,4,66,28,'#4F9CBF',0,'','opacity=".35"')),
duckfloat:floorS(sh('M-46-18C-46-34-10-26 6-28C24-30 40-44 50-36C52 0 30 10 0 10S-46 4-46-18Z','#FFDF7E',dark('M-50-4Q0 24 56-6V20H-50Z',.1))+el(-28,-48,24,23,'#FFDF7E')+pa('M-54-46L-70-40L-52-34Z','#FFB46B',5)+el(-36,-52,4.5,5.5,'#4B2E25',0)+el(-26,-42,6,4,'#F78FA2',0,'','opacity=".6"')+pa('M4-18Q24-26 32-10Q14 0 4-18Z','#F2CE73',5),()=>el(4,4,52,22,'#4F9CBF',0,'','opacity=".35"')),
minibar:floorS(cab({S:'L',w:2.3,d:1.2,h:2.2,c:PAL.navy,top:PAL.white,legs:.1,f:[['D'],['S']],knob:'#FFE39A',items:(i,j,p)=>p(-.2,bottle('#F9AEBB'),.6)+p(.25,bottle('#8FD8D2'),.6)}),fsh('L',2.3,1.2)),
speaker:floorS(cab({w:1.1,d:1,h:2.7,c:PAL.night,f:[[]],add:b=>onF('R',0,b,.85,el(0,0,19,21,'#C3B1F0',5)+el(0,0,8,9,'#FFFDF6',0))+onF('R',0,b,1.95,el(0,0,12,13,'#FBB9C3',5)+el(0,0,5,5,'#FFFDF6',0))}),fsh('R',1.1,1)),
towels:floorS(['#97DCD5','#FFFDF6','#FBB9C3'].map((c,i)=>{const y=-i*17;return rr(-36,y-18,72,21,9,c,5.5)+pa(`M-26 ${y-8}H20`,'none',3.5,INK,'opacity=".2"')}).join(''),blob(46,20)),
coolcat:pet(critter('cat',{f:'#8E7C8E',w:'#FFF6E8',e:'#F4B3BE',hat:'shades',sc:'#8FD8D2',hold:G('scale(.7)',drink('#FFB46B'))}),{voice:.8}),
bballT:micro(bball(),.85,28), sunglT:micro(pa('M-34-14L-26-24M34-14L42-24','none',6)+rr(-34,-18,30,21,9,'#5F5C9E',5)+rr(4,-18,30,21,9,'#5F5C9E',5)+pa('M-5-10H5','none',6)+lite('M-26-10l6-4M12-10l6-4',4,.8),1,36),
mocktailT:micro(drink('#F9AEBB',el(-14,-54,9,9,'#FFDF7E',4)),.85,22), shellT:micro(shell('#F9C6CF'),1,28), remoteT:micro(G('rotate(-24)',rr(-30,-16,60,20,8,'#6B5A7A',5)+el(-18,-6,4,4,'#F28FA3',0)+[0,1,2].map(i=>el(-2+i*11,-6,3,3,'#FFFDF6',0)).join('')),.95,32),
flopsT:micro(flops('#8FD8D2'),1,38),

piano:floorS(cab({w:4,d:1.3,h:3.3,c:PAL.lilac,top:PAL.white,legs:0,f:[[]],add:b=>bx('R',-1.95,1.95,b-.1,b+.75,1.55,1.85,PAL.white,6)+(()=>{let s='';for(let i=1;i<14;i++){const a=-1.95+i*3.9/14,p=pt('R',a,b+.72,1.85),q=pt('R',a,b,1.85);s+=pa(`M${p.join(' ')}L${q.join(' ')}`,'none',3,INK);if(i%7!==3&&i%7!==0){const r=pt('R',a,b+.38,1.85);s+=pa(`M${r.join(' ')}L${q.join(' ')}`,'none',9,'#6B5A7A')}}return s})()+bx('R',-1.95,-1.7,b-.1,b+.75,0,1.6,PAL.lilac,5)+bx('R',1.7,1.95,b-.1,b+.75,0,1.6,PAL.lilac,5)+onF('R',-.1,b,2.55,rr(-26,-18,52,34,3,'#FFFDF6',4.5)+note(-10,8,.6)+note(8,5,.5))+onF('R',1.4,b,2.6,star(0,0,15,'#FFDF7E',4))+onF('R',-1.5,b,2.6,pa(moonD(0,0,13),'#FFF0B0',4))}),fsh('R',4,2)),
pianostool:floorS(stool(PAL.white,'#C3B1F0',44),blob(42,20)),
drums:floorS(cymb(-86,-10,150)+cymb(92,-6,172)+drumK(-44,-66,30,30,'#F9AEBB')+drumK(24,-70,30,30,'#F9AEBB')+sh('M-52-48A50 50 0 1 0 48-48A50 50 0 1 0-52-48Z','#FBB9C3')+el(-2,-48,38,38,'#FFFDF6',5)+star(-2,-48,20,'#FFDF7E',4)+drumK(-74,-4,30,36,'#8FD8D2')+drumK(74,2,32,42,'#8FD8D2')+pa('M-40 6L-34-10M36 8L30-8','none',8),blob(122,52)),
guitarA:floorS(pa('M-20 4L0-44L22 6','none',9)+G('rotate(5)',guitar('#FFC27F','#B8764F')),blob(36,17)),
bassG:floorS(pa('M-20 4L0-44L22 6','none',9)+G('rotate(-6)',guitar('#C3B1F0','#5F5C9E')),blob(36,17)),
micst:floorS(el(0,2,28,12,'#5F5C9E')+pa('M0 0V-148','none',13)+pa('M0 0V-148','none',4.5,'#E4DAEA')+G('translate(0 -148) rotate(-32)',rr(-8,-8,16,32,6,'#5F5C9E',5)+el(0,-18,15,17,'#E4DAEA',5.5)+pa('M-13-18H13M0-34V-4','none',3)),blob(34,16)),
starrug:floorS(pa((()=>{const p=[];for(let i=0;i<10;i++){const a=-1.571+i*.6283,k=i%2?.6:1;p.push([Math.cos(a)*196*k,Math.sin(a)*100*k+10])}return rpoly(p,26)})(),PAL.butter[2])+pa((()=>{const p=[];for(let i=0;i<10;i++){const a=-1.571+i*.6283,k=i%2?.6:1;p.push([Math.cos(a)*196*k,Math.sin(a)*100*k])}return rpoly(p,26)})(),PAL.butter[1])+pa((()=>{const p=[];for(let i=0;i<10;i++){const a=-1.571+i*.6283,k=i%2?.6:1;p.push([Math.cos(a)*158*k,Math.sin(a)*80*k])}return rpoly(p,22)})(),'none',5,'#FFFDF6','stroke-dasharray="12 11"'),()=>soft(6,12,190,100,.2)),
skywin:wallS(win('L',200,180,{arch:80,sky:['#4D4A87','#6E74BC','#C3B1F0'],in:pa(moonD(40,-34,27),'#FFF0B0',0)+[[-60,-50],[-24,-64],[-46,8],[62,30],[-10,-18],[14,46],[-70,46]].map((q,i)=>star(q[0],q[1],6+i%3*2,'#FFF6D2')).join('')+pa('M-60-50L-24-64L-10-18L-46 8Z','none',2.5,'#FFF6D2','opacity=".7"'),c:'#8E7CC9'})),
stars9:wallS(strand('R',420,['#FFDF7E','#FFF6D2','#D3C2F0'],'star'),{stiff:.45,glow:[0,30,340]}),
neonstar:wallS(RWALL(pa(starD(0,0,46),'none',16,'#FFFDF6')+pa(starD(0,0,46),'none',7,'#F28FD0')+note(-6,14,1.1,'#8FD8D2')),{glow:[0,0,260]}),
goldrec:wallS(frame('R',74,74,'#8E7CC9',el(0,0,31,31,'#FFDF7E',4.5)+el(0,0,21,21,'none',2.5,'#EDC566')+el(0,0,10,10,'#F9AEBB',3.5)+el(0,0,3,3,INK,0))),
recshelf:floorS(cab({S:'L',w:2.6,d:1.1,h:2.6,c:PAL.white,top:PAL.lilac,legs:.12,f:[['S','S'],['S','S']],items:recIt}),fsh('L',2.6,1.1)),
turntable:topS(sh('M-52-30L0-52L52-30V-14L0 10L-52-14Z','#D3A06C',dark('M0-8L60-34V20H0Z',.14))+pa('M-52-30L0-52L52-30L0-6Z','#F4C58A')+el(-6,-30,31,14.500,'#5F5C9E',5)+el(-6,-30,11,5,'#F9AEBB',4)+pa('M34-34L18-22','none',7),56),
telescope:floorS(pa('M0-96L-34 6M0-96L34 6M0-96V14','none',14)+pa('M0-96L-34 6M0-96L34 6M0-96V14','none',5.5,WOOD[1])+G('translate(0 -106) rotate(-28)',rr(-62,-16,84,32,8,'#C3B1F0',6)+rr(18,-22,50,44,9,'#8E7CC9',6)+rr(-80,-10,22,20,5,'#FFDF7E',5.5)+star(-20,0,10,'#FFFDF6')),blob(44,22)),
amp:floorS(cab({S:'L',w:1.6,d:1,h:1.7,c:PAL.navy,f:[[]],add:b=>pn('L',-.62,.62,b,.2,1.15,'#E4DAEA',8,4.5)+onF('L',0,b,.67,pa('M-22-14L-14 14M-8-14L0 14M6-14L14 14','none',3,'#A99FBF'))+[-.4,0,.4].map(a=>onF('L',a,b,1.4,el(0,0,5,5,'#FFDF7E',3.5))).join('')}),fsh('L',1.6,1)),
beanbag:floorS(sh('M-70-14C-78-60-40-104 0-104C44-104 82-56 70-14C60 18-60 18-70-14Z',PAL.coral[1],dark('M20-110H90V30H-10Q60-20 20-110Z',.1)+pa('M-30-94Q-50-50-34 8M26-96Q40-60 30-20','none',4.5,PAL.coral[2])+lite('M-52-52Q-46-78-28-88',6,.5))+el(0,-60,40,18,PAL.coral[0],0)+el(0,-104,10,6,PAL.coral[2],5),blob(82,36)),
disco:wallS(pa('M0-130V-34','none',5)+sh(ellD(0,0,36,36),'#D3C2F0',pa('M-40-12Q0 0 40-12M-40 6Q0 20 40 6M-30-26Q0-18 30-26M-14-38Q-22 0-14 38M14-38Q22 0 14 38','none',3.500,'#8E7CC9')+rr(-12,-22,14,12,1,'#fff',0)+rr(4,2,12,11,1,'#FFDF7E',0)+rr(-26,4,10,10,1,'#F9AEBB',0))+rr(-9,-44,18,10,4,'#FFDF7E',5),{glow:[0,0,240]}),
starcush:floorS(pa(starD(0,-34,50),'#FFDF7E')+eyes(0,-34,12,.9),blob(48,18)),
nplant:floorS(potPlant(PAL.lilac),blob(54,26)),
spotl:wallS(RWALL(pa('M-90-24H90','none',14)+pa('M-90-24H90','none',5,'#E4DAEA')+[[-54,'#F9AEBB',14],[0,'#FFDF7E',0],[54,'#8FD8D2',-14]].map(q=>G(`translate(${q[0]} -14) rotate(${q[2]})`,sh('M-13-6H13L20 26H-20Z','#8E7CC9','',5.5)+el(0,27,20,8,q[1],5))).join('')),{glow:[0,20,280]}),
rabbitSing:pet(small(critter('rabbit',{...RABBIT,wear:'dress',hat:'star',flop:1,hold:G('translate(2 -4) rotate(20)',rr(-5,-4,10,28,4,'#8E7CC9',4.5)+el(0,-12,12,13,'#E4DAEA',5))}),1.06),{voice:1.35}),
phonesT:micro(pa('M-26-14C-26-60 26-60 26-14','none',13)+pa('M-26-14C-26-60 26-60 26-14','none',5,'#C3B1F0')+rr(-36,-24,18,28,8,'#F28FA3',5)+rr(18,-24,18,28,8,'#F28FA3',5),.95,34),
sheetT:micro(G('rotate(-10)',rr(-26,-44,52,46,4,'#FFFDF6',5)+pa('M-18-32H18M-18-22H18M-18-12H18','none',2.5,'#C3B1F0')+note(-8,-12,.62)+note(10,-14,.55)),1,30),
recordT:micro(el(0,-22,30,30,'#5F5C9E',5.5)+el(0,-22,20,20,'none',2,'#8E7CC9')+el(0,-22,10,10,'#FFDF7E',4)+lite('M-20-34Q-14-44-4-46',4,.6),.95,28),
trophyT:micro(trophy(),.95,24),
maracasT:micro([[-14,-18],[14,18]].map((q,i)=>G(`translate(${q[0]} 0) rotate(${q[1]})`,pa('M0 2V-24','none',11)+pa('M0 2V-24','none',4,WOOD[1])+el(0,-36,15,18,i?'#8FD8D2':'#F9AEBB',5)+pa('M-12-36H12','none',4,'#FFFDF6'))).join(''),.95,30),
tambT:micro(el(0,-20,32,20,'#F4C58A',5.5)+el(0,-24,30,17,'#FFFDF6',5)+[-24,0,24].map(x=>el(x,-3-Math.abs(x)*.25,6,4,'#FFDF7E',3.500)).join('')+star(0,-24,9,'#F9AEBB'),.95,34),
teaT9:micro(G('scale(.9)',cup('#C3B1F0','#E9BE86',star(-3,-17,8,'#FFDF7E'))),.9,24),

tikibar:floorS(cab({w:3.7,d:1.3,h:2.3,c:WOOD,top:PAL.honey,f:[['D'],['D'],['D'],['D']],knob:'#F9AEBB'})+[-1.7,1.7].map(a=>bx('R',a-.09,a+.09,-.45,-.27,2.4,5.1,WOOD,3,{w:5,hl:2})).join('')+(()=>{let s='';[[6.1,-.9,4.9,.2],[5.4,-.2,4.3,.95]].forEach(q=>{const A=pt('R',-2.2,q[1],q[0]),B=pt('R',2.2,q[1],q[0]),n=9;let d=`M${A.join(' ')}L${B.join(' ')}L${pt('R',2.35,q[3],q[2]).join(' ')}`;for(let i=0;i<n;i++){const a=2.35-(i+1)*4.7/n,m=pt('R',a+4.7/n/2,q[3],q[2]-.32),e=pt('R',a,q[3],q[2]);d+=`L${m.map(f1).join(' ')}L${e.map(f1).join(' ')}`}let r='';for(let i=1;i<9;i++)r+=`M${pt('R',-2.2+i*.49,q[1],q[0]).join(' ')}L${pt('R',-2.3+i*.52,q[3],q[2]).join(' ')}`;s+=sh(d+'Z','#F4D08E',pa(r,'none',4,'#D9A862'))});return s})(),fsh('R',3.7,1.3)),
palmA:floorS(palm(1.08),blob(56,26)), palmB:floorS(palm(.86),blob(50,24)),
dlounger:floorS(lounger('L',WOOD,PAL.coral),fsh('L',1.4,3.6)), dloungerB:floorS(lounger('L',WOOD,PAL.teal),fsh('L',1.4,3.6)),
dparasol:floorS(el(0,2,32,14,'#D9BFA0')+parasol('#F28FA3','#FFF3DC',250),blob(46,22)),
surfA:floorS(G('rotate(7)',surf('#FFDF7E','#F2955E')),blob(32,14)), surfB:floorS(G('rotate(-5)',surf('#97DCD5','#8E7CC9')),blob(32,14)),
stageB:floorS(bx('R',-1.9,1.9,-1.3,1.3,0,.6,PAL.honey,14)+pn('R',-1.75,1.75,1.3,.1,.5,'#FFF3DC',6,0)+[-1.4,-.7,0,.7,1.4].map(a=>onF('R',a,1.3,.3,star(0,0,9,'#F28FA3'))).join('')+flat(0,0,.62,star(0,0,34,'#FFF3DC')),fsh('R',3.8,2.6)),
smic:topS(ARTmic(),24),
lanternsR:wallS(strand('R',430,['#F28FA3','#FFDF7E','#C3B1F0','#FBAE96'],'lantern'),{stiff:.45,glow:[0,40,380]}),
lanternsL:wallS(strand('L',430,['#FFDF7E','#FBAE96','#F28FA3','#C3B1F0'],'lantern'),{stiff:.45,glow:[0,40,380]}),
campfire:floorS([0,1,2,3,4,5,6].map(i=>{const a=i*.8976;return el(Math.cos(a)*44,Math.sin(a)*20,14,10,'#DDD2D0',5)}).join('')+pa('M-28 2L24-14M-24-14L28 2','none',19)+pa('M-28 2L24-14M-24-14L28 2','none',9,'#B8764F')+pa('M0-100C10-70 34-56 28-26C24-6-24-6-28-26C-32-50-8-60 0-100Z','#FF9F5A')+pa('M2-62C8-46 18-36 14-22C10-12-12-12-14-24C-14-38 0-42 2-62Z','#FFE08A',0),blob(66,30),{glow:[0,-30,380]}),
picnic:floorS(desk('L',3,1.5,1.5,WOOD,'#FBB9C3'),fsh('L',3,1.5)),
cooler:floorS(box(-.8,-.6,0,.8,.6,1.1,PAL.sky,14)+box(-.88,-.68,1.05,.88,.68,1.35,PAL.white,12)+onF('R',0,.6,.55,heart(0,0,11,'#FFFDF6')),fsh('R',1.6,1.2)),
sandcastle:floorS(el(0,2,66,26,'#F6D9A4',5.5)+[[-38,34,18],[38,34,18],[0,62,22]].map(q=>rr(q[0]-q[2],-q[1]-6,q[2]*2,q[1]+8,5,'#FBE3B0',5.5)+pa([-1,0,1].map(i=>`M${q[0]+i*q[2]*.68-4} ${-q[1]-6}v-9h8v9`).join(''),'#FBE3B0',4.5)).join('')+pa('M-9 2V-16Q0-28 9-16V2Z','#C99660',4.5)+put([0,-74],flag('#F28FA3')),blob(74,30)),
bball:topS(bball(),36),
boatw:wallS(LWALL(pa('M0 14V-72','none',9)+pa('M8-68L52-4H8Z','#FFFDF6',5.5)+pa('M-8-54L-38-4H-8Z','#FBB9C3',5.5)+sh('M-58 6H62L44 40H-40Z','#F28FA3',pa('M-70 14H70','none',7,'#FFFDF6')))),
sunbird:wallS(RWALL(pa('M-46-4Q-24-30 0-4Q24-30 46-4Q24-16 4 10H-4Q-24-16-46-4Z','#FFFDF6',5.5)+pa('M-2 10L-10 18','none',5,'#FFB46B')),{pet:1,voice:1.6}),
firebox:floorS(box(-.8,-.6,0,.8,.6,.9,PAL.rose,8)+onF('R',0,.6,.45,star(0,0,14,'#FFDF7E'))+[[-24,'#8FD8D2',-6],[2,'#FFDF7E',2],[28,'#C3B1F0',8]].map(q=>G(`translate(${q[0]} -46) rotate(${q[2]})`,rr(-9,-44,18,48,3,q[1],5)+pa('M-13-42L0-66L13-42Z','#F28FA3',5))).join(''),fsh('R',1.6,1.2)),
towelmat:floorS(matRug(2.9,1.7,PAL.lilac),blob(110,52,.16)),
momoFest:pet(critter('cat',{...MOMO,hat:'party',sc:'#8FD8D2',hold:G('translate(0 4) scale(.72)',cupcake('#FBB9C3'))})),
bearFest:pet(small(critter('bear',{...BEAR,hat:'straw',wear:'scarf',sc:'#FFDF7E',hold:G('translate(2 -4) rotate(16)',pa('M0 26V-6','none',10)+pa('M0 26V-6','none',4,WOOD[1])+el(0,-18,11,15,'#F2748A',5))}),1.12),{voice:.6}),
rabbitFest:pet(small(critter('rabbit',{...RABBIT,wear:'dress',hat:'crown',hold:G('translate(4 20) scale(.42)',guitar('#FFC27F','#B8764F'))}),1.06),{voice:1.35}),
crabT:micro(pa('M-22-14L-36-4M-20-8L-30 4M22-14L36-4M20-8L30 4','none',6)+pa('M-24-24Q-42-28-38-44M24-24Q42-28 38-44','none',6)+el(-39,-46,10,9,'#F2856E',4.5)+el(39,-46,10,9,'#F2856E',4.5)+el(0,-18,28,19,'#F2856E',5.5)+eyes(0,-22,9,.8),.9,34,{pet:1,voice:1.8}),
sstarT:micro(pa(starD(0,-22,30,.5),'#FFB98A',5.5)+eyes(0,-22,8,.65),1,28), sshellT:micro(shell('#C3B1F0'),1,28),
coconutT:micro(pa('M8-40L24-70','none',9)+pa('M8-40L24-70','none',4,'#F9AEBB')+sh('M-28-34C-32 0-16 8 0 8S32 0 28-34Z','#B07F58',pa('M-20-14l8 4M4-6l8-4M-8 0l6 2','none',3,'#8A5A3A'),5.5)+el(0,-34,28,10,'#FFFDF6',5.5)+flower(-18,-42,11,'#F28FA3','#FFE39A',3.5),.95,30),
melonT:micro(plate(34)+put([0,-6],pa('M-28-8L6-50L30-4Q2 6-28-8Z','#F2748A',5)+pa('M-28-8Q2 6 30-4','none',9,'#8CCB9A')+pa('M0-28v3M10-16v3M-6-14v3','none',4)),.95,34),
dflopsT:micro(flops('#F28FA3'),1,38),
icepopT:micro(pa('M0 0V-22','none',11)+pa('M0 0V-22','none',5,WOOD[0])+sh('M-15-20V-48Q-15-64 0-64T15-48V-20Z','#F9AEBB',pa('M-20-36H20V-10H-20Z','#8FD8D2',0)+lite('M-7-48V-40',4,.8),5),1,18),
lanternT:micro(lantern('#C3B1F0',.62),1,24,{glow:[0,-18,180]}),
starjarT:micro(jar('#8C93D6','#FFDF7E',0,50,21)+[[-8,-14],[7,-22],[-4,-32],[9,-8]].map(q=>star(q[0],q[1],6,'#FFF0B0')).join(''),1,26,{glow:[0,-22,170]})
});
function face0(x,y){return el(x-12,y,3.500,4.500,'#4B2E25',0)+el(x+6,y+4,3.500,4.500,'#4B2E25',0)+pa(`M${x-6} ${y+9}Q${x-3} ${y+14} ${x+2} ${y+11}`,'none',3.5)}
function bball(){return sh(ellD(0,-28,32,32),'#FFFDF6',pa('M0-64C-24-50-24-6 0 8L-50 10V-64Z','#F9AEBB',0)+pa('M4-62C28-46 28-10 4 6L20 10L46-30L20-66Z','#8FD8D2',0)+pa('M-4-62C-16-44-16-12-4 6H4C16-12 16-44 4-62Z','#FFDF7E',0)+dark('M20-70H60V20H-10Q36 0 20-70Z',.1),6)+el(-2,-55,7,4.500,'#FFFDF6',4)}
function shell(c){return sh('M0 2C-34-4-34-44-20-46C-14-54-6-54 0-48C6-54 14-54 20-46C34-44 34-4 0 2Z',c,pa('M0 0L-18-42M0 0V-46M0 0L18-42','none',4,'#fff','opacity=".8"'),5.5)+rr(-9,-4,18,10,4,c,4.5)}
function flops(c){return [-20,20].map(x=>put([x,x*.3],el(0,-4,13,22,c,5,INK,'transform="rotate(58 0 -4)"')+pa('M12-10L-4-8L6 4','none',4.5,'#FFFDF6'))).join('')}
function ARTmic(){return el(0,2,20,8,'#5F5C9E',5)+pa('M0 0V-108','none',11)+pa('M0 0V-108','none',4,'#E4DAEA')+el(0,-116,12,14,'#E4DAEA',5.5)+pa('M-11-116H11','none',3)}
