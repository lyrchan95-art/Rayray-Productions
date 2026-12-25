const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const W=path.resolve(__dirname,'..'),NM=W+'/libs/node_modules';
const MT={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml','.jpg':'image/jpeg'};
exports.serve=(root,port)=>new Promise(r=>{const s=http.createServer((q,a)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(a)}).listen(port||0,'127.0.0.1',()=>r({port:s.address().port,close:()=>s.close()}))});
function lib(u){let m;
 if(/three\.js\/r128/.test(u))return NM+'/three128/build/three.min.js';
 if(m=u.match(/npm\/three@0\.(\d+)\.0\/(.+)$/)){let f=NM+'/three'+m[1]+'/'+m[2];return f}
 if(/jszip/.test(u))return NM+'/jszip/dist/jszip.min.js';
 if(/react-dom/.test(u))return NM+'/react-dom/umd/react-dom.production.min.js';
 if(/lucide-react/.test(u))return NM+'/lucide-react/dist/umd/lucide-react.min.js';
 if(/lucide/.test(u))return NM+'/lucide/dist/umd/lucide.min.js';
 if(/ScrollTrigger/.test(u))return NM+'/gsap/dist/ScrollTrigger.min.js';
 if(/gsap/.test(u))return NM+'/gsap/dist/gsap.min.js';
 if(/7\.23\.5/.test(u))return NM+'/babel235/babel.min.js';if(/7\.26\.4/.test(u))return NM+'/babel264/babel.min.js';if(/babel/.test(u))return NM+'/babel247/babel.min.js';
 if(/react/.test(u))return NM+'/react/umd/react.production.min.js';
 if(/lenis/.test(u))return NM+'/lenis/dist/lenis.min.js';
 if(/tailwindcss/.test(u))return NM+'/@tailwindcss/browser/dist/index.global.js';
 return null}
exports.route=async(ctx)=>{const {execFile}=require('child_process');
 await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/,async r=>{const u=r.request().url();
  if(/fonts\.(googleapis|gstatic)\.com/.test(u)){const k=W+'/fontcache/'+crypto.createHash('md5').update(u).digest('hex');
   if(!fs.existsSync(k))await new Promise(z=>execFile('curl',['-sS','-m','20','-A','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36','-o',k+'.t',u],e=>{if(!e)fs.renameSync(k+'.t',k);z()}));
   if(!fs.existsSync(k))return r.abort();
   return r.fulfill({body:fs.readFileSync(k),contentType:/googleapis/.test(u)?'text/css':'font/woff2',headers:{'access-control-allow-origin':'*'}})}
  const f=lib(u);if(f&&fs.existsSync(f))return r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
  return r.abort()})};
exports.launch=(o={})=>chromium.launch({args:['--force-device-scale-factor='+(o.dsf||1),'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--hide-scrollbars']});
exports.W=W;
