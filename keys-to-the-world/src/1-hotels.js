// The ten hotels: floor plans, palettes, guests, staff, requests, events and story.
//
// Floor-plan characters (one string per row, back of the lot first):
//   A-Z plot the player can buy   .  indoor hall      ,  outdoor path     g  garden
//   w   water                     b  bridge           s  sand             r  rock      #  thick wall
//   $   front desk                @  arrival point    %  pier             &  heritage piece
//   1 2 stairs or lift, joining the same digit on other levels
//
// Tags used by guests and answers: quiet truth show care fast love play lux solo
// Effects: c cash, m guests' mood, r reputation, s staff mood, e staff energy, L house speciality
const TAGS = { quiet: 'peace and quiet', truth: 'the real story', show: 'being dazzled', care: 'small kindnesses', fast: 'no waiting', love: 'romance', play: 'a bit of mischief', lux: 'the very best', solo: 'being left alone' };

const HOTELS = [
{
  id: 'alpine', name: 'The Alpine Pink Hotel', place: 'Swiss Alps', rank: 'Bellboy', verb: 'Build', need: 'Warmth',
  plan: 'Dollhouse, four storeys, one staircase', view: 'doll', cam: { yaw: 0, pitch: .17, dist: 34, y: 5.6, x: 8.5, z: 2 },
  how: 'Every room loses heat, and higher floors lose more. Put a hearth in each room, keep it stoked and keep the woodshed full.',
  pal: { wall: 0xf2a9b8, wall2: 0xffd9df, floor: 0xb98258, hall: 0xc9808f, wood: 0x8d5635, fab: 0xb23a5b, acc: 0xffd37a, metal: 0xc99b4b, green: 0x4f7a5c, white: 0xfff4ee, sky: [0x9cc4e4, 0xffdfe2], night: [0x141d44, 0x53487c], ground: 0xd3ddf0, uniform: 0x6f3f94 },
  levels: [
    { y: 0, m: ['AAAAAA..1..BBBBBB', 'AAAAAA.....BBBBBB', 'AAAAAA..$..BBBBBB', '.................', ',,,,,,,,,,,,,,,,,', ',,,,,,,,@,,,,,,,,'] },
    { y: 2.7, m: ['CCCCDDD.1.EEEFFFF', 'CCCCDDD...EEEFFFF', 'CCCCDDD...EEEFFFF', '.................'] },
    { y: 5.4, m: ['GGGGHHH.1.IIIJJJJ', 'GGGGHHH...IIIJJJJ', 'GGGGHHH...IIIJJJJ', '.................'] },
    { y: 8.1, m: ['   KKKK.1.LLLL   ', '   KKKK...LLLL   ', '   KKKK...LLLL   ', '   ...........   '] }],
  special: { kind: 'Chocolate parlour', needs: 'cocoa' },
  items: ['hearth', 'cocoa', 'eiderdown', 'cuckoo'],
  role: { n: 'Firekeeper', d: 'Stokes the hearths and mends things' },
  staff: [['Homesick', 'Village kids on a first job. A kind word goes a long way.', 'praise', 'train', .95], ['Sturdy', 'Grew up hauling hay. Never tires, never hurries.', 'rest', 'praise', .85], ['Eager', 'Wants to learn everything today.', 'train', 'rest', 1.1]],
  guests: [
    ['Honeymooner', ['love', 'solo'], ['show'], 'They keep forgetting you are in the room.', 2, 1.1, 1],
    ['Tired skier', ['care', 'quiet'], ['play'], 'Boots off before the door has closed.', 1, .9, 1],
    ['Old mountaineer', ['truth', 'quiet'], ['lux'], 'Reads the barometer before the menu.', 1, .9, 1],
    ['Family on holiday', ['play', 'care'], ['solo'], 'Somebody small is under the desk.', 3, 1.15, 1.5]],
  asks: [
    ['It is so cold upstairs. What can you do for us?', ['Bring cocoa and an extra quilt', 'care'], ['Light a candle and close the door', 'love'], ['Tell them how the first climbers slept', 'truth']],
    ['What should we do with the evening?', ['A sledge race down the back lane', 'play'], ['The window seat, and nobody near it', 'solo'], ['The accordion show in the hall', 'show']],
    ['Is that the famous peak out there?', ['Name every ridge on it', 'truth'], ['Just say it is lovely, and let them look', 'quiet'], ['Offer the best table facing it', 'lux']],
    ['Could you do anything special for tonight?', ['Snow lanterns outside their window', 'love'], ['Hide a carved marmot in the room', 'play'], ['Warm their slippers by the fire', 'care']]],
  events: [
    ['A pipe has frozen on the top floor.', ['Thaw it properly', { c: -60, m: 2 }], ['Wrap it in scarves and hope', { m: -5 }]],
    ['The baker’s sleigh is stuck in the pass. No bread this morning.', ['Send the staff to dig it out', { e: -18, m: 4 }], ['Serve last night’s cake', { c: -20, m: 1 }]],
    ['A grey-suited man from the corporation is measuring the lobby.', ['Offer him cocoa', { r: .05 }], ['Ask him to leave', { s: 8 }]],
    ['A guest’s dog has chosen the hall rug as its home.', ['Let it stay', { m: 5, c: -15 }], ['Send it to the stable', { m: -4 }]]],
  crisis: { day: 8, warn: 'The barometer is dropping. A blizzard is due on day 8, and the road will close for two days. Stock wood now.', now: 'The blizzard is here. The road is closed, so no wood is coming and nobody can leave until it opens.' },
  story: {
    who: 'Henri Vasseur', look: 'An old man in a 1968 ski jacket, holding a photograph.',
    acts: ['Madame Lumière owns the Alpine Pink Hotel, and she is dying. She gives you thirty days to make it pay, or it goes to the grey corporation. You are the only bellboy left.', 'The first guests are in. Madame watches from the top window and counts the lit rooms.', 'Madame says the hotel was full only once, in the winter of 1968. She won’t say why.', 'She has asked you to keep the stove in the hall alight, whatever happens. “Someone may still be on the road.”', 'A man has arrived on foot. He is asking whether the owner still takes sugar in her cocoa.'],
    asks: [['“Does she still live here?”', ['Tell him yes, on the top floor', 1], ['Say you can’t discuss the owner', 0], ['Ask if he has a reservation', 0]], ['“I left without saying goodbye. Fifty years is a long time to be rude.”', ['Then don’t be late tonight', 1], ['I’m sure she has forgotten', 0], ['Would you like to see the menu?', 0]], ['“What should I bring her?”', ['Two cups, by the hall stove', 1], ['Flowers from the shop', 0], ['The bill, settled', 0]]],
    end: 'They sat by the hall stove until the fire was only a glow. In the morning Madame gave you her key. The old concierge gave you a letter and asked you not to open it until you own something you would be sorry to lose.' }
},
{
  id: 'budapest', name: 'The History Hotel', place: 'Budapest', rank: 'Concierge', verb: 'Serve', need: 'Story',
  plan: 'Two houses, one river, your own bridge', cam: { yaw: .5, pitch: .72, dist: 32, y: 0, x: 13, z: 5.5 },
  how: 'Guests come for the city. Each morning, plan a guide, a boat and a dinner for each party. If the boat runs late, dinner falls apart.',
  pal: { wall: 0xe8c877, wall2: 0xf7e6b4, floor: 0x9a6a3c, hall: 0xd8c49a, wood: 0x6b3f22, fab: 0x24584f, acc: 0xc8482f, metal: 0xd9a83c, green: 0x5d7f4a, white: 0xfff6e0, sky: [0x7fa9c9, 0xffd79a], night: [0x101a38, 0x7a4a4f], ground: 0xc9b48c, uniform: 0x24584f },
  levels: [
    { y: 0, m: ['AAAABBBBB.wwwwww.EEEEFFFFF', 'AAAABBBBB.wwwwww.EEEEFFFFF', 'AAAABBBBB.wwwwww.EEEEFFFFF', '1.........wwwwww.........2', '....$.....bbbbbb..........', '..........bbbbbb..........', 'CCCCDDDDD.wwwwww.GGGGGHHHH', 'CCCCDDDDD.wwwwww.GGGGGHHHH', 'CCCCDDDDD.wwwwww.GGGGGHHHH', ',,,,,,,,,,wwwwww%,,,,,,,,,', ',,,,@,,,,,wwwwww,,,,,,,,,,'] },
    { y: 2.7, m: ['IIIIJJJJJ        KKKKLLLLL', 'IIIIJJJJJ        KKKKLLLLL', 'IIIIJJJJJ        KKKKLLLLL', '1........        ........2'] }],
  special: { kind: 'Reading archive', needs: 'archive' },
  items: ['archive', 'cimbalom', 'samovar', 'oldmap'],
  role: { n: 'Boatman', d: 'Keeps the boat to time and mends things' },
  staff: [['Raconteur', 'Tells every guest a story. Guests love it, the queue doesn’t.', 'praise', 'rest', .85], ['Punctual', 'Owns three watches. Thrives on training.', 'train', 'praise', 1.12], ['Proud', 'Third generation in service. Don’t flatter, just pay.', 'tip', 'praise', 1]],
  guests: [
    ['Historian', ['truth', 'quiet'], ['show'], 'Correcting the brochure in pencil.', 1, 1, .8],
    ['Old lovers', ['love', 'truth'], ['fast'], 'They ask for the room they had in 1972.', 2, 1.1, .9],
    ['Grieving guest', ['care', 'solo'], ['play', 'show'], 'One suitcase, two tickets.', 1, 1, .6],
    ['Stag party', ['play', 'show'], ['quiet'], 'Matching hats. Already.', 3, 1.2, 1.8]],
  asks: [
    ['Which part of the city should I see?', ['The street the guidebooks leave out', 'truth'], ['The baths, where nobody talks', 'solo'], ['The ruin bars, all of them', 'play']],
    ['Tell me about this building.', ['Who hid here, and from whom', 'truth'], ['Who fell in love on the stairs', 'love'], ['The film star who broke the chandelier', 'show']],
    ['Would you eat at this place?', ['I’d go with you as far as the door', 'care'], ['Ask for the table by the river', 'love'], ['Yes, and there is a violinist on a bicycle', 'show']],
    ['I don’t know what I want tonight.', ['Soup, and a room with the light on', 'care'], ['A key to the archive', 'truth'], ['Whatever the next table is having', 'play']]],
  events: [
    ['A cut-price tour company wants a desk in your hall.', ['Take their money', { c: 120, r: -.12 }], ['Refuse', { r: .06 }]],
    ['The Pest side is loud after midnight, and Buda can hear it.', ['Close the bar early', { c: -50, m: 4 }], ['Hand out earplugs', { m: -3 }]],
    ['A box of wartime letters turns up behind a wall.', ['Give them to the archive', { r: .08, L: 6 }], ['Frame them in the hall', { m: 5 }]],
    ['The bridge lamps have failed.', ['Relight them by hand', { e: -14, m: 5 }], ['Call an electrician', { c: -70 }]]],
  crisis: { day: 8, warn: 'The river is rising. Storms are forecast on day 8, and most boats will run late. Keep dinners loose that day.', now: 'Storm on the Danube. Boats are badly delayed today, so leave a long gap before dinner.' },
  story: {
    who: 'Klára Weisz', look: 'She studies the walls, not the view.',
    acts: ['Your first posting as a concierge. The hotel is two houses, the river runs between them, and nobody has ever made the two halves run on one clock.', 'The bridge is busy again. An old porter says there are more rooms here than the plans show.', 'Someone has written to ask whether the hotel still has a green salon. It isn’t on any plan.', 'Behind the archive wall, a mason finds a sealed door and a coat hook at a child’s height.', 'Klára Weisz has checked in. Her grandfather painted something here in 1944 and hid it.'],
    asks: [['“He wrote: I left it where the river can’t reach.”', ['Upstairs, on the Buda side', 1], ['Down in the cellar', 0], ['It was surely sold long ago', 0]], ['“There’s a coat hook here. So low.”', ['He was hiding a child', 1], ['The builders got it wrong', 0], ['We can have it removed', 0]], ['“If we find it, should I take it home?”', ['It’s yours. We’ll keep the hook', 1], ['It belongs to the hotel', 0], ['A museum would pay well', 0]]],
    end: 'Behind the green paint was a small portrait of a girl on your bridge. Klára took it home. She left the frame, and the hotel hung it empty.' }
},
{
  id: 'kyoto', name: 'The Quiet Hotel', place: 'Kyoto', rank: 'Concierge', verb: 'Curate', need: 'Stillness',
  plan: 'One low ring of rooms around a garden', cam: { yaw: .35, pitch: .82, dist: 27, y: 0, x: 10, z: 7 },
  how: 'Crowds make noise, and noise destroys stillness. Choose who to turn away each morning, and lead the tea ceremony at three.',
  pal: { wall: 0xeee6d3, wall2: 0xf8f3e6, floor: 0xc9c08a, hall: 0x8a6243, wood: 0x4d3628, fab: 0x6f7f5b, acc: 0xb5482e, metal: 0x4a4a48, green: 0x7c9a58, white: 0xfbf8ef, sky: [0xb9cdc9, 0xf4ead6], night: [0x141f2b, 0x3c4f55], ground: 0xb7b796, uniform: 0x39424e },
  levels: [{ y: 0, m: ['AAAABBBBCCCCDDDDEEEE', 'AAAABBBBCCCCDDDDEEEE', 'AAAABBBBCCCCDDDDEEEE', '....................', 'FFFF.gggggggggg.GGGG', 'FFFF.ggwwwwwggg.GGGG', 'FFFF.gwwwwwwwgg.GGGG', 'HHHH.gwwwwggggg.IIII', 'HHHH.ggwwgggggg.IIII', 'HHHH.gggggggggg.IIII', '....................', 'JJJJJ....$....KKKKKK', 'JJJJJ.........KKKKKK', ',,,,,,,,,,,,,,,,,,,,', ',,,,,,,,,@,,,,,,,,,,'] }],
  special: { kind: 'Tea room', needs: 'kettle' },
  items: ['kettle', 'screen', 'bonsai', 'onsen'],
  role: { n: 'Gardener', d: 'Rakes the garden quiet and mends things' },
  staff: [['Exacting', 'Beautiful work, slowly. Praise embarrasses them.', 'train', 'praise', .8], ['Silent', 'Makes no noise at all. Needs rest, not talk.', 'rest', 'train', .95], ['Devoted', 'Will work until they fall over. Watch their energy.', 'praise', 'tip', 1.05]],
  guests: [
    ['Tea student', ['truth', 'quiet'], ['fast'], 'Turns the bowl twice before drinking.', 1, 1, .5],
    ['Burnt-out designer', ['solo', 'quiet'], ['show', 'play'], 'Has left the phone in the shoe locker.', 1, 1.15, .5],
    ['Retired couple', ['love', 'care'], ['fast'], 'They walk in step.', 2, 1.1, .7],
    ['Travel blogger', ['show', 'lux'], ['quiet'], 'Moving the bonsai for a better angle.', 1, 1.5, 2.4]],
  asks: [
    ['What is there to do here?', ['Nothing. That’s the point', 'quiet'], ['Watch how the moss was laid', 'truth'], ['I’ll bring a warm towel to the veranda', 'care']],
    ['When is dinner?', ['When you feel like it. No one will knock', 'solo'], ['After the lantern is lit for you both', 'love'], ['Nine courses, on the lacquer', 'lux']],
    ['May I see the garden now?', ['At dusk, once the others have gone', 'solo'], ['Yes. This stone is from 1610', 'truth'], ['Take the bench, there’s room for two', 'love']],
    ['The water sounds different today.', ['You have a good ear. We moved one stone', 'truth'], ['Say nothing. Listen with them', 'quiet'], ['Would you like a blanket?', 'care']]],
  events: [
    ['A temple asks you to hold your bell until spring.', ['Agree', { r: .07, m: -1 }], ['Keep ringing it', { r: -.06 }]],
    ['A guest has raked their name into the gravel.', ['Rake it out before anyone sees', { e: -10, L: 4 }], ['Leave it until evening', { m: -5 }]],
    ['A film crew offers a great deal for one afternoon.', ['Turn them down', { L: 5, r: .05 }], ['Let them in', { c: 260, m: -12 }]],
    ['The old maple has dropped a branch on the path.', ['Leave it. It’s beautiful', { m: 4 }], ['Clear it', { e: -8 }]]],
  crisis: { day: 8, warn: 'A tour company has your address. Expect a coach on day 8. The fewer guests you hold that day, the better you’ll cope.', now: 'The coach is here with a megaphone. Everyone’s stillness will drain faster today.' },
  story: {
    who: 'Tea master Sato', look: 'She has refused every hotel in the city.',
    acts: ['The house has eleven rooms and could seat fifty. The owner’s only instruction is a blank card.', 'A tea master lives behind the bamboo. She has watched your lamps go out for three nights.', 'Sato left a cracked bowl on the step. Nobody is sure if it’s a gift or a complaint.', 'She came in, sat down, heard a door slam, and left.', 'Sato is staying one night, as a guest. She says she will know by morning.'],
    asks: [['“Why did you repair the bowl with gold?”', ['So the crack could stay', 1], ['To make it worth more', 0], ['It was the only glue', 0]], ['“You have empty rooms. Is business bad?”', ['No. They’re resting', 1], ['It’s the low season', 0], ['We’re running an offer soon', 0]], ['“What would you pay me?”', ['Nothing you’d respect', 1], ['Double the others', 0], ['A share of the profits', 0]]],
    end: 'In the morning her tray was washed and set by the tea room door, on the inside. She has never discussed it.' }
},
{
  id: 'riviera', name: 'The Summer Hotel', place: 'Amalfi Coast', rank: 'Duty Manager', verb: 'Manage', need: 'Glamour',
  plan: 'Five cliff terraces and one funicular', cam: { yaw: .55, pitch: .62, dist: 40, y: 4.5, x: 8, z: 13 }, lift: { cap: 4, speed: .95, n: 'Funicular' },
  how: 'Everyone wants the beach, and one small funicular gets them there. Summer is short, so set prices and overbook with care.',
  pal: { wall: 0xfff0cf, wall2: 0xfffaf0, floor: 0x5fb7b2, hall: 0xf5dfb0, wood: 0xc79a5b, fab: 0xf4c531, acc: 0x1f9aa6, metal: 0xf0f0ea, green: 0x6d9a3c, white: 0xffffff, sky: [0x4fb4dc, 0xd8f3ee], night: [0x0d2650, 0x315c84], ground: 0xd9b98a, uniform: 0x1f7f96 },
  levels: [
    { y: 10, m: [',,,,,,,@,,,,,,,,', ',,,,,,,,,,,,,,,,', 'AAAA.......BBBBB', 'AAAA...$...BBBBB', 'AAAA......1BBBBB'] },
    { y: 7.5, z: 5, m: ['CCCCDDDD..1FFFFF', 'CCCCDDDD...FFFFF', 'CCCCDDDD...FFFFF', '................'] },
    { y: 5, z: 9, m: ['GGGGGG....1IIIII', 'GGGGGG.....IIIII', 'GGGGGG.....IIIII', '................'] },
    { y: 2.5, z: 13, m: ['gggggggggg1JJJJJ', 'gggggggggg.JJJJJ', 'gggggggggg.JJJJJ', '................'] },
    { y: 0, z: 17, m: ['KKKKKK,,,,1,LLLL', 'KKKKKK,,,,,,LLLL', 'KKKKKK,,,,,,LLLL', ',,,,,,,,,,,,,,,,', 'ssssssssssssssss', 'ssssssssssssssss', 'wwwwwwwwwwwwwwww'] }],
  special: { kind: 'Beach club', needs: 'sunbed' },
  items: ['sunbed', 'spritz', 'lemontree', 'phototile'],
  role: { n: 'Lift hand', d: 'Speeds the funicular and mends things' },
  staff: [['Flirt', 'Guests adore them. Work happens around it.', 'praise', 'train', .85], ['Seasonal', 'Here for the summer. Tips are the whole point.', 'tip', 'train', 1.1], ['Local', 'Knows every cousin on the coast. Needs a proper lunch.', 'rest', 'tip', 1]],
  guests: [
    ['Influencer', ['show', 'lux'], ['quiet'], 'Asks where the light is before asking for the room.', 1, 1.1, 1.6],
    ['Yacht owner', ['lux', 'fast'], ['truth'], 'Has never carried a key.', 2, 1.6, 1.3],
    ['Loyal old couple', ['care', 'love'], ['fast', 'show'], 'Same week, same room, thirty-one years.', 2, .85, .8],
    ['Runaway novelist', ['solo', 'truth'], ['show'], 'Typing on a towel.', 1, 1, .6]],
  asks: [
    ['Can we get a table by the water?', ['The one everybody can see', 'show'], ['Your usual, with the cushion', 'care'], ['It’s ready. Skip the queue', 'fast']],
    ['Where do people go at sunset?', ['The blue tiles, at ten to seven', 'show'], ['The lemon steps. Take two glasses', 'love'], ['Away from the hotel, honestly', 'solo']],
    ['The funicular is full again.', ['I’ve held a car for you', 'fast'], ['Walk down with me. I’ll carry that', 'care'], ['It was built for lemons, in 1911', 'truth']],
    ['Anything interesting in town?', ['A boat, a chef and no price list', 'lux'], ['The bar where fishermen argue', 'truth'], ['A bench nobody has photographed', 'solo']]],
  events: [
    ['The hotel opposite has copied your parasols.', ['Send them a bill', { r: -.04, s: 8 }], ['Change yours overnight', { c: -90, r: .07 }]],
    ['A viral post says your lemons are fake.', ['Invite them to pick one', { r: .1, e: -8 }], ['Ignore it', { r: -.09 }]],
    ['Jellyfish are close to shore.', ['Close the beach for the morning', { m: -4, r: .05 }], ['Put out nets', { c: -80 }]],
    ['A film star’s agent wants three rooms, now.', ['Say you’re full', { r: .04 }], ['Shuffle everyone', { c: 220, m: -10 }]]],
  crisis: { day: 8, warn: 'Peak week. Your rival is hiring and will come for your staff on day 8. Keep them happy.', now: 'Your rival has made offers to your staff. Anyone unhappy may leave today.' },
  story: {
    who: 'Elsa and Bruno', look: 'Their luggage has worn a groove in your step.',
    acts: ['Sixty days of summer have to pay for the whole year. The hotel climbs a cliff, and the only way down is a lemon cart on a rail.', 'The season is open. Across the bay, someone is painting a hotel the same colour as yours.', 'It is your rival, the one who left you the late shifts in the Alps.', 'Every room is sold twice. Someone will be disappointed, and you’ll choose who.', 'Elsa and Bruno are here for their thirty-second summer. Their room was promised to a star.'],
    asks: [['“If you need our room, dear, just say.”', ['It has your name on it', 1], ['Would you mind the annexe?', 0], ['We can offer a refund', 0]], ['“Bruno can’t manage the steps this year.”', ['Then the beach will come up to you', 1], ['The funicular runs until six', 0], ['There’s a lovely pool nearby', 0]], ['“Will you still be here next summer?”', ['The groove in the step is staying', 1], ['It depends on the numbers', 0], ['I may be promoted', 0]]],
    end: 'You served their dinner on the top terrace, with sand in a tray under Bruno’s feet. The star posted a picture of it. It’s the only one from that summer anyone remembers.' }
},
{
  id: 'marrakech', name: 'The Labyrinth Hotel', place: 'Marrakech', rank: 'Duty Manager', verb: 'Design', need: 'Wonder',
  plan: 'A maze of courts you explore on foot', cam: { yaw: -.4, pitch: .98, dist: 26, y: 0, x: 8.5, z: 9.5 },
  how: 'Guests will get lost. Once or twice is a delight, more is a complaint. Set lanterns, scent and music at the turns, and ration the water.',
  pal: { wall: 0xc9663f, wall2: 0xe09468, floor: 0x2f8f8a, hall: 0xe2b98a, wood: 0x7a4526, fab: 0x9c2f3f, acc: 0x1f6f8b, metal: 0xd89a3a, green: 0x4e8a4a, white: 0xfbe9d2, sky: [0xf0b98a, 0xffe6bd], night: [0x1b1440, 0x7a3f55], ground: 0xd79b6c, uniform: 0x7b2d3a },
  levels: [{ y: 0, m: ['AAAA.BBBB.CCC.DDDDD', 'AAAA.BBBB.CCC.DDDDD', 'AAAA.BBBB.CCC.DDDDD', '......#.......#....', '.EEE.#FFFF.ggg.#HH.', '.EEE..FFFF.gwg..HH.', '.EEE#.FFFF.ggg#.HH.', '...#...............', 'III..ggggg.JJJJ.KKK', 'III#.gwwwg#JJJJ.KKK', 'III..gwwwg.JJJJ.KKK', '.....ggggg.........', 'LLL.......MMMM.#NNN', 'LLL#.$..#.MMMM..NNN', 'LLL......#MMMM#.NNN', '..#.....#..........', ',,,,,@,,,,,,,,,,,,,'] }],
  special: { kind: 'Hammam', needs: 'basin' },
  items: ['lantern', 'incense', 'musician', 'basin', 'minttea'],
  role: { n: 'Water carrier', d: 'Finds lost guests and mends things' },
  staff: [['Storyteller', 'Takes the long way round, and guests follow gladly.', 'praise', 'train', .88], ['Haggler', 'Everything is a negotiation. Tip them.', 'tip', 'praise', 1.08], ['Night owl', 'Slow at noon, brilliant after dark.', 'rest', 'train', 1]],
  guests: [
    ['Spice buyer', ['truth', 'fast'], ['show'], 'Smells the wall and nods.', 1, 1, .9],
    ['Lost romantic', ['love', 'play'], ['fast'], 'Has thrown away the map.', 2, 1.1, 1],
    ['Nervous traveller', ['care', 'quiet'], ['play'], 'Counts doors under their breath.', 1, .95, .7],
    ['Fashion editor', ['show', 'lux'], ['solo'], 'Wearing the curtains, somehow.', 1, 1.45, 1.4]],
  asks: [
    ['Which way is my room?', ['I’ll walk you there', 'care'], ['Follow the oranges. Or don’t', 'play'], ['Left, left, right, nine doors', 'fast']],
    ['Where is that music coming from?', ['A boy called Idris. Come and meet him', 'truth'], ['The rooftop. There’s a table for two', 'love'], ['I can have it stopped', 'quiet']],
    ['I want to see the souk.', ['With my aunt. She knows the weights', 'truth'], ['Before the crowds, at a gentle pace', 'care'], ['With a car, a stylist and a parasol', 'lux']],
    ['It’s very hot.', ['The cool room behind the blue door', 'quiet'], ['Mint tea and a silver tray', 'lux'], ['Race you to the fountain', 'play']]],
  events: [
    ['The well is lower than it was yesterday.', ['Buy a water cart', { c: -110, L: 5 }], ['Turn off the fountain', { m: -5 }]],
    ['A cat has had kittens in the linen store.', ['Move the linen', { e: -10, m: 5 }], ['Move the cat', { m: -3, s: -6 }]],
    ['A guide is charging guests to find their own rooms.', ['Hire him', { c: -40, m: 5 }], ['Run him off', { s: 5 }]],
    ['A carpet dealer has set up in your courtyard.', ['Take a share', { c: 130, m: -4 }], ['Serve him tea and wait', { r: .05 }]]],
  crisis: { day: 8, warn: 'The wind has turned south. A heatwave on day 8 will halve your water.', now: 'Heatwave. You have half the usual water, and guests tire of being lost much sooner.' },
  story: {
    who: 'Idris', look: 'A boy with a three-stringed lute and one good shoe.',
    acts: ['Nobody has a full plan of this house. The last manager went to find the west court and sent his resignation from there.', 'You keep hearing the same tune from behind different walls.', 'The musician is a boy called Idris. Guests stop being lost when he plays. They just stop.', 'A record company man has taken a room and is asking whose house the boy plays in.', 'Idris has asked to stay a night as a guest, to hear what it sounds like from a bed.'],
    asks: [['“The man says I should sign tonight.”', ['Read it with me first', 1], ['Sign with the hotel instead', 0], ['Take it, before he changes his mind', 0]], ['“If I go, who plays for the lost people?”', ['They’ll manage. You taught them', 1], ['That’s why you can’t go', 0], ['We’ll use a recording', 0]], ['“Will you keep my place in the courtyard?”', ['With the shoe on it', 1], ['For a month', 0], ['If you pay for it', 0]]],
    end: 'His first record begins with eleven seconds of your fountain. The sleeve thanks “the house where nobody was in a hurry to find me.”' }
},
{
  id: 'newyork', name: 'The Vertical Hotel', place: 'New York', rank: 'General Manager', verb: 'Compete', need: 'Pace',
  plan: 'Eight floors, nine tiles wide, one lift', view: 'doll', cam: { yaw: 0, pitch: .14, dist: 47, y: 10.2, x: 4.5, z: 2 }, lift: { cap: 3, speed: 1.15, n: 'Lift' },
  how: 'Every guest and every towel goes through one lift. Set its rule by the hour, buy a second car, and never let the queue build.',
  pal: { wall: 0x2b3a42, wall2: 0x3f525b, floor: 0x7a5a34, hall: 0x1f2a30, wood: 0x4a2f20, fab: 0x0f6a5f, acc: 0xe8b84a, metal: 0xe8c36a, green: 0x3f6d52, white: 0xf3ead6, sky: [0x7d9bb0, 0xe9d3b8], night: [0x0b1020, 0x3a2c4a], ground: 0x565c60, uniform: 0x1d2a33 },
  levels: [
    { y: 0, m: ['AAA.1.BBB', 'AAA...BBB', 'AAA.$.BBB', '.........', ',,,,@,,,,'] },
    { y: 2.6, m: ['CCC.1.DDD', 'CCC...DDD', 'CCC...DDD', '.........'] },
    { y: 5.2, m: ['EEE.1.FFF', 'EEE...FFF', 'EEE...FFF', '.........'] },
    { y: 7.8, m: ['GGGG1HHHH', 'GGGG.HHHH', 'GGGG.HHHH', '.........'] },
    { y: 10.4, m: ['III.1.JJJ', 'III...JJJ', 'III...JJJ', '.........'] },
    { y: 13, m: ['KKK.1.LLL', 'KKK...LLL', 'KKK...LLL', '.........'] },
    { y: 15.6, m: ['MMM.1.NNN', 'MMM...NNN', 'MMM...NNN', '.........'] },
    { y: 18.2, m: [' OOO1PPP ', ' OOO.PPP ', ' OOO.PPP ', ' ....... '] }],
  special: { kind: 'Rooftop bar', needs: 'martini' },
  items: ['martini', 'ticker', 'neon', 'jukebox'],
  role: { n: 'Lift operator', d: 'Speeds the lift and mends things' },
  staff: [['Union rep', 'Fair is fair. Rest breaks matter more than praise.', 'rest', 'praise', 1], ['Hustler', 'Two jobs and an audition. Tips, please.', 'tip', 'rest', 1.2], ['Clumsy kid', 'Reminds you of someone. Training sticks slowly, then all at once.', 'train', 'tip', .8]],
  guests: [
    ['Dealmaker', ['fast', 'lux'], ['truth', 'care'], 'Checking in, on a call, eating.', 1, 1.4, 1.2],
    ['Broadway fan', ['show', 'play'], ['quiet'], 'Humming the overture.', 2, 1, 1.4],
    ['Out-of-town couple', ['love', 'show'], ['fast'], 'Looking up. Still looking up.', 2, 1, 1],
    ['Night-shift reporter', ['truth', 'solo'], ['lux'], 'Sleeps at noon, asks questions at four.', 1, 1.05, .7]],
  asks: [
    ['I have twenty minutes for dinner.', ['It’s in the lift with you', 'fast'], ['Counter seat, no small talk', 'solo'], ['Take thirty. The skyline’s turning on', 'love']],
    ['Can you get tickets for tonight?', ['Front row, and the stage door', 'show'], ['Two in the balcony, very close together', 'love'], ['Box seats. They’ll hold the curtain', 'lux']],
    ['What’s going on on the ninth floor?', ['A rehearsal. Go and join in', 'play'], ['Off the record? The owner’s nephew', 'truth'], ['Nothing that will delay you', 'fast']],
    ['Recommend me something.', ['A diner with no sign and one cook', 'truth'], ['The bar on our roof, right now', 'show'], ['Karaoke. I’ll put your name down', 'play']]],
  events: [
    ['A rival across the street has cut prices.', ['Match them for a week', { c: -140, r: .04 }], ['Hold your rate', { r: .02, m: 1 }]],
    ['Two hundred towels are on the wrong floor.', ['All hands to the stairs', { e: -20, m: 4 }], ['Wait for the lift', { m: -7 }]],
    ['The clumsy bellboy has sent a trunk to Boston.', ['Teach him the tag system', { s: 10, c: -60 }], ['Fire him', { s: -16, r: .02 }]],
    ['A critic is in the lobby, unannounced.', ['Serve them like anyone else', { r: .06 }], ['Upgrade them', { c: -120, r: .05 }]]],
  crisis: { day: 8, warn: 'The union votes on day 8, and the gala is the same night. Rested staff vote with you.', now: 'Gala night. The lift is running at half speed and tired staff are walking out.' },
  story: {
    who: 'Teddy Marsh', look: 'Your worst bellboy, in a borrowed suit.',
    acts: ['Your name is on the door now. The building is nine steps wide and has one lift, and every rival in the city is watching the queue.', 'There is a new bellboy called Teddy. He has lost four hats and one guest.', 'Teddy sleeps in the linen room. He thinks you don’t know.', 'The board wants the clumsy kid gone before the gala.', 'Teddy has saved up for one night in the hotel, as a guest. He wants to know what the bags are for.'],
    asks: [['“I dropped every bag today. Every one.”', ['So did I, my first winter', 1], ['Then carry fewer', 0], ['It comes out of your pay', 0]], ['“Why do people come here if they’re so busy?”', ['To be expected somewhere', 1], ['For the location', 0], ['Tax reasons, mostly', 0]], ['“Do you think I could ever do your job?”', ['You’re already early for it', 1], ['With a degree', 0], ['Let’s get through this week', 0]]],
    end: 'He carried his own bag up, then came down and carried everyone else’s. The board sent a memo. You used it to level the front desk.' }
},
{
  id: 'venice', name: 'The Sinking Hotel', place: 'Venice', rank: 'General Manager', verb: 'Restore', need: 'Beauty',
  plan: 'A palazzo the tide walks into', cam: { yaw: -.5, pitch: .8, dist: 28, y: 0, x: 10, z: 5 },
  how: 'The ground floor floods with the tide, so read the forecast. Six old masterpieces need permits, artisans and patience. You can’t rebuild anything.',
  pal: { wall: 0xd98f78, wall2: 0xf1cdb4, floor: 0xd8cfc0, hall: 0xefe6d6, wood: 0x6a4733, fab: 0x1f6f78, acc: 0xc99a3b, metal: 0xd9b45c, green: 0x55806a, white: 0xf7f0e4, sky: [0x86bcc4, 0xf6dcc4], night: [0x0d2233, 0x31586a], ground: 0x9fb8ae, uniform: 0x7a1f36 },
  levels: [
    { y: 0, m: ['wwwwwwwwwwwwwwwwwwww', 'wAAAA.BBBBBBB.CCCCww', 'wAAAA.BBBBBBB.CCCCww', 'wAAAA.BBBBBBB.CCCCww', 'w1....&....&.......w', 'wDDDD.....$....EEEEw', 'wDDDD..........EEEEw', 'wDDDD&........&EEEEw', 'wwwwwwww,,,,wwwwwwww', 'wwwwwwww,@,,wwwwwwww'] },
    { y: 2.9, m: ['                    ', ' FFFF.GGGGGGG.HHHH  ', ' FFFF.GGGGGGG.HHHH  ', ' FFFF.GGGGGGG.HHHH  ', ' 1....&....&......  ', ' IIII..........JJJJ ', ' IIII..........JJJJ ', ' IIII..........JJJJ '] }],
  special: { kind: 'Masked salon', needs: 'masks' },
  items: ['masks', 'glasslamp', 'duckboard', 'harpsichord'],
  role: { n: 'Restorer', d: 'Speeds repairs to the masterpieces' },
  staff: [['Perfectionist', 'Will redo it until it’s right. Hates being rushed.', 'rest', 'train', .85], ['Gondolier’s son', 'Unbothered by water. Sings. Likes being noticed.', 'praise', 'rest', 1.05], ['Apprentice', 'Learning gilding. Slow today, a master by act five.', 'train', 'tip', .85]],
  guests: [
    ['Art conservator', ['truth', 'quiet'], ['show'], 'Kneeling to look at your skirting board.', 1, 1.1, .6],
    ['Carnival guest', ['play', 'show'], ['quiet'], 'You have not seen their face yet.', 1, 1.2, 1.6],
    ['Anniversary pair', ['love', 'care'], ['solo'], 'Sharing one pair of boots.', 2, 1.15, .9],
    ['Collector', ['lux', 'solo'], ['play'], 'Asking what isn’t for sale.', 1, 1.6, .8]],
  asks: [
    ['The floor is wet.', ['I’ve brought you dry boots', 'care'], ['Take off your shoes and dance', 'play'], ['So was Napoleon’s. Same tile', 'truth']],
    ['Is that ceiling original?', ['Two thirds. I’ll show you the join', 'truth'], ['Come back tonight, by candlelight', 'love'], ['There’s one like it in a private room', 'lux']],
    ['We’d like to see a museum.', ['After closing, with my friend’s key', 'solo'], ['The one with the mirror maze', 'play'], ['The palace, by the front steps', 'show']],
    ['What’s that sound at night?', ['The house settling. It has since 1587', 'truth'], ['A gondola. I’ll have it wait for you', 'love'], ['I’ll sit up in the hall, if it helps', 'care']]],
  events: [
    ['A cruise line offers to rent your façade for adverts.', ['No', { r: .08 }], ['One month only', { c: 320, r: -.16 }]],
    ['The permit office has lost your file.', ['Queue with pastries', { e: -8, L: 5 }], ['Pay for an express copy', { c: -110, L: 5 }]],
    ['Somebody has leaned a suitcase on a fresco.', ['Ask them kindly', { m: 1, L: 2 }], ['Rope the wall off', { m: -4, L: 5 }]],
    ['The tide has brought a gondola into the hall.', ['Serve drinks in it', { m: 7 }], ['Return it', { r: .04 }]]],
  crisis: { day: 9, warn: 'Acqua alta is forecast for day 9, the highest tide in thirty years. You’ll need duckboards and candles.', now: 'Acqua alta. The ground floor is under water until late tonight.' },
  story: {
    who: 'Contessa Morosini', look: 'She came by gondola and knew where to step.',
    acts: ['The palazzo loses two millimetres a year, and the bank has noticed. Your contract has one line in red: nothing may be removed.', 'The water came in, looked round and left. The staff didn’t stop serving.', 'Behind the damp, the restorers have found a second fresco under the first.', 'An investor will pay for everything, if he can add a gift shop and a laser show.', 'The contessa was born upstairs. She has come to see if you’ve ruined it.'],
    asks: [['“You’ve left the water stain on the stair.”', ['It’s the 1966 flood. It has a date', 1], ['It’s on the list to be painted', 0], ['Please watch your step', 0]], ['“Which fresco will you keep, the old or the older?”', ['Both. One wall each side of the door', 1], ['Whichever photographs better', 0], ['The insured one', 0]], ['“And when it sinks?”', ['Then it will sink looking like itself', 1], ['We’ll move to the mainland', 0], ['It won’t', 0]]],
    end: 'She asked for her old room and slept with the window open to the canal. The bank received a letter in the morning, on very old paper.' }
},
{
  id: 'desert', name: 'The Impossible Hotel', place: 'Red desert', rank: 'Group Boss', verb: 'Sustain', need: 'Silence',
  plan: 'Caves in two tiers, no straight lines', cam: { yaw: .25, pitch: .8, dist: 30, y: 0, x: 11, z: 5 },
  how: 'You make your own power, water and food. One truck comes on days 1 and 7. Go dark at night: guests sleep better, and the sky does the rest.',
  pal: { wall: 0xbd6844, wall2: 0xd98e62, floor: 0xf1dcb8, hall: 0xe9c69a, wood: 0x7d4f33, fab: 0xe9d3a8, acc: 0x2e4a7a, metal: 0xb98a4a, green: 0x7d8b4a, white: 0xf6e2c4, sky: [0xe5a466, 0xffe2ae], night: [0x080b26, 0x2a2350], ground: 0xe0ab74, uniform: 0xd8c39a },
  levels: [
    { y: 0, m: ['rrrrrrrrrrrrrrrrrrrrrr', 'rrAAArrrBBBBrrrCCCCrrr', 'rAAAAArBBBBBBrCCCCCCrr', 'rAAAArrrBBBBBrrCCCCrrr', 'rr.....r....r.......rr', 'r......1.....$.....DDr', 'rEEEE..........,.DDDDr', 'rEEEEEr,,,,,,,,rDDDDDr', 'rrEEErr,,,,,,,,rrDDDrr', 'sssssss,,,,,,,,sssssss', 'ssssssssss,@,sssssssss', 'ssssssssssssssssssssss'] },
    { y: 2.9, m: ['                      ', '  rFFFFr  GGGGG  rHHHr', '  FFFFF...GGGGG..HHHHr', '  FFFF....GGGG...HHHrr', '  ...............,,,,,', '     ..1......,,,,,,,,'] }],
  special: { kind: 'Star deck', needs: 'telescope' },
  items: ['telescope', 'solar', 'cistern', 'growbed', 'daybed'],
  role: { n: 'Engineer', d: 'Sweeps the solar panels and mends things' },
  staff: [['Bedouin guide', 'Reads the sky. Works best when trusted, not praised.', 'rest', 'praise', 1], ['Frugal', 'Turns off every tap. Wants to learn the systems.', 'train', 'tip', 1], ['City exile', 'Came for a month, two years ago. Needs company.', 'praise', 'rest', .95]],
  guests: [
    ['Sleepless CEO', ['solo', 'quiet'], ['show', 'fast'], 'Checks a wrist that has no watch.', 1, 1.6, .8],
    ['Stargazer', ['truth', 'quiet'], ['lux'], 'Asked for the darkest room.', 1, 1, .5],
    ['Desert newlyweds', ['love', 'play'], ['truth'], 'Named the camel already.', 2, 1.2, 1.1],
    ['Burnt-out nurse', ['care', 'solo'], ['play'], 'Keeps offering to help you.', 1, .9, .6]],
  asks: [
    ['Is there really no signal?', ['None. I checked for you, twice', 'care'], ['None at all. Good night', 'solo'], ['The rock is thirty metres thick', 'truth']],
    ['What do I do out here?', ['Sit. It gets louder, then quieter', 'quiet'], ['Race a camel. You’ll lose', 'play'], ['Learn five stars by name', 'truth']],
    ['I can’t sleep.', ['I’ll leave a lamp and a hot stone', 'care'], ['Then don’t. Come and look up', 'truth'], ['No one will ask you to', 'solo']],
    ['Could we have dinner outside?', ['On the dune, one lantern', 'love'], ['Bread baked in the sand. You dig', 'play'], ['Far from everyone, no talking', 'quiet']]],
  events: [
    ['The cistern has a hairline crack.', ['Seal it tonight', { e: -14, L: 6 }], ['Put a bucket under it', { L: -5 }]],
    ['A guest offers to pay for one hour of internet.', ['Tell them the mast is broken', { m: 3, r: .04 }], ['Sell it', { c: 200, m: -9 }]],
    ['The camels have eaten the herb garden.', ['Replant', { c: -50, L: 3 }], ['Serve camel’s-choice salad', { m: 3, L: -3 }]],
    ['Fuel sellers offer a generator, cheap.', ['No engines here', { r: .06, L: 2 }], ['Just for emergencies', { c: -90, m: -6, L: 8 }]]],
  crisis: { day: 8, warn: 'The horizon has gone brown. A sandstorm on day 8 will bury the panels. Fill the battery and save water.', now: 'Sandstorm. The panels are covered and need sweeping by hand.' },
  story: {
    who: 'Anneke Vries', look: 'She runs eleven companies and hasn’t slept since the ninth.',
    acts: ['There is no road, no well and no neighbour. Your partners call it the impossible hotel. The rock doesn’t seem to mind.', 'The first bread from your own wheat was terrible. Everyone asked for more.', 'Guests have started leaving their watches at the desk. There’s a drawer for them now.', 'The truck driver says the sky is wrong. He’s never been wrong himself.', 'Anneke Vries has arrived with no luggage. Your success tonight is measured in hours of sleep, and only hers.'],
    asks: [['“What time is breakfast?”', ['After you wake', 1], ['Seven sharp', 0], ['Whenever suits your calendar', 0]], ['“What if they need me?”', ['Then tomorrow they’ll still need you', 1], ['There’s a phone in the office', 0], ['Surely you have deputies', 0]], ['“It’s so dark. What do people look at?”', ['Nothing. Then everything', 1], ['We can turn the lamps on', 0], ['There’s a film on Thursdays', 0]]],
    end: 'She slept for fourteen hours. Nobody made a sound, and the camels were moved. She left her watch in the drawer.' }
},
{
  id: 'paris', name: 'The Grand Palace Hotel', place: 'Paris', rank: 'Group Boss', verb: 'Host', need: 'Attention',
  plan: 'A palace block around a court of honour', cam: { yaw: 0, pitch: .85, dist: 34, y: 0, x: 13, z: 5.5 },
  how: 'You can’t be everywhere, so put the right head in each department. Every third night is a great event, and the seating plan can start a war.',
  pal: { wall: 0xf1e6cf, wall2: 0xfffaf0, floor: 0xc9a26a, hall: 0xf6efe0, wood: 0x8a6238, fab: 0x274a8a, acc: 0xd8a4b0, metal: 0xe3bd62, green: 0x4f7d55, white: 0xffffff, sky: [0xa9bfe0, 0xfbe3da], night: [0x141a3c, 0x5a4a78], ground: 0xcfc6b4, uniform: 0x1c2746 },
  levels: [
    { y: 0, m: ['AAAAAABBBBBBBBBBBBBBCCCCCC', 'AAAAAABBBBBBBBBBBBBBCCCCCC', 'AAAAAABBBBBBBBBBBBBBCCCCCC', 'AAAAAABBBBBBBBBBBBBBCCCCCC', '..........................', 'DDDDD..1....$........EEEEE', 'DDDDD................EEEEE', 'DDDDD.ggggg,,,,ggggg.EEEEE', 'FFFFF.gwwwg,,,,gwwwg.GGGGG', 'FFFFF.ggggg,,,,ggggg.GGGGG', 'FFFFF.,,,,,,,,,,,,,,.GGGGG', '      ,,,,,,,@,,,,,,      '] },
    { y: 3, m: ['HHHHHIIIIIJJJJJJKKKKKLLLLL', 'HHHHHIIIIIJJJJJJKKKKKLLLLL', 'HHHHHIIIIIJJJJJJKKKKKLLLLL', 'HHHHHIIIIIJJJJJJKKKKKLLLLL', '..........................', 'MMMMM..1.............NNNNN', 'MMMMM                NNNNN', 'MMMMM                NNNNN', 'MMMMM                NNNNN'] }],
  special: { kind: 'Ballroom', needs: 'chandelier' },
  items: ['chandelier', 'perfume', 'patisserie', 'dressform', 'fourposter'],
  role: { n: 'Maître d’', d: 'Gives guests attention and mends things' },
  staff: [['Diva', 'The best there is. Must be told so, often.', 'praise', 'train', 1.15], ['Old guard', 'Served three presidents. Tip discreetly.', 'tip', 'praise', .95], ['Climber', 'Wants your job. Train them and they’ll earn it.', 'train', 'rest', 1.08]],
  guests: [
    ['Couturier', ['show', 'lux'], ['care'], 'Pinning a hem on a stranger.', 1, 1.5, 1.3],
    ['Bride’s mother', ['care', 'fast'], ['play'], 'Three lists. One is about you.', 1, 1.2, 1.4],
    ['Exiled prince', ['lux', 'solo'], ['play', 'fast'], 'Checks in under a cheese’s name.', 1, 1.7, .7],
    ['Pastry pilgrim', ['truth', 'play'], ['solo'], 'Has a spoon in the breast pocket.', 1, 1, 1]],
  asks: [
    ['Something has gone wrong with my dress.', ['Three seamstresses are on their way', 'fast'], ['Wear the tear. It will be copied', 'show'], ['Sit down. I’ll do it myself', 'care']],
    ['Who else is staying?', ['No one you need to meet', 'solo'], ['Everyone. Stand here at eight', 'show'], ['The best suite is asking about you', 'lux']],
    ['I’d like to see the kitchen.', ['Ask chef about the burnt batch', 'truth'], ['Steal one while I distract him', 'play'], ['He will cook at your table instead', 'lux']],
    ['There’s a photographer outside.', ['The laundry door, now', 'fast'], ['He’s mine. Turn slightly left', 'show'], ['He’s been sent home', 'solo']]],
  events: [
    ['Two countesses have booked the same salon.', ['Build a screen between them', { c: -80, m: 3 }], ['Introduce them', { r: .05, m: -3 }]],
    ['A critic calls your éclair “adequate”.', ['Send another, and the chef', { r: .08, e: -10 }], ['Frame the review', { s: 8 }]],
    ['Your best waiter hasn’t slept for two days.', ['Send them home', { e: 16, m: -3 }], ['Coffee', { e: -6, s: -8 }]],
    ['A fashion house wants the grand staircase for a show.', ['Yes, with your staff as models', { c: 240, e: -18, r: .05 }], ['Not this season', { e: 6 }]]],
  crisis: { day: 9, warn: 'The wedding of the century is on day 9. Two families, one ballroom, no love lost.', now: 'Wedding day. Three hundred guests, and the families have already argued about the flowers.' },
  story: {
    who: 'Margaux Lumière', look: 'She wears grey, and her aunt’s pink ring.',
    acts: ['A theatre, a perfume salon, a patisserie and a ballroom, all under one roof. People you trained years ago are waiting in the hall in good shoes.', 'The house runs, provided you never sit down.', 'A grey corporation has bought the building next door, and the one after that.', 'They’ve made an offer for everything you own. It has a great many zeros.', 'The corporation’s new chair has checked in. Her name is Lumière.'],
    asks: [['“My aunt left the Alps to a bellboy. I’ve always wondered why.”', ['I kept the stove lit', 1], ['I was cheap', 0], ['She was very ill', 0]], ['“You could stop tomorrow. Billions.”', ['And do what in the evenings?', 1], ['Make it billions and a half', 0], ['Talk to my lawyers', 0]], ['“What would you do with my towers?”', ['Put a chair in the lobby, and someone in it', 1], ['Sell them', 0], ['Paint them pink', 0]]],
    end: 'She withdrew the offer over breakfast and asked if you had any openings. She started on Monday, carrying bags.' }
},
{
  id: 'sky', name: 'The Legend', place: 'Somewhere above the weather', rank: 'Legend', verb: 'Pass on', need: 'Memory',
  plan: 'Floating pavilions that must stay level', cam: { yaw: .4, pitch: .74, dist: 32, y: 0, x: 12.5, z: 6 }, coin: '✦',
  how: 'There’s no profit here. The hotel floats, so keep the weight even or it tilts. Invite people from your life, and decide who gets the key.',
  pal: { wall: 0xc9a9dc, wall2: 0xf0bccb, floor: 0x9cc6dc, hall: 0xecd6bd, wood: 0x9a6f8a, fab: 0x7f8fd0, acc: 0xffc86b, metal: 0xf3d48a, green: 0x8fc0a0, white: 0xffffff, sky: [0x8fb0ea, 0xffd6d0], night: [0x1a1650, 0x8a5a9a], ground: 0xffffff, uniform: 0x6f3f94 },
  levels: [
    { y: 0, m: ['         AAAAAAA         ', '         AAAAAAA         ', '         AAAAAAA         ', '            b            ', 'BBBBB    .......    CCCCC', 'BBBBB    ...$...    CCCCC', 'BBBBB.bbb.......bbb.CCCCC', 'DDDDD.bbb.......bbb.EEEEE', 'DDDDD    ..1....    EEEEE', 'DDDDD       b       EEEEE', '    FFFF..,,,,,..GGGG    ', '    FFFF..,,@,,..GGGG    ', '    FFFF..,,,,,..GGGG    '] },
    { y: 3, m: ['                         ', '                         ', '                         ', '                         ', '         HHHHHHH         ', '         HHHHHHH         ', '         HHHHHHH         ', '         .......         ', '         ..1....         '] }],
  special: { kind: 'Hall of memories', needs: 'keepsake' },
  items: ['keepsake', 'ballast', 'cloudbed', 'orrery'],
  role: { n: 'Balloonist', d: 'Trims the ballast and mends things' },
  staff: [['Old friend', 'Retired twice. Came back when you called.', 'rest', 'train', .85], ['New bellboy', 'Doesn’t know who you are. Teach them.', 'train', 'tip', 1.1], ['Dreamer', 'Watches clouds. Best when noticed.', 'praise', 'rest', .95]],
  guests: [
    ['Alpine child, grown', ['play', 'care'], ['solo'], 'Still looks under the desk.', 1, 1, 1],
    ['Kyoto regular', ['quiet', 'truth'], ['fast'], 'Turned the cup twice.', 1, 1, .5],
    ['The star from Amalfi', ['solo', 'love'], ['show'], 'No camera this time.', 1, 1, .9],
    ['A guest from the maze', ['truth', 'play'], ['fast'], 'Says they are still a little lost.', 1, 1, 1]],
  asks: [
    ['Do you remember me?', ['You hid under the desk', 'play'], ['You hardly spoke. I noticed', 'quiet'], ['Of course. How are you, really?', 'care']],
    ['What is this place made of?', ['Bits of everywhere I was happy', 'love'], ['Pink plaster, river planks, one tatami', 'truth'], ['Mostly hot air. Jump!', 'play']],
    ['Could I sit somewhere tonight?', ['The far pavilion. It’s yours alone', 'solo'], ['By the cloud edge. I’ll bring a blanket', 'care'], ['The balcony where they fell in love', 'love']],
    ['Was it all worth it?', ['Not every day', 'truth'], ['Say nothing. Pour the tea', 'quiet'], ['Ask me after the sunset', 'love']]],
  events: [
    ['The west pavilion is humming an old tune.', ['Let it finish', { m: 5 }], ['Ask who taught it', { r: .05 }]],
    ['A cloud has come in through the lobby.', ['Offer it a room', { m: 6 }], ['Open the other door', { e: -6 }]],
    ['A letter arrives with ten stamps from ten cities.', ['Read it aloud', { m: 5, s: 8 }], ['Keep it', { L: 4 }]],
    ['The new bellboy has asked who used to run this place.', ['Tell them a story', { s: 12, e: -5 }], ['“Someone who dropped every bag”', { s: 8, m: 3 }]]],
  crisis: { day: 8, warn: 'High winds on day 8. The hotel will lean twice as hard, so level it before then.', now: 'High wind. Every loose kilo counts double today.' },
  story: {
    who: 'An old guest', look: 'The suitcase is yours. So are the hands.',
    acts: ['The hotel is made from pieces of the other nine, and it floats. You no longer need to make money. You need to decide what stays.', 'The granddaughter of the old concierge has checked in. She asks if you ever opened the letter.', 'You opened it. It said: “Someone will carry your bag one day and not know your name. Tip them well.”', 'Three people could take the key. None of them has asked for it.', 'The last guest is at the door. The new bellboy has already picked up the suitcase.'],
    asks: [['The bellboy asks your name for the register.', ['Just put “bellboy”', 1], ['Surely you know who I am', 0], ['Ask the manager', 0]], ['“Is it your first time here, sir or madam?”', ['It feels like it', 1], ['I built it', 0], ['No, and the lift was slower', 0]], ['“Anything else I can bring you?”', ['Sit a minute. Tell me about your day', 1], ['The accounts', 0], ['Nothing', 0]]],
    end: 'You tipped them well. In the morning there was one key on the desk, and somebody new behind it, learning the names.' }
}];

// Furniture. m = list of parts [mesh, x, y, z, width, height, depth, colour, material]; x and z from the item's centre.
// use: what a guest or worker does with it. b beauty, c comfort, k weight. rug = can be walked on. hall = may stand in halls.
const ITEMS = {
  bed: { n: 'Bed', w: 1, d: 2, p: 90, use: 'sleep', b: 1, c: 2, k: 2, draw: 'bed' },
  bigbed: { n: 'Grand bed', w: 2, d: 2, p: 220, use: 'sleep', b: 4, c: 6, k: 4, draw: 'bed' },
  table: { n: 'Dining table', w: 1, d: 1, p: 60, use: 'eat', b: 1, c: 1, k: 2, m: [['cyl', 0, 0, 0, .12, .5, .12, 'metal'], ['cyl', 0, .5, 0, .86, .06, .86, 'white'], ['cyl', 0, .56, 0, .1, .16, .1, 'acc', 1]] },
  stove: { n: 'Kitchen range', w: 2, d: 1, p: 140, use: 'cook', b: 0, c: 0, k: 4, m: [['box', 0, 0, 0, 1.9, .72, .8, 'metal'], ['box', 0, .72, 0, 1.9, .05, .84, 'ink'], ['cyl', -.5, .77, 0, .4, .22, .4, 'white'], ['cyl', .4, .77, 0, .3, .3, .3, 'acc'], ['box', 0, .12, .4, .7, .34, .05, 'glow', 1]] },
  bunk: { n: 'Staff bunk', w: 1, d: 2, p: 70, use: 'rest', b: 0, c: 1, k: 2, m: [['box', 0, .12, 0, .8, .2, 1.8, 'wood'], ['box', 0, .32, .1, .76, .14, 1.5, 'white'], ['box', 0, 1.0, 0, .8, .14, 1.8, 'wood'], ['box', 0, 1.14, .1, .76, .12, 1.5, 'fab'], ['box', -.38, 0, -.88, .07, 1.5, .07, 'wood'], ['box', .38, 0, -.88, .07, 1.5, .07, 'wood'], ['box', -.38, 0, .88, .07, 1.5, .07, 'wood'], ['box', .38, 0, .88, .07, 1.5, .07, 'wood']] },
  sofa: { n: 'Sofa', w: 2, d: 1, p: 80, use: 'fun', b: 2, c: 3, k: 2, m: [['box', 0, .08, .05, 1.8, .3, .7, 'fab'], ['box', 0, .3, -.32, 1.8, .5, .18, 'fab'], ['box', -.88, .1, 0, .16, .5, .8, 'wood'], ['box', .88, .1, 0, .16, .5, .8, 'wood'], ['ball', -.5, .42, -.1, .34, .3, .2, 'acc']] },
  chair: { n: 'Armchair', w: 1, d: 1, p: 40, use: 'fun', b: 1, c: 2, k: 1, m: [['box', 0, .08, .05, .7, .3, .64, 'fab'], ['box', 0, .3, -.28, .7, .5, .16, 'fab'], ['box', -.36, .1, 0, .12, .42, .7, 'fab'], ['box', .36, .1, 0, .12, .42, .7, 'fab']] },
  books: { n: 'Bookcase', w: 2, d: 1, p: 95, use: 'fun', b: 3, c: 1, k: 4, m: [['box', 0, 0, -.2, 1.8, 1.7, .4, 'wood'], ['box', -.4, .3, 0, .8, .3, .1, 'fab'], ['box', .4, .3, 0, .7, .25, .1, 'acc'], ['box', -.4, .8, 0, .7, .3, .1, 'white'], ['box', .35, .8, 0, .8, .28, .1, 'green'], ['box', 0, 1.25, 0, 1.4, .26, .1, 'fab']] },
  piano: { n: 'Piano', w: 2, d: 1, p: 260, use: 'fun', b: 6, c: 1, k: 6, loud: 1, m: [['box', 0, .35, -.1, 1.7, .5, .6, 'ink'], ['box', 0, .85, -.3, 1.7, .4, .2, 'ink'], ['box', 0, .6, .28, 1.5, .06, .24, 'white'], ['box', -.7, 0, 0, .1, .4, .1, 'ink'], ['box', .7, 0, 0, .1, .4, .1, 'ink']] },
  bar: { n: 'Bar', w: 2, d: 1, p: 170, use: 'fun', b: 3, c: 2, k: 4, till: 7, m: [['box', 0, 0, 0, 1.8, .85, .5, 'wood'], ['box', 0, .85, 0, 1.95, .07, .66, 'metal'], ['cyl', -.6, .92, 0, .1, .3, .1, 'green'], ['cyl', -.4, .92, .05, .1, .26, .1, 'acc'], ['cyl', .5, .92, 0, .12, .16, .12, 'white', 1]] },
  lamp: { n: 'Lamp', w: 1, d: 1, p: 25, b: 2, c: 1, k: 1, hall: 1, m: [['cyl', 0, 0, 0, .3, .05, .3, 'metal'], ['cyl', 0, 0, 0, .05, 1.1, .05, 'metal'], ['tap', 0, 1.05, 0, .42, .34, .42, 'glow', 1]] },
  plant: { n: 'Plant', w: 1, d: 1, p: 20, b: 2, c: 0, k: 1, hall: 1, m: [['tap', 0, 0, 0, .4, .36, .4, 'acc'], ['ball', 0, .35, 0, .66, .7, .66, 'green'], ['ball', .1, .75, .05, .4, .45, .4, 'green']] },
  rug: { n: 'Rug', w: 2, d: 2, p: 35, b: 3, c: 1, k: 0, rug: 1, m: [['box', 0, .01, 0, 1.9, .03, 1.9, 'fab'], ['box', 0, .02, 0, 1.5, .03, 1.5, 'acc']] },
  tub: { n: 'Bathtub', w: 1, d: 2, p: 130, use: 'fun', b: 3, c: 5, k: 4, wet: 1, m: [['box', 0, .06, 0, .8, .5, 1.6, 'white'], ['box', 0, .5, 0, .62, .08, 1.4, 'water', 2], ['cyl', 0, .5, -.72, .06, .4, .06, 'metal']] },
  art: { n: 'Sculpture', w: 1, d: 1, p: 110, b: 6, c: 0, k: 3, hall: 1, m: [['box', 0, 0, 0, .5, .6, .5, 'white'], ['ball', 0, .6, 0, .4, .5, .4, 'metal'], ['ball', .05, 1.0, 0, .24, .3, .24, 'metal']] },
  // Alpine
  hearth: { n: 'Hearth', w: 1, d: 1, p: 65, b: 3, c: 2, k: 4, fuel: 1, m: [['box', 0, 0, -.15, .9, .8, .6, 'white'], ['box', 0, .8, -.15, 1, .1, .7, 'wood'], ['box', 0, .9, -.25, .5, 1.2, .4, 'white'], ['box', 0, .1, .16, .56, .5, .04, 'glow', 1]] },
  cocoa: { n: 'Cocoa bar', w: 2, d: 1, p: 150, use: 'loc', b: 4, c: 3, k: 3, till: 5, m: [['box', 0, 0, 0, 1.8, .8, .5, 'wall2'], ['box', 0, .8, 0, 1.9, .07, .62, 'wood'], ['cyl', -.4, .87, 0, .4, .5, .4, 'metal'], ['ball', -.4, 1.3, 0, .3, .2, .3, 'metal'], ['cyl', .4, .87, .1, .16, .14, .16, 'white'], ['cyl', .65, .87, 0, .16, .14, .16, 'acc']] },
  eiderdown: { n: 'Quilt chest', w: 1, d: 1, p: 55, b: 2, c: 5, k: 1, warm: 2, m: [['box', 0, 0, 0, .85, .4, .55, 'wood'], ['ball', 0, .32, 0, .8, .36, .5, 'white'], ['ball', .1, .48, 0, .6, .3, .4, 'fab']] },
  cuckoo: { n: 'Cuckoo clock', w: 1, d: 1, p: 75, b: 6, c: 0, k: 1, hall: 1, m: [['box', 0, 0, -.1, .4, 1.2, .3, 'wood'], ['gable', 0, 1.2, -.1, .7, .34, .4, 'fab'], ['cyl', 0, .95, .06, .24, .04, .24, 'white'], ['ball', 0, .4, .1, .16, .16, .1, 'metal']] },
  // Budapest
  archive: { n: 'Archive desk', w: 2, d: 1, p: 170, use: 'loc', b: 4, c: 1, k: 4, m: [['box', 0, .55, 0, 1.7, .08, .7, 'wood'], ['box', -.7, 0, 0, .3, .55, .6, 'wood'], ['box', .7, 0, 0, .3, .55, .6, 'wood'], ['box', .1, .63, 0, .5, .06, .36, 'white'], ['box', -.5, .63, 0, .3, .24, .3, 'fab'], ['tap', .6, .63, -.1, .24, .4, .24, 'green', 1]] },
  cimbalom: { n: 'Cimbalom', w: 2, d: 1, p: 200, use: 'fun', b: 5, c: 1, k: 3, loud: 1, m: [['box', 0, .5, 0, 1.6, .2, .7, 'wood'], ['box', 0, .7, 0, 1.4, .02, .5, 'metal'], ['box', -.6, 0, 0, .1, .5, .1, 'wood'], ['box', .6, 0, 0, .1, .5, .1, 'wood']] },
  samovar: { n: 'Samovar', w: 1, d: 1, p: 90, use: 'fun', b: 4, c: 3, k: 1, m: [['cyl', 0, 0, 0, .6, .6, .6, 'fab'], ['cyl', 0, .6, 0, .3, .4, .3, 'metal'], ['ball', 0, .9, 0, .26, .26, .26, 'metal']] },
  oldmap: { n: 'City model', w: 2, d: 1, p: 130, use: 'loc', b: 6, c: 0, k: 3, m: [['box', 0, 0, 0, 1.7, .6, .8, 'wood'], ['box', 0, .6, 0, 1.6, .03, .16, 'water', 2], ['box', -.5, .6, -.2, .2, .3, .2, 'wall'], ['box', .3, .6, .25, .3, .2, .2, 'wall2'], ['cone', .6, .6, -.2, .2, .4, .2, 'acc'], ['box', -.2, .6, .25, .2, .26, .2, 'acc']] },
  // Kyoto
  kettle: { n: 'Tea hearth', w: 1, d: 1, p: 150, use: 'loc', b: 5, c: 3, k: 2, m: [['box', 0, 0, 0, .9, .08, .9, 'wood'], ['box', 0, .06, 0, .5, .06, .5, 'glow', 1], ['ball', 0, .1, 0, .42, .36, .42, 'ink'], ['cyl', .34, .08, .3, .16, .1, .16, 'acc']] },
  screen: { n: 'Paper screen', w: 2, d: 1, p: 70, b: 5, c: 1, k: 1, hush: 1, m: [['box', -.5, 0, 0, .9, 1.3, .06, 'white', 1.2], ['box', .45, 0, .1, .9, 1.3, .06, 'white', 1.2], ['box', -.5, .6, .04, .9, .04, .04, 'wood'], ['box', .45, .6, .14, .9, .04, .04, 'wood'], ['box', -.03, 0, .05, .06, 1.34, .08, 'wood']] },
  bonsai: { n: 'Bonsai', w: 1, d: 1, p: 85, b: 7, c: 0, k: 1, hall: 1, m: [['box', 0, 0, 0, .6, .4, .4, 'wood'], ['box', 0, .4, 0, .44, .12, .3, 'acc'], ['cyl', .02, .5, 0, .07, .3, .07, 'wood'], ['ball', -.14, .7, 0, .42, .2, .34, 'green'], ['ball', .16, .86, 0, .34, .18, .3, 'green']] },
  onsen: { n: 'Hot spring bath', w: 2, d: 2, p: 260, use: 'loc', b: 7, c: 7, k: 6, wet: 1, m: [['box', 0, 0, 0, 1.9, .36, 1.9, 'ink'], ['box', 0, .3, 0, 1.6, .08, 1.6, 'water', 2], ['ball', -.85, .1, .8, .6, .5, .5, 'ink'], ['ball', .8, .1, -.8, .7, .6, .6, 'ink']] },
  // Riviera
  sunbed: { n: 'Sun lounger', w: 1, d: 2, p: 70, use: 'loc', b: 3, c: 4, k: 1, m: [['box', 0, .22, .2, .7, .1, 1.3, 'white'], ['box', 0, .3, .2, .64, .06, 1.2, 'fab'], ['box', 0, .3, -.62, .66, .5, .12, 'fab'], ['cyl', .42, 0, -.7, .05, 1.7, .05, 'white'], ['cone', .42, 1.5, -.7, 1.4, .34, 1.4, 'acc']] },
  spritz: { n: 'Aperitivo cart', w: 1, d: 1, p: 120, use: 'fun', b: 4, c: 2, k: 1, till: 12, m: [['box', 0, .3, 0, .8, .4, .5, 'acc'], ['cyl', 0, .1, .28, .34, .34, .06, 'metal'], ['cyl', -.2, .7, 0, .1, .28, .1, 'fab', 1], ['cyl', .1, .7, 0, .1, .28, .1, 'fab', 1], ['box', 0, 1.35, 0, .9, .06, .6, 'fab'], ['box', -.38, .7, 0, .04, .66, .04, 'white'], ['box', .38, .7, 0, .04, .66, .04, 'white']] },
  lemontree: { n: 'Lemon tree', w: 1, d: 1, p: 50, b: 6, c: 0, k: 2, hall: 1, m: [['tap', 0, 0, 0, .5, .4, .5, 'wall'], ['cyl', 0, .4, 0, .08, .5, .08, 'wood'], ['ball', 0, .75, 0, .9, .8, .9, 'green'], ['ball', .3, .9, .3, .16, .18, .16, 'fab'], ['ball', -.3, 1.1, .28, .16, .18, .16, 'fab'], ['ball', 0, .85, .44, .16, .18, .16, 'fab']] },
  phototile: { n: 'Tiled photo wall', w: 2, d: 1, p: 190, use: 'loc', b: 8, c: 0, k: 3, m: [['box', 0, 0, -.2, 1.9, 1.6, .2, 'acc', 4], ['box', 0, 0, .1, 1.6, .3, .4, 'white', 4], ['ball', -.7, .3, .1, .3, .3, .3, 'fab']] },
  // Marrakech
  lantern: { n: 'Brass lantern', w: 1, d: 1, p: 40, b: 3, c: 0, k: 1, hall: 1, way: 3, m: [['cyl', 0, 0, 0, .34, .06, .34, 'metal'], ['tap', 0, .06, 0, .36, .5, .36, 'glow', 1], ['cone', 0, .56, 0, .4, .3, .4, 'metal']] },
  incense: { n: 'Incense stand', w: 1, d: 1, p: 30, b: 2, c: 1, k: 1, hall: 1, way: 2, won: 1, m: [['tap', 0, 0, 0, .3, .5, .3, 'wood'], ['cyl', 0, .5, 0, .34, .1, .34, 'metal'], ['ball', 0, .58, 0, .14, .1, .14, 'glow', 1]] },
  musician: { n: 'Musician’s rug', w: 1, d: 1, p: 110, b: 4, c: 1, k: 1, hall: 1, way: 4, won: 2, loud: 1, m: [['box', 0, .01, 0, .95, .04, .95, 'fab'], ['ball', 0, .05, -.1, .5, .3, .4, 'acc'], ['cyl', .2, .1, .1, .22, .1, .3, 'wood'], ['box', .2, .3, .1, .06, .6, .06, 'wood']] },
  basin: { n: 'Hammam basin', w: 2, d: 2, p: 240, use: 'loc', b: 7, c: 7, k: 5, wet: 1, m: [['cyl', 0, 0, 0, 1.9, .4, 1.9, 'white', 4], ['cyl', 0, .36, 0, 1.6, .06, 1.6, 'water', 2], ['cyl', 0, .3, 0, .3, .5, .3, 'white']] },
  minttea: { n: 'Mint tea tray', w: 1, d: 1, p: 70, use: 'fun', b: 4, c: 3, k: 1, till: 6, m: [['cyl', 0, 0, 0, .7, .3, .7, 'wood'], ['cyl', 0, .3, 0, .84, .04, .84, 'metal'], ['ball', 0, .34, 0, .26, .3, .26, 'metal'], ['cyl', .26, .34, .1, .1, .14, .1, 'green', 1], ['cyl', -.24, .34, .14, .1, .14, .1, 'green', 1]] },
  // New York
  martini: { n: 'Mirror bar', w: 2, d: 1, p: 240, use: 'loc', b: 6, c: 2, k: 4, till: 16, m: [['box', 0, 0, .05, 1.8, .85, .5, 'ink'], ['box', 0, .85, .05, 1.95, .07, .66, 'metal'], ['box', 0, .9, -.35, 1.8, .9, .08, 'glow', 1], ['cone', -.5, .92, .05, .2, .2, .2, 'white'], ['cone', .4, .92, .05, .2, .2, .2, 'white']] },
  ticker: { n: 'Ticker machine', w: 1, d: 1, p: 120, use: 'loc', b: 3, c: 0, k: 1, m: [['cyl', 0, 0, 0, .36, .8, .36, 'metal'], ['ball', 0, .76, 0, .46, .46, .46, 'white'], ['box', .1, .3, .24, .1, .6, .04, 'white']] },
  neon: { n: 'Neon sign', w: 1, d: 1, p: 95, b: 7, c: 0, k: 1, hall: 1, m: [['box', 0, 0, 0, .1, 1.7, .1, 'ink'], ['box', 0, .9, 0, .8, .14, .1, 'acc', 1.6], ['box', 0, 1.2, 0, .6, .14, .1, 'neon', 1.6], ['box', 0, 1.5, 0, .8, .14, .1, 'acc', 1.6]] },
  jukebox: { n: 'Jukebox', w: 1, d: 1, p: 150, use: 'fun', b: 5, c: 1, k: 3, loud: 1, till: 4, m: [['box', 0, 0, 0, .8, 1, .5, 'wood'], ['cyl', 0, .8, 0, .8, .5, .5, 'neon', 1], ['box', 0, .3, .26, .5, .4, .04, 'glow', 1]] },
  // Venice
  masks: { n: 'Mask cabinet', w: 2, d: 1, p: 210, use: 'loc', b: 8, c: 0, k: 3, m: [['box', 0, 0, -.2, 1.8, 1.6, .3, 'fab'], ['ball', -.5, 1, 0, .36, .46, .16, 'white'], ['ball', 0, 1.05, 0, .36, .46, .16, 'metal'], ['ball', .5, 1, 0, .36, .46, .16, 'acc'], ['cone', 0, 1.25, 0, .5, .36, .14, 'ink']] },
  glasslamp: { n: 'Murano lamp', w: 1, d: 1, p: 90, b: 7, c: 1, k: 1, hall: 1, m: [['cyl', 0, 0, 0, .3, .05, .3, 'metal'], ['cyl', 0, 0, 0, .05, 1, .05, 'metal'], ['ball', 0, .9, 0, .4, .4, .4, 'glow', 1.2], ['ball', .24, 1.1, 0, .2, .2, .2, 'acc', 1.2], ['ball', -.22, 1.14, .05, .2, .2, .2, 'fab', 1.2]] },
  duckboard: { n: 'Duckboards', w: 2, d: 2, p: 40, b: 0, c: 0, k: 1, rug: 1, hall: 1, dry: 1, m: [['box', -.7, .12, 0, .5, .06, 1.9, 'wood'], ['box', 0, .12, 0, .5, .06, 1.9, 'wood'], ['box', .7, .12, 0, .5, .06, 1.9, 'wood'], ['box', 0, 0, -.7, 1.9, .12, .1, 'wood'], ['box', 0, 0, .7, 1.9, .12, .1, 'wood']] },
  harpsichord: { n: 'Harpsichord', w: 2, d: 1, p: 300, use: 'fun', b: 9, c: 1, k: 4, m: [['box', 0, .5, 0, 1.8, .2, .8, 'fab'], ['box', 0, .7, -.3, 1.8, .6, .05, 'metal'], ['box', 0, .68, .3, 1.3, .06, .2, 'white'], ['box', -.7, 0, 0, .1, .5, .1, 'metal'], ['box', .7, 0, 0, .1, .5, .1, 'metal']] },
  // Desert
  telescope: { n: 'Telescope', w: 1, d: 1, p: 190, use: 'loc', b: 6, c: 0, k: 1, hall: 1, m: [['cone', 0, 0, 0, .6, .8, .6, 'wood'], ['box', 0, .8, 0, .16, .18, 1, 'metal', 0, .5], ['ball', 0, .8, 0, .22, .22, .22, 'acc']] },
  solar: { n: 'Solar panels', w: 2, d: 1, p: 160, b: -1, c: 0, k: 2, hall: 1, solar: 1, m: [['box', 0, .3, 0, 1.8, .06, .9, 'acc', 0, .4], ['box', -.6, 0, 0, .06, .4, .06, 'metal'], ['box', .6, 0, 0, .06, .4, .06, 'metal']] },
  cistern: { n: 'Cistern', w: 1, d: 1, p: 130, b: 1, c: 0, k: 4, hall: 1, tank: 1, m: [['cyl', 0, 0, 0, .8, .9, .8, 'wall2'], ['cyl', 0, .9, 0, .84, .08, .84, 'wood'], ['cyl', .3, .3, .3, .1, .1, .2, 'metal']] },
  growbed: { n: 'Growing bed', w: 2, d: 1, p: 110, b: 3, c: 0, k: 3, hall: 1, grow: 1, m: [['box', 0, 0, 0, 1.8, .3, .8, 'wood'], ['ball', -.6, .22, 0, .5, .4, .5, 'green'], ['ball', 0, .22, .1, .5, .5, .5, 'green'], ['ball', .6, .22, 0, .5, .36, .5, 'green'], ['ball', .1, .55, .2, .12, .12, .12, 'fab']] },
  daybed: { n: 'Shaded daybed', w: 2, d: 1, p: 100, use: 'fun', b: 4, c: 6, k: 2, m: [['box', 0, .1, 0, 1.8, .24, .8, 'wood'], ['box', 0, .34, 0, 1.7, .14, .7, 'white'], ['box', -.7, .46, 0, .3, .2, .6, 'acc'], ['box', 0, 1.6, 0, 1.9, .05, .95, 'fab'], ['box', -.9, 0, -.4, .05, 1.6, .05, 'wood'], ['box', .9, 0, -.4, .05, 1.6, .05, 'wood']] },
  // Paris
  chandelier: { n: 'Crystal tower', w: 2, d: 2, p: 420, use: 'fun', b: 12, c: 0, k: 5, m: [['cyl', 0, 0, 0, 1.2, .16, 1.2, 'metal'], ['cone', 0, .16, 0, 1.1, 1.1, 1.1, 'glow', 1.3], ['cone', 0, .8, 0, .7, .9, .7, 'white', 1.3], ['ball', 0, 1.6, 0, .24, .24, .24, 'metal', 1]] },
  perfume: { n: 'Perfume counter', w: 2, d: 1, p: 260, use: 'loc', b: 8, c: 1, k: 3, till: 14, m: [['box', 0, 0, 0, 1.8, .8, .5, 'acc'], ['box', 0, .8, 0, 1.9, .05, .6, 'white'], ['ball', -.5, .85, 0, .2, .26, .16, 'metal', 1.2], ['box', 0, .85, 0, .18, .26, .12, 'fab', 1.2], ['ball', .5, .85, 0, .2, .3, .16, 'glow', 1.2]] },
  patisserie: { n: 'Patisserie case', w: 2, d: 1, p: 230, use: 'eat', b: 6, c: 1, k: 3, till: 10, m: [['box', 0, 0, 0, 1.8, .5, .6, 'wood'], ['box', 0, .5, 0, 1.8, .4, .6, 'white', 1.2], ['ball', -.5, .9, 0, .24, .2, .24, 'acc'], ['ball', 0, .9, 0, .24, .24, .24, 'fab'], ['cone', .5, .9, 0, .3, .4, .3, 'acc']] },
  dressform: { n: 'Couture stand', w: 1, d: 1, p: 150, use: 'loc', b: 8, c: 0, k: 1, m: [['cyl', 0, 0, 0, .1, .6, .1, 'metal'], ['cone', 0, .1, 0, .8, .9, .8, 'acc'], ['ball', 0, .8, 0, .36, .5, .28, 'fab']] },
  fourposter: { n: 'Four-poster', w: 2, d: 2, p: 380, use: 'sleep', b: 9, c: 9, k: 6, draw: 'poster' },
  // Sky
  keepsake: { n: 'Keepsake case', w: 1, d: 1, p: 120, use: 'loc', b: 7, c: 0, k: 2, m: [['cyl', 0, 0, 0, .5, .7, .5, 'wood'], ['ball', 0, .6, 0, .7, .7, .7, 'glow', 1.2], ['box', 0, .8, 0, .16, .3, .16, 'acc', 1]] },
  ballast: { n: 'Ballast stone', w: 1, d: 1, p: 30, b: 0, c: 0, k: 14, hall: 1, m: [['ball', 0, 0, 0, .8, .6, .7, 'wood'], ['cyl', 0, .5, 0, .24, .12, .24, 'metal']] },
  cloudbed: { n: 'Cloud bed', w: 2, d: 2, p: 260, use: 'sleep', b: 8, c: 9, k: 1, draw: 'cloud' },
  orrery: { n: 'Orrery', w: 2, d: 2, p: 280, use: 'fun', b: 11, c: 0, k: 4, m: [['cyl', 0, 0, 0, .5, .5, .5, 'wood'], ['ball', 0, .6, 0, .5, .5, .5, 'glow', 1.4], ['ball', .7, .8, .1, .22, .22, .22, 'acc'], ['ball', -.5, .7, .5, .28, .28, .28, 'fab'], ['ball', -.3, 1, -.6, .18, .18, .18, 'metal']] }
};
const BASE_ITEMS = ['bed', 'bigbed', 'table', 'stove', 'sofa', 'chair', 'books', 'piano', 'bar', 'tub', 'lamp', 'plant', 'rug', 'art', 'bunk'];
const KINDS = {
  bedroom: { n: 'Guest room', needs: 'bed', d: 'Guests sleep here. Better rooms earn more.' },
  dining: { n: 'Dining room', needs: 'table', d: 'Guests eat here, if the kitchen keeps up.' },
  kitchen: { n: 'Kitchen', needs: 'stove', d: 'A cook, or you, makes meals here.' },
  lounge: { n: 'Lounge', needs: 'fun', d: 'Somewhere to enjoy themselves.' },
  staffroom: { n: 'Staff room', needs: 'bunk', d: 'Staff recover here far faster.' },
  special: { n: '', needs: '', d: '' }
};
const NAMES = { alpine: 'Greta,Lukas,Heidi,Emil,Anouk,Matteo,Liesl,Jonas,Vreni,Oskar', budapest: 'Zsófia,Bence,Ilona,Gábor,Márta,László,Eszter,Tamás,Júlia,Ferenc', kyoto: 'Haruki,Aiko,Kenji,Yui,Sora,Emi,Ren,Michiko,Daichi,Nao', riviera: 'Chiara,Marco,Lucia,Enzo,Sofia,Dario,Gia,Paolo,Bianca,Nico', marrakech: 'Amina,Youssef,Leila,Omar,Salma,Karim,Nadia,Hassan,Zineb,Tariq', newyork: 'Ruth,Eddie,Mae,Sal,Dolores,Frank,Ida,Leon,Vera,Gus', venice: 'Beatrice,Alvise,Marina,Zorzi,Elena,Piero,Lucrezia,Tiziano,Nina,Marco', desert: 'Samira,Faris,Noor,Khalid,Huda,Rami,Dana,Zayd,Layla,Nasser', paris: 'Colette,Armand,Odette,Luc,Simone,Rémi,Hélène,Bastien,Inès,Hugo', sky: 'Alba,Pip,Orla,Felix,Wren,Leo,Iris,Tom,Juno,Ash' };
const RANK_NOTE = { Bellboy: 'Nobody knows your name', Concierge: 'You know everyone’s secret', 'Duty Manager': 'You fix disasters quietly', 'General Manager': 'The hotel is your reputation', 'Group Boss': 'You design destinations', Legend: 'You become the myth' };
if (typeof module !== 'undefined') module.exports = { HOTELS, ITEMS, KINDS, BASE_ITEMS, NAMES, TAGS, RANK_NOTE };
