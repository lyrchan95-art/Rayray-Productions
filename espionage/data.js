// Story data: eras, the twist deck and the sample novel. No logic in here.

// Each era gives Claude a place, a year and the methods that really existed then,
// so a 1586 courier never reaches for a microdot.
const ERAS = [
  { id: "1586", label: "1586, London", setting: "Elizabethan London, 1586, the year of the Babington plot",
    craft: "seal lifting and forging, substitution ciphers with nulls, invisible ink in milk or alum, intercepted couriers, letters hidden in beer barrels",
    you: "Agnes Corbet", names: ["Thomas Harrow", "Gilbert Wray", "Étienne Sauvel"], covers: ["a clerk of Seething Lane", "a wine merchant's courier", "secretary to the French ambassador"] },
  { id: "1779", label: "1779, New York", setting: "British-occupied New York, 1779",
    craft: "sympathetic stain, numbered code books, dead drops in farm fields, letters hidden in merchants' stock, whaleboat couriers",
    you: "Hester Vane", names: ["Major Josiah Reed", "Caleb Thorne", "Captain Alistair Crewe"], covers: ["a dragoon officer across the Sound", "a tavern keeper", "a charming British aide"] },
  { id: "1916", label: "1916, The Hague", setting: "Neutral Holland, 1916, crowded with every belligerent's agents",
    craft: "train watching, cable interception, secret inks, letterbox addresses, codebreaking, passports bought from hungry clerks",
    you: "Nell Ashdown", names: ["Colonel Ivo Strand", "Pieter de Wit", "Klara Reuss"], covers: ["a shipping agent", "a railway signalman", "a concert pianist"] },
  { id: "1943", label: "1943, Lisbon", setting: "Lisbon, 1943, a neutral port where everyone is listening",
    craft: "double agents, wireless playback, security checks in Morse, one-time pads, microdots, hotel porters on three payrolls",
    you: "Ines Calloway", names: ["Hugh Penhallow", "Tomás Freire", "Werner Adler"], covers: ["a wine exporter", "a night porter at the Hotel Aviz", "a commercial attaché"] },
  { id: "1961", label: "1961, Berlin", setting: "Berlin, August 1961, the week the border closes",
    craft: "dead drops, brush passes, chalk signals, surveillance detection routes, safe flats, letter interception, sector crossings",
    you: "Ruth Keller", names: ["Alec Marlowe", "Jürgen Haas", "Major Irina Volkova"], covers: ["a cultural officer", "a draughtsman in the East", "a trade delegate"] },
  { id: "1985", label: "1985, Moscow", setting: "Moscow, 1985, under constant surveillance",
    craft: "disguise, jack-in-the-box decoys, buried drops, short-range burst radios, tracking dust, signal sites, emergency exfiltration plans",
    you: "Dana Whitlock", names: ["Franklin Osei", "Lev Sorokin", "Colonel Viktor Malin"], covers: ["a deputy consul", "an avionics engineer", "a counter-intelligence officer"] },
  { id: "now", label: "Now, Vienna", setting: "Vienna, the present day",
    craft: "commercial cover, phone metadata, face recognition at borders, open-source tracing, old-fashioned paper because paper cannot be hacked",
    you: "Mara Lindqvist", names: ["Samuel Oduya", "Katya Brandt", "Julian Roth"], covers: ["a compliance consultant", "a sanctions lawyer", "a private intelligence contractor"] },
  { id: "time", label: "Out of time", setting: "The Bureau of Hours, which runs agents between 1586, 1779, 1943 and 1961 and must never alter what is already in the archive",
    craft: "dead drops left for centuries, letters posted to the future, cover identities checked against parish records, an asset who meets you in the wrong order",
    you: "Wren Halloran", names: ["The Archivist", "Tobias Fell", "Madame Orlova"], covers: ["keeper of the Bureau's records", "a courier born in 1561", "an officer of a rival century"] },
];

// What each part means when the writer has not filled the card in yet.
const ROLES = {
  handler: { label: "Handler", brief: "Runs you", wants: "The product, on time, and a clean record.", secret: "Has already promised you to someone else.", voice: "Dry, exact, never raises it. Answers questions with errands.", tell: "Straightens objects before lying." },
  asset: { label: "Asset", brief: "Risks everything for you", wants: "To get one person out alive.", secret: "Has been approached by the other side and has not said no.", voice: "Quick, half-joking, trails off when afraid.", tell: "Counts exits aloud as a joke." },
  adversary: { label: "Adversary", brief: "Hunts you, politely", wants: "To turn you, not to catch you.", secret: "Is under suspicion at home and needs a win.", voice: "Courteous, curious, over-generous with compliments.", tell: "Goes very still when surprised." },
};

const BEATS = [
  ["The Approach", "Introduce the hero at work. A job is offered that is not quite what it seems."],
  ["The Cover", "The hero enters hostile ground under cover and meets the adversary."],
  ["The Meet", "First real contact with the asset. Something is passed, and something is held back."],
  ["The Doubt", "A leak. The hero learns that someone close is not what they claim."],
  ["The Turn", "The twist lands. The hero uses their own craft to set a trap."],
  ["The Price", "The truth is known and it costs someone. End on an image, not a lesson."],
];

// Every card is a documented operation. "turn" is the mechanism a plot can borrow.
const DECK = [
  { id: "barium", name: "The barium meal", turn: "Give each suspect a slightly different version of the same secret, then see which version comes back.", real: "MI5 used the phrase for marked information fed to suspected leaks. Fiction later called it the canary trap." },
  { id: "dangle", name: "The dangle", turn: "The volunteer who walked in was sent.", real: "Operation Shocker: from 1959 US Army sergeant Joseph Cassidy was offered to Soviet military intelligence, and fed them for more than twenty years." },
  { id: "falseflag", name: "The false flag", turn: "The asset has been loyal all along, to a service they were never told about.", real: "Markus Wolf described East German officers posing as other nationalities to recruit people who would never have helped the East." },
  { id: "trust", name: "The resistance that never was", turn: "The secret network that offered help is run by the enemy.", real: "Operation Trust, 1921 to 1926: a fake monarchist underground run by Soviet security. It lured Sidney Reilly back to Russia in 1925." },
  { id: "garbo", name: "The invented agents", turn: "Half the sources in the file do not exist. Someone is writing them.", real: "Juan Pujol, agent Garbo, invented a network of sub-agents for MI5. He was decorated by both Germany and Britain." },
  { id: "playback", name: "The captured hand", turn: "The messages are still arriving, but the sender was caught weeks ago, and the missing safety check was ignored.", real: "The Englandspiel, 1942 to 1944: the Germans operated captured SOE radios in the Netherlands while London kept sending agents." },
  { id: "pad", name: "The page used twice", turn: "A clerk's shortcut years ago makes an unbreakable cipher readable today.", real: "Venona: duplicated Soviet one-time pad pages, produced in wartime haste, let American codebreakers read part of the traffic." },
  { id: "molehunter", name: "The hunter is the mole", turn: "The person assigned to find the traitor is the traitor.", real: "In 1944 Kim Philby, a Soviet agent, was put in charge of the British section working against the Soviets." },
  { id: "mincemeat", name: "The helpful corpse", turn: "The lucky find was planted, down to the ticket stubs.", real: "Operation Mincemeat, 1943: a dead man with false papers was floated ashore in Spain to mask the invasion of Sicily." },
  { id: "romeo", name: "The marriage was the operation", turn: "The love affair is real to one of them. To the other it began as an assignment.", real: "East Germany's Romeo agents courted women working in Bonn's ministries, some for many years." },
  { id: "defector", name: "The second defector", turn: "Two defectors contradict each other. Believing either one ruins the other.", real: "Yuri Nosenko's account clashed with Anatoliy Golitsyn's warnings. The CIA held Nosenko in confinement for years before clearing him." },
  { id: "tunnel", name: "The secret they let you keep", turn: "The enemy has known from the first day, and stays silent to protect the one who told them.", real: "George Blake betrayed the Berlin Tunnel before it was built. The KGB let it run rather than expose him." },
  { id: "postscript", name: "The forged postscript", turn: "One line is added to a genuine letter, and it asks the question that will hang someone.", real: "In 1586 Walsingham's men read Mary Stuart's letters from a beer barrel, and added a forged postscript asking for the plotters' names." },
  { id: "signal", name: "The signal nobody wanted to use", turn: "An escape plan agreed years ago is triggered tonight by something ordinary carried in the street.", real: "In 1985 Oleg Gordievsky stood in Moscow holding a Safeway bag. A British officer walked past eating a chocolate bar, and the escape began." },
];

const SAMPLE = {
  id: "sample", sample: true, title: "A Null for Every Name", author: "", era: "1586", goal: 3000, updated: 0,
  you: "Agnes Corbet, a dead seal-cutter's daughter who forges seals for Walsingham's office",
  premise: "Someone inside the house on Seething Lane is telling the French that their letters are opened.",
  plays: "adversary", ch: 0, trust: 4, heat: 7, used: ["barium", "tunnel"], twist: null, draft: "",
  cast: {
    handler: { name: "Thomas Harrow", cover: "a senior clerk of Seething Lane", wants: "To retire owning land.", secret: "He sells the French the name of every letter that is opened.", voice: "Dry, exact. Speaks of people as if they were stationery.", tell: "Squares his papers before he lies." },
    asset: { name: "Gilbert Wray", cover: "a wine merchant's courier", wants: "To reach his sister in Antwerp.", secret: "He knows the leak is in Seething Lane and is afraid to say who.", voice: "Quick, joking, unfinished sentences.", tell: "Shuffles his feet when he is telling the truth." },
    adversary: { name: "Étienne Sauvel", cover: "secretary to the French ambassador", wants: "To hire the best forger in London.", secret: "He despises the man who sells to him.", voice: "Courteous, curious, generous with praise.", tell: "Goes still when surprised." },
  },
  facts: [
    "Agnes's father left one dot out of every border he cut. So does she.",
    "Three false ports were given out: Rye to Pell, Dover to Wray, Gravesend to Agnes.",
    "Sauvel's ring carries the Corbet flaw since Agnes mended it.",
    "Walsingham knew about Harrow before Agnes did.",
  ],
  next: [],
  chapters: [
    { title: "The Approach", beat: BEATS[0][1], text: `The wax had to be warm enough to forgive and cold enough to remember. Agnes Corbet held the letter over the candle, a hand's breadth above the flame, and counted under her breath the way her father had taught her. At nineteen she slid the wire beneath the seal. At twenty-two it came away whole, a red coin with a bishop's arms on it, and the letter opened like a sleeper's hand.

"Twenty-two," said Master Harrow from the doorway. "Your father needed thirty."

"My father used cheaper wire."

He came in and shut the door on the noise of the clerks. Thomas Harrow had been eleven years in the house on Seething Lane and had taken on its colour. He looked like a man who had been left between two sheets of paper.

He did not look at the letter. That was the first wrong thing. Harrow always looked at the letter.

"How many know what you do in this room?" he asked.

"You. Pell, who brings the candles. Sir Francis, if he troubles to think of me."

"And the French ambassador."

Agnes set down the wire.

"Three packets have gone through his house since Candlemas," Harrow said. "All three were opened here and closed here, and your work was perfect. I held them to the window myself. Yet in the fourth he writes to Paris that his letters are read in London, and that they must send nothing by the usual road." He squared the edges of a stack of blank paper that was already square. "Somebody has told him."

"Then ask Pell."

"I shall ask everyone. But I would rather ask the French." He took a purse from his sleeve and put it beside the candle. It was a small purse and made a large sound. "There is a courier, Gilbert Wray. He carries for the ambassador and he is tired of it. He says he knows where the tale comes from, and he will not say it to a man of this house. He will say it to a woman, in public, if she can show him something only this house could make."

"I am a seal-cutter's daughter. I sit in a room."

"You have sat in it for four years, and no one in London knows your face. The ambassador's secretary has a broken signet and wants it mended. You will mend it. That gets you in at the door. Wray will find you after."

She looked at the bishop's seal cooling on its slate. Along its rim ran a border of tiny dots, as there was on every good seal, and she counted them, because counting was how she kept from speaking too soon. Her father had left one dot out of every border he ever cut. A master should know his own work in the dark, he used to say. He had told no one else, and he was three years dead.

"What do I say if they ask who sent me?"

"Say your father's name," said Harrow. "It has the advantage of being true."` },
    { title: "The Cover", beat: BEATS[1][1], text: `The ambassador's house smelled of oranges and wet dog. A boy led Agnes up the back stair with her roll of tools under her arm.

Étienne Sauvel received her standing, which no gentleman had ever done before. He was perhaps forty, with ink on his cuff and a grey thread or two in his beard, and he took the tools from her and carried them to the window himself.

"Corbet," he said. "There was a Corbet who cut a seal for the Cardinal of Lorraine. It had a heron on it with every feather."

"He complained of the feathers for a year, monsieur."

"Good. One should complain of the things one does well. It keeps away the envious." He gave her the ring. "Mine is only a tower. I struck it on a stair like a drunkard."

The gold had split across the tower's foot. It was an hour's work, and she took two, because the window looked over the yard and the desk stood beside the window. Sauvel sat and wrote. He did not cover his page. After a while she understood that he was allowing her to see it, and that it was a letter to his mother about a tooth.

"I had heard," he said, still writing, "that Corbet's daughter was not seen any more. She does not marry, she does not keep the shop, she does not go hungry. Now that is a riddle. In my country, when a craftsman vanishes and does not starve, we say that the King has eaten him."

The graver was at the rim of the tower. Agnes did not let it stop. A hand that stops is a confession, and she had learned that from the other side of the table, reading the blots in frightened men's letters.

"I sew, monsieur. For a widow at Aldgate."

"With those burns?"

She looked at her fingertips. There were four small white crescents, one for each year.

"Wax," Sauvel said gently. "I have them too." He held out his own hand beside hers. The same moons stood on the same two fingers. "I shall not ask again. I say only that if the widow should ever pay you late, I pay on the first of the month, and I never send anyone to do a thing I have not done myself."

It was the most dangerous sentence anyone had ever said to her, because she wanted to hear the next one.

She bent to the ring. The border needed recutting where it had split, nineteen dots around the tower's foot. She cut eighteen. Her hand did it, as a hand signs a name. When she saw the gap she felt the blood come up in her neck, and she blew the dust away and gave it back to him.

Sauvel pressed it in a drop of red wax and studied the print for a long time.

"Perfect," he said, and went on looking.` },
    { title: "The Meet", beat: BEATS[2][1], text: `Everyone in London who wished not to be overheard went to St Paul's, where nobody could hear anything. Lawyers met clients at the pillars, servants stood to be hired, and a man was selling eels out of a font.

Agnes walked the middle aisle twice as Harrow had told her. She wore a glove on her left hand only. On the third turn a man fell in beside her and began to complain about the price of canary wine.

"It was twelve pence at Christmas," he said. "It will be twenty by Easter, and it will be vinegar. Do you have something to show me, mistress? Do not stop. People who stop look as though they've arrived."

She passed him a folded scrap. On it, in red wax, was the seal of Gilbert Wray's own employer, which had never left that gentleman's finger.

Wray closed his hand on it. He was younger than she had expected, with a thin comic face and boots mended by somebody who loved him. "Well," he said. "That's a horrible thing to be able to do." His eyes went to the north door, then the south, then the little door by the tomb. "Three. I always count. My sister says I'll count the ways out of heaven." He shuffled his feet to match her step. "She's in Antwerp. I want a pass for the boat, a real one, not one of yours. For that I'll tell you what I know."

"Tell me and I will ask."

"No, no. Then the asking takes a month and I'm on a cart." But he could not leave a silence alone, and presently he said, "It isn't a clerk."

"Who, then?"

"I carry the letters in. I don't see who writes them. But I know who gets paid, because I carry that too, and I know what it weighs. Nobody gives a clerk forty pounds." He took a packet from his coat and it was in her sleeve before she had properly seen it. "That one's for tomorrow. Read it tonight, shut it up and give it back to me at the Three Cranes before noon. Then you'll know I'm honest. And you'll get me the pass."

"And the name?"

"When I've my foot on the boat," said Wray. He had stopped shuffling, and without the joke his face was only tired. "Do you know how they pay him? In a book. The same book goes back and forth, a psalter with the middle cut out. He sends it back empty and very clean. I never met a man so tidy."

He bowed to her as if she had declined to buy something, and the crowd shut behind him.

Agnes walked home by way of the river. It was not until she was on the stair at Seething Lane that she thought of a stack of blank paper, already square, and a pair of hands making it squarer.` },
    { title: "The Doubt", beat: BEATS[3][1], text: `A thought like that is no use to anyone. She put it away and went to work.

Wray's packet took her until two in the morning. It was in cipher, a decent one, with a sign for each letter and a scatter of nulls: marks that stood for nothing and were put in to waste a reader's time. She liked nulls. They were the only honest part of a cipher, since they claimed to mean nothing and did. Stripped of them, the letter was dull. It asked Paris for money. It closed at twenty-two, and Wray had it back before noon.

Harrow sent for her that evening. He had the shutters closed.

"We shall bait a hook," he said. "Sir Francis has approved it. A gentleman of ours sails for France with papers the ambassador would give his teeth for. There is no gentleman. I shall let the tale fall in three places, and in each the ship will leave from a different port. Pell will hear that it is Rye. Your friend Wray will hear Dover."

"And the third?"

"The third is a person I would rather not name." He moved the inkwell a finger's width to the left. "You need only listen in the ambassador's house, and tell me which port they say. In case you should be questioned, you had better have the thing right. Our man goes from Gravesend. You need know no more than that."

She was on the stair before she heard what he had said.

Two days later Sauvel gave her a garnet to reset and a cup of wine she did not drink. He asked if she had ever seen the sea, and she said once, at Leigh, and that it had been brown.

"You should see it properly. All these poor fellows who go creeping out by Gravesend at night, with the mud and the customs men." He held the garnet up to the window. "If I had something precious to send to France, I should never send it from Gravesend."

He said it lightly and he said it twice, and he was not looking at the garnet.

Her hands went on with the setting. Rye was Pell's. Dover was Wray's. Gravesend had been given to one person in the world, on Tuesday, behind closed shutters, and that person had told no one. She had not told Wray, or written it down, or said it in her prayers.

So by the rule of the hook, the traitor was Agnes Corbet. Tomorrow she would go back and say *Gravesend*, as an honest woman must, and Harrow would square his papers and look sorry. Or she would lie, and say *Dover*, and Wray would hang for it, and Harrow would know that she had lied.

He had needed somebody to be the leak. So he had gone up to a room where a woman sat whose face no one knew, and given her a purse.

But there was one more name that had known of Gravesend on Tuesday. It was the name of the man who told her.

"You are pale," said Sauvel.

"It is the garnet, monsieur. The colour does it."

"Yes," he said. "I thought you would see it. You have very good eyes."` },
    { title: "The Turn", beat: BEATS[4][1], text: `He had warned her. She turned that over all the way down Thames Street. A man does not say a thing twice by accident, not a man who lets you read his letter to his mother. Sauvel had paid for a secret and been sold a girl along with it, and it had offended him.

It did not matter. A Frenchman's hint was not proof, and she could not carry it to Sir Francis in her sleeve. What did she have that was hers?

She had a missing dot.

Sauvel had worn the mended ring for nine days. He was a proud man with a pretty seal, and he would use it on everything: his letters, his bills, his tailor. And on a psalter with the middle cut out, going to a tidy man by the hand of Gilbert Wray, since nobody sends forty pounds through London without closing the string.

She told Harrow it was Dover.

She made herself slow about it, and a little ashamed, as though she had liked Wray. Harrow heard her out. His hands went to the papers and stopped. For the space of a breath there was nobody behind his face at all.

"Dover," he said. "You are certain?"

"He said it twice."

"Then it is Wray." And because he was no fool, he looked at her a moment longer than the words needed. "You have done well, Agnes. Go home. I shall write it up for Sir Francis myself."

She went as far as the candle store. Pell found her there an hour later, sitting on a box of tallow in the dark.

"Pell, when Master Harrow burns his waste, who carries out the ash?"

"I do."

"Does he burn wax?"

Pell thought. He was seventeen and had never before been asked for an opinion in that house. "He doesn't burn it. He says it stinks. He picks it off and puts it in the crock, and I sell it back to the chandler." He went red. "He knows I do."

The crock was behind the door. She carried it to her room and tipped it out on the slate beneath four candles: a year's worth of broken seals, red and black and green, the crumbs of every secret in Christendom. She worked through them with a needle. The bell went one and then two.

Close to three she turned over a red flake the size of a thumbnail and saw the foot of a tower.

She did not trust it. She counted the border from the left, and then from the right, and then she shut her eyes and counted it with the tip of her finger, in the dark.

There were eighteen dots, and a place where the nineteenth was not.

No letter of Sauvel's had come through that house in nine days. Every packet that did was written in her own book, in her own hand. This one had come to one man only, and he had picked off the seal and dropped it in the crock, because he could not bear to leave a thing untidy.` },
    { title: "The Price", beat: BEATS[5][1], text: `Sir Francis Walsingham did not look at the flake of wax. He looked at Agnes, which was worse. He was ill, as he was always ill, and he sat wrapped in black in a small hot room, like something kept for seed.

"Since when?" he said.

"I have it for nine days, sir. Wray could tell you how long he has carried the book."

"Since last Michaelmas," said Sir Francis.

It took her a moment to understand that he was not asking.

"Master Harrow tells the French what we wish them to think we know. He believes that he sells it to them. It is a comfortable arrangement." He held out his hand at last, and she put the flake in his palm. He tilted it to the fire. "I did not know he had begun to need someone to blame. That was careless in me. You were nearly spent, Mistress Corbet, and I should not have known what I was buying."

"Then you will leave him there."

"At his desk, with his papers. If I take him, they will know, and they will stop believing him, and they will find someone I have not met." He closed his fingers. "You told him that it was Wray."

"I told him so that he would write it down. So that you would see him write a lie."

"He has written it. It is a good clear hand. And now he will watch to see what I do, since a master who does nothing is a master who knows better. So something must be done. The man will be taken on Thursday."

The fire shifted. She thought of the boots, mended by someone who loved him.

"He gave us honest work, sir. He asked for a pass to Antwerp."

"Yes," said Sir Francis. "They are generally honest, the ones it falls on." He gave her back the flake. "You have a rare gift. From today you will have the room with the window. You will open what I tell you to and close it again, and you will say good morning to Master Harrow."

She said good morning to him on Wednesday. He said that he hoped she was not distressed, and she said that she had hardly known the man.

Then she went up to the room with the window and wrote a letter.

It was in the ambassador's cipher, a full page of it in a neat hand. She closed it in red with the seal of Wray's own master and sent it to the Three Cranes by a boy who could not read. It would be copied on the way, naturally, since she did the copying. Harrow would carry the copy to the cipher clerks, and they would sit over it all night with their tables. They would find no name in it, no port and no hour. Every mark on the page was a null.

It would mean nothing to anyone, except to a man who lived by carrying letters and had never once been sent an empty one. He always counted the ways out. She hoped that he would count quickly.

On Thursday they came to the Three Cranes and found the bed cold.

Harrow brought the news up himself. He stood in her doorway with the page they had found there, the wax broken along the edge, and for the first time in four years he was looking at the letter.

"It says nothing," he told her. "They have tried everything. There is nothing in it at all."

"How strange," said Agnes, and held her wire to the flame, and began to count.` },
  ],
};
