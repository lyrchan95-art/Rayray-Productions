/* SOUND. Everything synthesized. */
const Snd=(()=>{let ac,out,echo,nb,on=true;const N=[0,2,4,7,9];
  const hz=(d,b=523.25)=>b*2**((N[((d%5)+5)%5]+12*Math.floor(d/5))/12);
  function init(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;out=ac.createGain();out.gain.value=on?.8:0;const c=ac.createDynamicsCompressor();c.threshold.value=-14;out.connect(c).connect(ac.destination);
      echo=ac.createGain();echo.gain.value=.28;const d=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter();d.delayTime.value=.17;fb.gain.value=.34;lp.type='lowpass';lp.frequency.value=3200;echo.connect(d).connect(lp).connect(fb).connect(d);lp.connect(out);
      nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=nb.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
    if(ac.state!=='running')ac.resume().catch(()=>{})}
  function tone(f,t,d,g,o={}){const s=ac.createOscillator(),v=ac.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.glide||d));
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+(o.a||.004));v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(v).connect(out);if(o.wet)v.connect(echo);s.start(t);s.stop(t+d+.02)}
  function hiss(t,d,g,f0,f1,q=1,type='bandpass',grain=0){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
    v.gain.setValueAtTime(0,t);if(grain){for(let i=0;i<grain;i++){const u=t+d*i/grain;v.gain.setValueAtTime(g*(.25+Math.random()*.75)*Math.sin(Math.PI*(i+.6)/grain),u)}v.gain.linearRampToValueAtTime(0,t+d)}else{v.gain.linearRampToValueAtTime(g,t+d*.25);v.gain.exponentialRampToValueAtTime(.0001,t+d)}
    s.connect(f).connect(v).connect(out);s.start(t,Math.random()*.6);s.stop(t+d+.02)}
  const go=fn=>(...a)=>{if(ac&&on)try{fn(ac.currentTime+.002,...a)}catch(e){}};
  const bell=(f,t,d,g)=>{tone(f,t,d,g,{wet:1});tone(f*2.01,t,d*.55,g*.3,{wet:1});tone(f*3.99,t,d*.2,g*.16)};
  return{init,get on(){return on},set(v){on=v;if(out)out.gain.setTargetAtTime(on?.8:0,ac.currentTime,.02)},toggle(){on=!on;init();if(out)out.gain.setTargetAtTime(on?.8:0,ac.currentTime,.02);return on},
    peel:go(t=>{hiss(t,.19,.34,1100,4600,1.3,'bandpass',26);tone(210,t+.10,.09,.12,{to:430})}),
    near:go(t=>tone(1250,t,.045,.05)),
    pop:go((t,i)=>{tone(230,t,.13,.42,{to:760,glide:.055});hiss(t,.03,.16,2200,1200,.8);bell(hz(Math.min(i,13)-2),t+.035,.5,.16)}),
    sparkle:go((t,i)=>{for(let k=0;k<4;k++)tone(hz(i%5+k*2,1046.5),t+.09+k*.052,.26,.045,{wet:1})}),
    mew:go((t,h=1)=>{tone(560*h,t+.22,.24,.07,{type:'triangle',to:860*h,glide:.13,a:.03,wet:1});tone(1120*h,t+.22,.18,.02,{to:1700*h,glide:.13,a:.03})}),
    box:go((t,n,g,d,ty)=>tone(hz(n,523.25),t,d,g,{type:ty,a:.012,wet:1})),
    coin:go((t,i=0)=>{tone(988*(1+i*.06),t,.07,.07,{type:'square'});tone(1319*(1+i*.06),t+.06,.22,.06,{type:'square'})}),
    tap:go(t=>tone(620,t,.07,.12,{to:820})),
    unlock:go(t=>{hiss(t,.06,.2,2600,1500,.8);[0,2,4,7].forEach((n,k)=>bell(hz(n),t+.1+k*.09,.9,.14))}),
    boom:go(t=>{tone(120,t,.5,.3,{to:40});hiss(t+.02,.5,.12,900,200,.6);for(let k=0;k<6;k++)tone(1500+Math.random()*1500,t+.12+k*.05,.2,.015)}),
    hint:go(t=>{tone(880,t,.18,.07,{wet:1});tone(1175,t+.1,.25,.07,{wet:1})}),
    back:go(t=>hiss(t,.30,.10,1500,420,.7)),
    land:go(t=>tone(300,t,.10,.13,{to:190})),
    boing:go(t=>tone(330,t,.14,.16,{to:560,glide:.06})),
    done:go(t=>{[0,2,3,5,7,8,10].forEach((n,k)=>bell(hz(n),t+k*.105,1.5,.17));[0,2,3,5].forEach(n=>tone(hz(n,261.6),t+.78,2.4,.07,{type:'triangle',a:.06,wet:1}));for(let k=0;k<12;k++)tone(hz(k+2,1046.5),t+.95+k*.06,.4,.03,{wet:1})}),
    shutter:go(t=>{hiss(t,.035,.4,3000,1800,.7);hiss(t+.075,.05,.32,2200,1100,.7)})}})();
const buzz=ms=>{try{navigator.vibrate&&Snd.on&&navigator.vibrate(ms)}catch(e){}};
