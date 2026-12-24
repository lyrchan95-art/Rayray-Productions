/* RASTERIZER. SVG (or PNG) -> crisp bitmaps at the exact on-screen size, so a drag only ever moves a GPU layer. */
const $=i=>document.getElementById(i),BOX=900,HB=450;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const svgURL=(inner,vb,w,h)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`);
const load=(inner,vb=`-${HB} -${HB} ${BOX} ${BOX}`,w=BOX,h=BOX)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('art failed to load'));i.src=svgURL(inner,vb,w,h)});
const tint=(src,col)=>{const c=mk(src.width,src.height),x=c.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return c};
function dilate(src,r,n=30){const c=mk(src.width,src.height),x=c.getContext('2d');for(let i=0;i<n;i++)x.drawImage(src,Math.cos(i/n*6.2832)*r,Math.sin(i/n*6.2832)*r);x.drawImage(src,0,0);return c}

const DIE=9,PAD=DIE+4,FOLDS=[[.75,.66],[-.75,.66]];
/* measure real painted bounds + silhouette data at half resolution */
function measure(a){const n=HB,c=mk(n,n),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(a.img,0,0,n,n);const d=x.getImageData(0,0,n,n).data;
  let x0=n,y0=n,x1=0,y1=0;const op=(i,j)=>i>=0&&j>=0&&i<n&&j<n&&d[(j*n+i)*4+3]>90;
  const edge=[],sup=[-1e9,-1e9],inf=[1e9,1e9];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(op(i,j)){x0=Math.min(x0,i);x1=Math.max(x1,i);y0=Math.min(y0,j);y1=Math.max(y1,j);
    if(!(op(i-1,j)&&op(i+1,j)&&op(i,j-1)&&op(i,j+1))&&(i*7+j*13)%9==0)edge.push([i*2-HB,j*2-HB]);
    FOLDS.forEach((f,k)=>{const t=(i*2-HB)*f[0]+(j*2-HB)*f[1];if(t>sup[k])sup[k]=t;if(t<inf[k])inf[k]=t})}
  a.mask=(ux,uy)=>op(Math.round((ux+HB)/2),Math.round((uy+HB)/2));
  a.bx=x0*2-HB-PAD;a.by=y0*2-HB-PAD;a.bw=(x1-x0+1)*2+PAD*2;a.bh=(y1-y0+1)*2+PAD*2;a.edge=edge;a.sup=sup.map(v=>v+DIE);a.ext=sup.map((v,k)=>v-inf[k])}
function raster(a){const r=a.res=res,w=a.bw*r,h=a.bh*r;
  const put=img=>{const c=mk(w,h);c.getContext('2d').drawImage(img,(-HB-a.bx)*r,(-HB-a.by)*r,BOX*r,BOX*r);return c};
  a.bmp=put(a.img);a.bmpBlink=a.imgBlink?put(a.imgBlink):null;
  const fat=dilate(a.bmp,DIE*r);a.die=tint(fat,'#FFFEFA');a.back=tint(fat,'#FFF1DF');
  // guide outline
  const g=a.guide=mk(w,h),gx=g.getContext('2d');gx.globalAlpha=.55;gx.drawImage(a.die,0,0);gx.globalAlpha=1;const ring=tint(fat,'#F0768D'),rx=ring.getContext('2d');rx.globalCompositeOperation='destination-out';rx.drawImage(dilate(a.bmp,(DIE-4.5)*r),0,0);gx.drawImage(ring,0,0);
  a.main.width=a.bmp.width;a.main.height=a.bmp.height;
  // soft drop shadow at 1/3 res, painted via shadowBlur so Safari agrees
  const q=r/3,m=SM,s=a.shadow;s.width=Math.round((a.bw+m*2)*q);s.height=Math.round((a.bh+m*2)*q);const sx=s.getContext('2d');sx.shadowColor='rgba(120,66,40,1)';sx.shadowBlur=20*q;sx.shadowOffsetX=5000;sx.drawImage(fat,m*q-5000,m*q,a.bw*q,a.bh*q);
  if(a.imgShade){const c=a.shade,e=SM;c.width=Math.round((a.bw+e*2)*q);c.height=Math.round((a.bh+e*2)*q);c.getContext('2d').drawImage(a.imgShade,(-HB-a.bx+e)*q,(-HB-a.by+e)*q,BOX*q,BOX*q)}
  a.key=''}
const SM=34; // shadow margin, art units

/* draw one sticker: die-cut edge, art, sheen, and a real folded corner */
const tmp=mk(4,4);
function paint(a){
  const pe=Math.round(Math.max(0,Math.min(.75,a.peel))*100)/100,key=[pe,a.edgeA.toFixed(2),a.sheen.toFixed(2),a.blink?1:0,a.fold].join();if(key===a.key)return;a.key=key;
  const c=a.main,x=c.getContext('2d'),W=c.width,H=c.height,r=a.res;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
  const body=()=>{if(a.edgeA>.01){x.globalAlpha=Math.min(1,a.edgeA);x.drawImage(a.die,0,0);x.globalAlpha=1}x.drawImage(a.blink&&a.bmpBlink||a.bmp,0,0)};
  if(pe<.012)body();
  else{
    const n=FOLDS[a.fold],L=Math.hypot(...n),nx=n[0]/L,ny=n[1]/L;
    const D=((a.sup[a.fold]-pe*a.ext[a.fold])/L-(a.bx*nx+a.by*ny))*r,big=W+H;  // fold line: p.n = D
    const half=(q,e=0)=>{const ox=nx*(D+e),oy=ny*(D+e);q.beginPath();q.moveTo(ox-ny*big,oy+nx*big);q.lineTo(ox+ny*big,oy-nx*big);q.lineTo(ox+ny*big-nx*big,oy-nx*big-ny*big);q.lineTo(ox-ny*big-nx*big,oy+nx*big-ny*big);q.closePath();q.clip()};
    x.save();half(x);body();x.restore();
    if(tmp.width<W||tmp.height<H){tmp.width=Math.max(tmp.width,W);tmp.height=Math.max(tmp.height,H)}
    const t=tmp.getContext('2d'),len=pe*a.ext[a.fold]/L*r*.82+2,far=D-len-18*r;
    // the flap lives between the fold line and `far`; bound that band inside the sprite
    let X0=W,X1=0,Y0_=H,Y1=0;const seen=(px,py)=>{X0=Math.min(X0,px);X1=Math.max(X1,px);Y0_=Math.min(Y0_,py);Y1=Math.max(Y1,py)};
    for(const q of[D,far]){for(const px of[0,W]){const py=(q-px*nx)/ny;if(py>=0&&py<=H)seen(px,py)}for(const py of[0,H]){const px=(q-py*ny)/nx;if(px>=0&&px<=W)seen(px,py)}}
    for(const px of[0,W])for(const py of[0,H]){const q=px*nx+py*ny;if(q<=D&&q>=far)seen(px,py)}
    X0=Math.floor(X0);Y0_=Math.floor(Y0_);X1=Math.min(W,Math.ceil(X1)+1);Y1=Math.min(H,Math.ceil(Y1)+1);if(X1<=X0||Y1<=Y0_){X0=Y0_=0;X1=W;Y1=H}
    t.setTransform(1,0,0,1,0,0);t.globalCompositeOperation='source-over';t.clearRect(X0,Y0_,X1-X0,Y1-Y0_);
    const k=1.82; // <2 = the flap rolls rather than creasing flat
    t.save();t.beginPath();t.rect(X0,Y0_,X1-X0,Y1-Y0_);t.clip();half(t);t.transform(1-k*nx*nx,-k*nx*ny,-k*nx*ny,1-k*ny*ny,k*D*nx,k*D*ny);t.drawImage(a.back,0,0);t.restore();
    const gr=t.createLinearGradient(nx*D,ny*D,nx*(D-len),ny*(D-len));
    gr.addColorStop(0,'rgba(168,104,72,.50)');gr.addColorStop(.22,'rgba(214,160,122,.24)');gr.addColorStop(.5,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(232,190,158,.30)');
    t.globalCompositeOperation='source-atop';t.fillStyle=gr;t.fillRect(X0,Y0_,X1-X0,Y1-Y0_);
    const reach=len*1.02+16*r,sg=x.createLinearGradient(nx*D,ny*D,nx*(D-reach),ny*(D-reach));sg.addColorStop(0,'rgba(107,60,38,.34)');sg.addColorStop(clamp(len/reach,0,.95),'rgba(107,60,38,.26)');sg.addColorStop(1,'rgba(107,60,38,0)');
    x.globalCompositeOperation='source-atop';x.fillStyle=sg;x.fillRect(X0,Y0_,X1-X0,Y1-Y0_);x.globalCompositeOperation='source-over';
    x.drawImage(tmp,X0,Y0_,X1-X0,Y1-Y0_,X0,Y0_,X1-X0,Y1-Y0_)}
  if(a.sheen>0&&a.sheen<1){const p=(a.sheen*1.7-.35)*(W+H),b=.16*(W+H),g=x.createLinearGradient(p*.5-b*.5,p*.5-b*.5,p*.5+b*.5,p*.5+b*.5);
    g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.save();x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()}
}
