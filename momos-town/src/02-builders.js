/* BUILDERS. Parametric furniture, wall pieces, props and characters.
   S is the wall a piece backs onto: 'R' = right wall (runs along x), 'L' = left wall (runs along y).
   a = along the wall, d = depth into the room, z = height. Every piece is drawn around its own floor anchor (0,0). */
const PAL={wood:WOOD,mint:MINT,pink:PINK,
  cream:['#FFFDF6','#FBEFD9','#EFDCBF'],honey:['#FFE1A8','#FBC877','#EDAE58'],choc:['#D0A07A','#B8875F','#9E6E4A'],
  lilac:['#EADFFB','#D3C2F0','#BBA6E2'],navy:['#959BDB','#757BC4','#5F64AB'],sky:['#D9F1FB','#BFE6F7','#9ED3EB'],
  sage:['#DCEBC8','#C2DAA8','#A8C58C'],coral:['#FFCDBB','#FBAE96','#EC9379'],white:['#FFFFFF','#F7F1F8','#E4DAEA'],
  butter:['#FFF3C4','#FFE59E','#F2CE73'],teal:['#C2EEE9','#97DCD5','#76C4BE'],brick:['#F4BC9C','#E59C78','#D08461'],
  stone:['#EFE7E4','#DDD2D0','#C6B8B9'],rose:['#FBB9C3','#F28FA3','#DD7489'],night:['#7A78B8','#5F5C9E','#4D4A87']};
const pt=(S,a,d,z=0)=>S==='R'?I(a,d,z):I(d,a,z);
const bx=(S,a0,a1,d0,d1,z0,z1,c,r,o)=>S==='R'?box(a0,d0,z0,a1,d1,z1,c,r,o):box(d0,a0,z0,d1,a1,z1,c,r,o);
const pn=(S,a0,a1,d,z0,z1,f,r=7,w=4.5,c=INK)=>pa(rpoly([pt(S,a0,d,z1),pt(S,a1,d,z1),pt(S,a1,d,z0),pt(S,a0,d,z0)],r),f,w,c);
const put=(p,s,k=1)=>G(`translate(${f1(p[0])} ${f1(p[1])})${k!==1?` scale(${k})`:''}`,s);
const onF=(S,a,d,z,s)=>G(`translate(${pt(S,a,d,z).map(f1).join(' ')}) matrix(1 ${S==='R'?.5:-.5} 0 1 0 0)`,s);
const flat=(x,y,z,s)=>G(`translate(${I(x,y,z).map(f1).join(' ')}) matrix(.72 .36 -.72 .36 0 0)`,s);
const onW=(S,s)=>S==='R'?RWALL(s):LWALL(s);
const txt=(x,y,t,z,f=INK,x2='')=>`<text x="${x}" y="${y}" font-size="${z}" font-weight="800" text-anchor="middle" fill="${f}" font-family="ui-rounded,'SF Pro Rounded','Hiragino Maru Gothic ProN','Arial Rounded MT Bold',Nunito,Quicksand,system-ui,sans-serif" ${x2}>${t}</text>`;
const rr=(x,y,w,h,r,f,s=5,c=INK)=>`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${f}" stroke="${s?c:'none'}" stroke-width="${s}"/>`;
const starD=(x,y,r,q=.52,n=5,a0=-1.5708)=>{let p=[];for(let i=0;i<n*2;i++){const a=a0+i*Math.PI/n,k=i%2?r*q:r;p.push([x+Math.cos(a)*k,y+Math.sin(a)*k])}return rpoly(p,r*.18)};
const star=(x,y,r,f,w=0)=>pa(starD(x,y,r),f,w);
const moonD=(x,y,r)=>`M${x+r*.35} ${y-r*.94}A${r} ${r} 0 1 0 ${x+r*.94} ${y+r*.35}A${r*.78} ${r*.78} 0 0 1 ${x+r*.35} ${y-r*.94}Z`;
const eyes=(x,y,g=13,k=1)=>el(x-g,y,4.5*k,5.5*k,'#4B2E25',0)+el(x+g,y,4.5*k,5.5*k,'#4B2E25',0)+el(x-g-8*k,y+8*k,6*k,4*k,'#F78FA2',0,'','opacity=".6"')+el(x+g+8*k,y+8*k,6*k,4*k,'#F78FA2',0,'','opacity=".6"')+pa(`M${x} ${y+5*k}Q${x-1} ${y+10*k} ${x-6*k} ${y+8*k}M${x} ${y+5*k}Q${x+1} ${y+10*k} ${x+6*k} ${y+8*k}`,'none',3.5*k);
const fsh=(S,w,d,e=.22)=>()=>pa(rpoly([pt(S,-w/2-.1,-d/2-.1),pt(S,w/2+e,-d/2-.1),pt(S,w/2+e,d/2+e),pt(S,-w/2-.1,d/2+e)],16),'#84432A',0,'','opacity=".2"');
const blob=(rx,ry,o)=>()=>soft(3,3,rx,ry,o);
const note=(x,y,k=1,f=INK)=>G(`translate(${x} ${y}) scale(${k})`,pa('M5 0V-26L20-31V-6','none',5,f)+el(0,0,6.5,5,f,0)+el(15,-5,6.5,5,f,0));

/* ---- furniture ---- */
/* front spec: columns of cells. D door, W drawer, O oven, S open shelf */
function cab(o){const{S='R',w,d=1.5,h,c,top,legs=0,f=[['D']],knob='#FFE39A',inn='#A8755A',items}=o,a=w/2,b=d/2;let s='';
  if(legs)[[-a+.25,b-.2],[a-.25,b-.2],[a-.25,-b+.25]].forEach(q=>{const p=pt(S,q[0],q[1]);s+=cyl(p[0],p[1],8,4.5,legs*50+4,WOOD[1],WOOD[2])});
  s+=bx(S,-a,a,-b,b,legs,h,c,o.r||13,o.o);
  const z0=legs+.17,z1=h-.17,cw=(w-.24)/f.length,W={D:2,O:2.2,S:1.6,W:1};
  f.forEach((col,i)=>{const A=-a+.12+i*cw+.06,B=A+cw-.12,sum=col.reduce((t,k)=>t+W[k],0);let z=z1;col.forEach((k,j)=>{const hh=(z1-z0)*W[k]/sum,t=z-.05,u=z-hh+.05,m=(A+B)/2;z-=hh;
    if(k==='S'){s+=pn(S,A,B,b,u,t,inn,7,4.5)+pn(S,A+.05,B-.05,b,t-.16,t-.04,'#7A4A38',3,0);if(items)s+=items(i,j,(q,g,k=1)=>put(pt(S,m+q,b,u+.06),g,k))}
    else if(k==='O'){s+=pn(S,A,B,b,u,t,'#FFFDF6',8)+pn(S,A+.18,B-.18,b,u+.18,t-.42,'#8B5850',8,4)+pn(S,A+.32,B-.32,b,u+.24,u+(t-u)*.45,'#FFB46B',6,0)+onF(S,m,b,t-.22,pa(`M${-(B-A)*17} 0H${(B-A)*17}`,'none',9)+pa(`M${-(B-A)*17} 0H${(B-A)*17}`,'none',3.5,'#FFE39A'))}
    else{s+=pn(S,A,B,b,u,t,S==='R'?c[0]:c[1],8,4)+onF(S,k==='W'?m:(i%2?A+.2:B-.2),b,k==='W'?(t+u)/2:(t+u)/2+.15,el(0,0,5.5,5.5,knob,3.5))}})});
  if(top)s+=bx(S,-a-.08,a+.08,-b,b+.14,h,h+.2,top,9);
  return s+(o.add?o.add(b):'')}
const at3=(x,y,z,s)=>put(I(x,y,z),s);
const legsOf=(S,a,b,h,c)=>[[-a,-b],[a,-b],[-a,b],[a,b]].map(q=>bx(S,q[0]-.09,q[0]+.09,q[1]-.09,q[1]+.09,0,h,c,3,{w:5,hl:2})).join('');
const desk=(S,w,d,h,c,cloth)=>legsOf(S,w/2-.2,d/2-.2,h,c)+bx(S,-w/2,w/2,-d/2,d/2,h-.05,h+.2,c,11)+(cloth?pa(rpoly([pt(S,-w*.28,-d/2,h+.2),pt(S,w*.28,-d/2,h+.2),pt(S,w*.28,d/2,h+.2),pt(S,-w*.28,d/2,h+.2)],4),cloth,0)+pn(S,-w*.28,w*.28,d/2,h-.35,h+.2,cloth,6,4):'');
const roundT=(c,r=100,h=78,cloth)=>{const leg=(x,y,H)=>pa(`M${x} ${y}L${x*.86} ${y-H}`,'none',21)+pa(`M${x} ${y}L${x*.86} ${y-H}`,'none',9.5,c[1]),q=r*.5;
  return leg(0,-r*.27,h*.75)+leg(-r*.6,r*.05,h)+leg(r*.6,r*.05,h)+leg(5,r*.33,h)+sh(`M${-r} ${-h-16}V${-h}A${r} ${q} 0 0 0 ${r} ${-h}V${-h-16}Z`,c[1],dark(`M${r*.35} ${-h-20}H${r+10}V20H${r*.35}Z`,.14))+el(0,-h-16,r,q,c[0])+(cloth?el(0,-h-17,r*.68,q*.68,cloth,0)+el(0,-h-17,r*.68,q*.68,'none',4,'#FFF8EA','stroke-dasharray="2 10"'):'')+lite(`M${-r*.85} ${-h-30}Q${-r*.62} ${-h-52} ${-r*.24} ${-h-59}`,6,.75)};
const pedT=(c,r=70,h=92)=>el(0,2,r*.52,r*.26,c[2])+pa(`M0 0V${-h}`,'none',19)+pa(`M0 0V${-h}`,'none',8,c[1])+sh(`M${-r} ${-h-10}V${-h}A${r} ${r/2} 0 0 0 ${r} ${-h}V${-h-10}Z`,c[2])+el(0,-h-10,r,r/2,c[0])+lite(`M${-r*.8} ${-h-20}Q${-r*.55} ${-h-39} ${-r*.2} ${-h-43}`,5,.8);
const chair=(S,c,cu)=>legsOf(S,.5,.5,1,c)+bx(S,-.62,.62,-.66,-.46,1,2.75,c,14,{w:6})+pn(S,-.4,.4,-.46,1.5,2.4,cu,10,4)+bx(S,-.65,.65,-.6,.65,.95,1.25,[cu,c[1],c[2]],14,{w:6});
const stool=(c,cu,h=58)=>pa(`M-24 4L-17 ${-h}M24 4L17 ${-h}M0 14V${-h}`,'none',17)+pa(`M-24 4L-17 ${-h}M24 4L17 ${-h}M0 14V${-h}`,'none',7,c[1])+sh(`M-38 ${-h-12}V${-h}A38 19 0 0 0 38 ${-h}V${-h-12}Z`,c[2])+el(0,-h-14,38,19,cu)+lite(`M-26-${h+20}Q-16-${h+27} 0-${h+28}`,5,.7);
function sofa(S,w,c,cu,o={}){const a=w/2,n=o.n||2,iw=w-1.6,cw=iw/n;let s='';
  [[-a+.3,1.2],[a-.3,1.2],[a-.3,-.9]].forEach(q=>{const p=pt(S,q[0],q[1]);s+=cyl(p[0],p[1]-3,9,5,14,WOOD[1],WOOD[2])});
  s+=bx(S,-a,a,-1.35,-.5,.25,o.h||3.3,c,28);for(let i=0;i<n;i++)s+=bx(S,-iw/2+i*cw,-iw/2+(i+1)*cw,-.7,-.2,1.6,(o.h||3.3)-.25,cu,22);
  s+=bx(S,-a,-a+.8,-1.2,1.4,.25,2.4,c,24)+bx(S,-iw/2,iw/2,-.6,1.3,.25,1.4,c,12);for(let i=0;i<n;i++)s+=bx(S,-iw/2+i*cw,-iw/2+(i+1)*cw,-.35,1.45,1.2,1.95,cu,18);
  return s+bx(S,a-.8,a,-1.2,1.4,.25,2.4,c,24)+(o.add||'')}
function bed(S,w,l,c,q,o={}){const a=w/2,b=l/2;let s=bx(S,-a-.1,a+.1,-b-.2,-b+.1,0,3.4,c,34)+pn(S,-a+.25,a-.25,-b+.1,1.5,3.05,c[0],24,4);
  s+=bx(S,-a,a,-b+.1,b,.25,.95,c,10)+bx(S,-a+.05,a-.05,-b+.1,b-.08,.85,1.5,PAL.cream,18);
  s+=bx(S,-a+.3,-.08,-b+.25,-b+1.15,1.45,1.95,PAL.white,18)+bx(S,.08,a-.3,-b+.25,-b+1.15,1.45,1.95,PAL.white,18);
  let pat='';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0){const p=S==='R'?[-a+.45+(i+.5)*(w-.9)/4,-b+1.7+(j+.5)*(l-2)/4]:[-b+1.7+(j+.5)*(l-2)/4,-a+.45+(i+.5)*(w-.9)/4];pat+=flat(p[0],p[1],1.72,(o.m||((x)=>heart(0,0,15,'#FFF8EA')))(0))}
  return s+bx(S,-a-.04,a+.04,-b+1.4,b+.04,.6,1.72,q,20)+pat+bx(S,-a-.1,a+.1,b,b+.22,0,1.3,c,18)}
/* ---- rugs ---- */
function ringRug(c,rx=200,m){let s='',n=18;const ry=rx/2,ring=(k,f,w,dy=0)=>{let d='';for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,u=(a+b)/2,p=(t,z)=>`${f1(Math.cos(t)*rx*k*z)} ${f1(Math.sin(t)*ry*k*z+dy)}`;d+=(i?'':'M'+p(a,1))+`Q${p(u,1.15)} ${p(b,1)}`}return pa(d+'Z',f,w)};
  s=ring(1,c[2],6.5,9)+ring(1,c[1],6.5)+ring(.88,'#FFF6E6',0)+ring(.8,c[0],0);for(let i=0;i<10;i++){const a=(i+.5)/10*6.2832;s+=G(`translate(${f1(Math.cos(a)*rx*.62)} ${f1(Math.sin(a)*ry*.62)}) scale(1 .56)`,m())}return s}
const ovalRug=(c,rx)=>el(0,8,rx,rx/2,c[2])+[1,.84,.68,.52,.36,.2].map((k,i)=>el(0,0,rx*k,rx*k/2,i?(i%2?'#FFF6E6':c[i%3?0:1]):c[1],i?0:6.5)).join('');
function matRug(w,d,c,m=''){const p=(x,y)=>I(x,y);let s='';const fr=(y)=>{let q='';for(let i=0;i<=w*3;i++){const a=p(-w/2+i/3,y);q+=`M${f1(a[0])} ${f1(a[1])}l${y>0?-8:8} ${y>0?5:-5}`}return pa(q,'none',5)};
  s+=fr(-d/2)+fr(d/2)+pa(rpoly([p(-w/2,-d/2),p(w/2,-d/2),p(w/2,d/2),p(-w/2,d/2)],12),c[1]);for(let i=0;i<4;i++){const y=-d/2+.35+i*(d-.7)/4,h=(d-.7)/8;s+=pa(poly([p(-w/2+.25,y),p(w/2-.25,y),p(w/2-.25,y+h),p(-w/2+.25,y+h)]),i%2?c[2]:'#FFF6E6',0)}return s+m}
/* ---- wall pieces, drawn flat then skewed onto the wall ---- */
const frame=(S,w,h,c,inn)=>onW(S,pa(`M0${-h/2-22}L-16${-h/2}H16Z`,'none',4)+rr(-w/2-9,-h/2-9,w+18,h+18,8,c,6)+sh(`M${-w/2} ${-h/2}H${w/2}V${h/2}H${-w/2}Z`,'#FFF8EA',inn,4.5));
function win(S,w,h,o){const a=w/2,b=h/2,d=`M${-a} ${b}V${-b+(o.arch||0)}Q${-a} ${-b} ${-a+(o.arch||1)} ${-b}H${a-(o.arch||1)}Q${a} ${-b} ${a} ${-b+(o.arch||0)}V${b}Z`,id='s'+(++uid),f=o.f||'#FFF8EA';
  const cur=m=>G(`scale(${m} 1)`,sh(`M${a+24} ${-b-14}C${a+24} ${-b*.2} ${a+18} ${b*.1} ${a+2} ${b*.35}C${a-6} ${b*.6} ${a} ${b*.8} ${a+8} ${b+14}Q${a+24} ${b+20} ${a+42} ${b+14}V${-b-14}Z`,o.c,dark(`M${a+34} ${-b-20}H${a+60}V${b+30}H${a+30}Z`,.1)));
  return onW(S,`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${o.sky.map((c,i)=>`<stop offset="${i/(o.sky.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`+sh(d,`url(#${id})`,o.in||'')+pa(d,'none',22)+pa(d,'none',11,f)+(o.bars===0?'':pa(`M0 ${-b}V${b}M${-a} 0H${a}`,'none',16)+pa(`M0 ${-b-3}V${b+3}M${-a-3} 0H${a+3}`,'none',6.5,f))+(o.c?cur(1)+cur(-1)+pa(`M${-a-50} ${-b-20}H${a+50}`,'none',16)+pa(`M${-a-50} ${-b-20}H${a+50}`,'none',6.5,WOOD[0]):'')+(o.sill===0?'':rr(-a-16,b+4,w+32,15,6,f,5.5)))}
const cloud=(x,y,k=1,f='#fff')=>G(`translate(${x} ${y}) scale(${k})`,`<g fill="${f}"><ellipse rx="27" ry="11"/><ellipse cx="-9" cy="-9" rx="14" ry="12"/><ellipse cx="10" cy="-11" rx="15" ry="14"/></g>`);
const wshelf=(S,w,c,items)=>{let s='';[-w/2+.4,w/2-.4].forEach(a=>{const p=pt(S,a,0,-.1),q=pt(S,a,.7,-.1),r=pt(S,a,0,-.9);s+=pa(`M${q.join(' ')}Q${p[0]} ${p[1]+12} ${r.join(' ')}L${p.join(' ')}Z`,c[2],5.5)});s+=bx(S,-w/2,w/2,0,.85,-.12,.12,c,8);
  const it=items.map((g,i)=>[pt(S,-w/2+(i+.6)*w/(items.length+.2),.45,.12),g]);return s+(S==='R'?it:it.reverse()).map(q=>put(q[0],q[1])).join('')};
const clock=(S,c)=>onW(S,el(0,0,42,42,c[1])+el(0,0,32,32,'#FFFDF6',4.5)+pa('M0 0V-20M0 0L13 7','none',5)+[0,1,2,3].map(i=>el(Math.sin(i*1.571)*25,-Math.cos(i*1.571)*25,2.5,2.5,INK,0)).join('')+el(0,0,4,4,'#F78FA2',3));
const sign=(S,w,h,t,c,f=INK,x='')=>onW(S,pa(`M${-w*.3} ${-h/2-20}V${-h/2}M${w*.3} ${-h/2-20}V${-h/2}`,'none',5)+rr(-w/2,-h/2,w,h,16,c[1],6.5)+rr(-w/2+9,-h/2+9,w-18,h-18,10,c[0],0)+t.map((q,i)=>txt(0,(i-(t.length-1)/2)*30+10,q,i?22:30,f)).join('')+x);
/* bunting / fairy lights along a wall, len in art units */
function strand(S,len,cols,kind='flag',n=3){let wire='',s='';const w=len/n;for(let k=0;k<n;k++){const x=-len/2+k*w;wire+=`M${x} 0Q${x+w/2} 58 ${x+w} 0`;for(let i=0;i<4;i++){const t=.14+i*.24,X=f1(x+w*t),Y=f1(4*29*t*(1-t)),f=cols[(i+k*4)%cols.length];
    s+=G(`translate(${X} ${Y})`,kind==='flag'?sh('M-17-2H17L2 36Q0 39-2 36Z',f,'',5.5):kind==='star'?star(0,17,17,f,5):kind==='lantern'?pa('M0 0V6','none',4)+'<g transform="scale(.8)">'+sh('M-15 8H15Q24 24 15 42H-15Q-24 24-15 8Z',f,pa('M-20 25H20','none',3,'#FFFFFF','opacity=".7"'),5)+pa('M-9 6H9M-9 44H9','none',6)+'</g>':el(0,14,17,17,'#FFE9A8',0,'','opacity=".5"')+pa('M0 0V6','none',7)+el(0,14,8.5,10,f,4.5))}}return onW(S,pa(wire,'none',5.5)+s)}
const pend=(c,k='dome',L=120)=>pa(`M0 ${-L}V-46`,'none',5)+(k==='dome'?el(0,0,15,11,'#FFF3B8',5)+sh('M-52 2C-50-34-24-48 0-48S50-34 52 2Q0 14-52 2Z',c[1],dark('M16-60H60V20H16Z',.1)+lite('M-36-10Q-30-28-14-34',6,.6)):el(0,-10,40,38,c[0])+pa('M-38-22Q0-10 38-22M-40-6Q0 6 40-6M-34 12Q0 22 34 12','none',3.5,c[2])+rr(-13,-52,26,9,4,c[2],5));
/* ---- greenery ---- */
const pot=(c,r=36,h=52)=>sh(`M${-r} ${-h}L${-r*.76} -5Q${-r*.7} 9 0 10T${r*.76} -5L${r} ${-h}Z`,c[1],dark(`M${r*.3} ${-h-8}H${r*1.3}V20H${r*.1}Z`,.1))+el(0,-h,r,r*.36,c[0])+el(0,-h,r*.8,r*.25,'#A66F4E',0);
const flower=(x,y,r,f,m='#FFE39A',w=4)=>{let s='';for(let i=0;i<6;i++){const a=i*1.0472;s+=el(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.46,r*.46,f,w)}for(let i=0;i<6;i++){const a=i*1.0472;s+=el(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.44,r*.44,f,0)}return s+el(x,y,r*.36,r*.36,m,w*.75)};
const tulip=(x,y,h,f)=>pa(`M${x} ${y}Q${x+4} ${y-h/2} ${x} ${y-h}`,'none',11)+pa(`M${x} ${y}Q${x+4} ${y-h/2} ${x} ${y-h}`,'none',4,'#79C299')+pa(`M${x-13} ${y-h-19}L${x-6} ${y-h-12}L${x} ${y-h-23}L${x+6} ${y-h-12}L${x+13} ${y-h-19}Q${x+17} ${y-h+6} ${x} ${y-h+7}T${x-13} ${y-h-19}Z`,f,5);
const bushD=(w,h,f)=>sh(`M${-w} 0C${-w*1.25} ${-h*.45} ${-w*.9} ${-h*.8} ${-w*.5} ${-h*.72}C${-w*.35} ${-h*1.12} ${w*.35} ${-h*1.12} ${w*.5} ${-h*.72}C${w*.95} ${-h*.8} ${w*1.25} ${-h*.4} ${w} 0Q0 ${h*.16} ${-w} 0Z`,f,dark(`M${w*.3} ${-h*1.3}H${w*1.5}V${h*.3}H${-w*.3}Q${w*.7} ${-h*.3} ${w*.3} ${-h*1.3}Z`,.1)+lite(`M${-w*.72} ${-h*.42}Q${-w*.62} ${-h*.62} ${-w*.4} ${-h*.62}`,6,.5));
const planter=(S,w,c,fl)=>{let s=bx(S,-w/2,w/2,-.45,.45,0,1.05,c,10)+pn(S,-w/2+.15,w/2-.15,.45,.2,.85,c[0],8,0);const g=[];for(let i=0;i<fl.length;i++)g.push([pt(S,-w/2+(i+.7)*w/(fl.length+.4),0,1.02),fl[i]]);return s+(S==='R'?g:g.reverse()).map(q=>put(q[0],bushD(25,26,'#86CBA3')+q[1])).join('')};
const palm=(k=1)=>G(`scale(${k})`,pa('M0 0C10-70-8-130 8-190','none',31)+pa('M0 0C10-70-8-130 8-190','none',18,'#DDAE7C')+pa('M-7-34L12-30M-6-66L13-64M-8-100L10-100M-6-134L12-138M-1-164L15-168','none',4,'#B9854F')+[[-1,-15],[1,15],[-1,28],[1,-28],[-1,-58],[1,50]].map(q=>G(`translate(8 -190) rotate(${q[1]}) scale(${q[0]} 1)`,sh('M0 0C30-46 84-42 116 4C92-8 84-4 80 4C66-8 58-6 52 4C38-8 24-4 0 0Z',q[1]>20?'#79C299':'#97D6AF',pa('M4-2Q50-34 108 0','none',3.5,'#5FAE86')))).join('')+el(0,-182,10,10,'#C98A62',4.5)+el(18,-178,10,10,'#B8764F',4.5));
const potPlant=(c,face=1)=>leaf(-6,-46,-50,.8,'#86CBA3')+leaf(8,-46,50,.82,'#79C299')+leaf(-4,-50,-20,1.05,'#A5DDB9')+leaf(8,-50,22,1.08,'#8FD1AB')+leaf(1,-46,0,.92,'#B9E8C9')+pot(c,36,50)+(face?eyes(0,-24,11,.85):'');
const cactus=(c)=>sh('M-22-34C-26-84-14-96 0-96S26-84 22-34Z','#9BD6B2',pa('M-8-90V-36M8-90V-36','none',3.5,'#6DB58F'))+pa('M-22-58Q-42-56-40-78M22-64Q40-62 39-82','none',21)+pa('M-22-58Q-42-56-40-78M22-64Q40-62 39-82','none',11,'#9BD6B2')+flower(0,-98,13,'#F9AEBB')+pot(c,26,36);
/* ---- tabletop props ---- */
const jar=(f,lid='#F9AEBB',lab,h=54,r=22)=>sh(`M${-r} ${-h}V-6Q${-r} 6 0 7T${r} -6V${-h}Z`,'#F3FBFD',`<rect x="${-r}" y="${-h*.74}" width="${r*2}" height="${h}" fill="${f}"/>`+dark(`M${r*.4} ${-h-10}H${r*2}V20H${r*.3}Z`,.1)+lite(`M${-r*.62} ${-h*.84}V${-h*.2}`,5,.75),5.5)+rr(-r-3,-h-12,r*2+6,16,6,lid,5.5)+(lab?rr(-r*.66,-h*.58,r*1.32,h*.36,4,'#FFFDF6',3.5)+lab:'');
const bottle=(f,cap='#FFE39A')=>sh('M-8-84V-62Q-20-54-20-38V-4Q-20 6 0 7T20-4V-38Q20-54 8-62V-84Z',f,dark('M8-90H30V20H6Z',.1)+lite('M-12-40V-14',5,.7),5.5)+rr(-11,-94,22,14,5,cap,5)+rr(-13,-36,26,20,4,'#FFFDF6',3.5)+heart(0,-26,6,'#F78FA2');
const cup=(f,in_='#C98A62',x='')=>pa('M18-26C38-30 36-4 16-7','none',13)+pa('M18-26C38-30 36-4 16-7','none',4.5,f)+sh('M-24-36H24L20-6Q16 6 0 6T-20-6Z',f,dark('M8-40H30V12H4Z',.1)+x,5.5)+el(0,-36,24,9,'#FFFDF6',5.5)+el(0,-35.500,17,5.5,in_,0);
const plate=(r=48,c='#FFFDF6')=>el(0,3,r,r*.44,'#E9D3BC')+el(0,-2,r,r*.44,c)+el(0,-2,r*.76,r*.32,'none',3.5,'#F9AEBB');
const tpot=(c)=>pa('M34-44C62-52 62-12 32-16','none',18)+pa('M34-44C62-52 62-12 32-16','none',7,c[1])+sh('M-34-42C-48-46-48-62-60-64C-64-56-58-22-34-14Z',c[1])+sh('M-40-36C-40-60-22-68 0-68S40-60 40-36C40-8 24 4 0 4S-40-8-40-36Z',c[0],dark('M18-80H60V20H-10Q30 0 18-80Z',.1)+heart(-2,-34,12,'#F78FA2'))+pa('M-22-66Q0-82 22-66Q0-56-22-66Z','#FFF8EA',5.5)+el(0,-79,8,8,c[2],5.5)+lite('M-29-42Q-28-54-18-58',5,.9);
const cupcake=(f,t='#F2748A')=>sh('M-22-26L-15 2Q0 8 15 2L22-26Z','#FBD0B4',pa('M-10-26L-7 6M2-26V8M13-26L9 6','none',3,'#E5A57F'),5)+sh('M-26-26C-32-40-20-46-16-46C-16-60 0-66 6-68C6-60 18-58 17-46C24-46 32-38 26-26Q0-16-26-26Z',f,lite('M-16-38Q-10-44 0-44',4,.8),5)+el(4,-66,7,7,t,4.5);
const donut=(f)=>el(0,-10,34,22,'#EDB97F',5.5)+sh('M-32-16C-32-34 32-34 32-16C30-4 22-10 16-4C8 2 0-6-8-2C-18 2-30-4-32-16Z',f,'',4.5)+el(0,-17,10,5,'#C98A62',4)+pa('M-20-18l5-3M-14-9l6 1M18-20l5 3M10-10l6-2M-3-27l6-1','none',4,'#FFFDF6');
const croissant=(k=1)=>G(`scale(${k})`,sh('M-44-4C-46-30-20-46 0-46S46-30 44-4C40 6 30 4 26-6C18-18-18-18-26-6C-30 4-40 6-44-4Z','#F4BD74',pa('M-28-36L-18-14M-10-46L-6-20M10-46L6-20M28-36L18-14','none',4.5,'#C98644')+lite('M-20-38Q-8-42 4-41',5,.5),5.5));
const loaf=(f='#EDB06A')=>sh('M-46-6C-58-34-40-46-24-42C-12-52 12-52 24-42C40-46 58-34 46-6Q0 8-46-6Z',f,pa('M-22-38L-14-20M0-44V-24M22-38L16-20','none',6,'#FBE3B4')+dark('M20-56H60V10H-20Q26 0 20-56Z',.1),5.5);
const baguettes=()=>[[-16,-14],[4,4],[20,18]].map((q,i)=>G(`translate(${q[0]} -34) rotate(${q[1]})`,sh('M-10 20V-48Q-8-64 0-64T10-48V20Z','#EDB06A',pa('M-6-44L6-36M-6-28L6-20M-6-12L6-4','none',4.5,'#FBE3B4'),5))).join('')+sh('M-38-40L-28 4Q0 14 28 4L38-40Z','#E9BE86',pa('M-40-24Q0-12 40-24M-34-8Q0 4 34-8M-18-40L-12 10M0-38V12M18-40L12 10','none',4,'#C99660'),5.5)+pa('M-38-40Q0-28 38-40','none',12)+pa('M-38-40Q0-28 38-40','none',5,'#FBDCAE');
const cakeStand=(c,inn)=>el(0,4,26,11,c[2],5.5)+pa('M0 2V-22','none',15)+pa('M0 2V-22','none',6,c[1])+el(0,-24,50,20,c[2],5.5)+el(0,-29,50,20,c[0],5.5)+put([0,-30],inn);
const layerCake=(a='#FFF8F0',b='#F9AEBB')=>sh('M-38-44V-6A38 15 0 0 0 38-6V-44Z',a,pa('M-42-22A42 15 0 0 0 42-22V-14A42 15 0 0 1-42-14Z',b,0)+dark('M14-60H50V20H12Z',.08),5.5)+sh('M-38-46A38 15 0 0 1 38-46V-34Q30-24 24-34Q16-18 8-30Q0-16-8-30Q-16-20-22-32Q-30-24-38-34Z',b,'',5.5)+[-18,0,18].map((x,i)=>el(x,-52-(i%2)*3,8,8,'#F2748A',4.5)).join('');
const books=(cs)=>cs.map((c,i)=>{const y=-i*14,w=34-i*3,o=i%2?4:-2;return rr(o-w,y-14,w*2,15,5,c,5)+pa(`M${o-w+8} ${y-7}H${o+w-6}`,'none',3,'#FFFDF6','opacity=".8"')}).join('');
const candle=(c='#FFF1DC')=>el(0,2,22,9,'#F0C38C',5)+rr(-10,-38,20,42,6,c,5)+pa('M0-38V-46','none',4)+pa('M0-66C10-54 8-46 0-46S-10-54 0-66Z','#FFCB66',4.5);
const lantern=(c,k=1)=>G(`scale(${k})`,pa('M-14-76Q0-98 14-76','none',5)+sh('M-24-68H24L29-4Q0 8-29-4Z','#FFF0B8',el(0,-26,17,22,'#FFD36E',0)+pa('M0-46C10-32 7-20 0-20S-10-32 0-46Z','#FF9F5A',0),5.5)+pa('M-9-68L-11 2M9-68L11 2','none',4)+rr(-30,-78,60,13,6,c,5.5)+rr(-34,-6,68,13,6,c,5.5));
const envelope=(c='#FFFDF6',seal='#B79BEA')=>G('rotate(-9)',rr(-34,-44,68,46,6,c,5)+pa('M-32-41L0-16L32-41','none',4.5)+star(0,-17,11,seal,4));
const basketS=(inn,c=WOOD)=>pa('M-34-32C-34-88 34-88 34-32','none',14)+pa('M-34-32C-34-88 34-88 34-32','none',5,c[0])+el(0,-32,42,16,c[2],5.5)+inn+sh('M-42-32A42 16 0 0 0 42-32L34 0Q28 11 0 11T-34 0Z',c[1],pa('M-42-14Q0 4 42-14M-20-26L-15 14M0-20V14M20-26L15 14','none',4,c[2]),5.5);
const flag=(f)=>pa('M0 0V-34','none',5)+pa('M0-34L22-26L0-18Z',f,4.5);
const sack=(t,f='#FBEBD0')=>sh('M-36-56C-50-30-48 0-40 6Q0 16 40 6C48 0 50-30 36-56Z',f,dark('M14-70H60V20H4Q30 0 14-70Z',.1))+pa('M-34-58C-46-76-20-74 0-72S46-76 34-58Q0-48-34-58Z',f)+pa('M-30-56Q0-46 30-56','none',7,'#E08C6E')+t;

/* ---- characters. One rig: cat, bear, rabbit, mouse, chick ---- */
function mug(k,x,y,s,o){if(k==='cat')return face(x,y,s,o);const w=6.5/s*Math.max(.86,s),f=o.fur,m=o.muzzle||'#FFF6E8',e=o.ear||'#F9B4BE';
  const E=k==='bear'?[-42,42].map(q=>el(q,-42,21,21,f,w)+el(q,-42,11,11,e,0)).join(''):k==='mouse'?[-44,44].map(q=>el(q,-44,29,29,f,w)+el(q,-44,17,17,e,0)).join(''):
    k==='rabbit'?G('rotate(-9 -22 -40)',el(-22,-92,17,56,f,w)+el(-22,-88,8,40,e,0))+(o.flop?G('rotate(28 22 -40)',el(24,-86,17,50,f,w)+el(24,-84,8,36,e,0)):G('rotate(10 22 -40)',el(22,-92,17,56,f,w)+el(22,-88,8,40,e,0))):pa('M-6-46C-12-66 0-70 2-54C8-70 18-62 8-46','none',w);
  const eye=o.closed?pa('M-33 5Q-25 13-17 5M17 5Q25 13 33 5','none',5.5):[-25,25].map(q=>el(q,4,7.5,9,'#4B2E25',0)+el(q+2.5,.5,2.8,3.2,'#fff',0)+el(q-2.5,8,1.5,1.7,'#fff',0)).join('');
  return G(`translate(${x} ${y}) rotate(${o.rot||0}) scale(${s})`,E+sh('M-56 6C-58-34-34-52 0-52S58-34 56 6C52 36 28 48 0 48S-52 36-56 6Z',f,(k==='chick'?'':el(0,28,k==='bear'?25:22,k==='bear'?20:17,m,0))+dark('M58-10C54 28 26 40-30 45L0 62L70 40Z',.09)+el(-40,21,9.5,6.2,'#F78FA2',0,'','opacity=".6"')+el(40,21,9.5,6.2,'#F78FA2',0,'','opacity=".6"'),w)+lite('M-34-30Q-46-20-46-4',5,.5)+eye+
    (k==='chick'?pa('M-10 13H10L0 25Z','#FFB46B',4):(k==='bear'?el(0,18,9,6.5,'#5A3526',0):pa('M-5 13H5L0 18Z','#E9738A',3.5,'#E9738A'))+pa('M0 22Q-1 31-9 29M0 22Q1 31 9 29','none',4)))}
const HAT={chef:pa('M-30-46V-62C-62-66-50-104-24-94C-16-114 16-114 24-94C50-104 62-66 30-62V-46Q0-38-30-46Z','#FFFDF8')+pa('M-30-58Q0-50 30-58','none',4.5,'#E9D3BC'),
  straw:el(0,-42,74,20,'#FBDCA4')+sh('M-38-44C-36-84 36-84 38-44Q0-32-38-44Z','#FBDCA4',pa('M-44-52Q0-38 44-52','none',11,'#F78FA2')),
  beret:pa('M-44-46C-52-78 40-88 48-52C40-40-20-36-44-46Z','#F28FA3')+pa('M2-78V-88','none',8),
  night:pa('M-44-38C-40-78 30-90 70-46Q56-50 44-34Q0-46-44-38Z','#A9C8F0')+el(72,-40,12,12,'#FFFDF6',5)+pa('M-46-38Q0-52 46-34','none',16)+pa('M-46-38Q0-52 46-34','none',7,'#FFFDF6'),
  party:pa('M-26-46L4-100L28-44Q0-36-26-46Z','#C3B1F0')+pa('M-17-62L20-60M-7-78L13-78','none',5,'#FFE39A')+el(4,-102,9,9,'#F78FA2',4.5),
  crown:pa('M-30-46L-36-78L-15-62L0-84L15-62L36-78L30-46Q0-38-30-46Z','#FFDF7E',5.5),star:star(30,-46,19,'#FFDF7E',5),bow:G('translate(30 -42)',pa('M0 0C-20-18-32-6-22 4C-32 14-16 22 0 2C16 22 32 14 22 4C32-6 20-18 0 0Z','#F78FA2',5)),shades:pa('M-42-6H42','none',6)+rr(-42,-8,36,24,10,'#5F5C9E',5)+rr(6,-8,36,24,10,'#5F5C9E',5),band:pa('M-50-26Q0-58 50-26','none',17)+pa('M-50-26Q0-58 50-26','none',8,'#8FD8D2')};
function critter(k,o){return c=>{const f=o.f,w=o.w||'#FFF6E8',d=o.d;let s='';
  if(k==='cat')s+=tail('M-28-14C-74-4-94-34-74-60C-64-74-76-84-84-78',f);if(k==='rabbit')s+=el(-44,-18,15,15,'#FFFDF6');if(k==='mouse')s+=pa('M30-8C70 0 66-34 88-30','none',7,INK);
  const B=k==='bear'?'M-40-78C-62-46-64-16-52-2C-42 10 42 10 52-2C64-16 62-46 40-78Z':'M-36-76C-54-46-60-16-48-2C-38 10 38 10 48-2C60-16 54-46 36-76Z';
  s+=sh(B,o.wear==='pj'?'#A9C8F0':o.wear==='dress'?'#C3B1F0':f,(o.wear==='pj'?pa('M0-80V10','none',4,'#7FA2D2')+[[-26,-44],[26,-40],[-30,-14],[30,-12]].map(q=>star(q[0],q[1],8,'#FFF3C4')).join('')+el(0,-46,4,4,'#FFFDF6',0)+el(0,-24,4,4,'#FFFDF6',0):o.wear==='dress'?[[-28,-20],[0,-30],[26,-18],[-10,-6],[12,-52]].map(q=>star(q[0],q[1],8,'#FFF3C4')).join('')+pa('M-60 2Q0 16 60 2','none',12,'#FFF6E8'):el(0,-34,25,36,w,0)+(d?pa('M-62-34H-44M-62-20H-46M62-34H44M62-20H46','none',7,d):''))+dark('M30-80C50-40 44 0 6 12H80V-80Z',.09));
  if(o.wear==='apron')s+=sh('M-26-66H26L36-6Q0 8-36-6Z',o.ac||'#FFFDF6',pa('M-20-34H20V-14Q0-6-20-14Z','none',4,'#F9AEBB')+heart(0,-50,8,'#F78FA2'),5);
  s+=el(-17,2,17,11,f)+el(17,2,17,11,f)+pa('M-20 0v5M-13 0v5M13 0v5M20 0v5','none',3);
  if(o.hold)s+=put([42,-44],o.hold)+el(38,-42,12,11,f,5.5);
  s+=mug(k,0,-118,1.02,{fur:f,stripes:d,muzzle:w,closed:c||o.sleep,ear:o.e,patch:o.patch,flop:o.flop});
  s+=o.wear==='scarf'?pa('M-34-74Q0-54 34-74','none',22)+pa('M-34-74Q0-54 34-74','none',12,o.sc||'#F0768D')+pa('M20-62L28-34','none',19)+pa('M20-62L28-34','none',10,o.sc||'#F0768D'):o.wear==='pj'?'':pa('M-30-72Q0-56 30-72','none',14)+pa('M-30-72Q0-56 30-72','none',7,o.sc||'#F0768D')+(k==='rabbit'?star(0,-60,12,'#FFE08A',4.5):el(0,-60,8.5,8.5,'#FFE08A',5));
  if(o.hat)s+=G('translate(0 -118)',HAT[o.hat]);return s}}
const MOMO={f:'#FFC27F',d:'#EE9C55'},BEAR={f:'#C99870',w:'#FBE3C4',e:'#F4B99A',sc:'#A6DBC5'},RABBIT={f:'#FFFAF6',w:'#FFF0F2',e:'#F9B4D0',sc:'#8E7CC9'};
const small=(fn,k)=>c=>G(`scale(${k})`,fn(c));
/* catalog entry helpers */
const wallS=(art,x)=>Object.assign({art:()=>art,wall:1},x),floorS=(art,shade,x)=>Object.assign({art:()=>art,shade},x);
const topS=(art,r=40,x)=>Object.assign({art:()=>art,shade:()=>soft(0,4,r,r*.42,.28)},x),pet=(fn,x)=>Object.assign({art:function(c){return fn(c)},shade:()=>soft(-2,3,74,30),pet:1,voice:1},x);
const micro=(art,k=1,r=26,x)=>topS(G(`scale(${k})`,art),r,Object.assign({tiny:1},x));
