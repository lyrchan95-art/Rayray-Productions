/* MAP ART. Same pen, same light, same projection: one kit unit = one map tile. {s: svg, b: [x, y, w, h]} */
const HOUSE={
/* style(tint colours, lit) -> svg drawn around the plot centre */
cottage(c,lit){const g=lit?'#FFE58A':'#BFE0EE',Z2=2.3,h=1.7,e=.28,x=1.6,y=1.4;let s=bx('R',-1.9,1.9,-1.7,1.7,0,.16,PAL.stone,14);
  s+=bx('R',.75,1.2,-.9,-.45,2.4,4.7,PAL.brick,5,{w:5.5,hl:3});
  s+=box(-x,-y,.1,x,y,Z2+.2,PAL.cream,6);
  s+=pa(poly([I(0,-y-e,Z2+h+.12),I(x+e,-y-e,Z2-.18),I(x+e,y+e,Z2-.18),I(0,y+e,Z2+h+.12)]),c[2]);for(let i=1;i<4;i++){const t=i/4;s+=pa(`M${I((x+e)*t,-y-e,Z2+h+.12-(h+.3)*t).join(' ')}L${I((x+e)*t,y+e,Z2+h+.12-(h+.3)*t).join(' ')}`,'none',4,INK,'opacity=".18"')}
  s+=pa(poly([I(-x,y,Z2-.1),I(x,y,Z2-.1),I(0,y,Z2+h-.12)]),PAL.cream[1],0)+onF('R',0,y,Z2+.5,eyes(0,0,15,1.15));
  const a=I(-x-e,y+e,Z2-.18),b=I(0,y+e,Z2+h+.12),d=I(x+e,y+e,Z2-.18);s+=pa(`M${a.join(' ')}L${b.join(' ')}L${d.join(' ')}`,'none',24)+pa(`M${a.join(' ')}L${b.join(' ')}L${d.join(' ')}`,'none',11.5,c[1]);
  s+=[-.62,.62].map(q=>{const p=I(q,y+e,Z2+h*(1-Math.abs(q)/x)+.05);return pa(`M${p[0]-19} ${p[1]+(q<0?9:-7)}L${p[0]+(q<0?-13:13)} ${p[1]-44}L${p[0]+19} ${p[1]+(q<0?-9:11)}Z`,c[1])+pa(`M${p[0]-8} ${p[1]-3}L${p[0]+(q<0?-9:9)} ${p[1]-28}L${p[0]+9} ${p[1]-3}Z`,'#FFE3E3',0)}).join('');
  s+=onF('R',0,y,.8,sh('M-22 36V-10Q-22-34 0-34T22-10V36Z','#DDA068','')+el(12,6,3.5,3.5,'#FFE39A',3)+heart(0,-12,7,'#FFF4E3'));
  s+=[-1.05,1.05].map(q=>pn('R',q-.28,q+.28,y,1,1.75,g,6,5)+onF('R',q,y,1.37,pa('M0-19V19M-13 0H13','none',3.5,'#FFFDF6'))).join('')+pn('L',-.55,.55,x,.95,1.75,g,6,5)+onF('L',0,x,1.35,pa('M0-20V20M-25 0H25','none',3.5,'#FFFDF6'));
  return s+put(pt('L',0,x+.2,.62),bx('L',-.6,.6,-.12,.12,0,.28,WOOD,3,{w:5,hl:2})+flower(-16,-16,9,'#F9AEBB','#FFE39A',3)+flower(2,-24,9,'#FFFDF6','#FFE39A',3)+flower(18,-30,9,'#FFDF7E','#F2955E',3))+at3(1.35,1.75,0,bushD(20,22,'#97D6AF'))+at3(-1.3,1.8,0,bushD(20,22,'#86CBA3'))},
bakery(c,lit){const g=lit?'#FFE58A':'#BFE0EE',x=1.7,y=1.5;let s=bx('R',-1.95,1.95,-1.75,1.75,0,.16,PAL.stone,14)+box(-x,-y,.1,x,y,2.4,c,6)+box(-x+.12,-y+.1,2.4,x-.12,y-.1,4.35,PAL.cream,6)+box(-x-.08,-y-.08,4.3,x+.08,y+.08,4.55,c,8);
  s+=pn('R',-1.4,.35,y,.55,1.75,g,8,5.5)+put(pt('R',-.95,y,.62),G('scale(.55)',cupcake('#FBB9C3')))+put(pt('R',-.45,y,.62),G('scale(.6)',loaf()))+put(pt('R',.05,y,.62),G('scale(.5)',layerCake()));
  s+=onF('R',.98,y,.88,rr(-21,-40,42,78,8,'#A5683F',5.5)+rr(-13,-31,26,34,5,g,4)+el(12,12,3.5,3.5,'#FFE39A',3));
  for(let i=0;i<8;i++){const a=-1.72+i*.43,q=[pt('R',a,y,2.45),pt('R',a+.43,y,2.45),pt('R',a+.43,y+.55,1.92),pt('R',a,y+.55,1.92)];s+=pa(poly(q)+`M${q[3].join(' ')}q${10} ${20} ${q[2][0]-q[3][0]} ${q[2][1]-q[3][1]}`,i%2?'#FFFDF6':'#F2856E',4.5)}
  s+=[-.9,.1,1.1].map(q=>pn('R',q-.3,q+.3,y-.1,2.95,3.8,g,7,5)+onF('R',q,y-.1,3.37,pa('M0-21V21M-14 0H14','none',3.5,'#FFFDF6'))).join('')+[-.75,.75].map(q=>pn('L',q-.36,q+.36,x-.12,2.95,3.8,g,7,5)).join('')+pn('L',-.9,.9,x,.7,1.75,g,8,5);
  s+=at3(-.95,-.75,4.55,bushD(26,30,'#97D6AF'))+at3(.75,-.35,4.55,G('scale(.62)',pedT(PAL.cream,50,60)+pa('M0-70V-170','none',12)+sh('M-84-140C-70-186-30-200 0-200S70-186 84-140Q56-126 28-138Q0-124-28-138Q-56-126-84-140Z','#97DCD5',pa('M-28-138C-24-172-8-192 0-202C8-192 24-172 28-138Q0-124-28-138Z','#FFFDF6',0))));
  return s+at3(-.55,1.35,4.55,rr(-46,-52,92,54,14,'#FFF3DC',6)+G('translate(0 -8) scale(.82)',croissant()))+at3(1.4,1.95,0,G('scale(.5)',ART.aboard.art()))},
villa(c,lit){const g=lit?'#FFE58A':'#C9E4F6',W=PAL.white;let s=bx('R',-1.95,1.95,-1.85,1.85,0,.16,W,14)+box(-1.75,-1.65,.1,1.1,.55,2.2,W,7)+box(-1.85,-1.75,2.15,1.2,.65,2.4,c,7)+box(-1.6,-1.55,2.35,.2,.2,4,W,7)+box(-1.7,-1.65,3.95,.3,.3,4.2,c,7);
  s+=pn('R',-1.5,.1,.55,.4,1.85,g,8,5.5)+onF('R',-.7,.55,1.12,pa('M-12-36V36M14-36V36','none',4,'#FFFDF6'))+pn('L',-1.35,.2,1.1,.55,1.8,g,8,5.5)+pn('R',-1.35,-.1,.2,2.75,3.65,g,8,5)+pn('L',-1.2,-.2,.2,2.75,3.65,g,8,5);
  s+=at3(.7,-.5,2.4,G('scale(.62)',potPlant(PAL.lilac,0)))+at3(-.7,-.6,4.2,pa('M0 0V-22','none',9)+pa(moonD(0,-56,34),'#FFF0B0')+face0(-20,-53));
  const R=(e,z)=>rpoly([I(-1.4-e,.95-e,z),I(1.3+e,.95-e,z),I(1.3+e,1.7+e,z),I(-1.4-e,1.7+e,z)],12);s+=pa(R(.12,.16),'#FFFDF6',5)+pa(R(-.02,.16),'#8ED3EC',5)+at3(-.5,1.35,.16,G('scale(.42)',ART.floatring.art()));
  return s+at3(1.6,.2,0,G('scale(.5)',palm(1)))+at3(1.55,1.45,.1,G('scale(.42)',parasol('#F9AEBB','#FFFDF6',170)))},
clock(c,lit){const g='#FFE58A',x=1.05;let s=bx('R',-1.8,1.8,-1.7,1.7,0,.16,PAL.stone,14)+box(-1.6,-1.2,.1,1.3,1.2,1.6,PAL.lilac,6)+box(-1.75,-1.35,1.55,1.45,1.35,1.85,c,8)+box(-x,-x,1.8,x,x,5.6,PAL.lilac,6)+box(-x-.15,-x-.15,5.5,x+.15,x+.15,5.8,c,7);
  const t=I(0,0,8.4),a=I(-1.3,1.3,5.75),b=I(1.3,1.3,5.75),d=I(1.3,-1.3,5.75);s+=sh(`M${t.join(' ')}L${a.join(' ')}L${b.join(' ')}L${d.join(' ')}Z`,c[1],pa(`M${t.join(' ')}L${b.join(' ')}L${d.join(' ')}Z`,c[2],0))+pa(`M${t.join(' ')}V${t[1]-26}`,'none',6)+star(t[0],t[1]-36,17,'#FFDF7E',5);
  s+=['R','L'].map(S=>onF(S,0,x,4.6,el(0,0,33,33,c[2],6)+el(0,0,25,25,'#FFF6DC',4)+pa('M0 0V-17M0 0L-12 6','none',4.5)+el(0,0,3,3,INK,0))).join('')+pn('R',-.3,.3,x,2.5,3.4,lit?g:'#BFC4E8',10,5)+pn('L',-.3,.3,x,2.5,3.4,g,10,5);
  return s+onF('R',-.2,1.2,.75,sh('M-20 34V-8Q-20-30 0-30T20-8V34Z','#8E6FA8',el(9,6,3.5,3.5,'#FFE39A',0)))+at3(1.4,1.6,0,bushD(20,22,'#8FA8A0'))+at3(-1.55,1.6,0,bushD(22,24,'#8FA8A0'))}
};
const shadeCol=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return'#'+[n>>16&255,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')};
const tones=h=>[shadeCol(h,.38),h,shadeCol(h,-.13)];
const mapTree=(f,k=1)=>G(`scale(${k})`,el(4,2,34,15,'#4D7A55',0,'','opacity=".22"')+pa('M0 2V-34','none',19)+pa('M0 2V-34','none',9,'#B8875F')+bushD2(0,-72,46,f));
const mapPine=f=>el(4,2,30,13,'#4D7A55',0,'','opacity=".22"')+pa('M0 2V-20','none',17)+pa('M0 2V-20','none',7,'#B8875F')+[[0,40],[-26,34],[-50,26]].map(q=>sh(`M0 ${q[0]-66}L${q[1]} ${q[0]-18}Q0 ${q[0]-6} ${-q[1]} ${q[0]-18}Z`,f,dark(`M8 ${q[0]-80}H60V${q[0]}H0Z`,.12),6)).join('');
const PROP={
  tree1:{s:mapTree('#97D6AF'),b:[-60,-140,120,160]},tree2:{s:mapTree('#B4DF9E',.86),b:[-55,-125,110,145]},cherry:{s:mapTree('#FBC3CF',.95),b:[-60,-135,120,155]},pine:{s:mapPine('#7FC49B'),b:[-50,-130,100,150]},
  bush:{s:el(3,2,30,12,'#4D7A55',0,'','opacity=".22"')+bushD(26,32,'#97D6AF'),b:[-40,-45,80,62]},
  flowers:{s:[[-20,0,'#F9AEBB'],[4,8,'#FFFDF6'],[22,-3,'#FFDF7E'],[-2,-10,'#C3B1F0']].map(q=>pa(`M${q[0]} ${q[1]}V${q[1]-9}`,'none',4,'#6DB58F')+flower(q[0],q[1]-14,9,q[2],'#FFE39A',3)).join(''),b:[-38,-42,78,62]},
  rock:{s:sh('M-24 2C-28-16-10-26 4-22C20-22 28-6 24 4Q0 10-24 2Z','#DDD2D0',dark('M8-30H40V20H-6Z',.1)),b:[-34,-34,68,50]},
  palm:{s:el(4,2,30,13,'#A98452',0,'','opacity=".25"')+palm(.62),b:[-85,-170,175,185]},
  shell:{s:G('scale(.5)',shell('#F9C6CF')),b:[-24,-34,48,42]},star:{s:pa(starD(0,-6,15),'#FFB98A',4.5),b:[-24,-28,48,42]},
  umbrella:{s:G('scale(.62)',matRug(1.6,2.4,PAL.sky)+parasol('#F28FA3','#FFFDF6',170)),b:[-80,-138,160,185]},
  lamp:{s:el(0,0,10,5,'#5F5C9E',4.5)+pa('M0 0V-88','none',10)+pa('M0 0V-88','none',4,'#8E7CC9')+sh('M-13-108H13L9-86H-9Z','#FFF0B8','',5)+pa('M-16-108H16L0-122Z','#8E7CC9',5),b:[-26,-132,52,144],glow:-97},
  bench:{s:bx('R',-.42,.42,-.16,.16,.22,.32,WOOD,3,{w:5,hl:2})+bx('R',-.42,.42,-.2,-.12,.42,.72,WOOD,3,{w:5,hl:2})+[-.34,.34].map(a=>pa(`M${pt('R',a,.1,.22).join(' ')}v11`,'none',6)).join(''),b:[-45,-62,90,95]},
  post:{s:pa('M0 0V-34','none',13)+pa('M0 0V-34','none',5.5,WOOD[1])+sh('M-17-60Q-17-70-4-70H12Q20-70 20-60V-36H-17Z','#F28FA3',dark('M4-72H30V-30H2Z',.12),5.5)+pa('M-10-52H4','none',4.5,'#FFFDF6'),b:[-34,-82,68,94]},
  boat:{s:el(0,10,58,17,'#6FB9D3',0,'','opacity=".45"')+pa('M0 4V-84','none',9)+pa('M8-80L48-10H8Z','#FFFDF6',5.5)+pa('M-8-66L-34-10H-8Z','#FBB9C3',5.5)+sh('M-54-6H58L42 20H-38Z','#F28FA3',pa('M-70 0H70','none',7,'#FFFDF6')),b:[-70,-98,140,132]},
  cloud:{s:cloud(0,0,3.4),b:[-105,-95,210,140]},
  lantern:{s:pa('M-46-96Q0-66 46-96','none',4)+[-30,0,30].map((x,i)=>G(`translate(${x} ${-86+(i===1?6:0)}) scale(.5)`,sh('M-15 8H15Q24 24 15 42H-15Q-24 24-15 8Z',['#F28FA3','#FFDF7E','#C3B1F0'][i],'',8))).join(''),b:[-60,-110,120,60]},
  stage:{s:bx('R',-1.1,1.1,-.9,.9,0,.35,PAL.honey,8)+onF('R',0,.9,.17,star(-32,0,8,'#F28FA3')+star(0,0,8,'#F28FA3')+star(32,0,8,'#F28FA3')),b:[-105,-75,210,140]}
};
/* little cars, one drawing per heading: 0 +x, 1 +y, 2 -x, 3 -y */
const carArt=(d,c)=>{const S=d%2?'L':'R',front=d===0||d===1,w=.62,k=.3;let s=el(3,4,40,19,'#5B4A63',0,'','opacity=".22"');
  [[-.36,k-.02],[.36,k-.02]].forEach(q=>{const p=pt(S,q[0],q[1],.1);s+=el(p[0],p[1],8,9.5,INK,0)});
  s+=bx(S,-w,w,-k,k,.12,.52,c,9,{w:5,hl:3})+bx(S,front?-.44:-.3,front?.3:.44,-k+.04,k-.04,.48,.92,[c[0],'#CDE9F6','#B5DAEC'],8,{w:5,hl:3})+[[-.36],[.36]].map(q=>{const p=pt(S,q[0],k+.02,.1);return el(p[0],p[1],7.5,9,'#6B5A66',4)+el(p[0],p[1],2.5,3,'#FFFDF6',0)}).join('');
  if(front){const f=(a,z)=>S==='R'?I(w,a,z):I(a,w,z);s+=[-.17,.17].map(a=>{const p=f(a,.34);return el(p[0],p[1],5,6,'#FFF0B8',3.5)}).join('')}return{s,b:[-55,-72,110,100]}};
const NEIGHBOR={momo:()=>critter('cat',MOMO),bear:()=>small(critter('bear',{...BEAR,wear:'apron'}),1.12),rabbit:()=>small(critter('rabbit',{...RABBIT,wear:'dress',hat:'star',flop:1}),1.06)};
const WALKERS=[()=>critter('chick',{f:'#FFE59E',w:'#FFF6DC',sc:'#F28FA3'}),()=>critter('mouse',{f:'#D9CFE0',sc:'#FFDF7E'}),()=>critter('cat',{f:'#C7CBE2',d:'#A9AFCF'}),()=>critter('cat',{f:'#FFFAF0',patch:'#CFC6E2',sc:'#8FD8D2'}),()=>critter('chick',{f:'#FFFDF6',w:'#fff',sc:'#8FD8D2'})];
