# QA report

P0 stops play or loses progress. P1 breaks a promise the game makes. P2 is cosmetic. No loop closed with an open P0.

## Bugs found and fixed

| Loop | Rank | Bug | Steps to reproduce | Fix |
|---|---|---|---|---|
| 2 | P1 | One starter won 16% of first-zone battles | Simulate Bubblit in Sunpetal Meadow with ×1.5 types | Softer types, re-tuned stats |
| 3 | P1 | Buttons behind an open sheet could still be reached | Open any sheet, press Tab repeatedly | Everything behind a dialog is inert |
| 3 | P2 | At 320 px wide the hint covered the companion and move names were cut | Open Home and a battle at 320×568 | Short-screen layout, names wrap |
| 3 | P2 | Missing small icons showed cramped names and added words to button labels | Delete a `ui` icon file, open Home | Icons fall back to the paw only |
| 4.1 | P1 | The orb was thrown again on every wobble | Throw an orb, watch two or more wobbles | One orb element for the whole throw |
| 4.1 | P1 | Sleeping companions had open eyes | Let a companion faint, open Party | Sleeping art for every species |
| 4.1 | P2 | Reward card cut off the hero at the top | Win with four in the party | Card makes room for it |
| 4.1 | P2 | A move learned in training was never mentioned | Train across a level that teaches a move | Shown in training results |
| 4.2 | P1 | Companions woke from a nap at 1 health, so Explore started a fight they could not win | Let the lead faint, win with a friend, wait one minute, Explore | A nap lasts an hour, then heals fully. Home and the reward card offer the rest first |
| 4.2 | P1 | Rest healed 60% and did not say so | Rest with 3 of 76 health | Full health, with a message |
| 4.2 | P2 | "Barely felt that" on hits larger than the one before | Take a resisted hit from a strong move | New wording that describes the resistance |
| 4.2 | P2 | Training star kept moving after the tap | Tap Now! and watch | It stops where you tapped |
| 4.2 re-score | P1 | Swap hint could contradict the move labels | Meet Flinty with Petalit leading | Only suggests a friend when your lead has no strong move and the friend does fine |
| 4.2 re-score | P1 | Evolving kept low health, so a new form came home asleep | Evolve a companion that just fainted | Evolving heals fully |
| 4.2 re-score | P2 | Reward card buttons fell below the screen after several level-ups | Two level-ups, no orbs, party of four | Buttons stay pinned |
| 4.2 re-score | P2 | Evolution rays crossed the title | Evolve, watch the glow | Text above, rays fade out |
| 4.2 re-score | P2 | Map showed an unmet species in full colour | Today's breeze on a species you have not met | Silhouette until met |

## Premium redesign pass

| Severity | Found | Fixed |
|---|---|---|
| P1 | A PNG dropped beside the new WebP art lost to the WebP | PNG always wins, with a test |
| P1 | Speech bubble covered the player card in battle when a status showed | They stack, so they cannot meet |
| P1 | Owning the Street Lantern blocked taps on the clock | The clock sits above room keepsakes |
| P2 | Greeting ran over the clock face | The clock is shorter |
| P2 | Zone names and card titles cut off at 320px | Smaller padding and wrapping |
| P2 | Title text unreadable over the hanging plant | Soft fade behind it |

## Meeting, training and fighting pass

| Severity | Found | Fixed |
|---|---|---|
| P1 | Exploring mixed befriending with fighting, so neither made sense (reported by a player) | Two separate places with their own look |
| P1 | Training had no reason to exist (reported by a player) | Drills raise stats for good |
| P1 | The drawer hid the companion (reported by a player) | It folds away and stays folded |
| P1 | Home said a rival was waiting, beside a button that said Explore | The button does what the line says |
| P1 | Every wild companion joined, however badly it was read | A wrong answer earns nothing, and a refused invite costs two patience |
| P2 | A scripted player lost only 2% of bouts | Later rivals bring two or three companions |
| P2 | A party portrait sat under the name plate at 320px with the drawer folded | Portraits move up |
| P2 | Studio light left a square on the mushroom cap; the lion's bell floated in side view | Softer gloss, bell moved in |
| P2 | From behind, Tidequeen was bald and Emberbee had no stripes | Hair and stripes go all the way round |

## Combining pass

| Severity | Found | Fixed |
|---|---|---|
| P1 | A second companion of the same kind had no use (reported by a player) | Two combine into a bigger, stronger one |
| P1 | With grown forms, three of the fifth rivals beat a party that had not combined more than half the time | Lighter teams |
| P2 | At 320px the buttons covered the card on the Combine screen | They have their own row, the card scrolls |
| P2 | White words on the gold buttons | Dark words |
| P2 | Flames floated behind Basalthorn; Sporewarden's top mushroom touched the frame | Moved in |

## A better bout

| Severity | Found | Fixed |
|---|---|---|
| P1 | Training was not fun (reported by a player) | Removed for now. Earlier points still count |
| P1 | A bout was picking a move and watching (reported by a player) | You read, answer, time and talk back |
| P1 | A sleeping rival could wake and hit with no chance to answer | It stirs first, and you get the prompt |
| P1 | The first balance made every bout a win (97 to 99%) | Sturdier rivals, checked with four kinds of player |
| P2 | The strike card covered half of the tabs | It fills the tray |
| P2 | At 320px the speech bubble hid the rival during a strike, and big words crossed your card | Bubble steps aside, words sit higher |

## Checks on the final build

| Check | Result |
|---|---|
| Unit tests | 92 of 92 pass |
| Types | Strict, no errors, no `any` |
| Art gate | Every id has art, including a turn for all 39 companions |
| Balance, 1,000 bouts per cell | All five ages 62-75%, no lead below 40%, a casual party beats every rival at least 81% of the time. Full tables in `BALANCE.md` |
| Invite odds, 1,000 throws per row | Within 3 points of the formula |
| Whole games by script | 27 of 27 reach all five lost hours: 9 combining, 9 not, 9 ignoring every prompt |
| Edge cases | 62 of 62: the earlier ones, plus unhurried bouts, reduced motion, letting the clock run out, a whole bout by keyboard, a double tap on a move, and the last keeper's bluffs and last stand |
| New game by script | Meet, invite, a whole bout with every prompt, fold the drawer, turn the profile by drag and by key. No console errors |
| Random tapping | 2 runs of 260 taps, no errors, no impossible states |
| Turning view | All 39 looked at from four sides |
| Single-file build | Runs in a sandboxed frame with a strict content policy, fonts load |

Some single matchups sit outside 55-75% on purpose, such as the water starter in the kiln zone at 96%. See decision 2.

## Limits

- Tested in Chromium with emulated phone sizes. Not tried on a real phone, or in Safari or Firefox.
- Sound was checked for errors and for silence before the first tap, not judged by ear.
- Playtesters were AI agents looking at the running game, not people.
