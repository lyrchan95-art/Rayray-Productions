/* ROOM BACKGROUNDS. roomArt(spec) draws any empty room from level data:
   wall: {type:'paper'|'brick'|'planks'|'sky'|'dusk'|'sunset'|'night', c:[left, right], motif:[..], mc, base:[fill,line,cap]|null, rail:colour}
   floor:{type:'planks'|'check'|'tiles'|'deck'|'sand', c:[...], line}   pool:[x0,y0,x1,y1] */
function roomArt(B){
  const P=(x,y,z=0)=>{const p=I(x,y,z);return[500+p[0],Y0+p[1]]},q=a=>poly(a.map(p=>P(...p))),W=B.wall,F=B.floor,E=B.edge||['#FFFBF0','#F7D3B8','#EFC3A4','#E3A97A','#CF9062'];
  const H=10,T=.42;let s=`<radialGradient id="rs"><stop offset=".55" stop-color="${E[4]}" stop-opacity=".30"/><stop offset="1" stop-color="${E[4]}" stop-opacity="0"/></radialGradient><ellipse cx="500" cy="850" rx="520" ry="228" fill="url(#rs)"/>`;
  const line=(a,b,w,c,o=1)=>{const p=P(...a),r=P(...b);return pa(`M${p.join(' ')}L${r.join(' ')}`,'none',w,c,`opacity="${o}"`)};
  const fL=(u,z)=>[0,u,z],fR=(u,z)=>[u,0,z],each=fn=>fn(fL,0)+fn(fR,1);
  s+=pa(q([[-T,10,0],[10,10,0],[10,10,-.75],[-T,10,-.75]]),E[3])+pa(q([[10,10,0],[10,-T,0],[10,-T,-.75],[10,10,-.75]]),E[4]);
  s+=line([.2,10,-.3],[9.6,10,-.3],4,'#fff',.35)+line([10,9.6,-.3],[10,.2,-.3],4,'#fff',.2);
  const wl=q([[0,0,0],[0,10,0],[0,10,H],[0,0,H]]),wr=q([[0,0,0],[10,0,0],[10,0,H],[0,0,H]]);
  const on=(k,u,z,g)=>{const p=k?P(u,0,z):P(0,u,z);return G(`translate(${p.map(f1).join(' ')}) matrix(1 ${k?.5:-.5} 0 1 0 0)`,g)};
  const open=['sky','dusk','sunset','night'].includes(W.type);
  const deco=k=>{let r='';const f=k?fR:fL;
    if(W.type==='paper'){const M={heart:c=>heart(0,0,8,c),paw:c=>paw(0,0,.62,c),dot:c=>`<circle r="4" fill="${c}"/>`,star:c=>star(0,0,10,c),leaf:c=>pa('M0 9C-11 2-9-10 0-14C9-10 11 2 0 9Z',c,0),moon:c=>pa(moonD(0,0,9),c,0),flower:c=>flower(0,0,10,c,'#fff',0),note:c=>note(-6,8,.55,c)};
      for(let i=0;i<7;i++)for(let j=0;j<6;j++){const u=.8+i*1.45+(j%2)*.72,v=3.9+j*1.08;if(u<9.7)r+=on(k,u,v,M[W.motif[(i+j)%W.motif.length]](W.mc[k]))}}
    if(W.type==='planks')for(let i=1;i<10;i++)r+=line(f(i,0),f(i,10),3.5,W.mc[k]);
    if(W.type==='brick')for(let j=0;j<12;j++)for(let i=0;i<9;i++)if((i*7+j*5)%4===0){const u=.3+i*1.1+(j%2)*.5;if(u<9.2)r+=pa(q([f(u,3.4+j*.56),f(u+.85,3.4+j*.56),f(u+.85,3.75+j*.56),f(u,3.75+j*.56)]),W.mc[k],0)}
    if(W.type==='sky'){r+=on(k,3,8.3,cloud(0,0,1.5))+on(k,7.4,7,cloud(0,0,1.15));if(k)r+=on(k,8.4,8.7,el(0,0,30,30,'#FFE18C',0)+el(0,0,42,42,'#FFE9A8',0,'','opacity=".5"'));
      let h=`M${P(...f(0,0)).join(' ')}`;for(let i=0;i<=20;i++)h+='L'+P(...f(i/2,3.1+Math.sin(i*.55+k*2)*.55)).map(f1).join(' ');r+=pa(h+`L${P(...f(10,0)).join(' ')}Z`,'#BFE3C0',0);h=`M${P(...f(0,0)).join(' ')}`;for(let i=0;i<=20;i++)h+='L'+P(...f(i/2,2.3+Math.sin(i*.8+k)*.35)).map(f1).join(' ');r+=pa(h+`L${P(...f(10,0)).join(' ')}Z`,'#A2D3A9',0)}
    if(W.type==='dusk'){r+=on(k,2.8,8.4,cloud(0,0,1.3,'#FFE9DA'))+on(k,7.6,7.6,cloud(0,0,1,'#FFE9DA'));const hs=[2.6,3.9,3.1,4.6,2.9,3.6,4.9,3.3,4.1,2.8];hs.forEach((h,i)=>{r+=pa(q([f(i,0),f(i+1,0),f(i+1,h),f(i,h)]),i%2?'#D79A9A':'#E3AAA0',0);for(let a=0;a<2;a++)for(let b=0;b<Math.floor((h-1.4)/.75);b++)if((i*3+a+b*2)%3)r+=pa(q([f(i+.2+a*.36,h-.5-b*.7),f(i+.42+a*.36,h-.5-b*.7),f(i+.42+a*.36,h-.85-b*.7),f(i+.2+a*.36,h-.85-b*.7)]),'#FFE3A0',0)})}
    if(W.type==='sunset'){if(k)r+=on(k,5.4,4.7,el(0,0,86,86,'#FFE9A8',0,'','opacity=".35"')+el(0,0,62,62,'#FFDF8E',0));r+=on(k,2.6,8.2,cloud(0,0,1.3,'#FFD0C4'))+on(k,8,7.3,cloud(0,0,1.1,'#FFD9CE'));r+=pa(q([f(0,0),f(10,0),f(10,3.9),f(0,3.9)]),k?'#8E8FD6':'#8488CC',0);
      for(let j=0;j<7;j++)for(let i=0;i<4;i++){const u=(i*2.7+j*1.3)%9;r+=line(f(u,3.6-j*.42),f(Math.min(10,u+.9),3.6-j*.42),5,k&&Math.abs(u-5)<1.6?'#FFE3A0':'#B9B5EC',.8)}}
    if(W.type==='night')for(let i=0;i<34;i++){const u=.4+(i*3.73)%9.2,v=3.5+(i*2.19)%6.2;r+=on(k,u,v,i%4?`<circle r="${2+i%3}" fill="#FFF3C4" opacity=".8"/>`:star(0,0,9,'#FFE9A0'))}
    return r};
  const wg=(id,c)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${open?0:1}" y2="${open?1:0}">${c.map((x,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  s+=wg('w1',W.c[0])+wg('w2',W.c[1])+sh(wl,'url(#w1)',deco(0))+sh(wr,'url(#w2)',deco(1));
  if(W.base)s+=each((f,k)=>{const[a,b,c]=W.base;let r=pa(q([f(0,0),f(10,0),f(10,2.95),f(0,2.95)]),a[k]||a[0],0);
    if(W.baseType==='tile')for(let i=0;i<20;i++)for(let j=0;j<4;j++){if((i+j)%2)r+=pa(q([f(i/2,.5+j*.58),f(i/2+.5,.5+j*.58),f(i/2+.5,1.08+j*.58),f(i/2,1.08+j*.58)]),b,0)}else for(let i=1;i<14;i++)r+=line(f(i*10/14,.5),f(i*10/14,2.85),3.5,b);
    return r+pa(q([f(0,2.8),f(10,2.8),f(10,3.15),f(0,3.15)]),c,4.5)+pa(q([f(0,0),f(10,0),f(10,.5),f(0,.5)]),c,4.5)+line(f(.2,.38),f(9.8,.38),3.5,'#fff',.8)+line(f(.2,3.04),f(9.8,3.04),3.5,'#fff',.8)});
  if(W.rail)s+=each(f=>{let r='';for(let i=0;i<=10;i++)r+=pa(q([f(i-.09+(i?0:.09),0),f(i+.09,0),f(i+.09,2.35),f(i-.09+(i?0:.09),2.35)]),W.rail,4);return r+pa(q([f(0,2.2),f(10,2.2),f(10,2.6),f(0,2.6)]),W.rail,5)+pa(q([f(0,.55),f(10,.55),f(10,.8),f(0,.8)]),W.rail,4)});
  s+=line([0,0,0],[0,0,H],5,INK,open?.25:.55)+pa(wl,'none')+pa(wr,'none');
  s+=pa(q([[0,0,H],[0,10,H],[-T,10,H],[-T,-T,H],[10,-T,H],[10,0,H]]),E[0])+pa(q([[-T,10,-.0],[0,10,0],[0,10,H],[-T,10,H]]),E[1])+pa(q([[10,-T,0],[10,0,0],[10,0,H],[10,-T,H]]),E[2]);
  const fl=q([[0,0],[10,0],[10,10],[0,10]]),pc=F.c,ln=F.line;let f='';
  if(F.type==='planks'||F.type==='deck')for(let i=0;i<10;i++){f+=pa(q([[0,i],[10,i],[10,i+1],[0,i+1]]),pc[(i*3)%pc.length],0);const j=[3.4,7,1.8,5.4,8.6,2.8,6.4,4.2,7.8,3][i];
    f+=pa(q([[j,i],[10,i],[10,i+1],[j,i+1]]),pc[(i*3+2)%pc.length],0)+line([j,i],[j,i+1],3.5,ln);if(i)f+=line([0,i],[10,i],F.type==='deck'?6:3.5,ln);
    f+=line([j-1.6,i+.35],[j-.7,i+.35],3,ln,.55)+line([(j+2)%9,i+.68],[(j+2)%9+1.1,i+.68],3,ln,.55)}
  if(F.type==='check'||F.type==='tiles'){const n=F.type==='check'?10:5,k=10/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++)f+=pa(q([[i*k,j*k],[i*k+k,j*k],[i*k+k,j*k+k],[i*k,j*k+k]]),pc[(i+j)%pc.length],F.type==='tiles'?3.5:0,ln)}
  if(F.type==='sand'){f+=pa(fl,pc[0],0);for(let i=0;i<70;i++){const p=P((i*3.77)%9.8,(i*6.13)%9.8);f+=el(p[0],p[1],3+i%3*2,2+i%2,pc[1],0)}for(let i=0;i<9;i++){const p=P((i*2.9+1)%8,(i*4.3+1)%9);f+=pa(`M${p[0]} ${p[1]}q18-9 36 0t36 0`,'none',4,pc[1])}
    f+=pa(q([[0,0],[10,0],[10,F.deck||4],[0,F.deck||4]]),'#EDC08A',0);for(let i=0;i<=(F.deck||4);i++)f+=line([0,i],[10,i],i===(F.deck||4)?7:5,'#C99660');for(let i=0;i<8;i++)f+=line([(i*2.7+1)%10,i%4],[(i*2.7+1)%10,i%4+1],4,'#C99660')}
  if(B.sun!==0)f+=pa(q([[2.8,2.2],[8.6,2.2],[8.6,4.3],[2.8,4.3]]),B.sun||'#FFF6D2',0,'','opacity=".34"')+pa(q([[2.8,4.7],[8.6,4.7],[8.6,6.8],[2.8,6.8]]),B.sun||'#FFF6D2',0,'','opacity=".34"');
  if(!open)f+=dark(q([[0,0],[10,0],[10,.45],[.45,.45],[.45,10],[0,10]]),.08);
  s+=sh(fl,pc[0],f);
  if(B.pool){const[a,b,c,d]=B.pool,R=(e,z=0)=>rpoly([P(a-e,b-e,z),P(c+e,b-e,z),P(c+e,d+e,z),P(a-e,d+e,z)],26);s+=pa(R(.34),'#FFFDF6')+sh(R(0),'#A9DDF0',pa(poly([P(a,b),P(c,b),P(c,b,-.7),P(a,b,-.7)]),'#C9ECF6',0)+pa(poly([P(a,b),P(a,d),P(a,d,-.7),P(a,b,-.7)]),'#B9E4F2',0)+pa(poly([P(a,b,-.7),P(c,b,-.7),P(c+1,d+1,-.7),P(a,d+1,-.7)]),'#8ED3EC',0)+[[.2,.4],[.55,.3],[.4,.62],[.72,.7],[.15,.8]].map(t=>{const p=P(a+(c-a)*t[0],b+(d-b)*t[1],-.4);return pa(`M${p[0]-26} ${p[1]}q13-9 26 0t26 0`,'none',5,'#E3F7FC')}).join(''))}
  if(B.socket){const so=P(2.75,0,1.6);s+=G(`translate(${so}) matrix(1 .5 0 1 0 0)`,pa('M-11-11H11V11H-11Z','#FFFDF6',4)+el(-4,-2,1.8,2.4,INK,0)+el(4,-2,1.8,2.4,INK,0)+pa('M-3 5Q0 8 3 5','none',2.5))}
  return s}
