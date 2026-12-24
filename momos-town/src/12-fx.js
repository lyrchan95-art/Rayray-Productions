/* PARTICLES */
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FX=(()=>{const c=$('fx'),x=c.getContext('2d');let ps=[],dirty=false,d=1;const C=['#FFD86B','#F9A3B4','#9AD9BF','#C3B1F0','#9FD6F2','#FFB98A'];
  const star=(r,q=.5)=>{x.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.5708,k=i%2?r*q:r;x.lineTo(Math.cos(a)*k,Math.sin(a)*k)}x.closePath()};
  return{size(){d=Math.min(devicePixelRatio||1,2);c.width=innerWidth*d;c.height=innerHeight*d},
    add(p){if(ps.length<420)ps.push(Object.assign({t:0,rot:Math.random()*6,vr:(Math.random()-.5)*9,g:0,drag:.9,col:C[Math.random()*C.length|0]},p))},clear(){ps=[]},
    burst(pts,cx,cy){const n=calm?7:20;for(let i=0;i<n;i++){const p=pts[Math.random()*pts.length|0]||[cx,cy];let a=Math.atan2(p[1]-cy,p[0]-cx)+(Math.random()-.5)*.7;const v=90+Math.random()*240;
        this.add({k:i%4==3?'dot':'star',x:p[0],y:p[1],vx:Math.cos(a)*v,vy:Math.sin(a)*v-70,g:330,drag:.045,life:.55+Math.random()*.4,s:i%4==3?3.5:6+Math.random()*7})}
      for(let i=0;i<(calm?0:9);i++){const p=pts[Math.random()*pts.length|0]||[cx,cy],a=Math.atan2(p[1]-cy,p[0]-cx);this.add({k:'puff',x:p[0],y:p[1],vx:Math.cos(a)*70,vy:Math.sin(a)*45,drag:.02,life:.42,s:9+Math.random()*7})}},
    /* one firework shell, in screen pixels */
    firework(x,y,k=1){const c=C[Math.random()*C.length|0],c2=C[Math.random()*C.length|0],n=calm?12:34;for(let i=0;i<n;i++){const a=i/n*6.283,v=(i%2?150:230)*k;this.add({k:i%3?'dot':'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:70,drag:.16,life:1.1+Math.random()*.5,s:i%3?3.4:7,col:i%2?c:c2,glow:1})}},
    rain(){const n=calm?24:130;for(let i=0;i<n;i++)this.add({k:['star','heart','star','bit','paw'][i%5],x:Math.random()*innerWidth,y:-20-Math.random()*innerHeight*.9,vx:(Math.random()-.5)*50,vy:120+Math.random()*130,g:16,drag:.8,sway:Math.random()*6,life:7,s:7+Math.random()*8,fall:1})},
    step(dt){if(!ps.length&&!dirty)return;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,innerWidth,innerHeight);dirty=ps.length>0;
      ps=ps.filter(p=>(p.t+=dt)<p.life&&p.y<innerHeight+40);
      for(const p of ps){const f=p.drag**dt;p.vx*=f;p.vy=p.vy*(p.fall?1:f)+p.g*dt;p.x+=p.vx*dt+(p.fall?Math.sin(p.t*2.4+p.sway)*.7:0);p.y+=p.vy*dt;p.rot+=p.vr*dt;const u=p.t/p.life,al=p.k=='z'?Math.sin(u*Math.PI):u>.7?(1-u)/.3:1;
        x.save();x.globalAlpha=Math.max(0,al);x.translate(p.x,p.y);x.lineJoin='round';x.strokeStyle=INK;x.lineWidth=2;x.fillStyle=p.col;const s=p.s*(p.fall||p.k=='z'?1:Math.min(1,u*9)*(1-u*.55));
        if(p.k=='star'){x.rotate(p.rot);star(s);x.stroke();x.fill()}
        else if(p.k=='dot'){x.beginPath();x.arc(0,0,s,0,7);x.fill()}
        else if(p.k=='puff'){x.globalAlpha=al*.75;x.fillStyle='#fff';x.beginPath();x.arc(0,0,p.s*(.6+u*.8),0,7);x.fill()}
        else if(p.k=='heart'){x.rotate(Math.sin(p.rot)*.5);x.beginPath();x.moveTo(0,s*.9);x.bezierCurveTo(-s*1.5,-s*.1,-s*.9,-s,0,-s*.35);x.bezierCurveTo(s*.9,-s,s*1.5,-s*.1,0,s*.9);x.stroke();x.fill()}
        else if(p.k=='bit'){x.rotate(p.rot);x.scale(1,Math.cos(p.t*6+p.sway));x.fillRect(-s*.7,-s*.4,s*1.4,s*.8)}
        else if(p.k=='paw'){x.rotate(Math.sin(p.rot)*.6);x.beginPath();x.ellipse(0,s*.35,s*.62,s*.5,0,0,7);x.fill();for(const q of[-.7,-.25,.25,.7]){x.beginPath();x.arc(q*s*1.05,-s*(.55-Math.abs(q)*.45),s*.24,0,7);x.fill()}}
        else if(p.k=='glint'){const g=s*Math.sin(u*Math.PI);x.fillStyle='#FFF7C9';x.rotate(.2);x.beginPath();for(let i=0;i<8;i++){const a=i*.7854,k=i%2?g*.22:g;x.lineTo(Math.cos(a)*k,Math.sin(a)*k)}x.fill()}
        else if(p.k=='z'){x.fillStyle='#8E94BE';x.font=`800 ${p.s}px ui-rounded,system-ui,sans-serif`;x.fillText('z',0,0)}
        x.restore()}},get n(){return ps.length}}})();
