# Design

Cozy, readable, quick. The world is **The Patchwork**: a quilt of zones, each stitched from a different old age. The clock in your cottage stopped before you were born, and five of its hours wandered off into those ages.

## Tokens (`src/index.css`)

| Token | Values |
|---|---|
| Surface | cream `#fdf8f3`, white cards, frosted `glass` panels over art |
| Text | ink `#3f2b4d`, ink soft `#6f5d7c` |
| Primary action | plum gradient `#8f6bd8` to `#6f4bb8`, white text |
| Care and battle actions | two-stop pastel gradients: coral, mint, lavender, sky, cream |
| Reward and evolution | gold gradient |
| Radius | pill 18, card 22, sheet 28 |
| Depth | two soft plum-tinted shadows, no hard edges and no outlines |
| Type | Baloo 2 for names, titles and buttons. Nunito for sentences. |
| Buttons | 44px minimum touch area. They press in by 3%. |
| Motion | slow and small: 2 to 5 second floats, low-bounce springs. Reduced-motion settings are respected. |

Plum means "this is the thing to do". One plum button per screen. A care action that would help right now has a slow plum pulse.

## Screens

| Screen | Feel | One main action | How it is found in 3 seconds |
|---|---|---|---|
| Home | "Someone is happy I'm here" | Whatever the line beside it suggests | The only plum button. If a need is low, that care button pulses. |
| Map | "What is over there?" | Explore this zone | The gold pin stands on your zone, and the card below holds one button. |
| Meeting | "Easy now" | Answer its mood | One line says how it feels, and three buttons sit below it. |
| Fight | "Who is next?" | Step into the ring | The next rival fills the top card. |
| Bout | "I saw that coming" | Pick a move, then answer theirs | Four large move cards, each with power dots, what it does and whether it is strong here. The +20% chip marks a move that keeps the Rhythm. |
| Result | "One more" | The next sensible step | One wide button: explore more, the next rival, rest, or an evolution. |
| Profile | "That one is mine" | Turn it | It turns once by itself on arrival, then follows your finger. |
| Party | "My team" | Tap a companion | The whole card is the button. |
| Collection | "Who is missing?" | Tap a friend | Purple silhouettes with a padlock for the ones not met. |
| Shop | "Something nice" | Buy | Price is on the button. |

### Companions
These are for adults, so they keep their composure: heavy lids, a level mouth or half a smirk, deep colours, dark feet and ear tips. A smile only shows for a moment, after you have done something for them.

### Home
The room fills the top (day, evening from 6pm, night from 10pm) with the companion on its cushion. Top bar: portrait, best level, XP, coins, gems. Greeting by time of day and one line about the companion's mood. A name plate with health and a mood chip sit at the foot of the room, and party friends are round portraits you tap to lead. The sheet has three needs, each with a percentage and its own shortcut, then Feed, Play, Brush and Rest, then one suggestion with a button that does it. The handle folds the sheet away, by tap or drag, so the companion has the room to itself. The choice is remembered. The suggestion is the whole tutorial. The clock in the room shows a light for each hour found. The portrait and the gem pill open presents and goals.

### Map
One continuous painted land with five zones on it. Each has a name plate in its own colour and its levels. Locked ones are plum with a padlock and the level that opens them. The floating card shows the zone's age, who lives there (silhouettes until met), progress to its lost hour and today's breeze.

### Meeting
Daylight, no health bars, no opponent card. The companion stands further off at first and walks closer as trust grows, so progress is visible without reading the bar.

### Bout
The same place, darker, with a chalk ring on the ground, so it can never be mistaken for a meeting. Rival's companion top right, yours bottom left, a card for each. What just happened is a speech bubble above your card. The tray has Moves, Items and Swap at a fixed height, so buttons never move. Leaving is always free.

A turn has up to three beats, and the tray holds one thing at a time:

1. **Choose.** The bubble says what the rival is about to do. Moves sit below, under the Spark bar.
2. **Strike.** A white ring closes on a gold one around the rival. The whole screen is the button.
3. **Answer.** The scene darkens around the rival. Counter, Dodge and Brace fill the tray, each with what it beats. In the very first bout the right one pulses.

Once per bout the rival speaks and the tray becomes three replies. A full Spark turns its bar into a gold button, and using it cuts to the companion across a slanted band. Verdicts are one word, large, for a second. Taps in the first quarter second of a prompt are ignored, so a double tap never answers by accident. Everything works from a keyboard.

### Profile
A full page. The companion stands on a disc and turns by drag, flick or arrow keys. Below: Stats, Moves and Story.

### Collection
Two-column cards tinted by type, filter chips for every type, and a progress bar. The type guide is the second tab.

### Combine
Opens from the catch result, the Party list, a profile, or Home the first time. Two sprites stand side by side with the next form behind them as a shadow until you have met it. The card shows power and each stat before and after, and who joins whom. With three or more you choose the partner, and the least raised is picked first. "Keep both" is always there. The change is saved before the light show, so closing the page cannot lose anyone.

### Milestones
Finding a lost hour and opening a zone each get their own full screen with one gold button, before the reward card. The card then shows health and XP for everyone, what a level gave, and any new move.

### Room shelf
Five keepsakes, one per age. Buying one takes you home to see it placed.

## Components

`AssetImage`, `Icon`, `CompanionSprite`, `Effect`, `Button`, `IconButton`, `Meter`, `TypeBadge`, `Sheet`, `Tabs`, `RewardRow`, `EmptyState`, `Spinner`, `StrikePanel`, `StrikeRing`, `RingMarks`, `AnswerPanel`, `TalkPanel`, `SparkBar`, `CutIn`, `PartyTabs`, `BattleResult`, `Milestone`, `ClockFace`, `Evolution`, `Journal`, `SleepySheet`, `FindSheet`, `ClockSheet`, `SettingsSheet`, `TopBar`, `Page`, `Tick`, `ErrorBoundary`.

## Empty, loading and error states

| State | What the player sees |
|---|---|
| Art missing or broken | Lavender rounded card with a paw and the name. Small icons show only the paw. |
| Art still loading | The cream background shows through. Zone scenes load when the zone opens. |
| No orbs in a meeting | Buy one on the spot, or say goodbye |
| No food in a meeting | That button is off, and it is never the right answer |
| Empty bag in a bout | A sentence saying where more come from |
| Empty pantry | Free porridge |
| Party of one | "Companions you befriend can take turns here." |
| Everyone napping or tired | Sheet with a free rest that continues to where you were going |
| Not enough coins or gems | How many more are needed |
| Party full | The new friend waits in the den, and the result says so |
| Locked zone | Level needed and your best level |
| Damaged save | Repaired where possible, otherwise the title screen |
| Storage blocked | The game plays from memory for that visit |
| Unexpected error | A card with a button back home, save kept |

## Art

All of it is original and made by code in this repo, with nothing downloaded.

| What | Files | Made by |
|---|---|---|
| Companions, four faces each | 156 WebP | `art3d/creatures.py`, `grand.py`, `finish.py` |
| Companions from 24 angles, for the profile | 39 WebP | `render_creatures.py spin`, `finish.py --spin` |
| Battle scenes, world map, cottage at three times of day | 9 WebP | `art3d/zones.py`, `worldmap.py`, `room.py` |
| Items, keepsakes, zone badges, picture icons | 55 WebP | `art3d/props.py` |
| Line icons and battle effects | 26 SVG | `scripts/gen-art.mjs` |

Data points to art by `assetId` only. To replace one, drop `petalit.png` next to `petalit.webp`: the PNG wins and no code changes. `npm run build` stops if any id has no art. Sparkling companions are the same file with a 45 degree hue shift and a sparkle.

## Sound

Short synthesised tones, no audio files, silent until the first tap. The mute choice is remembered.
