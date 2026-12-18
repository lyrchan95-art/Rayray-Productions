// Renders found-you.html (subtitles + title burned in by the page: Noto Sans JP / Noto Sans / Yomogi / Zen Kurenaido)
// Renders found-you.html (render mode, native 1920x1080) at 24 fps, 4x story speed, piping JPEGs into ffmpeg.
// usage: node render.js out.mp4 [firstFrame] [lastFrame]
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
const out=process.argv[2],F0=+(process.argv[3]||0),F1=+(process.argv[4]||3599),FPS=24,TS=4;
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve(__dirname,'../found-you.html')+'?render');await pg.evaluate(()=>window.__film.fontsReady);await pg.waitForTimeout(300);
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
 const t0=Date.now();
 for(let k=F0;k<=F1;k++){const T=k/FPS*TS;
  const d=await pg.evaluate(T=>{window.__film.frame(T);return document.getElementById('cv').toDataURL('image/jpeg',.94)},T);
  const ok=ff.stdin.write(Buffer.from(d.slice(23),'base64'));if(!ok)await new Promise(r=>ff.stdin.once('drain',r));
  if(k%240===0)console.log(`frame ${k} t=${(k/FPS).toFixed(1)}s elapsed ${((Date.now()-t0)/1000).toFixed(0)}s`)}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));
 console.log(`done ${F1-F0+1} frames in ${((Date.now()-t0)/1000).toFixed(1)}s errors ${JSON.stringify(errs)}`);await b.close()})();
