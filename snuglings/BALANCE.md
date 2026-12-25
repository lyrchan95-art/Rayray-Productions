# Balance

Every number that shapes the game, and why it has that value. Formulas live in `src/systems/`, content in `src/data/`. Regenerate the tables with `npm run sim`.

## Core loop

```mermaid
flowchart LR
  Care["Home<br/>feed, play, brush, rest"] -->|"cozy: +10% attack<br/>and a head start on trust"| Explore
  Explore["Explore<br/>meet, earn trust, invite"] -->|"new companion"| Party["Your party"]
  Party --> Train["Train<br/>three drills"]
  Train -->|"stats, for good"| Fight["Fight<br/>five rivals per age"]
  Party --> Fight
  Fight -->|"coins, XP"| Grow["Level up, learn moves, evolve"]
  Fight -->|"fifth rival"| Hour["A lost hour"]
  Grow -->|"opens ages"| Explore
  Fight -->|"coins"| Shop["Food, orbs, toys"]
  Shop --> Care
```

Each place does one thing. Exploring never costs health, and the ring is never a surprise. Nothing in the loop can be failed permanently.

## Data model

| Table | Fields | Where |
|---|---|---|
| Species | id, types, base stats, catchRate, rarity, learnset, evolvesTo, combinesTo, habitat | `data/companions.ts` |
| Companion (owned) | uid, speciesId, nickname, level, xp, hp, hunger, happiness, energy, shiny, moves, training, metZone | save |
| Move | type, power, accuracy, cooldown, effect | `data/moves.ts` |
| Zone | era, level band, unlockLevel, wild (species and weight), keepsake | `data/zones.ts` |
| Room keepsake | era, coin price, zone that must be open, position in the room | `data/decor.ts` |
| Item | type, permanent, coin and gem price, effect | `data/items.ts` |
| Rival | name, title, line, team of species and level | `data/rivals.ts` |
| Player | coins, gems, party (4 max), den, inventory, book, zoneWins, keepsakes, counters, decor, gift, quests, achievements | save |

## XP and levels (`xpCurve.ts`)

| Formula | Why |
|---|---|
| To next level: `12 + 6L + 1.1L²` | Quadratic, so levels slow down gently. 1.4 to 4.5 battles per level through Lv 20, inside the "5 or fewer early" rule. |
| Bout won: `8 + 6 × level` for each companion beaten | The ring is where levels come from. |
| Meeting: 60% of that for a new companion, 20% if it leaves | A meeting risks nothing, so it pays less. |
| Sidelines: 50% | The party keeps up without rotating everyone by hand. |
| Loss: 30% | Losing still moves the bar. |
| Care bonus: +15% happy, +10% fed (at 70 or more) | Care is an advantage, never a tax. Neglect stays at 1x. |
| Drill: `(3 + 1.3L) × (0.4 to 1.2)` for 15 energy | A little XP. The real reward is the stat, see Training. |
| Cap: Lv 40 | Two evolutions and every zone fit below it. |

First evolution is at Lv 8, which is 12 on-level wins from the Lv 3 start.

## Stats (`stats.ts`)

- Every stat: `base × (1 + 0.11 × (level − 1))`. Linear growth keeps two-level gaps winnable.
- Evolving also heals fully and gives 45 energy, so the new form can be tried right away.
- Companions that never evolve **bloom**: ×1.14 at Lv 12, ×1.3 at Lv 22. Without it the first wild friend becomes useless as soon as the starter evolves.
- Every companion always keeps one move with no cooldown, so a turn can never be impossible.

## Combining (`combine.ts`)

Two of the same companion become one of the next form. The three starter families step along their line early. The other 15 each have a grown form that combining is the only way to reach.

| Number | Value | Why |
|---|---|---|
| Grown form, every stat | ×1.18 | Clearly more than a full style of drills in one stat, close to a starter's step of about ×1.15 |
| Level, drills | The better of each, within the usual limits | Combining never costs progress |
| Sparkle | Kept if either has it | The rare one is never lost |
| Level needed | None | The second one is the cost |
| Blooms | Still apply | Growing by level and by pair stack |

Power, shown on the profile, is `health ÷ 2 + attack × 2 + defense × 2 + speed`. It is a guide for comparing and is not used in bouts.

Final forms do not combine. From the third age on, the fifth rival brings one grown form. The first try at that made three of them too hard for a party that had not combined (37 to 48%), so their teams were lightened until a plain party wins 59% or more.

## Damage (`battleEngine.ts`)

`power × attack ÷ defense × 1.05 scale × same-type × type × rhythm × roll`, with these parts:

| Part | Value | Why |
|---|---|---|
| Same-type bonus | ×1.15 | Rewards using your own type a little. |
| Strong / weak | ×1.2 / ×0.85, cap ×1.3 | At ×1.5 one starter won only 16% in the first zone. Type should tilt a battle, not decide it. |
| Rhythm (your side only) | +20% per different move in a row, up to +60%. A repeat resets it | Gives a reason to choose. Damage scale went from 1.3 to 1.05 so fights last long enough to build it. |
| Low Shoulder | 38 power, heals 25% of the damage | The steady choice beside harder-hitting typed moves. |
| Clean hit | 10%, ×1.5 | One surprise every couple of battles. |
| Roll | 0.7 to 1.3 | Keeps repeat fights from playing out the same way. |
| Cozy | ×1.1 attack | A visible reason to feed and play first. |
| Attack and defense steps | 20% each, 3 at most | One boost is worth a turn, five are not. |
| Rival companions | ×1.16 attack, no Rhythm, pick the best move half the time | Balances your Rhythm. They feel alive, not optimal. |
| From turn 12 | +15% damage per turn | Ends stalemates between two healers. |

Speed decides who goes first. A win restores 25% health to everyone awake.

## Training (`training.ts`)

| Rule | Value | Why |
|---|---|---|
| Drills | Strike raises attack, Guard raises defense, Footwork raises speed | One drill, one stat, so the choice is clear. |
| Reward | 1 point, or 2 for a score of 75% or more | Doing it badly still counts. |
| One point | +2% of that stat, for good | Small enough to stack, large enough to see. |
| Most in one stat | 10 points, +20% | About the size of one attack step. |
| Most in all | 20 points | Nobody is best at everything, so companions get a style. |
| Room | 1 point per level | Drills cannot replace levels, and each level gives something new to train. |
| Changing your mind | Free reset on the profile | A style is a choice, not a trap. |

Full drills add up to 38 points of win rate against rivals of the same level, most where the bout was hardest. The table is below.

## Meeting (`meeting.ts`, `catchRate.ts`)

A wild companion shows a mood in words. The right answer gives 30 trust, a wrong one gives none, and either uses one of 5 patience (8 for a sparkling one).

| Mood | Answer |
|---|---|
| Hungry | Offer food. Uses one. This mood never comes up with an empty bag |
| Curious | Play |
| Wary | Keep still |

Trust starts at 8, or 20 when your lead is cozy.

Invite chance: `species rate × (0.6 + 1.8 × trust) × orb × level edge + 8% per failed invite`, held between 8% and 97%.

- The first invite of a new game always works.
- A failed invite costs two patience. When patience is gone you get one last ask, then it wanders off.
- The orb says "Not yet", "Maybe", "Good chance" or "Nearly certain" instead of a percentage.

## Rivals (`data/rivals.ts`)

Five named keepers per age, in order, climbing through the age's level band. Early ones bring one companion, later ones two, and the fifth brings two or three and holds the lost hour. Rematches and open bouts pay the same but do not move you up. One against one is fair for a lead of that level on its own. Bigger teams are meant to need a party, and a party of four should win at least 55% of the time.

## Care (`care.ts`)

| Need | Per hour away | Why |
|---|---|---|
| Hunger | −7 | Low enough to skip a day. |
| Happiness | −5 | |
| Energy | +25 | Time away is a rest. |
| Health | all of it | An hour away heals fully. A napper sleeps the whole hour, so nobody wakes at 1 health. |

Time away counts for 8 hours at most, and needs stop at 20. A month away looks the same as one night. Rest is free, instant, wakes nappers, and gives 45 energy and full health, so there is no dead end. If the pantry is empty, porridge is free.

## Economy (`rewards.ts`, `data/items.ts`)

- Bout won: `12 + 3 × level` coins for each companion beaten. New companion: `8 + 2 × level`, plus 25 coins and 1 gem for a new kind.
- 40% of wins drop a Cozy Orb, which costs 15 coins. One win pays for at least one orb either way.
- Gems come only from new kinds, goals and presents. No real money exists in the game.
- Permanent toys (160 and 380 coins) and five room keepsakes (150, 350, 600, 900, 1,400) are the coin goals. One opens with each zone. They give no bonus on purpose.

## Exploring (`encounter.ts`)

- New faces come before repeats for the first five trips.
- 14% of trips are a find instead of a meeting, never in the first two trips.
- Sparkling companions: 1 in 48. Often enough to see one in the first few days. They get their own entrance and 8 patience instead of 5.
- Starling is the rarest encounter. Its chance climbs with each trip that misses it, up to 15%.
- Today's breeze makes one uncommon species 2.5x more likely, a small reason to visit a different zone each day.
- Wild levels are 0 to 2 below your lead, held inside the zone's band.

## Simulation results

The simulated player picks the strongest move, Rhythm included, 70% of the time and any move otherwise. In meetings it reads the mood right 80% of the time and invites once trust passes 60. Results use 1,000 battles per cell. At 100 per cell the margin of error is about ±5 points on a zone average, enough to flag a zone that is fine, so 1,000 is the default. Run `npm run sim 100` for the quick version.

On-level open bouts, no items, neutral care, 1000 per cell. Zone average must be 55-75%; no single lead may fall below 40%.

| Zone | Lead | Win % | Avg turns | Longest | Friends per 100 meetings | Orbs per friend | Flag |
|---|---|---|---|---|---|---|---|
| Sunpetal Meadow | Emberkit line | 79 | 4.7 | 7 | 98 | 1.2 | |
| Sunpetal Meadow | Sproutle line | 76 | 5.7 | 9 | 98 | 1.2 | |
| Sunpetal Meadow | Bubblit line | 50 | 5.2 | 9 | 99 | 1.2 | |
| Sunpetal Meadow | Local friends | 54 | 5.3 | 8 | 98 | 1.2 | |
| **Sunpetal Meadow** | **average** | **65** | **5.2** | | **98** | | ok |
| Ember Ridge | Emberkit line | 82 | 4.2 | 8 | 99 | 1.2 | |
| Ember Ridge | Sproutle line | 68 | 5.2 | 9 | 99 | 1.2 | |
| Ember Ridge | Bubblit line | 94 | 4.4 | 9 | 99 | 1.2 | |
| Ember Ridge | Local friends | 51 | 4.7 | 10 | 99 | 1.2 | |
| **Ember Ridge** | **average** | **73** | **4.6** | | **99** | | ok |
| Whisper Woods | Emberkit line | 89 | 4.8 | 12 | 97 | 1.4 | |
| Whisper Woods | Sproutle line | 79 | 7.2 | 19 | 96 | 1.4 | |
| Whisper Woods | Bubblit line | 50 | 6.1 | 14 | 96 | 1.4 | |
| Whisper Woods | Local friends | 75 | 7.3 | 19 | 96 | 1.4 | |
| **Whisper Woods** | **average** | **73** | **6.4** | | **96** | | ok |
| Dewdrop Shores | Emberkit line | 61 | 4.2 | 10 | 98 | 1.3 | |
| Dewdrop Shores | Sproutle line | 93 | 4.0 | 9 | 98 | 1.3 | |
| Dewdrop Shores | Bubblit line | 78 | 3.7 | 6 | 97 | 1.3 | |
| Dewdrop Shores | Local friends | 61 | 4.2 | 13 | 98 | 1.3 | |
| **Dewdrop Shores** | **average** | **73** | **4.0** | | **98** | | ok |
| Starlight Peaks | Emberkit line | 81 | 3.2 | 6 | 96 | 1.5 | |
| Starlight Peaks | Sproutle line | 53 | 3.7 | 7 | 96 | 1.4 | |
| Starlight Peaks | Bubblit line | 68 | 3.2 | 5 | 96 | 1.5 | |
| Starlight Peaks | Local friends | 44 | 3.3 | 5 | 97 | 1.4 | |
| **Starlight Peaks** | **average** | **62** | **3.4** | | **96** | | ok |

Invitation chance over 1000 throws

| Species | Orb | Trust | Formula | Measured |
|---|---|---|---|---|
| Petalit | Cozy Orb | 8 | 37.2% | 34.9% |
| Petalit | Cozy Orb | 68 | 91.2% | 92.2% |
| Petalit | Cozy Orb | 98 | 97.0% | 96.9% |
| Petalit | Plush Orb | 8 | 55.8% | 56.6% |
| Petalit | Plush Orb | 68 | 97.0% | 96.9% |
| Petalit | Plush Orb | 98 | 97.0% | 96.9% |
| Petalit | Starlit Orb | 8 | 89.3% | 90.4% |
| Petalit | Starlit Orb | 68 | 97.0% | 96.9% |
| Petalit | Starlit Orb | 98 | 97.0% | 96.9% |
| Shadowmoth | Cozy Orb | 8 | 17.9% | 18.2% |
| Shadowmoth | Cozy Orb | 68 | 43.8% | 42.9% |
| Shadowmoth | Cozy Orb | 98 | 56.7% | 57.4% |
| Shadowmoth | Plush Orb | 8 | 26.8% | 25.7% |
| Shadowmoth | Plush Orb | 68 | 65.7% | 64.9% |
| Shadowmoth | Plush Orb | 98 | 85.1% | 86.3% |
| Shadowmoth | Starlit Orb | 8 | 42.9% | 41.9% |
| Shadowmoth | Starlit Orb | 68 | 97.0% | 96.9% |
| Shadowmoth | Starlit Orb | 98 | 97.0% | 96.9% |
| Starling | Cozy Orb | 8 | 16.4% | 17.1% |
| Starling | Cozy Orb | 68 | 40.1% | 38.6% |
| Starling | Cozy Orb | 98 | 52.0% | 52.7% |
| Starling | Plush Orb | 8 | 24.6% | 23.4% |
| Starling | Plush Orb | 68 | 60.2% | 60.3% |
| Starling | Plush Orb | 98 | 78.0% | 78.9% |
| Starling | Starlit Orb | 8 | 39.3% | 37.5% |
| Starling | Starlit Orb | 68 | 96.3% | 96.5% |
| Starling | Starlit Orb | 98 | 97.0% | 96.9% |

Rivals: win % for the average starter. "Alone" is the lead at the top level of the rival team. "Trained" adds a full set of drills for that level. "Party" adds three local companions one level lower.

| Age | Rival | Lv | Alone | Trained | Party | Flag |
|---|---|---|---|---|---|---|
| Sunpetal Meadow | Wren Barley | 2 | 98 | 100 | 100 | ok |
| Sunpetal Meadow | Osk Tallow | 3 | 71 | 85 | 100 | ok |
| Sunpetal Meadow | Marrow Finch | 4 | 58 | 76 | 99 | ok |
| Sunpetal Meadow | Dame Oatley | 5 | 7 | 18 | 99 | ok |
| Sunpetal Meadow | The Miller | 6 | 3 | 10 | 96 | ok |
| Ember Ridge | Coll Ashby | 6 | 60 | 72 | 100 | ok |
| Ember Ridge | Tamsin Clay | 7 | 74 | 88 | 100 | ok |
| Ember Ridge | Brother Slag | 8 | 75 | 88 | 100 | ok |
| Ember Ridge | Ina Crucible | 9 | 28 | 46 | 92 | ok |
| Ember Ridge | The Potter | 10 | 12 | 32 | 79 | ok |
| Whisper Woods | Lisk | 11 | 93 | 99 | 100 | ok |
| Whisper Woods | Orrin Vell | 12 | 70 | 88 | 99 | ok |
| Whisper Woods | Nan Hollow | 13 | 17 | 40 | 96 | ok |
| Whisper Woods | Quill Dusk | 14 | 5 | 30 | 76 | ok |
| Whisper Woods | The Lamplighter | 14 | 1 | 19 | 59 | ok |
| Dewdrop Shores | Jory Kelp | 16 | 57 | 80 | 100 | ok |
| Dewdrop Shores | Sable Marsh | 17 | 88 | 97 | 100 | ok |
| Dewdrop Shores | Piers Brine | 18 | 57 | 78 | 99 | ok |
| Dewdrop Shores | Old Neap | 19 | 33 | 69 | 99 | ok |
| Dewdrop Shores | The Captain | 20 | 12 | 37 | 71 | ok |
| Starlight Peaks | Hale Rime | 21 | 91 | 98 | 100 | ok |
| Starlight Peaks | Edda Cairn | 23 | 71 | 92 | 100 | ok |
| Starlight Peaks | Vigil | 24 | 2 | 25 | 100 | ok |
| Starlight Peaks | Sister Glass | 26 | 2 | 18 | 96 | ok |
| Starlight Peaks | The First Keeper | 28 | 1 | 5 | 84 | ok |

Battles per level (on-level wins, no care bonus)

| Level | XP needed | XP per win | Battles |
|---|---|---|---|
| 1 | 19 | 14 | 1.4 |
| 3 | 40 | 26 | 1.5 |
| 5 | 70 | 38 | 1.8 |
| 8 | 130 | 56 | 2.3 |
| 10 | 182 | 68 | 2.7 |
| 15 | 350 | 98 | 3.6 |
| 20 | 572 | 128 | 4.5 |
| 25 | 850 | 158 | 5.4 |
| 30 | 1182 | 188 | 6.3 |

Wins from a new game (Lv 3) to first evolution (Lv 8): 12

All zones and rivals in range.

## Whole games (`npm run playthrough`)

Eighteen scripted games through the real store, resting before every bout. All of them bring home all five hours, at level 27.

| Style | Command | Bouts | Lost |
|---|---|---|---|
| Combines every pair | `npm run playthrough` | 64 to 70 | 0 to 3 |
| Never combines | `npm run playthrough -- apart` | 66 to 76 | 5 to 11 |

Combining is worth having and never needed.

