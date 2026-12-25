const {chromium}=require('playwright');const fs=require('fs');const A='/home/user/Rayray-Productions/cat-time-journey/art-src/';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.setContent('<style>body{margin:0;background:transparent}svg{display:block;width:100%;height:100%}</style><div id=x></div>');
for(const f of ['characters','world'])await p.addScriptTag({path:A+f+'.js'});
await p.evaluate(()=>{window.show=(h,w,hh)=>{h=h.replaceAll('#3c4668','#6d5449').replaceAll('#6d5360','#6d5449');const x=document.getElementById('x');x.style.cssText=`width:${w}px;height:${hh}px`;x.innerHTML=h};
window.GU={changan:[{hair:'ink',back:'bun',bangs:'part',outfit:'round',c:['#c98a86','#a66b6b','#efd2c4'],hat:'flower'},{hair:'ink',back:'short',bangs:'boy',outfit:'round',hat:'putou',male:true,c:['#7fa39b','#5d827c','#cfe0d4']},{hair:'brown',back:'long',bangs:'side',outfit:'round',c:['#8f93b8','#6a6f98','#d8daec'],hat:'kanzashi'}],
edo:[{hair:'ink',back:'bun',bangs:'part',outfit:'cross',hat:'flower',c:['#c98a86','#a66b6b','#efd2c4']},{hair:'ink',back:'short',bangs:'boy',outfit:'cross',male:true,c:['#6d84ab','#4c638d','#c1cfe4']},{hair:'grey',back:'bun',bangs:'part',outfit:'cross',old:true,c:['#94a688','#72866a','#d6dfc6'],hat:'kanzashi'}],
tram:[{hair:'brown',back:'bob',bangs:'blunt',outfit:'suit',hat:'cloche',c:['#8a86a8','#67638a','#d2cfe4']},{hair:'ink',back:'short',bangs:'boy',outfit:'suit',hat:'cap',male:true,c:['#53699a','#374b78','#b4c3e0']},{hair:'chestnut',back:'long',bangs:'side',outfit:'cross',c:['#c09468','#97704a','#ecd6b2']}],
showa:[{hair:'amber',back:'long',bangs:'blunt',outfit:'sailor',c:['#4a639f','#2a3a6b','#cf7f78']},{hair:'ink',back:'short',bangs:'boy',outfit:'sailor',male:true,hat:'cap',c:['#6f958c','#4d7069','#dcc084']},{hair:'brown',back:'bob',bangs:'side',outfit:'apron',hat:'kerchief',c:['#dcb49c','#b98a74','#f6e6d6']}],
star:[{hair:'silver',back:'bob',bangs:'soft',outfit:'space',hat:'halo',c:['#dfe4f0','#aeb8d6','#fff']},{hair:'ink',back:'short',bangs:'boy',outfit:'space',hat:'halo',male:true,c:['#9db7d6','#7390b6','#e0ecf6']},{hair:'amber',back:'long',bangs:'part',outfit:'space',c:['#dfb4b4','#b98a90','#fff']}]}});
const s=async(n,expr,w,h)=>{await p.evaluate(([e,w,h])=>show(eval(e),w,h),[expr,w,h]);await p.locator('#x').screenshot({path:'raw/'+n+'.png',omitBackground:true})};
for(const e of ['changan','edo','tram','showa','star']){await s('scene-'+e,`SCENE.${e}()`,1600,1000);await s('isle-'+e,`island('${e}')`,560,504);await s('roof-'+e,`roof('${e}')`,900,223);
for(let i=0;i<3;i++)for(const m of ['smile','happy'])await s(`g-${e}-${i}-${m}`,`guest({...GU.${e}[${i}],mood:'${m}'})`,418,660)}
for(const k of await p.evaluate(()=>Object.keys(ITEM)))await s('i-'+k,`SVG('-4 -4 108 108',ITEM.${k}())`,...(['rug','chime','plant','lamp','tower'].includes(k)?[480,480]:[190,190]));
for(const [n,h] of [['day',12],['dusk',17],['night',21]])await s('scene-room'+n,`(()=>{const D=Date;Date=class extends D{getHours(){return ${h}}};const r=SCENE.room();Date=D;return r})()`,1600,1000);
await b.close()})()
