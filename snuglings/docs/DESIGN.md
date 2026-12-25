# Design

Cozy, readable, quick. The world is **The Patchwork**: a quilt of zones, each stitched from a different old age. The clock in your cottage stopped before you were born, and five of its hours wandered off into those ages.

## Tokens (`src/index.css`)

| Token | Values |
|---|---|
| Surface | cream `#fff6e9`, cream deep `#f6e6cf`, white cards |
| Text | ink `#4a355a`, ink soft `#715d80` |
| Primary action | coral `#ff8a7a` (soft `#ffd9d2`, edge `#d9604f`) |
| Rest and calm | sky `#8ecdf0` |
| Reward and "look here" | gold `#ffd36e` |
| Growth and XP | lavender `#b8a9e8` |
| Good and healthy | mint `#8fe3c0` |
| Radius | pill 20, card 24, sheet 28 |
| Type | Baloo 2 for names, titles and buttons. Nunito for sentences. Smallest text 13px. |
| Buttons | 44px minimum, 56px for the main action, with a 4px solid edge that presses down |
| Motion | springs, 90 to 750 ms. Reduced-motion settings are respected. |

Coral means "this is the thing to do". One coral button per screen.

## Screens

| Screen | Feel | One main action | How it is found in 3 seconds |
|---|---|---|---|
| Home | "Someone is happy I'm here" | Explore | Largest button, only coral one. If a need is low, that care button glows gold instead. |
| Map | "What is over there?" | Explore this zone | Map scrolls to your zone, and the panel below holds one button. |
| Battle | "I have a plan" | Pick a move | Four large move cards, each with power dots, what it does and whether it is strong here. The +20% chip marks a move that keeps the Rhythm. |
| Result | "One more" | Explore more | One wide button. It turns into the evolution, or a nap and explore, when that matters more. |
| Party | "My team" | Tap a companion | The whole card is the button. |
| Collection | "Who is missing?" | Tap a friend | Silhouettes for the ones not met. |
| Shop | "Something nice" | Buy | Price is on the button. |

### Home
Scene on top (day, evening from 6pm, night from 10pm), companion on its cushion with party friends on the rug, room keepsakes around it, one suggestion strip under the coins. Below: name, level, XP, health and three needs, five care buttons, Explore. The suggestion strip is the whole tutorial. The clock in the room shows a light for each hour found and opens the lost hours. Food goes to the mouth, the brush crosses the head, a worn-out companion closes its eyes.

### Map
A quilt path with five round patches. Locked ones are faded with a padlock and the level that opens them. The panel shows the zone's era, who lives there (silhouettes until met), progress to its lost hour and today's breeze.

### Battle
Wild friend top right, yours bottom left, cards beside each. The tray has Fight, Befriend, Items and Swap at a fixed height, so buttons never move. Damage and healing float over the companion they happened to. A line of text says what just happened and to whom. Faces change when hurt or asleep. Hits scatter the move's type. A sparkling friend gets its own entrance. If a benched friend suits the fight better, the line says so. Leaving is always free.

### Collection
Friends and Types tabs. 24 spots, with habitat and notes once caught.

### Milestones
Finding a lost hour and opening a zone each get their own full screen with one gold button, before the reward card. The card then shows health and XP for everyone, what a level gave, and any new move.

### Room shelf
Five keepsakes, one per age. Buying one takes you home to see it placed.

## Components

`AssetImage`, `Icon`, `CompanionSprite`, `Effect`, `Button`, `IconButton`, `Meter`, `TypeBadge`, `Sheet`, `Tabs`, `RewardRow`, `EmptyState`, `CompanionSheet`, `TrainingGame`, `BattleResult`, `Milestone`, `ClockFace`, `Evolution`, `Journal`, `SleepySheet`, `FindSheet`, `ClockSheet`, `SettingsSheet`, `ErrorBoundary`.

## Empty, loading and error states

| State | What the player sees |
|---|---|
| Art missing or broken | Cream rounded card with a paw and the name. Small icons show only the paw. |
| Art still loading | The cream background shows through. Zone scenes load when the zone opens. |
| No orbs in battle | Buy one or five on the spot, or how many coins are missing |
| Empty bag in battle | A sentence saying where more come from |
| Empty pantry | Free porridge |
| Party of one | "New friends can take turns with you here." |
| Everyone napping or tired | Sheet with a free nap that continues to exploring |
| Not enough coins or gems | How many more are needed |
| Party full | The new friend waits in the den, and the result says so |
| Locked zone | Level needed and your best level |
| Damaged save | Repaired where possible, otherwise the title screen |
| Storage blocked | The game plays from memory for that visit |
| Unexpected error | A card with a button back home, save kept |

## Art

180 original SVG files drawn by `scripts/gen-art.mjs`, each under 50 KB. Data points to art by `assetId` only. Every companion has four faces: everyday, happy, asleep and hurt. To replace one, drop `petalit.png` next to `petalit.svg`: the raster file wins and no code changes. `npm run build` stops if any id has no art. Sparkling companions are the same file with a 45 degree hue shift and a sparkle.

## Sound

Short synthesised tones, no audio files, silent until the first tap. The mute choice is remembered.
