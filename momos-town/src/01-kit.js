/* ART KIT. One pen, one light (upper left), one palette. Every drawing goes through these helpers, which keeps the set cohesive. */
const RW=1000,RH=1080,U=46,Z=50,Y0=560,INK='#6B4532';
const I=(x,y,z=0)=>[(x-y)*U,(x+y)*U/2-z*Z];
const f1=n=>Math.round(n*10)/10;
const poly=p=>'M'+p.map(a=>f1(a[0])+' '+f1(a[1])).join('L')+'Z';
function rpoly(p,r){let d='';const n=p.length;for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n];
  const q=(u,v)=>{const l=Math.hypot(v[0]-u[0],v[1]-u[1]),t=Math.min(r/l,.48);return[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]};
  const s=q(b,a),e=q(b,c);d+=(i?'L':'M')+f1(s[0])+' '+f1(s[1])+'Q'+f1(b[0])+' '+f1(b[1])+' '+f1(e[0])+' '+f1(e[1])}return d+'Z'}
const pa=(d,fill='none',w=6.5,c=INK,x='')=>`<path d="${d}" fill="${fill}" stroke="${w?c:'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const el=(x,y,rx,ry,fill,w=6.5,c=INK,e='')=>`<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" stroke="${w?c:'none'}" stroke-width="${w}" ${e}/>`;
const ellD=(x,y,rx,ry)=>`M${x-rx} ${y}A${rx} ${ry} 0 1 0 ${x+rx} ${y}A${rx} ${ry} 0 1 0 ${x-rx} ${y}Z`;
const G=(t,s)=>`<g transform="${t}">${s}</g>`;
const RWALL=s=>G('matrix(1 .5 0 1 0 0)',s),LWALL=s=>G('matrix(1 -.5 0 1 0 0)',s);
let uid=0;
/* fill + clipped shading + outline in one go */
function sh(d,fill,inner='',w=6.5){const k='c'+(++uid);
  return `<clipPath id="${k}"><path d="${d}"/></clipPath>`+pa(d,fill,0)+`<g clip-path="url(#${k})">${inner}</g>`+pa(d,'none',w)}
const lite=(d,w=5,o=.6)=>pa(d,'none',w,'#fff',`opacity="${o}"`);
const dark=(d,o=.13)=>pa(d,'#7A3F2A',0,'',`opacity="${o}"`);
/* rounded isometric box, c=[top,left,right] */
function box(x0,y0,z0,x1,y1,z1,c,r=14,o={}){
  const A=I(x0,y0,z1),B=I(x1,y0,z1),C=I(x1,y1,z1),D=I(x0,y1,z1),B0=I(x1,y0,z0),C0=I(x1,y1,z0),D0=I(x0,y1,z0);
  const m=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  const s=(p,dy)=>[p[0],p[1]+dy];
  return sh(rpoly([A,B,B0,C0,D0,D],r),c[1],
    pa(poly([C,B,B0,C0]),c[2],0)+(o.left||'')+(o.right||'')+
    pa(rpoly([A,B,C,D],r*1.15),c[0],0)+(o.top||'')+
    pa(`M${s(m(D,C,.1),4).join(' ')}L${s(m(D,C,.88),4).join(' ')}Q${s(C,4).join(' ')} ${s(m(C,B,.12),4).join(' ')}L${s(m(C,B,.9),4).join(' ')}`,'none',o.hl||5,'#fff','opacity=".5"')+
    pa(`M${s(C,7).join(' ')}L${C0.join(' ')}`,'none',3.5,INK,'opacity=".22"'),o.w||6.5)}
function cyl(x,y,rx,ry,h,top,side,inner=''){
  return sh(`M${x-rx} ${y-h}L${x-rx} ${y}A${rx} ${ry} 0 0 0 ${x+rx} ${y}L${x+rx} ${y-h}Z`,side,
    dark(`M${x+rx*.35} ${y-h}h${rx}v${h+ry*2}h${-rx}Z`,.12)+inner)+el(x,y-h,rx,ry,top)}
const heart=(x,y,s,f,w=0)=>pa(`M${x} ${y+s*.9}C${x-s*1.5} ${y-s*.1} ${x-s*.9} ${y-s} ${x} ${y-s*.35}C${x+s*.9} ${y-s} ${x+s*1.5} ${y-s*.1} ${x} ${y+s*.9}Z`,f,w);
const paw=(x,y,s,f,o=1)=>`<g fill="${f}" opacity="${o}" transform="translate(${x} ${y}) scale(${s})"><path d="M0-2C7-2 13 6 11 12C9 17 4 14 0 14S-9 17-11 12C-13 6-7-2 0-2Z"/><ellipse cx="-13" cy="-3" rx="4.200" ry="5.500" transform="rotate(-24 -13 -3)"/><ellipse cx="-5" cy="-11" rx="4.400" ry="6"/><ellipse cx="5" cy="-11" rx="4.400" ry="6"/><ellipse cx="13" cy="-3" rx="4.200" ry="5.500" transform="rotate(24 13 -3)"/></g>`;
const tail=(d,f,w=20)=>pa(d,'none',w+13)+pa(d,'none',w,f);
/* the cat face shared by every cat in the room */
function face(x,y,s,o){
  const H='M-57 8C-61-14-59-40-53-60C-51-68-43-68-37-62L-21-46C-8-50 8-50 21-46L37-62C43-68 51-68 53-60C59-40 61-14 57 8C54 36 29 48 0 48S-54 36-57 8Z',w=6.5/s*Math.max(.86,s);
  const eye=o.closed?pa('M-35 5Q-26 13-17 5M17 5Q26 13 35 5','none',5.500):
    [-26,26].map(e=>el(e,4,7.500,9,'#4B2E25',0)+el(e+2.500,.5,2.800,3.200,'#fff',0)+el(e-2.500,8,1.500,1.700,'#fff',0)).join('');
  return G(`translate(${x} ${y}) rotate(${o.rot||0}) scale(${s})`,
    sh(H,o.fur,
      pa('M-49-52L-26-38L-50-20Z',o.ear||'#F9B4BE',0)+pa('M49-52L26-38L50-20Z',o.ear||'#F9B4BE',0)+
      (o.patch?pa('M6-70C-2-30 14-4 34-6C60-8 70-30 66-70Z',o.patch,0):'')+
      (o.stripes?pa('M0-50V-28M-14-48V-34M14-48V-34','none',7.500,o.stripes)+pa('M-62 14H-47M-62 27L-49 25M62 14H47M62 27L49 25','none',6,o.stripes):'')+
      (o.muzzle?el(0,31,31,25,o.muzzle,0):'')+dark('M58-10C54 28 26 40-30 45L0 62L70 40Z',.09)+
      el(-40,20,9.500,6.200,'#F78FA2',0,'','opacity=".6"')+el(40,20,9.500,6.200,'#F78FA2',0,'','opacity=".6"'),w)+
    lite('M-30-36Q-44-26-46-8',5,.55)+eye+pa('M-4 13H4L0 17Z','#E9738A',3.500,'#E9738A')+pa('M0 18Q-1 26-9 24M0 18Q1 26 9 24','none',4))}
const soft=(x,y,rx,ry,o=.34)=>`<radialGradient id="g${++uid}"><stop offset=".3" stop-color="#84432A" stop-opacity="${o}"/><stop offset="1" stop-color="#84432A" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#g${uid})"/>`;
const leaf=(x,y,r,s,f,v='#5FAE86')=>G(`translate(${x} ${y}) rotate(${r}) scale(${s})`,
  sh('M0 0C-34-14-42-62 0-98C42-62 34-14 0 0Z',f,dark('M0 6V-104H60V6Z',.1),6.5/s)+pa('M0-6V-76M0-28L-17-42M0-28L17-42M0-48L-14-61M0-48L14-61','none',4,v)+lite('M-19-34Q-22-54-9-72',4.500,.5));

const WOOD=['#F8D3A0','#EDB97F','#DDA068'],MINT=['#C8EEDD','#A6DBC5','#8CCBB2'],PINK=['#FFD3D8','#FBB9C3','#F09FAE'];
