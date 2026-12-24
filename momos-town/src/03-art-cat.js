/* The original Cat's Room stickers, unchanged from the prototype. */
const ART={
rug:{art(){let s='',n=18;const rx=214,ry=107;
    const ring=(k,f,w,dy=0)=>{let d='';for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,p=[Math.cos(a)*rx*k,Math.sin(a)*ry*k+dy],q=[Math.cos(b)*rx*k,Math.sin(b)*ry*k+dy],m=(a+b)/2;
      d+=(i?'':`M${f1(p[0])} ${f1(p[1])}`)+`Q${f1(Math.cos(m)*rx*k*1.17)} ${f1(Math.sin(m)*ry*k*1.17+dy)} ${f1(q[0])} ${f1(q[1])}`}return pa(d+'Z',f,w)};
    s=ring(1,'#E58FA0',6.5,9)+ring(1,'#FBC3CB',6.5)+ring(.9,'#FFF4E3',0)+ring(.82,'#F9AEBB',0);
    for(let i=0;i<12;i++){const a=(i+.5)/12*6.2832;s+=G(`translate(${f1(Math.cos(a)*rx*.68)} ${f1(Math.sin(a)*ry*.68)}) scale(1 .56)`,paw(0,0,1.05,'#FFF4E3',.95))}
    s+=el(0,0,rx*.5,ry*.5,'#FFE6C9',0)+el(0,0,rx*.5,ry*.5,'none',4,'#FFF4E3','stroke-dasharray="13 9"');return s},
  shade:()=>soft(6,12,246,128,.3)},

sofa:{art(){const c=MINT,cu=['#DDF6EA','#BDE8D6','#A3D9C4'];let s='';
    const foot=(x,y)=>{const p=I(x,y,0);return cyl(p[0],p[1]-3,9,5,14,WOOD[1],WOOD[2])};
    s+=foot(-1.2,2.4)+foot(1.35,2.45)+foot(1.35,-2.4);
    s+=box(-1.55,-2.7,.25,-.5,2.7,3.75,c,30);
    // back cushions
    s+=box(-.75,-1.95,1.7,-.2,0,3.45,cu,24)+box(-.75,0,1.7,-.2,1.95,3.45,cu,24);
    s+=box(-1.25,-2.75,.25,1.5,-1.95,2.65,c,26);
    s+=box(-.6,-1.95,.25,1.4,1.95,1.5,c,14);
    const btn=(y)=>{const p=I(.45,y,2.06);return el(p[0],p[1],7,4,'#8CCBB2',0)};
    s+=box(-.35,-1.95,1.3,1.55,0,2.06,cu,20)+box(-.35,0,1.3,1.55,1.95,2.06,cu,20)+btn(-1)+btn(1);
    s+=box(-1.25,1.95,.25,1.5,2.75,2.65,c,26);
    const q=I(.1,2.75,1.45);s+=G(`translate(${q}) matrix(1 .5 0 1 0 0)`,heart(0,0,17,'#FFF4E3',0));
    return s},
  shade:()=>{const p=I(0,0);return pa(rpoly([I(-1.6,-2.9),I(1.9,-2.9),I(1.9,3.05),I(-1.6,3.05)],30),'#84432A',0,'','opacity=".2"')}},

window:{art(){let sky=
      `<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9DDF6"/><stop offset=".7" stop-color="#E3F5FB"/><stop offset="1" stop-color="#FFF0D6"/></linearGradient>`+
      sh('M-78 96V-62Q-78-104-36-104H36Q78-104 78-62V96Z','url(#sk)',
        el(34,-52,23,25,'#FFE18C',0)+el(34,-52,34,37,'#FFE9A8',0,'','opacity=".45"')+
        `<g fill="#fff"><ellipse cx="-34" cy="-34" rx="27" ry="12"/><ellipse cx="-42" cy="-43" rx="14" ry="12"/><ellipse cx="-24" cy="-46" rx="15" ry="14"/><ellipse cx="36" cy="4" rx="24" ry="9"/><ellipse cx="42" cy="-3" rx="13" ry="10"/></g>`+
        pa('M-90 74Q-52 34-8 62T90 50V120H-90Z','#BFE6C6',0)+pa('M-90 92Q-30 62 20 84T90 78V120H-90Z','#98D2AE',0)+
        pa('M-90-110H90V-92H-90Z','#5E8FB0',0,'','opacity=".16"'));
    const frame=pa('M-78 96V-62Q-78-104-36-104H36Q78-104 78-62V96Z','none',25)+pa('M-78 96V-62Q-78-104-36-104H36Q78-104 78-62V96Z','none',13,'#FFF8EA')+
      pa('M0-100V92M-74-4H74','none',19)+pa('M0-104V94M-78-4H78','none',7.500,'#FFF8EA');
    const cur=(m)=>G(`scale(${m} 1)`,sh('M100-116C100-60 98-20 84 18C74 36 82 70 90 108Q106 114 122 108C120 60 118 0 122-116Z','#FBC3CB',
        dark('M112-120H130V120H108Q100 40 112-120Z',.1)+pa('M108-112C106-50 104-10 93 26M96 44C96 70 100 90 104 108','none',4,'#EE9BAA'))+pa('M78 24Q92 34 106 26','none',13)+pa('M78 24Q92 34 106 26','none',6,'#FFE39A'));
    let s=LWALL(sky+frame+cur(1)+cur(-1)+pa('M-134-122H134','none',17)+pa('M-134-122H134','none',7,WOOD[0])+el(-138,-122,9,10,'#FFE39A',5.500)+el(138,-122,9,10,'#FFE39A',5.500));
    s+=box(-.05,-2.05,-2.3,.55,2.05,-2.02,['#FFFDF6','#FBEAD2','#F0D8BA'],7);
    const p=I(.3,.95,-2.02);s+=G(`translate(${p})`,pa('M-13-18C-17-44-9-56 0-56S17-44 13-18Z','#9BD6B2')+pa('M-22-34Q-24-24-12-24M22-42Q24-30 12-30','none',14)+pa('M-22-34Q-24-24-12-24M22-42Q24-30 12-30','none',6,'#9BD6B2')+pa('M0-46v6M-5-32v6M6-30v5','none',3,'#fff')+heart(0,-59,8,'#F78FA2',4)+cyl(0,0,15,6,18,'#C98A62','#F7B48F'));
    return s}},

garland:{art(){const c=['#FBB9C3','#FFE39A','#A8DCC6','#D3C2F0','#BFE6F7'];let s='',b='';
    const W=[[-204,0],[-68,1],[68,2]];let wire='';
    W.forEach(([x,k])=>{const at=t=>[x+136*t,-6+4*30*t*(1-t)];wire+=`M${x}-6Q${x+68} 54 ${x+136}-6`;
      for(let i=0;i<4;i++){const t=.14+i*.24,p=at(t),a=(t<.5?1:-1)*Math.abs(.5-t)*42,f=c[(i+k*4)%5];
        s+=G(`translate(${f1(p[0])} ${f1(p[1])}) rotate(${f1(a)})`,i%2^k%2?
          sh('M-16-2H16L14 26Q0 42-14 26Z',f,dark('M4-4H20V44H4Z',.1),5.500)+heart(0,14,6.500,'#FFF8EA'):
          sh('M-16-2H16L2 36Q0 39-2 36Z',f,dark('M2-4H20V44H0Z',.1),5.500)+el(0,9,4,4,'#FFF8EA',0))}});
    s=pa(wire,'none',5.500)+s;
    [-204,-68,68,204].forEach(x=>b+=G(`translate(${x} -8)`,pa('M0 0C-20-18-32-6-22 4C-32 14-16 22 0 2C16 22 32 14 22 4C32-6 20-18 0 0Z','#F78FA2',5)+el(0,1,6,6,'#FFD3D8',4)));
    return RWALL(s+b)}},

portrait:{art(){
    return RWALL('<g transform="scale(.87)">'+pa('M0-92L-20-68H20Z','none',4.500)+el(0,-92,5,5,'#FFE39A',4)+
      sh('M-44-68H44Q50-68 50-62V62Q50 68 44 68H-44Q-50 68-50 62V-62Q-50-68-44-68Z','#F4C58A',dark('M34-80H60V80H34Z',.12)+lite('M-42 54V-60H30',5,.55))+
      sh('M-34-52H34V52H-34Z','#D8CBF3',el(0,60,62,34,'#C3B1E8',0)+pa('M-34 60Q-30 24 0 24T34 60Z','#F78FA2',5)+el(0,45,5,5,'#FFE39A',3.500),5)+
      face(0,3,.5,{fur:'#FFFaf0',patch:'#F6C48E'})+
      pa('M-15-28L-18-46L-7-38L0-50L7-38L18-46L15-28Z','#FFDF7E',4.500)+'</g>')}},

shelf:{art(){let s='';
    const br=x=>{const a=I(x,0,-.12),b=I(x,.7,-.12),c=I(x,0,-1);return pa(`M${b.join(' ')}Q${a[0]-4} ${a[1]+12} ${c.join(' ')}L${a.join(' ')}Z`,WOOD[2],5.500)};
    s+=br(-1.05)+br(1.15)+box(-1.6,0,-.13,1.6,.85,.13,WOOD,8);
    const bk=[['#FFC9D0','#F9AEBB','#E68B9C',1.25],['#FFF0BE','#FFE08A','#EDC566',1.45],['#CDEEDF','#A6DBC5','#82C3A9',1.12],['#E4D8F8','#CDBBEE','#AF9ADB',1.38]];
    bk.forEach((b,i)=>{const x=-1.45+i*.36,p=I(x+.18,.68,.13+b[3]*.6);s+=box(x,.16,.13,x+.36,.68,.13+b[3],b,5,{w:5.5,hl:3})+G(`translate(${p}) matrix(1 .5 0 1 0 0)`,pa('M-3-8H3M-3 0H3','none',3.500,'#FFF8EA'))});
    // little radio
    // trailing plant
    const p=I(.95,.45,.13);
    s+=G(`translate(${p})`,pa('M-20-38C-34-30-36 0-31 24M18-38C36-30 34 6 40 38M4-30C10-10 8 20 6 30','none',5,'#6DB58F')+
      [[-34,-16,30],[-37,4,-20],[-31,26,10],[35,-12,-30],[33,8,24],[41,30,-14],[42,48,8],[8,14,-24],[6,34,14]].map(q=>G(`translate(${q[0]} ${q[1]}) rotate(${q[2]})`,heart(0,0,10.500,'#9BD6B2',4.500))).join('')+
      cyl(0,0,22,10,28,'#FFF8EA','#FFF8EA',pa('M-30-8H30','none',5,'#FBB9C3'))+
      [[-14,-36,-24],[0,-46,6],[15,-37,26],[1,-34,0]].map(q=>G(`translate(${q[0]} ${q[1]}) rotate(${q[2]})`,heart(0,0,13,'#B4E3C6',5))).join(''));
    return s}},

lamp:{art(){
    return el(0,2,40,20,'#D98F9F')+el(0,-5,40,20,'#FBB9C3')+lite('M-25-9Q-14-17 2-18',5,.6)+
      pa('M0-8V-210','none',18)+pa('M0-8V-210','none',7,'#FFF8EA')+
      pa('M24-196V-160','none',4.500)+el(24,-154,6,6,'#F78FA2',4.500)+
      `<linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFEBA6"/><stop offset="1" stop-color="#FFD979"/></linearGradient>`+
      sh('M-32-292C-46-310-54-318-50-296L-68-206Q-66-190 0-186Q66-190 68-206L50-296C54-318 46-310 32-292Q0-300-32-292Z','url(#lg)',
        dark('M22-320H80V-170H34Z',.09)+pa('M-80-210Q0-184 80-210V-170H-80Z','#FFF6D6',0)+pa('M-68-216Q0-196 68-216','none',4,'#E9B95A')+lite('M-39-282L-52-224',7,.75)+
        el(-22,-246,5,6.500,INK,0)+el(22,-246,5,6.500,INK,0)+el(-34,-234,7,4.500,'#F99A8E',0,'','opacity=".7"')+el(34,-234,7,4.500,'#F99A8E',0,'','opacity=".7"'))+
      pa('M0-240Q-1-233-8-235M0-240Q1-233 8-235','none',4)},
  shade:()=>soft(6,4,64,32)},

plant:{art(){
    return leaf(-6,-66,-58,.92,'#86CBA3')+leaf(8,-66,56,.95,'#79C299')+leaf(-6,-70,-26,1.28,'#A5DDB9')+leaf(10,-70,24,1.32,'#8FD1AB')+leaf(2,-64,-2,1.12,'#B9E8C9')+leaf(-8,-58,-82,.66,'#B9E8C9')+leaf(12,-58,80,.68,'#A5DDB9')+
      sh('M-44-70L-36-8Q-34 8 0 10T36-8L44-70Z','#FFF1DC',dark('M16-80H60V20H8Z',.09))+
      sh('M-50-84Q-50-66 0-62T50-84L48-64Q40-48 0-46T-48-64Z','#FFE6C5','',6.500)+
      pa('M-50-82Q-40-96 0-97T50-82Q44-66 0-64T-50-82Z','#A66F4E')+
      el(-15,-28,4.500,5.500,'#4B2E25',0)+el(15,-28,4.500,5.500,'#4B2E25',0)+el(-24,-19,6,4,'#F78FA2',0,'','opacity=".6"')+el(24,-19,6,4,'#F78FA2',0,'','opacity=".6"')+pa('M0-22Q-1-16-6-18M0-22Q1-16 6-18','none',3.500)},
  shade:()=>soft(8,4,72,34)},

table:{art(){const leg=(x,y,h)=>pa(`M${x} ${y}L${x*.86} ${y-h}`,'none',23)+pa(`M${x} ${y}L${x*.86} ${y-h}`,'none',11,WOOD[1]);
    return leg(0,-32,60)+leg(-70,6,80)+leg(70,6,80)+leg(6,38,80)+
      sh('M-116-96V-80A116 58 0 0 0 116-80V-96Z',WOOD[1],dark('M40-100H130V0H40Z',.14))+
      sh(ellD(0,-96,116,58),WOOD[0],pa('M-120-110Q-20-132 120-104M-120-88Q0-104 120-80M-90-64Q10-78 100-58','none',4,'#EDBE86'))+
      el(0,-97,78,39,'#FFF8EA',0)+el(0,-97,78,39,'none',5,'#F9AEBB','stroke-dasharray="2 11" stroke-linecap="round"')+lite('M-98-112Q-74-139-26-146',6,.75)},
  shade:()=>soft(4,6,118,60)},

teapot:{art(){
    return pa('M36-48C66-56 66-14 34-18','none',19)+pa('M36-48C66-56 66-14 34-18','none',7.500,'#BFE6F7')+
      sh('M-38-46C-52-50-52-66-64-68C-68-60-62-24-38-16Z','#BFE6F7',dark('M-70-34H-30V0H-70Z',.1))+
      sh('M-42-38C-42-64-22-72 0-72S42-64 42-38C42-10 26 4 0 4S-42-10-42-38Z','#CDECF9',dark('M20-80H60V20H-10Q30 0 20-80Z',.1)+
        pa('M-50-22Q-38-12-25-22T0-22T25-22T50-22V20H-50Z','#FFF8EA',0)+heart(-2,-40,12,'#F78FA2'))+
      pa('M-24-70Q0-86 24-70Q0-60-24-70Z','#FFF8EA',5.500)+el(0,-84,8,8,'#F78FA2',5.500)+lite('M-31-44Q-30-58-19-62',5,.9)+
      G('translate(-30 20)',pa('M18-16C36-20 34 2 17-2','none',13)+pa('M18-16C36-20 34 2 17-2','none',4.500,'#FBB9C3')+
        sh('M-20-26H20V-8Q18 8 0 8T-20-8Z','#FFD3D8',dark('M6-30H24V12H4Z',.12))+el(0,-26,20,8.500,'#FFF8EA',5.500)+el(0,-25,13,4.500,'#D79B68',0))},
  shade:()=>soft(0,8,62,26,.3)},

cake:{art(){
    const berry=(x,y,s=1)=>G(`translate(${x} ${y}) scale(${s})`,pa('M-13-8C-15 6-4 15 0 15S15 6 13-8C8-15-8-15-13-8Z','#F2748A',5.500/s)+pa('M-5-3v2M5-3v2M0 5v2','none',3,'#FFE9B8')+pa('M-9-12Q0-6 9-12M0-10V-18','none',5,'#7CC49A'));
    return el(0,4,52,24,'#F4DDC0')+el(0,-1,52,24,'#FFFDF6')+el(0,-2,41,17,'none',3.500,'#F9AEBB')+
      sh('M-36-44V-8A36 16 0 0 0 36-8V-44Z','#FBDCA4',pa('M-40-30V-19A40 16 0 0 0 40-19V-30A40 16 0 0 1-40-30Z','#F78FA2',0)+dark('M12-50H50V20H12Z',.1))+
      sh('M-36-46A36 16 0 0 1 36-46V-36Q30-25 24-35Q18-20 9-31Q2-18-6-31Q-14-19-21-32Q-28-24-36-36Z','#FFF8F0',dark('M16-66H50V0H16Z',.06))+
      berry(-15,-52,.86)+berry(16,-52,.86)+berry(0,-59,1.05)+lite('M-29-46Q-26-54-18-57',4,.9)},
  shade:()=>soft(3,8,62,27,.3)},

cattree:{art(){const c=['#FFE7D2','#FBD0B4','#EDB797'],plush=['#EADFFB','#D3C2F0','#BBA6E2'];let s='';
    const rope=(x,y0,y1,w=17)=>{let r='';for(let y=y0-4;y>y1;y-=11)r+=`M${x-w} ${y}Q${x} ${y+9} ${x+w} ${y-2}`;
      return sh(`M${x-w} ${y0}V${y1}H${x+w}V${y0}Q${x} ${y0+13} ${x-w} ${y0}Z`,'#F6DDB2',pa(r,'none',4,'#DDB27C')+dark(`M${x+4} ${y1}H${x+40}V${y0+20}H${x+4}Z`,.12))};
    s+=box(-1.3,-1.15,0,1.3,1.15,.34,plush,16);
    const hole=(()=>{const q=I(0,1,1.28);return G(`translate(${q}) matrix(1 .5 0 1 0 0)`,el(0,2,33,37,'#A66F63',6)+el(4,6,25,28,'#8B5850',0)+pa('M-14 10V8M-2 12v-2','none',7,'#FFE39A')+paw(0,-54,.0001,'#fff'))})();
    const side=(()=>{const q=I(1.05,0,1.3);return G(`translate(${q}) matrix(1 -.5 0 1 0 0)`,paw(0,0,1.7,'#FFF4E3',.9))})();
    s+=box(-1.05,-1,.34,1.05,1,2.3,c,18,{});
    s+=hole+side;
    const t=I(0,0,2.3);
    s+=rope(-26,t[1]-4,-240)+rope(30,t[1]+2,-158,14);
    s+=sh('M-8-168V-154A46 23 0 0 0 84-154V-168Z',plush[1],dark('M52-180H90V-100H52Z',.12))+el(38,-168,46,23,plush[0])+
      pa('M66-152V-112','none',4.500)+el(66,-100,13,13,'#FFE39A')+lite('M59-104Q61-108 65-109',4,.9);
    s+=sh('M-78-252V-234A72 35 0 0 0 66-234V-252Z',plush[1],dark('M22-270H80V-150H22Z',.12))+el(-6,-252,72,35,plush[0])+el(-6,-253,52,23,'#FFF4FB',0)+lite('M-64-262Q-50-280-22-283',5,.8);
    return s},
  shade:()=>soft(6,4,150,74,.3)},

kitten:{art(k){const f='#FFFAF0';
    return tail('M26-10C62-6 60 28 48 44C42 54 50 60 56 54',f,14)+
      sh('M-38-8C-42-40-30-62 0-62S42-40 38-8C36 6-36 6-38-8Z',f,dark('M20-60C44-40 34 0-10 8H60V-60Z',.09)+el(26,-26,18,22,'#CFC6E2',0))+
      el(-15,1,12,8,f,5.500)+el(12,2,12,8,f,5.500)+face(-2,-72,.76,{fur:f,patch:'#CFC6E2',closed:k})+
      pa('M-20-39Q-2-29 18-39','none',10)+pa('M-20-39Q-2-29 18-39','none',4.500,'#A6DBC5')+el(-1,-31,6.500,6.500,'#FFE39A',4)},
  shade:()=>soft(0,2,50,22,.28)},

cushion:{art(){
    return G('rotate(-7)',sh('M-46-84Q-52-94-40-92Q0-80 38-94Q50-98 47-86Q38-44 50-6Q53 6 41 3Q0-8-40 5Q-52 8-48-4Q-38-44-46-84Z','#FFE59E',
      dark('M20-100Q34-40 16 10H70V-100Z',.09)+pa('M-60-66L70-92M-60-40L70-66M-60-14L70-40M-60 12L70-14','none',4,'#FFF4CF'))+
      G('translate(-1 -46)',pa('M-26 0C-16-20 10-20 20 0C10 20-16 20-26 0Z','#FFF8EA',5)+pa('M19 0L34-13Q30 0 34 13Z','#FFF8EA',5)+el(-12,-3,3,3.500,'#4B2E25',0)+pa('M0-8Q7 0 0 8','none',3.500)))},
  shade:()=>soft(4,2,56,22,.26)},

sleeper:{art(){const f='#C7CBE2',d='#A9AFCF';
    return sh('M-80-10C-90-54-50-84 4-82C56-82 90-50 80-8C76 10-74 10-80-10Z',f,
        dark('M40-84C80-50 60-4-20 4V20H110V-84Z',.09)+pa('M22-82Q24-66 16-58M44-78Q46-60 38-50M64-66Q64-52 56-44','none',8.500,d)+lite('M2-72Q-16-73-28-68',5,.5))+
      pa('M72-20C60 12 12 14-6 4','none',33)+pa('M72-20C60 12 12 14-6 4','none',20,f)+pa('M2 6L-5 4','none',20,'#FFFAF0')+
      face(-36,-34,.78,{fur:f,stripes:d,muzzle:'#FFFAF0',closed:1,rot:-7})+el(-58,3,13,8,'#FFFAF0',5.500)},
  shade:()=>soft(2,2,98,28,.3)},

tabby:{art(k){const f='#FFC27F',d='#EE9C55',w='#FFF6E8';
    return tail('M-28-14C-74-4-94-34-74-60C-64-74-76-84-84-78',f)+pa('M-86-44L-68-40M-82-66L-66-56','none',7,d)+
      sh('M-36-76C-54-46-60-16-48-2C-38 10 38 10 48-2C60-16 54-46 36-76Z',f,el(0,-34,25,36,w,0)+dark('M30-80C50-40 44 0 6 12H80V-80Z',.09)+pa('M-62-34H-44M-62-20H-46M62-34H44M62-20H46','none',7,d))+
      el(-17,2,17,11,w)+el(17,2,17,11,w)+pa('M-20 0v5M-13 0v5M13 0v5M20 0v5','none',3)+
      face(0,-118,1.02,{fur:f,stripes:d,muzzle:w,closed:k})+
      pa('M-30-72Q0-56 30-72','none',14)+pa('M-30-72Q0-56 30-72','none',7,'#F0768D')+el(0,-60,8.500,8.500,'#FFE08A',5)+pa('M0-60V-55','none',3)},
  shade:()=>soft(-4,3,84,32)},

basket:{art(){
    const yarn=(x,y,r,c,d,a)=>G(`translate(${x} ${y}) rotate(${a})`,sh(ellD(0,0,r,r),c,pa(`M${-r} ${-r*.4}Q0 ${-r*1.05} ${r} ${-r*.4}M${-r} 0Q0 ${-r*.6} ${r} 0M${-r} ${r*.45}Q0 ${-r*.12} ${r} ${r*.45}M${-r*.3} ${r}Q${r*.5} ${r*.4} ${r*.4} ${-r*.3}`,'none',4,d)));
    let w='';for(let r=0;r<4;r++)for(let i=-5;i<6;i++)w+=`M${i*15+(r%2?7:0)-5} ${-44+r*13+ (1-Math.abs(i)/6)*13}h9`;
    return pa('M-40 2C-70 22-34 32-52 42','none',9)+pa('M-40 2C-70 22-34 32-52 42','none',3.500,'#D3C2F0')+
      el(0,-56,60,26,'#B67C50')+yarn(-25,-74,29,'#D3C2F0','#B19BDD',-20)+yarn(27,-72,27,'#FFE39A','#EBC262',24)+yarn(3,-92,28,'#FBB9C3','#E98B9D',8)+
      pa('M34-104L62-134','none',9)+pa('M34-104L62-134','none',4,'#FFF8EA')+el(64,-136,7,7,'#A8DCC6',4.500)+
      sh('M-60-56A60 26 0 0 0 60-56L50-4Q40 14 0 15T-50-4Z','#F0C38C',pa(w,'none',5.500,'#D59F63')+dark('M18-60H70V30H8Z',.11))+
      pa('M-60-56A60 26 0 0 0 60-56','none',15)+pa('M-60-56A60 26 0 0 0 60-56','none',6,'#FBDCAE')},
  shade:()=>soft(4,6,78,34)},

box:{art(k){const c=['#E9BD8B','#EBC293','#D7A573'],f='#8E7C8E',h=1.3,a=.92;let s='';
    const A=I(-a,-a,h),B=I(a,-a,h),C=I(a,a,h),D=I(-a,a,h),ad=(p,x,y)=>[p[0]+x,p[1]+y];
    s+=pa(rpoly([A,B,ad(B,18,-34),ad(A,16,-36)],5),'#DDAE7C')+pa(rpoly([D,A,ad(A,-16,-36),ad(D,-18,-34)],5),'#F3CFA2');
    s+=pa(poly([A,B,C,D]),'#A9764F');
    s+=face(0,-76,.84,{fur:f,muzzle:'#FFF6E8',closed:k,ear:'#F4B3BE'});
    const L=poly([D,C,I(a,a,0),I(-a,a,0)]),R=poly([C,B,I(a,-a,0),I(a,a,0)]);
    s+=sh(rpoly([D,C,B,I(a,-a,0),I(a,a,0),I(-a,a,0)],6),c[1],pa(R,c[2],0)+pa(`M${C.join(' ')}V200`,'none',4,INK,'opacity=".35"')+lite(`M${D[0]+8} ${D[1]+11}L${C[0]} ${C[1]+7}L${B[0]-8} ${B[1]+11}`,4.500,.45));
    const q=I(0,a,.5),r=I(a,0,.56);
    s+=G(`translate(${q}) matrix(1 .5 0 1 0 0)`,heart(0,0,15,'#F78FA2',4.500))+G(`translate(${r}) matrix(1 -.5 0 1 0 0)`,pa('M-22-10C-12-20 6-18 12-8L24-18V8L12-2C4 8-14 6-22-10Z','none',4.500,'#A9764F'));
    s+=pa(rpoly([D,C,ad(C,-26,24),ad(D,-24,22)],6),'#F6D4A9')+pa(rpoly([C,B,ad(B,24,22),ad(C,26,24)],6),'#E9BD8B');
    s+=el(-24,-38,13,9.5,'#FFF6E8',5.500)+el(24,-38,13,9.5,'#FFF6E8',5.500)+pa('M-27-37v5M-21-37v5M21-37v5M27-37v5','none',3);
    return s},
  shade:()=>pa(rpoly([I(-1,-1),I(1.25,-1),I(1.25,1.25),I(-1,1.25)],16),'#84432A',0,'','opacity=".2"')},

bowl:{art(){let k='';[[-25,-37],[-9,-43],[9,-42],[25,-36],[-17,-30],[1,-31],[17,-29],[-2,-47]].forEach(([x,y],i)=>k+=el(x,y,10,8,i%3?'#D9955F':'#E9AC76',4.500));
    return el(0,-30,48,19,'#7DBBD6')+el(0,-30,37,13,'#A66F4E',0)+k+
      sh('M-48-30A48 19 0 0 0 48-30L55-3Q50 17 0 18T-55-3Z','#BFE6F7',dark('M16-40H70V30H4Z',.1)+lite('M-41-14L-45 0',6,.8))+
      G('translate(0 3)',pa('M-20 0C-12-12 6-12 13 0C6 12-12 12-20 0ZM12 0L24-9Q21 0 24 9Z','#FFF8EA',4.500)+el(-10,-2,2.500,3,'#4B2E25',0))},
  shade:()=>soft(4,6,74,30)}
};
