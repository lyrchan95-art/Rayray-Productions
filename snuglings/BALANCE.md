# Balance

Every number that shapes the game, and why it has that value. Formulas live in `src/systems/`, content in `src/data/`. Regenerate the tables with `npm run sim`.

## Core loop

```mermaid
flowchart LR
  Care["Care at home<br/>feed, play, brush"] -->|"cozy: +10% attack<br/>up to +25% XP"| Explore
  Explore["Explore a zone<br/>8 energy"] -->|"86%"| Battle["Meet a wild companion"]
  Explore -->|"14%"| Find["Find an item"]
  Battle -->|"win"| Coins["Coins, XP, maybe an orb"]
  Battle -->|"befriend"| Friend["New companion, XP, coins"]
  Battle -->|"lose"| Nap["30% XP, free rest"]
  Coins --> Grow["Level up, learn moves, evolve"]
  Friend --> Grow
  Grow -->|"opens zones"| Explore
  Coins --> Shop["Food, orbs, toys"]
  Shop --> Care
  Nap --> Care
```

Care feeds battle, battle pays for care, and levels open the next patch of the map. Nothing in the loop can be failed permanently.

## Data model

| Table | Fields | Where |
|---|---|---|
| Species | id, types, base stats, catchRate, rarity, learnset, evolvesTo, habitat | `data/companions.ts` |
| Companion (owned) | uid, speciesId, nickname, level, xp, hp, hunger, happiness, energy, shiny, moves, metZone | save |
| Move | type, power, accuracy, cooldown, effect | `data/moves.ts` |
| Zone | era, level band, unlockLevel, wild (species and weight), keepsake | `data/zones.ts` |
| Item | type, permanent, coin and gem price, effect | `data/items.ts` |
| Player | coins, gems, party (4 max), den, inventory, book, zoneWins, keepsakes, counters, gift, quests, achievements | save |

## XP and levels (`xpCurve.ts`)

| Formula | Why |
|---|---|
| To next level: `12 + 6L + 1.1L²` | Quadratic, so levels slow down gently. 1.4 to 4.5 battles per level through Lv 20, inside the "5 or fewer early" rule. |
| Win or catch: `8 + 6 × wild level` | Catching pays the same XP as winning, so befriending is never the slow choice. |
| Sidelines: 50% | The party keeps up without rotating everyone by hand. |
| Loss: 30% | Losing still moves the bar. |
| Care bonus: +15% happy, +10% fed (at 70 or more) | Care is an advantage, never a tax. Neglect stays at 1x. |
| Training: `(4 + 2L) × (0.6 to 1.2)` for 15 energy | About a third of a battle. A quiet alternative, not a shortcut. |
| Cap: Lv 40 | Two evolutions and every zone fit below it. |

First evolution is at Lv 8, which is 12 on-level wins from the Lv 3 start.

## Stats (`stats.ts`)

- Every stat: `base × (1 + 0.11 × (level − 1))`. Linear growth keeps two-level gaps winnable.
- Companions that never evolve **bloom**: ×1.14 at Lv 12, ×1.3 at Lv 22. Without it the first wild friend becomes useless as soon as the starter evolves.
- Every companion always keeps one move with no cooldown, so a turn can never be impossible.

## Damage (`battleEngine.ts`)

`power × attack ÷ defense × 1.3 scale × same-type × type × roll`, with these parts:

| Part | Value | Why |
|---|---|---|
| Same-type bonus | ×1.15 | Rewards using your own type a little. |
| Strong / weak | ×1.2 / ×0.85, cap ×1.3 | At ×1.5 one starter won only 16% in the first zone. Type should tilt a battle, not decide it. |
| Lucky bonk | 10%, ×1.5 | One surprise every couple of battles. |
| Roll | 0.7 to 1.3 | Keeps repeat fights from playing out the same way. |
| Cozy | ×1.1 attack | A visible reason to feed and play first. |
| Attack and defense steps | 20% each, 3 at most | One boost is worth a turn, five are not. |
| Wild companions | ×0.99 attack, pick the best move half the time | They feel alive, not optimal. |
| From turn 12 | +15% damage per turn | Ends stalemates between two healers. |

Speed decides who goes first. A win restores 25% health to everyone awake.

## Catching (`catchRate.ts`)

`species rate × (1 + 1.5 × health missing) × orb × level edge × drowsy ×1.25 + 8% per failed throw`, held between 8% and 97%.

- The first throw of a new game always works, so everybody has a friend within two minutes.
- The +8% per miss is a pity timer. Bad luck shortens itself.
- Wobbles are shown after the result is known. Three wobbles on a miss means it was close.
- The panel says "Shy", "Maybe", "Good chance" or "Nearly certain" instead of a percentage.

## Care (`care.ts`)

| Need | Per hour away | Why |
|---|---|---|
| Tummy | −7 | Low enough to skip a day. |
| Happiness | −5 | |
| Energy | +25 | Time away is a rest. |
| Health | +1% | |

Time away counts for 8 hours at most, and needs stop at 20. A month away looks the same as one night. Rest is free, instant, wakes nappers, and gives 45 energy and 60% health, so there is no dead end. If the pantry is empty, porridge is free.

## Economy (`rewards.ts`, `data/items.ts`)

- Win: `12 + 3 × level` coins. Catch: `8 + 2 × level`, plus 25 coins and 1 gem for a new kind.
- 40% of wins drop a Cozy Orb, which costs 15 coins. One win pays for at least one orb either way.
- Gems come only from new kinds, goals and presents. No real money exists in the game.
- Permanent toys (160 and 380 coins) are the long-term coin goals.

## Exploring (`encounter.ts`)

- 14% of trips are a find instead of a battle, never in the first two trips.
- Sparkling companions: 1 in 48. Often enough to see one in the first few days.
- Starling is the rarest encounter. Its chance climbs with each trip that misses it, up to 15%.
- Today's breeze makes one uncommon species 2.5x more likely, a small reason to visit a different zone each day.
- Wild levels are 0 to 2 below your lead, held inside the zone's band.

## Simulation results


On-level solo battles, no items, neutral care, 100 per cell. Zone average must be 55-75%; no single lead may fall below 40%.

| Zone | Lead | Win % | Avg turns | Longest | Catch % per encounter | Throws per catch | Flag |
|---|---|---|---|---|---|---|---|
| Sunpetal Meadow | Emberkit line | 86 | 3.8 | 5 | 97 | 1.2 | |
| Sunpetal Meadow | Sproutle line | 76 | 4.7 | 6 | 99 | 1.1 | |
| Sunpetal Meadow | Bubblit line | 67 | 4.7 | 7 | 100 | 1.1 | |
| Sunpetal Meadow | Local friends | 45 | 4.4 | 6 | 89 | 1.2 | |
| **Sunpetal Meadow** | **average** | **69** | **4.4** | | **96** | | ok |
| Ember Ridge | Emberkit line | 84 | 4.0 | 6 | 88 | 1.2 | |
| Ember Ridge | Sproutle line | 62 | 5.1 | 8 | 93 | 1.2 | |
| Ember Ridge | Bubblit line | 99 | 4.1 | 8 | 98 | 1.2 | |
| Ember Ridge | Local friends | 53 | 4.6 | 7 | 87 | 1.2 | |
| **Ember Ridge** | **average** | **75** | **4.5** | | **92** | | ok |
| Whisper Woods | Emberkit line | 92 | 5.3 | 14 | 81 | 1.4 | |
| Whisper Woods | Sproutle line | 68 | 7.9 | 15 | 77 | 1.4 | |
| Whisper Woods | Bubblit line | 43 | 7.1 | 16 | 71 | 1.3 | |
| Whisper Woods | Local friends | 60 | 7.7 | 19 | 82 | 1.3 | |
| **Whisper Woods** | **average** | **66** | **7.0** | | **78** | | ok |
| Dewdrop Shores | Emberkit line | 51 | 4.0 | 7 | 60 | 1.4 | |
| Dewdrop Shores | Sproutle line | 93 | 3.8 | 9 | 94 | 1.3 | |
| Dewdrop Shores | Bubblit line | 80 | 3.8 | 6 | 92 | 1.2 | |
| Dewdrop Shores | Local friends | 61 | 4.5 | 12 | 81 | 1.2 | |
| **Dewdrop Shores** | **average** | **71** | **4.0** | | **82** | | ok |
| Starlight Peaks | Emberkit line | 85 | 3.1 | 6 | 81 | 1.3 | |
| Starlight Peaks | Sproutle line | 67 | 3.7 | 6 | 86 | 1.3 | |
| Starlight Peaks | Bubblit line | 72 | 3.2 | 5 | 83 | 1.4 | |
| Starlight Peaks | Local friends | 52 | 3.2 | 5 | 70 | 1.4 | |
| **Starlight Peaks** | **average** | **69** | **3.3** | | **80** | | ok |

Catch chance over 1000 throws (common = Petalit, rare = Shadowmoth)

| Species | Orb | HP left | Formula | Measured |
|---|---|---|---|---|
| Petalit | Cozy Orb | 100% | 50.0% | 50.1% |
| Petalit | Cozy Orb | 25% | 97.0% | 96.9% |
| Petalit | Plush Orb | 100% | 75.0% | 76.0% |
| Petalit | Plush Orb | 25% | 97.0% | 96.9% |
| Petalit | Starlit Orb | 100% | 97.0% | 96.9% |
| Petalit | Starlit Orb | 25% | 97.0% | 96.9% |
| Shadowmoth | Cozy Orb | 100% | 24.0% | 22.5% |
| Shadowmoth | Cozy Orb | 25% | 51.0% | 51.3% |
| Shadowmoth | Plush Orb | 100% | 36.0% | 33.7% |
| Shadowmoth | Plush Orb | 25% | 76.5% | 77.3% |
| Shadowmoth | Starlit Orb | 100% | 57.6% | 58.1% |
| Shadowmoth | Starlit Orb | 25% | 97.0% | 96.9% |
| Starling | Cozy Orb | 100% | 22.0% | 20.5% |
| Starling | Cozy Orb | 25% | 46.8% | 47.1% |
| Starling | Plush Orb | 100% | 33.0% | 30.9% |
| Starling | Plush Orb | 25% | 70.1% | 70.8% |
| Starling | Starlit Orb | 100% | 52.8% | 53.5% |
| Starling | Starlit Orb | 25% | 97.0% | 96.9% |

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

All zones in range.
