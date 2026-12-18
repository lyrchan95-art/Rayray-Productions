// Exports shot and subtitle timings (real seconds at 4x) from found-you.html to cues.json, for audio.py and assemble.sh.
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve(__dirname,'../found-you.html')+'?render');
 const cues=await pg.evaluate(()=>({frames:window.__film.frames.map(f=>({id:f.id,start:f.start/4,dur:f.dur/4,type:f.type,title:f.title})),subs:window.__film.subs.map(s=>({text:s.text,jp:s.jp,speech:s.speech,s:s.rs,e:s.re}))}));
 require('fs').writeFileSync(path.resolve(__dirname,'cues.json'),JSON.stringify(cues,null,1));
 console.log(cues.frames.length,'frames',cues.frames.at(-1).start+cues.frames.at(-1).dur,'s,',cues.subs.length,'subs',errs);await b.close()})();
