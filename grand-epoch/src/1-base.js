/* ---------- small maths helpers and the look of each era ---------- */
const {sin,cos,PI,min,max,abs,hypot,floor,random,atan2,sqrt}=Math,TAU=PI*2,clamp=(v,a,b)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},R=(a,b)=>a+random()*(b-a),pick=a=>a[floor(random()*a.length)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rgb=h=>[16,8,0].map(s=>(((h>>s)&255)/255)**2.2),mixc=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const money=n=>{n=floor(n);return '$'+(n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e5?(n/1e3).toFixed(0)+'K':n.toLocaleString('en-US'))};
const ERAS=[
{y:'1926',place:'Riviera, 1926',tag:'Jazz, sea air and gold leaf',ui:'#0f7480',m:1,
 top:0x3f9fc4,hor:0xffd9a8,sun:0xffe2b0,sea:0x1c8fa3,land:0xe8c98f,grass:0x8fae5a,wall:0xfff0d6,trim:0xcf9440,acc:0x0f8a8f,roof:0xd9482b,floorA:0xf6ead2,floorB:0x5d9f9f,carpet:0xc2272d,bed:0x17959a,hat:'cloche',cl:[0xd9482b,0x2a9d8f,0xf0b93a,0xf7f0e0,0x5b3a6e,0xe88fa0],scale:[0,3,5,7,10,12,15],mil:220},
{y:'1703',place:'Kyoto, 1703',tag:'Lanterns, blossom and hot springs',ui:'#b13a4c',m:3,
 top:0x7aa3cf,hor:0xffd3cf,sun:0xffdcc4,sea:0x3a8290,land:0xb8b58a,grass:0x7ba05e,wall:0xf6eee0,trim:0x5a2c22,acc:0xb8322f,roof:0x36485a,floorA:0xd8bf8a,floorB:0xc7a869,carpet:0xa8252f,bed:0xc8506a,hat:'straw',cl:[0x35507d,0xb8322f,0xe9b9c4,0x5d7d58,0x6a4a86,0xf0e0c0],scale:[0,2,5,7,9,12,14],mil:196},
{y:'48 BC',place:'Alexandria, 48 BC',tag:'Lighthouse views and library passes',ui:'#a4601c',m:9,
 top:0x4aa0cc,hor:0xffe2a8,sun:0xffe6ac,sea:0x1a9c9c,land:0xe6c896,grass:0xdcb98a,wall:0xf1dcb4,trim:0x1f62a8,acc:0xd0452a,roof:0xdc9c34,floorA:0xf3e2c0,floorB:0xc98a4b,carpet:0x1f62a8,bed:0x1f62a8,hat:'band',cl:[0xf8f0dc,0xe0ae3c,0x2a7fa0,0xd0593a,0xf4e2b8,0x3f8f74],scale:[0,1,5,7,8,12,13],mil:208},
{y:'∞',place:'Cloudgate, year unknown',tag:'Wizards tip in starlight',ui:'#6d4fa3',m:27,
 top:0x6d7fd8,hor:0xffc7dc,sun:0xffdff0,sea:0xffe6f0,land:0xa9d3a8,grass:0x8cc9a4,wall:0xfbf4ff,trim:0xc79a4a,acc:0x7a58c0,roof:0x6a56c8,floorA:0xf6efff,floorB:0x9a86d8,carpet:0x5a3aa8,bed:0x7a58c0,hat:'cone',cl:[0x6a4fc0,0x2f9fa8,0xe07fb0,0x3d4fa8,0xf0c860,0xf4f0ff],scale:[0,2,4,7,9,11,14],mil:247}];
ERAS.forEach(e=>{for(const k of['top','hor','sun','sea','land','grass','wall','trim','acc','roof','floorA','floorB','carpet','bed'])e[k]=rgb(e[k]);e.cl=e.cl.map(rgb)});
const C={ink:rgb(0x24303a),skin:[0xf1c7a3,0xc98e63,0x8a5a3c,0xe0ac82].map(rgb),white:rgb(0xfffaf0),gold:rgb(0xdca03a),wood:rgb(0x7a4a2c),dark:rgb(0x3a2a28),leaf:rgb(0x3f8f4a),leaf2:rgb(0x2f7748),pink:rgb(0xf7a9bf),glow:rgb(0xffd58a),stone:rgb(0xd8cdb8),cash:rgb(0x5fae5a),pool:rgb(0x35c4cf),grey:rgb(0x8f98a0)};
