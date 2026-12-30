# Balance

Every number that shapes the game, and why it has that value. Formulas live in `src/systems/`, content in `src/data/`. Regenerate the tables with `npm run sim`.

## Core loop

```mermaid
flowchart LR
  Care["Home<br/>feed, play, brush, rest"] -->|"cozy: +10% attack<br/>and a head start on trust"| Explore
  Explore["Explore<br/>meet, earn trust, invite"] -->|"new companion"| Party["Your party"]
  Party --> Fight["Fight<br/>five rivals per age"]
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
| Grown form, every stat | ×1.18 | Clearly more than a level, close to a starter's step of about ×1.15 |
| Level, earlier drill points | The better of each, within the usual limits | Combining never costs progress |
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
| Rival companions | ×1.5 attack, ×1.6 health, no Rhythm, pick the best move half the time | You can answer their blows and they cannot answer yours, so they start ahead. |
| From turn 12 | +15% damage per turn | Ends stalemates between two healers. |

Speed decides who goes first. A win restores 25% health to everyone awake.

## Reading a bout (`battleEngine.ts`, `bout.ts`)

The rival decides first and it shows, in words. You choose your move knowing that, then answer the blow when it comes.

| What you read | Which moves | Right answer | What it does |
|---|---|---|---|
| Quick | Under 60 power | Counter | 40% gets through, and 40% of the full blow goes back |
| Heavy | 60 power or more | Dodge | Nothing gets through |
| Tricky | Lowers a stat, drains, burns or makes drowsy | Brace | 40% gets through, and none of the nasty part |
| Resting | Heals or steadies itself | None needed | Your hit does 25% more |

| Number | Value | Why |
|---|---|---|
| Wrong or no answer | The normal blow | Guessing is never worse than doing nothing. |
| Time to answer | 4.5 s until the fourth win, then 3 s down to 2 s by age | Long enough to read a sentence while learning. |
| Bluffs | 25% of blows, late in the second age and from the third rival of later ages | The first tell changes after 0.95 s and the clock starts again. Waiting a beat is the skill. |
| Strike timing | ×1.25 perfect, ×1.1 good, ×1 otherwise | Only ever a bonus. |
| Spark | 24 for a right answer, 22, 14 or 8 for a hit, 35 for the right reply | Full at 100, about once or twice a bout. Shared by the party, so swapping costs nothing. |
| Signature | 96 power, never misses, one per type | Stands outside the Rhythm. |
| Talking back | Right: rival defense down one, 35 spark. Wrong: attack up one | Once per bout, when a companion drops under 55%. Each rival has one manner that works. |
| Last stand | Attack up one at 35% health | Only the fifth rival's last companion. |
| Winning well | +20% coins each for reading well, two perfect strikes, and nobody falling | A reason to play an easy bout properly. |

**Unhurried bouts** in Settings takes away every countdown, calls out bluffs, and counts each strike as good. A phone set to reduce motion gets the same.

## Drills

Taken out for now, because they were not fun. Points from earlier drills still count: +2% of a stat each, at most 10 in one stat and 20 in all (`training.ts`).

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

The simulated player picks the strongest move, Rhythm included, 70% of the time and any move otherwise. It answers 60% of blows correctly, lands 20% perfect and 45% good strikes, uses a signature as soon as it can, and finds the right reply 60% of the time (`tests/player.ts`). In meetings it reads the mood right 80% of the time and invites once trust passes 60. Results use 1,000 battles per cell. At 100 per cell the margin of error is about ±5 points on a zone average, enough to flag a zone that is fine, so 1,000 is the default. Run `npm run sim 100` for the quick version.

On-level open bouts, no items, neutral care, 1000 per cell. Zone average must be 55-75%; no single lead may fall below 40%.

| Zone | Lead | Win % | Avg turns | Longest | Friends per 100 meetings | Orbs per friend | Flag |
|---|---|---|---|---|---|---|---|
| Sunpetal Meadow | Emberkit line | 69 | 5.0 | 8 | 99 | 1.2 | |
| Sunpetal Meadow | Sproutle line | 68 | 6.1 | 10 | 98 | 1.2 | |
| Sunpetal Meadow | Bubblit line | 60 | 5.1 | 9 | 98 | 1.2 | |
| Sunpetal Meadow | Local friends | 50 | 5.4 | 9 | 98 | 1.2 | |
| **Sunpetal Meadow** | **average** | **62** | **5.4** | | **98** | | ok |
| Ember Ridge | Emberkit line | 77 | 4.5 | 8 | 99 | 1.2 | |
| Ember Ridge | Sproutle line | 75 | 5.5 | 11 | 99 | 1.3 | |
| Ember Ridge | Bubblit line | 91 | 4.9 | 12 | 99 | 1.2 | |
| Ember Ridge | Local friends | 54 | 5.0 | 10 | 98 | 1.2 | |
| **Ember Ridge** | **average** | **74** | **5.0** | | **99** | | ok |
| Whisper Woods | Emberkit line | 84 | 5.0 | 13 | 97 | 1.4 | |
| Whisper Woods | Sproutle line | 83 | 7.3 | 17 | 96 | 1.4 | |
| Whisper Woods | Bubblit line | 57 | 6.3 | 14 | 97 | 1.4 | |
| Whisper Woods | Local friends | 76 | 7.1 | 19 | 97 | 1.4 | |
| **Whisper Woods** | **average** | **75** | **6.5** | | **97** | | ok |
| Dewdrop Shores | Emberkit line | 62 | 4.3 | 9 | 97 | 1.4 | |
| Dewdrop Shores | Sproutle line | 93 | 4.5 | 9 | 98 | 1.3 | |
| Dewdrop Shores | Bubblit line | 75 | 4.2 | 7 | 98 | 1.3 | |
| Dewdrop Shores | Local friends | 67 | 4.6 | 14 | 98 | 1.3 | |
| **Dewdrop Shores** | **average** | **74** | **4.4** | | **98** | | ok |
| Starlight Peaks | Emberkit line | 74 | 3.7 | 7 | 97 | 1.5 | |
| Starlight Peaks | Sproutle line | 63 | 4.4 | 9 | 96 | 1.5 | |
| Starlight Peaks | Bubblit line | 70 | 3.9 | 6 | 96 | 1.5 | |
| Starlight Peaks | Local friends | 58 | 3.8 | 7 | 97 | 1.5 | |
| **Starlight Peaks** | **average** | **66** | **4.0** | | **96** | | ok |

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

Rivals: win % for the average starter. "Alone" is the lead at the top level of the rival team. "Party" adds three local companions one level lower. "Hands off" is that party with a player who ignores every prompt, and "Sharp" is one who reads nine blows in ten.

| Age | Rival | Lv | Alone | Party | Hands off | Sharp | Flag |
|---|---|---|---|---|---|---|---|
| Sunpetal Meadow | Wren Barley | 2 | 90 | 100 | 100 | 100 | ok |
| Sunpetal Meadow | Osk Tallow | 3 | 64 | 100 | 32 | 100 | ok |
| Sunpetal Meadow | Marrow Finch | 4 | 62 | 99 | 21 | 100 | ok |
| Sunpetal Meadow | Dame Oatley | 5 | 14 | 99 | 5 | 100 | ok |
| Sunpetal Meadow | The Miller | 6 | 12 | 94 | 0 | 100 | ok |
| Ember Ridge | Coll Ashby | 6 | 64 | 100 | 78 | 100 | ok |
| Ember Ridge | Tamsin Clay | 7 | 71 | 100 | 75 | 100 | ok |
| Ember Ridge | Brother Slag | 8 | 62 | 100 | 32 | 100 | ok |
| Ember Ridge | Ina Crucible | 9 | 25 | 95 | 8 | 100 | ok |
| Ember Ridge | The Potter | 10 | 9 | 81 | 1 | 100 | ok |
| Whisper Woods | Lisk | 11 | 86 | 100 | 76 | 100 | ok |
| Whisper Woods | Orrin Vell | 12 | 74 | 100 | 58 | 100 | ok |
| Whisper Woods | Nan Hollow | 13 | 22 | 99 | 12 | 100 | ok |
| Whisper Woods | Quill Dusk | 14 | 18 | 94 | 3 | 100 | ok |
| Whisper Woods | The Lamplighter | 14 | 6 | 82 | 1 | 100 | ok |
| Dewdrop Shores | Jory Kelp | 16 | 61 | 100 | 92 | 100 | ok |
| Dewdrop Shores | Sable Marsh | 17 | 82 | 100 | 97 | 100 | ok |
| Dewdrop Shores | Piers Brine | 18 | 54 | 99 | 38 | 100 | ok |
| Dewdrop Shores | Old Neap | 19 | 46 | 100 | 51 | 100 | ok |
| Dewdrop Shores | The Captain | 20 | 24 | 89 | 1 | 100 | ok |
| Starlight Peaks | Hale Rime | 21 | 82 | 100 | 100 | 100 | ok |
| Starlight Peaks | Edda Cairn | 23 | 69 | 100 | 99 | 100 | ok |
| Starlight Peaks | Vigil | 24 | 19 | 99 | 10 | 100 | ok |
| Starlight Peaks | Sister Glass | 26 | 20 | 97 | 5 | 100 | ok |
| Starlight Peaks | The First Keeper | 28 | 12 | 89 | 0 | 100 | ok |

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

Twenty-seven scripted games through the real store, resting before every bout. All of them bring home all five hours, at level 27 or 28.

| Style | Command | Bouts | Lost |
|---|---|---|---|
| Combines every pair | `npm run playthrough` | 71 to 79 | 0 to 2 |
| Never combines | `npm run playthrough -- apart` | 75 to 87 | 3 to 14 |
| Ignores every prompt | `npm run playthrough -- passive` | 112 to 176 | 43 to 127 |

Combining is worth having and never needed. Paying attention is worth the most: someone who never answers a blow still gets there, in about twice the bouts.
