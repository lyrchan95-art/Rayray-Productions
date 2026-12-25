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

## Checks on the final build

FINALCHECKS

## Limits

- Tested in Chromium with emulated phone sizes. Not tried on a real phone, or in Safari or Firefox.
- Sound was checked for errors and for silence before the first tap, not judged by ear.
- Playtesters were AI agents looking at the running game, not people.
