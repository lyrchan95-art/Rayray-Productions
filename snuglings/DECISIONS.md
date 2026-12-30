# Decisions

Where the roles disagreed, and who won. Game Designer decides fun and balance, Designer decides clarity and looks, QA decides correctness.

| # | Question | Sides | Decision |
|---|---|---|---|
| 1 | How strong should types be? | Game Designer wanted ×1.5. QA's simulation had one starter winning 16% of battles in the first zone. | ×1.2 and ×0.85, capped at ×1.3. Types tilt a battle, they do not decide it. |
| 2 | Should the 55-75% win rate apply to every lead or to the zone? | QA wanted every pairing inside it. Game Designer wanted some matchups to feel great. | Zone average must be 55-75%. No lead may fall below 40%. No ceiling: water in the kiln zone is allowed to feel wonderful. |
| 3 | Show catch chance as a percentage? | QA wanted the exact number. Designer said it reads like a spreadsheet. | Words: Shy, Maybe, Good chance, Nearly certain. The formula is in `BALANCE.md`. |
| 4 | Can the first throw fail? | Game Designer wanted a guaranteed first friend. QA noted it breaks the formula. | Guaranteed, once per save, with a test for it. |
| 5 | Should needs reach zero? | An empty bar is a clearer signal. It is also guilt. | They stop at 20, and time away counts for 8 hours at most. |
| 6 | What do the orbs look like? | The first drawing was too close to a capture ball players already know. | Redrawn as a pillow under a scalloped blanket with a bow. Two items keep their asset file names but show our own names: Plush Orb and Starlit Orb. |
| 7 | Tutorial? | QA wanted one screen of instructions. Designer wanted none. | One line on Home that always suggests the next thing. |
| 8 | Different faces need 72 more pictures. | Engineer warned about size. Playtester said every pet kept the same smile. | Drawn from the same source as the originals, 0.4 MB in all. A species repainted as PNG falls back to its everyday face until its other faces are repainted. |
| 9 | How do battles stop being one button? | Game Designer proposed Rhythm for both sides. QA said a hidden enemy bonus looks unfair. | Only your side has Rhythm. Wild companions are 15% stronger instead, and all damage is lower so fights last long enough to use it. |
| 10 | Should room keepsakes give bonuses? | Game Designer considered small XP bonuses. | No. If they helped, buying them would be a duty. They are there to be liked. |
| 11 | How good is training? | The playtester earned nearly a battle's XP in five seconds. | Cut by about a third. A perfect session is always under half a battle, checked for every level. |
| 12 | Milestones on the reward card or on their own? | Engineer liked one card. Playtester missed both events. | Their own full screen, one tap each, before the card. |
| 13 | Can a sparkling friend be tuckered out? | QA wanted the same rules for all. The playtester lost one without noticing. | It hangs on at 1 health once. After that the normal rules apply. |
| 14 | Should the first fights avoid bad matchups? | Game Designer worried it hides the type system. The playtester lost fight four and blamed the game. | Yes, for five trips. The type lesson comes after the player has two friends to swap between. |
| 15 | 100 battles per cell, as asked, or more? | QA found that 100 flags zones that are fine at 3,000. | 1,000 by default. 100 is still one argument away. |
| 16 | How much stronger should the second form be? | The playtester wanted a victory lap. A 6% raise pushed three zones over 75%. | About 3%, plus full health on evolving, which was most of the problem. |
| 17 | How should an adult version of cozy look? | Outlined stickers read as a children's app. Going muted and minimal would lose the warmth. | Keep the warmth, change the finish: rendered fur and light, soft shadows, small slow motion, calmer words. |
| 18 | Coral or plum for the main button? | Coral now means Feed and Fight. Two corals on one screen compete. | Plum, once per screen. Coral, mint, lavender and sky name actions. |
| 19 | Swap or Run as the fourth battle button? | The reference has Run. Swap is used far more, and leaving is free. | Swap in the tray, leave with the back button. |
| 20 | "Catch" or "Befriend"? | The reference says Catch. | Befriend. It is our own word and fits the tone. |
| 21 | 24 friends or 48? | The reference shows 48. | 24, the number in the brief and the number that exist. |
| 22 | One encounter that is both a meeting and a fight? | The genre does it, and it was built. The player asked why they were fighting someone they wanted to befriend. | Split. Explore is for meeting and has no fighting. Fight is a ring where rivals agreed to be there. Decisions 13 and 14 no longer apply. |
| 23 | What is training for? | It gave XP, which bouts gave faster, so it had no reason to exist. | Three drills, each raising one stat for good, with a limit that forces a style. |
| 24 | How do you befriend without fighting? | Engineer suggested a timing game. Designer wanted attention rewarded. | Read a line, pick the answer. It takes about 10 seconds, and your care at home gives a head start. |
| 25 | What makes a companion look cool? | Angry faces read as villains. Blank ones read as bored. | Heavy lids, a level mouth or half a smirk, one small highlight in the eye, darker feet and ears. Smiles are saved for when you earn one. |
| 26 | Real 3D on the profile? | A live model means a 3D engine and a fur shader on a phone. | 24 rendered angles. It keeps the real fur and works offline, for about 200 KB each. |
| 27 | Six tabs? | Home, Explore, Train, Fight, Party, Collection and Shop is seven. | Collection sits beside Party, since both are about who you know. |
| 28 | What happens to a second one of the same kind? | It joined and had nothing to do (reported by a player). | Two combine into one bigger form with at least 8% more power, usually about 18%. The 15 that never evolved each got a new form for it. |
| 29 | Is one of them used up? | Most games feed the spare to the favourite, which is grim for a pet. | They are the same companion, met at two different hours. Together it catches up with itself. The best of both is kept. |
| 30 | Automatic, or a button? | Automatic is quicker, but someone may love both. | A button, with the exact gain shown first and "Keep both" beside it. |
| 31 | Fix the drills, or remove them? | A player said training was not fun. They were reflex chores with nobody on the other side. | Remove for now. Points already earned still count. Moving the same three games into the ring would have moved the problem. |
| 32 | What was missing from a bout? | You picked a move, then watched. The rival's turn was something that happened to you. | The rival decides first and it shows. Reading it changes which move you pick and how you answer. |
| 33 | Reflexes or decisions? | A tight timer is exciting and shuts people out. | Decisions first. Timing is only a bonus on your strike. "Unhurried bouts" removes every countdown. |
| 34 | How do three answers stay easy to learn? | Icons over the rival would solve it for you. No help at all would be a memory test. | Each button always says what it beats. The skill is reading the rival, not remembering the rules. |
| 35 | Why do rivals talk mid-bout? | 25 people with names and one line each were scenery. | Each says something once, and what works on them follows from who they are. It is the only choice in a bout that is about a person. |
