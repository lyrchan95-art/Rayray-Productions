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

## Checks on the final build

| Check | Result |
|---|---|
| Unit tests | 53 of 53 pass |
| Types | Strict, no errors, no `any` |
| Art gate | 181 rendered and drawn files, every id has art. Verified earlier that removing one file stops the build |
| Balance, 1,000 battles per cell | All five zones 62-74%, no lead below 40%. Same verdict at 4,000. Full tables in `BALANCE.md` |
| Catch odds, 1,000 throws per row | Within 2.5 points of the formula |
| Sparkling odds, 34,000 encounters | 1 in 46, target 1 in 48 |
| Edge cases | 27 of 27: all napping, no energy, no orbs, no coins, empty pantry, full party, loss, forced swap, reload mid-battle, 30 days away, damaged saves, storage blocked, missing art, reset, mute, night |
| Scripted flows | 5 of 5, no console errors. First catch at 18 seconds with no reading |
| Random tapping | 3 runs of 500 taps, no errors, no impossible states |
| Full playthrough by script | Lv 40, all 5 lost hours, 22 of 24 species, 297 battles, no errors. Lv 8 after 16 battles, Lv 16 after 43 |
| Single-file build | Runs in a sandboxed frame with a strict content policy, fonts load |

Some single matchups sit outside 55-75% on purpose, such as the water starter in the kiln zone at 96%. See decision 2.

## Limits

- Tested in Chromium with emulated phone sizes. Not tried on a real phone, or in Safari or Firefox.
- Sound was checked for errors and for silence before the first tap, not judged by ear.
- Playtesters were AI agents looking at the running game, not people.
