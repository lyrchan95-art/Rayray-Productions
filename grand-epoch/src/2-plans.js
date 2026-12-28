/* ---------- the four hotels: floor plan, building list, staff, guests and story ----------
   x runs left to right, z runs towards the arriving guest, angle 0 faces +z.
   zones are the walkable floors: b = box, c = circle, s = strip between two points; y -> y1 slopes along the strip or along z.
   A zone with p only exists once that building is up. */
const PLAN=[
/* 1. Riviera: three terraces cut into a cliff. Everything arrives at the bottom, everybody sleeps at the top. */
{id:'riviera',style:'Three terraces on a sea cliff',rule:'Guests climb. Their luggage does not. Carry each trunk from the kerb up to the right suite.',
 bound:[-36,-37,36,39],start:[0,24],spawn:[0,37],ribbon:[0,11.6],desk:[[0,-9.4]],counter:[0,-7.6,5,1.2],q:[0,-5.6,0,1.45],till:[4.6,-8.8],hallBox:[-10,-12.4,10,2],
 zones:[{b:[-36,4,36,39],y:0},{b:[-25,-13,25,4],y:3},{b:[-30,-37,30,-20],y:6.5},{b:[-4,3.9,4,11],y:3,y1:0},{b:[-24,-20.1,-19.4,-12.9],y:6.5,y1:3},{b:[19.4,-20.1,24,-12.9],y:6.5,y1:3}],
 suites:[[-4.2,-32,0],[4.2,-32,0],[-12.6,-32,0],[12.6,-32,0],[-21,-32,0],[21,-32,0],[-28,14,PI/2],[-28,24,PI/2]],
 am:{bar:{k:'fun',n:'Cocktail bar',want:['drink'],seats:[[-17,-9],[-13.4,-9],[-17,-4.6],[-13.4,-4.6]],till:[-15.2,1],pay:.5,dur:7},
  eat:{k:'eat',n:'Terrace restaurant',seats:[[13,-9],[17,-9],[13,-4.4],[17,-4.4],[15,-.4]],till:[11.2,1.6],pay:.6,dur:8},
  pool:{k:'soak',n:'Sea pool',want:['drink'],seats:[[12.6,27.6],[16.2,27.6],[19.8,27.6],[23.4,27.6]],till:[10.6,17],pay:.55,dur:9}},
 st:[{ty:'bag',x:7,z:15,n:'Luggage'},{ty:'bag',x:26.6,z:-22.4,n:'Cliff lift',p:'funi'},{ty:'drink',x:-15.2,z:-11.4,n:'Bar',p:'bar'}],
 rest:[-22.4,-3],spots:[[-6,8],[6,8],[-14,14],[14,14],[-8,24],[8,24],[20,32],[-18,30],[-22,0],[22,0],[-8,-23],[8,-23],[-18,-24],[18,-24],[0,-2],[24,14]],
 pads:[['hall','hall','Grand hall',100,0,0,-3],['s0','s','First suite',70,0],['s1','s','Second suite',70,0],
  ['desk','job','Receptionist',60,1,-7.4,-8],['bell','job','Bellboy',55,1,-3.8,17.6],['maid','job','Housekeeper',80,1,-7,-23.6],['s2','s','Third suite',120,1],['bar','am','Cocktail bar',190,1,-15.2,-2],
  ['eat','am','Terrace restaurant',300,2,15,2.4],['s3','s','Fourth suite',300,2],['cap','up','Brass luggage cart',220,2,10.6,12.6],
  ['funi','up','Cliff lift for trunks',480,3,27,10],['pool','am','Sea pool',520,3,18,14.6],['rest','up','Staff room',300,3,-22.4,-.6],['s4','s','Fifth suite',430,3],
  ['hand','job','Porter',420,4,3.8,17.6],['serve','job','Barman',420,4,-11,-11],['s5','s','Sixth suite',560,4],['tower','up','Art deco tower',900,4,0,-23.4],
  ['s6','s','Beach pavilion',620,5],['maid2','job','Second housekeeper',480,5,7,-23.6],['s7','s','Second beach pavilion',700,5],['lift','lift','The Time Lift',1200,5,-14,17]]},
/* 2. Kyoto: a one-storey ring of rooms around a garden, hot springs behind. */
{id:'kyoto',style:'A ring of paper rooms around a garden',rule:'The corridor boards sing when you run and wake sleepers. Walk softly, or cut through the garden. Keep the three baths warm.',
 bound:[-35,-47,35,39],start:[0,20],spawn:[0,37],ribbon:[0,8.4],desk:[[0,-1.6]],counter:[0,0,4.6,1],q:[0,1.8,0,1.4],till:[4.4,-.6],hallBox:[-10,-2,10,7],
 zones:[{b:[-35,-47,35,39],y:0},{b:[-10,-2,10,7],y:.5},{b:[-14.5,-33.4,-11,-1],y:.5,q:1},{b:[11,-33.4,14.5,-1],y:.5,q:1},{b:[-14.5,-5,14.5,-1.5],y:.5,q:1},{b:[-14.5,-28.5,14.5,-25],y:.5,q:1},{b:[-22.6,-33.2,-14.4,-2.8],y:.5},{b:[14.4,-33.2,22.6,-2.8],y:.5},{b:[3,-19,10,-10.6],y:.5,p:'tea'},{b:[-25,1,-12.4,10],y:.5,p:'eat'}],
 suites:[[-18.5,-6.6,PI/2],[18.5,-6.6,-PI/2],[-18.5,-14.2,PI/2],[18.5,-14.2,-PI/2],[-18.5,-21.8,PI/2],[18.5,-21.8,-PI/2],[-18.5,-29.4,PI/2],[18.5,-29.4,-PI/2]],
 am:{tea:{k:'fun',n:'Tea house',want:['green tea','roast tea','plum tea'],seats:[[5,-17.4],[8.4,-17.4],[5,-13],[8.4,-13]],till:[2,-10],pay:.5,dur:7},
  bath:{k:'soak',n:'Hot springs',ga:[0,1,2],seats:[[-9.2,-34],[-6.8,-34],[-1.2,-34],[1.2,-34],[6.8,-34],[9.2,-34]],till:[11.6,-31],pay:.6,dur:10},
  eat:{k:'eat',n:'Kaiseki dining room',seats:[[-22.4,3.4],[-18.6,3.4],[-14.8,3.4],[-22.4,7.4],[-18.6,7.4]],till:[-12,-.2],pay:.65,dur:8}},
 ga:[{n:'West bath',x:-8,z:-38.6,p:'bath',ty:'wood',use:.62,add:26},{n:'Middle bath',x:0,z:-38.6,p:'bath',ty:'wood',use:.74,add:26},{n:'East bath',x:8,z:-38.6,p:'bath',ty:'wood',use:.88,add:26}],
 st:[{ty:'wood',x:27,z:-2,n:'Firewood',p:'bath'},{ty:'wood',x:-14,z:-39.6,n:'Wood shed',p:'shed'},{ty:'green tea',x:3,z:-22.6,n:'Green tea',p:'tea'},{ty:'roast tea',x:6.4,z:-22.6,n:'Roast tea',p:'tea'},{ty:'plum tea',x:9.6,z:-22.6,n:'Plum tea',p:'tea'}],
 rest:[27,9],spots:[[0,-15],[-5,-23],[5,-8.4],[-5,-8.4],[12.6,-12],[-12.6,-12],[12.6,-20],[-12.6,-20],[0,-26.6],[0,-30.4],[8,14],[-8,14],[18,16],[-18,16],[0,24],[-26,-12],[26,-14]],
 pads:[['hall','hall','Cedar entrance hall',100,0,0,2.4],['s0','s','Crane room',70,0],['s1','s','Pine room',70,0],
  ['desk','job','Receptionist',60,1,-6.4,-.6],['bell','job','Bellboy',55,1,2.4,14],['maid','job','Housekeeper',80,1,-9.4,-26.6],['s2','s','Plum room',120,1],['bath','am','Hot springs',220,1,0,-30.6],
  ['tea','am','Tea house',330,2,6,-9],['s3','s','Wave room',300,2],['shed','up','Wood shed by the baths',260,2,-14,-37],
  ['runner','up','Felt for the west corridor',420,3,-12.7,-17.8],['eat','am','Kaiseki dining room',460,3,-18.6,11.4],['s4','s','Moon room',430,3],['hand','job','Bath keeper',420,3,11.6,-37],
  ['serve','job','Tea master',450,4,11.4,-23.6],['rest','up','Staff house',330,4,27,6.4],['s5','s','Maple room',560,4],['stage','up','Lantern stage',800,4,18,12],
  ['runner2','up','Felt for the east corridor',500,5,12.7,-17.8],['s6','s','Snow room',640,5],['maid2','job','Second housekeeper',480,5,9.4,-26.6],['s7','s','Cedar room',720,5],['lift','lift','The Time Lift',1300,5,0,-42.6]]},
/* 3. Alexandria: one long procession, gate to library, a canal down the middle. */
{id:'alexandria',style:'A palace on one long axis, split by a canal',rule:'Rome and Egypt are not speaking. Rome sleeps on the west bank, Egypt on the east: stand at the left or right desk to choose. Keep three basins full in the heat.',
 bound:[-36,-57,36,39],start:[0,24],spawn:[0,37],ribbon:[0,11.6],desk:[[-3.4,-5.2],[3.4,-5.2]],counter:[0,-3.6,8.6,1.2],q:[0,-1.6,0,1.45],till:[7,-5.6],hallBox:[-14,-8,14,8],
 zones:[{b:[-36,-57,36,39],y:0},{b:[-14,-8,14,8],y:1},{b:[-6,7.9,6,10.6],y:1,y1:0},{b:[-14,-57,14,-10.4],y:2},{b:[-14,-10.5,14,-7.9],y:2,y1:1},{b:[-22.4,-43.4,-13.9,-10.6],y:2},{b:[13.9,-43.4,22.4,-10.6],y:2}],
 suites:[[-18.2,-14.6,PI/2],[18.2,-14.6,-PI/2],[-18.2,-22.6,PI/2],[18.2,-22.6,-PI/2],[-18.2,-30.6,PI/2],[18.2,-30.6,-PI/2],[-18.2,-38.6,PI/2],[18.2,-38.6,-PI/2]],
 am:{bath:{k:'soak',n:'Marble baths',ga:[0],seats:[[-27,15],[-23,15],[-27,19],[-23,19]],till:[-19.6,20.6],pay:.6,dur:9},
  eat:{k:'eat',n:'Feasting court',ga:[1],seats:[[21,15],[25,15],[21,19],[25,19],[29,17]],till:[18.4,20.6],pay:.65,dur:8},
  lib:{k:'cult',n:'Little library',want:['star scroll','river scroll','lion scroll','ship scroll'],seats:[[-10,-49],[-5.4,-49],[5.4,-49],[10,-49]],till:[0,-47.4],pay:.7,dur:8}},
 ga:[{n:'Bath basin',x:-18.4,z:13,p:'bath',ty:'water',use:.8,add:30},{n:'Kitchen basin',x:17,z:12.4,p:'eat',ty:'water',use:.8,add:30},{n:'Garden basin',x:0,z:-9.4,p:'garden',ty:'water',use:1,add:30}],
 st:[{ty:'water',x:30,z:29,n:'River steps'},{ty:'water',x:-30,z:3,n:'Water wheel',p:'wheel'},{ty:'star scroll',x:-10,z:-54.6,n:'Star scrolls',p:'lib'},{ty:'river scroll',x:-4,z:-54.6,n:'River scrolls',p:'lib'},{ty:'lion scroll',x:4,z:-54.6,n:'Lion scrolls',p:'lib'},{ty:'ship scroll',x:10,z:-54.6,n:'Ship scrolls',p:'lib'}],
 levers:[[-8,-12.6],[0,-12.8],[8,-12.6]],rest:[-29,-6],spots:[[-8,4],[8,4],[-10,14],[10,14],[-9,-19],[9,-19],[-9,-29],[9,-29],[-9,-41],[9,-41],[0,-46],[-26,8],[26,8],[0,24],[-16,28],[16,28]],
 water:[[-2.2,-20.6,2.2,-13.8],[-2.2,-32.6,2.2,-23.8],[-2.2,-44.2,2.2,-35.8]],
 pads:[['hall','hall','Hall of columns',100,0,0,1.4],['s0','s','Ibis chamber',70,0],['s1','s','Eagle chamber',70,0],
  ['desk','job','Receptionist',60,1,-8,-6],['bell','job','Bellboy',55,1,-3.6,17],['maid','job','Housekeeper',80,1,-9,-46],['garden','up','Garden basin and palms',150,1,0,-9.6],['bath','am','Marble baths',240,1,-25,11.6],['s2','s','Lotus chamber',150,1],
  ['eat','am','Feasting court',340,2,25,11.6],['s3','s','Laurel chamber',310,2],['wheel','up','Water wheel',330,2,-30,7],
  ['canal','up','Sluice gates',480,3,-4.8,-14.4],['rules','up','Seating law of the two banks',360,3,8,-6],['s4','s','Reed chamber',450,3],['lib','am','Little library',560,3,0,-50.6],
  ['hand','job','Water carrier',460,4,-26,1],['litter','up','Your own litter',420,4,5,20],['serve','job','Scribe',480,4,6.8,-46.4],['s5','s','Marble chamber',600,4],['rest','up','Servants\' court',340,4,-26,-8],
  ['s6','s','Papyrus chamber',680,5],['maid2','job','Second housekeeper',500,5,9,-46],['s7','s','Forum chamber',760,5],['pharos','up','Lighthouse fire',900,5,26,-5],['lift','lift','The Time Lift',1400,5,29,6]]},
/* 4. Cloudgate: floating islands and bridges. */
{id:'cloudgate',style:'Floating islands tied together by bridges',rule:'Every island hangs from a star lamp. Catch fallen stars and feed the lamps, or the suite sinks with the guest in it.',
 bound:[-50,-56,50,38],start:[0,23],spawn:[0,34],ribbon:[0,11],desk:[[0,-6.6]],counter:[0,-4.8,4.6,1.1],q:[0,-2.8,0,1.4],till:[4.2,-6.4],hallBox:[-9,-9,9,9],
 zones:[{c:[0,0,12.4],y:0},{c:[0,27,9.4],y:-1.5},{s:[0,10,0,20,4.4],y:0,y1:-1.5},
  {c:[-17.5,-17,6.4],y:2,i:0},{s:[-7,-7,-14,-13.6,3.2],y:0,y1:2,i:0},{c:[17.5,-17,6.4],y:1.4,i:1},{s:[7,-7,14,-13.6,3.2],y:0,y1:1.4,i:1},
  {c:[-19,14.6,6.4],y:1,i:2},{s:[-8.4,6,-15,11.4,3.2],y:0,y1:1,i:2},{c:[19,14.6,6.4],y:-1,i:3},{s:[8.4,6,15,11.4,3.2],y:0,y1:-1,i:3},
  {c:[31,-2,8.4],y:1.6,p:'eat'},{s:[10.5,-1,24.5,-2,3.4],y:0,y1:1.6,p:'eat'},{c:[-31,-2,8.4],y:2.2,p:'pool'},{s:[-10.5,-1,-24.5,-2,3.4],y:0,y1:2.2,p:'pool'},{c:[0,-31,9.4],y:3.6,p:'obs'},{s:[0,-10.5,0,-23.5,3.6],y:0,y1:3.6,p:'obs'},
  {c:[-42,15,6.4],y:3.6,i:4},{s:[-33.6,4.6,-39,10,3.2],y:2.2,y1:3.6,i:4},{c:[42,15,6.4],y:.4,i:5},{s:[33.6,4.6,39,10,3.2],y:1.6,y1:.4,i:5},
  {c:[-41,-20,6.4],y:4,i:6},{s:[-33.6,-8.4,-38,-15,3.2],y:2.2,y1:4,i:6},{c:[41,-20,6.4],y:3.2,i:7},{s:[33.6,-8.4,38,-15,3.2],y:1.6,y1:3.2,i:7},
  {c:[0,-49.4,6],y:5.4,p:'lift'},{s:[0,-39,0,-45,3.4],y:3.6,y1:5.4,p:'lift'}],
 suites:[[-17.5,-17,PI/4],[17.5,-17,-PI/4],[-19,14.6,2.3],[19,14.6,-2.3],[-42,15,2.5],[42,15,-2.5],[-41,-20,.42],[41,-20,-.42]],
 am:{eat:{k:'eat',n:'Kitchen that cooks itself',seats:[[28,-5],[33,-6],[28,1],[33,2]],till:[26,-2],pay:.65,dur:8},
  pool:{k:'soak',n:'Starlight pool',seats:[[-33,-4.4],[-29.6,-4.4],[-33,.4],[-29.6,.4]],till:[-26,-2],pay:.6,dur:9},
  obs:{k:'cult',n:'Observatory',want:['red potion','blue potion','gold potion'],seats:[[-4.4,-33.4],[4.4,-33.4],[-4.4,-28.4],[4.4,-28.4]],till:[2.8,-25.4],pay:.75,dur:8}},
 st:[{ty:'star',x:-5.4,z:7.4,n:'Star net',p:'net'},{ty:'red potion',x:6.6,z:4.6,n:'Red potion',p:'obs'},{ty:'blue potion',x:8.6,z:1.4,n:'Blue potion',p:'obs'},{ty:'gold potion',x:9.2,z:-2.6,n:'Gold potion',p:'obs'},{ty:'bag',x:5.4,z:24,n:'Luggage'}],
 rest:[-8.6,2.4],spots:[[0,4],[-6,-3],[6,-3],[4,30],[-5,29],[0,22],[-3,8],[3,8]],farSpots:{eat:[[30,-2],[33,-2]],pool:[[-31,-2],[-34,-2]],obs:[[0,-31],[0,-27]]},
 pads:[['hall','hall','Round hall',100,0,0,2],['s0','s','Owl island',70,0,-6.4,-6.6],['s1','s','Fox island',70,0,6.4,-6.6],
  ['desk','job','Receptionist',60,1,-5.6,-7.4],['bell','job','Bellboy',55,1,-3.6,25],['maid','job','Housekeeper',80,1,4,8.4],['s2','s','Whale island',150,1,-8,5.4],['pool','am','Starlight pool',260,1,-9.8,-1],['s3','s','Moth island',260,1,8,5.4],
  ['eat','am','Kitchen that cooks itself',360,2,9.8,-1.2],['net','up','Star net',340,2,-5,4.6],['s4','s','Heron island',400,2,-33.4,4.2],
  ['obs','am','Observatory',560,3,0,-9.8],['hand','job','Lamplighter',460,3,-3,9.6],['s5','s','Stag island',500,3,33.4,4.2],['lamp','up','Longer lamp wicks',440,3,3.4,5],
  ['serve','job','Potion mixer',520,4,6,6.6],['s6','s','Lynx island',640,4,-33.4,-7.6],['rest','up','Napping cloud',360,4,-6.4,3.2],['ward','up','Anti-frog ward',560,4,0,29],
  ['s7','s','Dragon island',760,5,33.4,-7.6],['maid2','job','Second housekeeper',520,5,3.8,-8.6],['dome','up','Dome of clocks',1000,5,-3.6,-1],['lift','lift','The Time Lift',1600,5,0,-38]]}];

/* chapters: goals are [counter, amount, words]; night is the set piece that ends the chapter */
const CH=[
[{t:'An empty cliff',s:'You used to carry bags for other people. Now you own a cliff, a loan and a very good hat.'},
 {t:'Open for the season',s:'The first motorcars are winding up the coast road. Every guest has brought far too much luggage.',goals:[['bag',8,'Trunks delivered'],['room',1,'Suite fully furnished'],['happy',5,'Happy departures']],night:{n:'The first full house',s:'A coach party has arrived early. Get their trunks off the road.',T:100,need:8,mix:{carry:3,fix:1},fix:'Pick up trunk'}},
 {t:'Lunch on the terrace',s:'Aunt Odile, who lent you the money, has come to see the menu. She has opinions about the forks.',goals:[['room',2,'Suites fully furnished'],['decor',4,'Decorations placed'],['happy',10,'Happy departures']],night:{n:'The regatta lunch',s:'Forty sailors, one waiter. The glasses will not carry themselves.',T:110,need:12,mix:{carry:3,catch:1},fix:'Wipe spill'}},
 {t:'The hill wins',s:'Your knees have filed a complaint. An engineer from Nice says trunks can climb a cliff on rails.',goals:[['bag',14,'Trunks delivered'],['drink',10,'Drinks served'],['room',4,'Suites fully furnished']],night:{n:'The mistral',s:'The wind has come early. Hold down anything with a fringe.',T:95,need:14,mix:{fix:4},fix:'Hold it down'}},
 {t:'Moving pictures',s:'A film star has taken the sixth suite under the name Mrs Smith. So have three photographers.',goals:[['catch',4,'Photographers shooed'],['happy',16,'Happy departures'],['rating',3.6,'Star rating']],night:{n:'Premiere on the promenade',s:'She will walk down the stairs at nine. Nobody with a camera may be there first.',T:100,need:9,mix:{catch:3,fix:1},fix:'Straighten carpet'}},
 {t:'The midnight ball',s:'Aunt Odile wants the loan back by midnight, or a dance. She did not say which she would prefer.',goals:[['room',6,'Suites fully furnished'],['decor',9,'Decorations placed'],['happy',22,'Happy departures'],['rating',4.0,'Star rating']],night:{n:'The midnight ball',s:'Every room is full, the band has started and the wind is getting up.',T:130,need:22,mix:{carry:2,fix:2,catch:1},fix:'Light candle'},end:'Aunt Odile danced until four and tore up the loan. The lift in the garden has started humming.'}],
[{t:'A quiet valley',s:'The lift doors open on cherry blossom. Nobody here has ever heard a car horn, and they would like to keep it that way.'},
 {t:'Hot water',s:'The spring runs warm but not hot. The old bath keeper says the fire must never sleep, and then goes to sleep.',goals:[['wood',12,'Logs on the fires'],['room',1,'Room fully furnished'],['happy',8,'Happy departures']],night:{n:'The first frost',s:'The valley freezes tonight. Bring wood to every brazier.',T:105,need:10,mix:{carry:4},fix:'Light brazier'}},
 {t:'Three kinds of tea',s:'Hana, whose family built the tea house, will lend it to you for one season. Bring the wrong cup and she will know.',goals:[['tea',14,'Right cups served'],['room',3,'Rooms fully furnished'],['happy',12,'Happy departures']],night:{n:'Monkeys at the moon viewing',s:'The mountain monkeys have heard there will be dumplings.',T:100,need:10,mix:{catch:3,fix:1},fix:'Rescue dumplings'}},
 {t:'The floor that sings',s:'The corridor boards chirp like birds to warn of thieves. You are the loudest thief in Kyoto.',goals:[['quiet',15,'Nights without a sound'],['tea',10,'Right cups served'],['decor',6,'Decorations placed']],night:{n:'The shogun sleeps',s:'He is a very light sleeper. Do every chore, but do not run on the boards.',T:140,need:12,mix:{fix:4},fix:'Fold screen',quiet:1}},
 {t:'The lantern makers',s:'The town wants its festival on your lawn. Hana wants her tea house back when it is over.',goals:[['happy',26,'Happy departures'],['quiet',14,'Nights without a sound'],['rating',3.9,'Star rating']],night:{n:'Lantern night',s:'Light the lanterns before the wind puts out the first one.',T:100,need:16,mix:{fix:5},fix:'Light lantern'}},
 {t:'The shaking ground',s:'The ground has been trembling all week. The guests are pretending not to notice. So is Hana.',goals:[['room',8,'Rooms fully furnished'],['wood',26,'Logs on the fires'],['happy',34,'Happy departures'],['rating',4.2,'Star rating']],night:{n:'The earthquake',s:'Screens down, fires loose, everyone in the garden. Put it right, quickly.',T:135,need:25,mix:{fix:3,carry:2,catch:1},fix:'Raise screen'},end:'Not one cup was broken. Hana says you may keep the tea house, if you keep the quiet. The pagoda has begun to hum.'}],
[{t:'The queen\'s plot',s:'Cleopatra has given you a strip of sand between Rome\'s embassy and her own. She calls it a gift.'},
 {t:'The long walk',s:'The river is at the front. The guests are at the back. The sun is everywhere.',goals:[['water',12,'Jars carried'],['room',2,'Chambers fully furnished'],['happy',8,'Happy departures']],night:{n:'The noon of no wind',s:'The heat is sitting on the palace. Water every court.',T:115,need:10,mix:{carry:4},fix:'Raise awning'}},
 {t:'Two banks',s:'A senator and a priestess have been given facing rooms. There is now a line drawn on the floor.',goals:[['peace',10,'Guests on the right bank'],['room',4,'Chambers fully furnished'],['happy',14,'Happy departures']],night:{n:'The banquet of insults',s:'Someone has compared the Tiber to a ditch. Calm them, table by table.',T:110,need:14,mix:{fix:4,catch:1},fix:'Calm quarrel'}},
 {t:'The borrowed books',s:'The Great Library lends you a shelf. Theon, the librarian, counts the scrolls every night and sighs.',goals:[['scroll',12,'Right scrolls delivered'],['peace',12,'Guests on the right bank'],['decor',7,'Decorations placed']],night:{n:'The sandstorm',s:'A brown wall is coming over the lake. Cover the canal, close the shutters, find the cats.',T:110,need:16,mix:{fix:3,catch:2},fix:'Close shutter'}},
 {t:'The queen will visit',s:'She may arrive by boat, or in a carpet. Be ready for both.',goals:[['room',6,'Chambers fully furnished'],['scroll',12,'Right scrolls delivered'],['happy',24,'Happy departures'],['rating',3.9,'Star rating']],night:{n:'The queen\'s procession',s:'She walks from the gate to the library. Every step of it must be perfect before she gets there.',T:125,need:22,mix:{fix:3,carry:2,catch:1},fix:'Strew petals'}},
 {t:'Smoke on the harbour',s:'Caesar has set fire to some ships. The wind is blowing towards the books.',goals:[['water',30,'Jars carried'],['room',8,'Chambers fully furnished'],['happy',30,'Happy departures'],['rating',4.1,'Star rating']],night:{n:'The night of the fire',s:'Sparks are landing on the roofs. Save the scrolls.',T:140,need:30,mix:{fix:4,carry:3},fix:'Put out sparks'},end:'Theon counted the scrolls at dawn. One extra. He put your name on it. Under the lighthouse, the lift is waiting.'}],
[{t:'No ground at all',s:'The lift has run out of floors. There is only cloud, and a guest book already signed by people you have not met yet.'},
 {t:'What holds it up',s:'Each island hangs from a lamp, and each lamp burns fallen stars. Nobody has explained this to the insurance company.',goals:[['star',14,'Stars fed to lamps'],['room',2,'Suites fully furnished'],['happy',9,'Happy departures']],night:{n:'The dim night',s:'The stars are falling all at once. Catch them while they are warm.',T:105,need:14,mix:{carry:4},fix:'Trim lamp'}},
 {t:'A small frog problem',s:'Your guests are wizards. When a wizard sneezes, somebody becomes a frog.',goals:[['catch',6,'Frogs turned back'],['bag',14,'Trunks delivered'],['room',4,'Suites fully furnished']],night:{n:'The wizards\' duel',s:'It was over a parking space. There are frogs everywhere.',T:105,need:14,mix:{catch:3,fix:1},fix:'Break spell'}},
 {t:'The potion hour',s:'The astronomers see further with something in the glass. Red for the past, blue for the future, gold for dinner.',goals:[['potion',14,'Right potions served'],['star',30,'Stars fed to lamps'],['decor',8,'Decorations placed']],night:{n:'The storm between hours',s:'Time is coming loose. Pin it down before it is yesterday.',T:110,need:20,mix:{fix:4,catch:1},fix:'Pin down hour'}},
 {t:'Old friends',s:'Aunt Odile, Hana and Theon have all booked the same week. None of them will say how.',goals:[['room',6,'Suites fully furnished'],['potion',14,'Right potions served'],['happy',28,'Happy departures'],['rating',3.9,'Star rating']],night:{n:'Dinner across the centuries',s:'Four eras, one table, three ideas about forks.',T:130,need:22,mix:{carry:3,fix:2,catch:1},fix:'Set a place'}},
 {t:'The last floor',s:'The lift will make one more journey, and it needs someone to hold the door. It has been you all along.',goals:[['star',60,'Stars fed to lamps'],['room',8,'Suites fully furnished'],['happy',34,'Happy departures'],['rating',4.2,'Star rating']],night:{n:'The grand epoch',s:'Every guest you ever had, on every island, all at once. Keep it in the air until dawn.',T:165,need:30,mix:{carry:3,fix:3,catch:2},fix:'Steady the island'},end:'The sun came up under the hotel. In the guest book, under tomorrow, somebody has written your name.'}]];

/* guest types. bags, pat (patience), tip, sp (walking speed), love (furnishing taste), wish list, f (faction), hue (index into era clothes), w (how often) */
const FOLK=[
[{n:'Heiress',q:'Travels with two trunks. Tips like a queen.',bags:2,pat:1,tip:1.9,love:1,wish:['fun','eat'],hue:5,w:2},
 {n:'Racing driver',q:'Hates queues more than slow cars.',bags:1,pat:.6,tip:1.3,sp:1.35,love:2,wish:['soak','fun'],hue:0,w:3},
 {n:'Newlywed',q:'Forgives everything except a bare room.',bags:1,pat:1.2,tip:1,love:0,wish:['eat','soak'],hue:3,w:3,room:1.8},
 {n:'Gambler',q:'Goes to the bar twice and sleeps late.',bags:1,pat:1,tip:1.4,love:1,wish:['fun','eat','fun'],hue:4,w:2,long:1.5},
 {n:'Film star',q:'Brings photographers. They come over the wall.',bags:2,pat:.85,tip:2.2,love:0,wish:['soak','eat'],hue:2,w:1,from:3,pest:1}],
[{n:'Poet',q:'Wakes if a leaf lands. Writes about it.',pat:1.3,tip:1,love:0,wish:['fun','soak'],hue:4,w:3,noise:1.8},
 {n:'Silk merchant',q:'Eats well, pays well, complains well.',pat:.9,tip:1.8,love:1,wish:['eat','fun'],hue:1,w:2},
 {n:'Samurai',q:'Will not show that the bath is cold. Will mention it later.',pat:.75,tip:1.3,love:0,wish:['soak','eat'],hue:0,w:2,heat:1.8},
 {n:'Pilgrim',q:'Little money, long memory. Good for your name.',pat:1.6,tip:.4,love:0,wish:['soak'],hue:3,w:3,fame:2},
 {n:'Kabuki actor',q:'Practises entrances in the corridor at night.',pat:1,tip:1.6,love:2,wish:['fun','eat','soak'],hue:2,w:1,from:2,loud:1}],
[{n:'Roman senator',q:'Sleeps badly near Egyptians.',pat:.8,tip:1.6,love:1,wish:['soak','eat'],hue:3,f:'Rome',w:3},
 {n:'Priestess of Isis',q:'Sleeps badly near Romans.',pat:1,tip:1.4,love:0,wish:['cult','soak'],hue:2,f:'Egypt',w:3},
 {n:'Greek scholar',q:'Asks for one scroll, then another.',pat:1.3,tip:.8,love:0,wish:['cult','eat','cult'],hue:0,w:2,from:3},
 {n:'Nubian gold trader',q:'Pays in gold and wants the best of all of it.',pat:.8,tip:2.4,love:1,wish:['eat','soak'],hue:1,w:1},
 {n:'Gladiator',q:'Eats twice. Starts arguments, finishes them too.',pat:.7,tip:1.2,love:2,wish:['eat','soak','eat'],hue:3,f:'Rome',w:1,from:2,brawl:1}],
[{n:'Wizard',q:'Sneezes. Somebody becomes a frog.',bags:0,pat:.8,tip:1.8,love:0,wish:['cult','soak'],hue:0,w:3,pest:1},
 {n:'Star sailor',q:'Quick on her feet and lands anywhere.',bags:1,pat:.7,tip:1.4,sp:1.4,love:2,wish:['eat','soak'],hue:1,w:2},
 {n:'Time tourist',q:'Packed for every century.',bags:2,pat:1,tip:1.6,love:2,wish:['eat','cult'],hue:4,w:2},
 {n:'Ghost',q:'Barely touches the bed. Hates bright rooms.',bags:0,pat:1.6,tip:.7,love:0,wish:['soak','cult'],hue:5,w:1,clean:1,fame:1.6},
 {n:'Moon duchess',q:'If her island dips one inch, everyone hears about it.',bags:1,pat:.65,tip:2.6,love:1,wish:['cult','eat','soak'],hue:2,w:1,from:2,sink:2}]];

/* staff: two candidates per job, each with a habit */
const TRAIT={quick:{n:'Quick',d:'Works fast, tires fast.',sp:1.35,en:1.5},steady:{n:'Steady',d:'Never fast, hardly ever tired.',sp:.95,en:.55},charm:{n:'Charming',d:'Guests leave a little happier.',mood:5},neat:{n:'Perfectionist',d:'Slower, but rooms come out spotless.',work:.75,shine:7},owl:{n:'Night owl',d:'Sleepy by day, brilliant after dark.',night:1},proud:{n:'Proud',d:'Needs praise twice as often, then works wonders.',en:1.3,praise:2},shy:{n:'Shy',d:'Quick when no guests are about.',shy:1},gossip:{n:'Gossip',d:'Stops to talk. Knows what guests like.',work:.85,mood:4,intel:1}};
const CREW=[
 {rule:'They will tell you, loudly, when they need a rest.',bell:[['Pip','quick'],['Anselme','steady']],desk:[['Colette','charm'],['Hugo','quick']],maid:[['Inès','neat'],['Babette','gossip']],hand:[['Big Marcel','steady'],['Tino','quick']],serve:[['Raymond','owl'],['Josie','charm']],maid2:[['Claudine','steady'],['Fifi','quick']]},
 {rule:'They will never admit to being tired. Watch for a bowed head.',bell:[['Taro','steady'],['Isamu','quick']],desk:[['Kiku','charm'],['Sadako','steady']],maid:[['Ohana','shy'],['Tomoe','neat']],hand:[['Old Genji','steady'],['Rokuro','proud']],serve:[['Master Sen','neat'],['Yuki','quick']],maid2:[['Mitsu','quick'],['Ume','steady']]},
 {rule:'Paid in bread and compliments. Praise goes twice as far.',bell:[['Little Ptah','quick'],['Marcus','charm']],desk:[['Philo','gossip'],['Berenike','proud']],maid:[['Tahat','steady'],['Zosime','neat']],hand:[['Hapi','quick'],['Bes','steady']],serve:[['Young Euclid','proud'],['Iras','quick']],maid2:[['Nefret','charm'],['Dion','quick']]},
 {rule:'They use magic. It is very fast, and now and then it goes wrong.',bell:[['Nimbus','quick'],['Bartleby','steady']],desk:[['Pim','quick'],['Ottoline','charm']],maid:[['Broomhilda','steady'],['Wick','quick']],hand:[['Ember','quick'],['Tallow','steady']],serve:[['Doctor Froth','proud'],['Quill','neat']],maid2:[['Sweep','owl'],['Mop','charm']]}];

/* what each job takes off your hands, for the hiring panel */
const JOBDO={bell:['Carries trunks to the suites and brings you the takings','Brings firewood to the baths and brings you the takings','Carries water to the basins and brings you the takings','Carries trunks and stars, and brings you the takings'],
 maid:'Cleans suites after guests leave and picks up the tips',maid2:'Shares the cleaning',desk:'Checks guests in, so you can leave the desk',hand:['Shares the trunks','Shares the firewood','Shares the water','Shares the stars and trunks'],serve:['Takes drinks to guests','Takes the right tea to guests','Takes the right scroll to guests','Takes the right potion to guests']};

/* suite furnishing: four places, three tastes */
const TASTE=['Calm','Grand','Playful'],SLOT=[['Bed',34],['Light',22],['Seat',26],['Wall',30]];
const FURN=[[['Linen daybed','Gilded bed','Striped bed'],['Shell lamp','Chandelier','Paper globes'],['Wicker chair','Velvet sofa','Zebra stool'],['Seascape','Sunburst mirror','Travel posters']],
 [['Plain futon','Silk futon','Patterned futon'],['Paper lamp','Bronze lantern','Goldfish lantern'],['Floor cushion','Lacquer bench','Drum stool'],['Ink scroll','Gold screen','Kite']],
 [['Reed bed','Lion bed','Boat bed'],['Oil lamp','Tripod fire','Glass lamps'],['Linen stool','Ivory chair','Hippo bench'],['Lotus frieze','Gold relief','Dice mosaic']],
 [['Cloud bed','Throne bed','Hammock of light'],['Moon jar','Crystal crown','Fireflies'],['Moss seat','Winged chair','Bouncing mushroom'],['Quiet window','Dragon tapestry','Talking portrait']]];
/* garden decorations: [name, price, beauty] */
const DECO=[[['Potted palm',18,2],['Striped parasol',26,3],['Marble nymph',48,5],['Fountain',90,8]],[['Stone lantern',18,2],['Bonsai',26,3],['Red parasol',48,5],['Little shrine',90,8]],[['Clay urn',18,2],['Fire bowl',26,3],['Sphinx',48,5],['Obelisk',90,8]],[['Glow mushroom',18,2],['Crystal',26,3],['Floating books',48,5],['Orrery',90,8]]];
const PEST=['Photographer','Monkey','Cat','Frog'],PESTDO=['Shoo','Catch','Catch','Turn back'];

/* small decisions, by hotel. c: nights of room price, r: rating, m: mood of everyone staying, e: energy of all staff */
const MEMO=[
[['The band wants a raise','They are, admittedly, very good.','Approve',{c:-1.5,m:8},'Hum instead',{m:-5}],['A critic has checked in','Send a bottle to the suite, on the house?','Send it',{c:-1.2,r:.25},'Ignore',{r:-.08}],['A duchess lost her tiara','She remembers it being very expensive.','Pay her',{c:-2,r:.2},'Search the palms',{e:-15,r:.05}],['The fisherman has too many lobsters','Cheap, if you take all of them today.','Take them all',{c:-1,m:7},'Just two',{}],['A racing team wants your drive','Ten laps around the fountain. They pay.','Wave the flag',{c:3,m:-7},'Not on my gravel',{r:.05}],['The staff want Sunday off','All of them. This Sunday.','Fair enough',{c:-1,e:45},'Next month',{e:-12}]],
[['A cricket sings outside the Crane room','One guest loves it. One does not.','Leave it',{m:4},'Move it politely',{e:-6,r:.06}],['The rice merchant offers a discount','For a sign with his face on it.','Accept',{c:2.2,r:-.1},'Decline',{r:.06}],['A guest left a poem as payment','It is not a bad poem.','Hang it up',{r:.18},'Ask for coins',{c:1,r:-.08}],['Snow on the maple','The gardener wants to leave it. Guests keep slipping.','Leave it',{m:6,r:-.05},'Sweep',{e:-10}],['The lord\'s cook wants your kitchen','For one night, all of it.','Bow',{c:3,m:-6},'Bow lower and refuse',{e:6}],['The attendants have sore feet','New sandals for everyone?','Buy them',{c:-1.4,e:45},'Bandages',{c:-.3,e:12}]],
[['A legion wants every bed','They pay upfront, but they march at four.','Take them',{c:3.5,m:-9},'Decline',{r:.08}],['A cat is asleep on the ledger','It is a sacred cat.','Wait',{e:10,c:-.6},'Lift it gently',{r:-.1,c:.6}],['The tax collector is early','He would accept lunch.','Lunch',{c:-1,m:3},'Full accounts',{c:-2,r:.15}],['Caesar\'s cousin wants your bed','Not the hotel. Your bed.','Give it up',{c:2.4,r:.06},'Offer the roof',{r:-.05,m:4}],['A crocodile in the canal','Only a small one.','Name it',{m:6,r:-.04},'Hire a man',{c:-1.2,r:.08}],['The servants ask for beer','It is, to be fair, a hot day.','A barrel',{c:-1.2,e:45},'Water',{e:8}]],
[['An alchemist will pay in gold','Probably gold.','Accept',{c:'?'},'Cash only',{r:.04}],['A cloud has asked for a room','It does not have hands.','Give it a room',{c:1.4,m:4},'Suggest the lawn',{r:-.05}],['Tuesday has gone missing','Guests booked on Tuesday are upset.','Refund Tuesday',{c:-2,r:.2},'Offer two Mondays',{m:-6}],['A dragon wants the pool','She will heat it for nothing.','Welcome in',{m:8,r:-.06},'Members only',{c:-.5}],['Your own ghost has complained','About the service, in fifty years.','Take notes',{r:.12,e:-8},'Argue',{m:3}],['The brooms want a holiday','They have drawn a little map.','Let them fly',{c:-1.2,e:45},'After the gala',{e:-10}]]];
