/* CATALOG. Flags for the prototype stickers, and the PNG swap point.
   To replace any drawing with a bitmap, add one line to PNG: {sofa:'stickers/sofa.png'}.
   A PNG is a 900x900 canvas whose centre pixel is the sticker's floor anchor. Nothing else changes. */
const PNG={};
Object.assign(ART.window,{wall:1});Object.assign(ART.garland,{wall:1,stiff:.45});Object.assign(ART.portrait,{wall:1});Object.assign(ART.shelf,{wall:1});
Object.assign(ART.lamp,{glow:[0,-240,330]});
for(const[k,v]of Object.entries({sleeper:.72,tabby:.86,kitten:1.12,box:1.12}))Object.assign(ART[k],{pet:1,voice:v});
ART.sleeper.snore=1;
for(const k in PNG)ART[k]=Object.assign({},ART[k],{src:PNG[k]});
