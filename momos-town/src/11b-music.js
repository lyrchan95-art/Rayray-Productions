/* MUSIC BOX. A tiny generative lullaby: one bass note and a wandering pentatonic line per bar. */
Snd.setMusic=(()=>{let id=0,step=0,cur=4,mood='day';const ROOT={day:0,room:0,night:-5};
  const chords=[[0,2,4],[3,5,7],[1,3,5],[2,4,6]];
  const tick=()=>{if(!Snd.on||document.hidden)return;const b=step%8,c=chords[(step>>3)%4],r=ROOT[mood]||0;
    if(b===0)Snd.box(c[0]-5+r,.055,1.9,'triangle');if(b===4)Snd.box(c[1]-5+r,.035,1.4,'triangle');
    if(b%2===0||Math.random()<.35){cur=Math.max(0,Math.min(9,cur+[-2,-1,-1,1,1,2][Math.random()*6|0]));if(b===0)cur=c[Math.random()*3|0]+2;if(Math.random()<.82)Snd.box(cur+r,.032,1.1,'sine')}step++};
  return(on,m)=>{if(m)mood=m;clearInterval(id);id=0;if(on)id=setInterval(tick,300)}})();
