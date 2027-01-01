# ARCHITECT: The Paper Century

A browser game. Paris, 1911: the city has demolished the street where draughtswoman Odile Marchand grew up. She redraws it from memory, walks into the drawing, bends its physics to reach the Archive, takes a childhood train ticket, and has to be on the bridge for the twelfth bell. Past the crease in the boulevard it is still 1900, rendered as a hand-tinted engraving, so folding the street joins two years.

## Run

    npm install
    npm run dev        # play while editing (Leva panel included)
    npm run build && npm run preview
    npm test           # rules and building generator
    npm run preview &  # the browser checks below need this on port 4173
    node e2e/play.mjs  # plays all three routes and the failure cases
    node e2e/hands.mjs desktop | touch | load

Detail is `medium` on desktop and `low` on touch. Change it on the title screen or with `?q=low|medium|high`.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move, run | WASD or arrows, Shift | Joystick, pushed to its edge to run |
| Look, zoom | Drag, wheel | Drag, pinch |
| Jump, interact | Space, E | Jump button, tap the prompt |
| Fold, Gravity, Mirror | F, G, M | Buttons |
| Architect Vision | Hold Tab | Hold the street or the button |

On the drafting table, drag a mark to move it, drag the paper to turn it, and press R to rotate.

## Three ways in

| Route | How | Suspicion |
|---|---|---|
| Mirror | Stand between the glasses, M, walk through the one that opens | Low |
| Stair | Climb until you have passed the same landing twice, then hold Vision | Medium |
| Fold | F, walk to the crease and keep walking, up 1900 to its door | High |

The ticket sits on a wall. Look at that wall and press G. On the bridge, jump the parapet between the eleventh and twelfth bell.

## How it is put together

- `src/game/rules.ts`: costs, moods, bells and scoring. No three.js, unit-tested.
- `src/game/layout.ts`: the plan, its snapping rules and measurements.
- `src/game/director.ts`: one deterministic `tick(dt)` runs the whole game, which is what lets the tests play it.
- `src/game/player.ts`: a capsule with its own idea of up, used for walls and the folded street.
- `src/world/building.ts`: the Haussmann generator. `props.ts`, `pieces.ts` and `mirrors.ts` hold the rest of the kit.
- `src/world/materials.ts`: one shader patch does the blueprint, dive, Vision, cracks, bending and the 1900 engraving.

Every model, texture and sound is generated in code. Nothing is downloaded except the fonts bundled from npm.

Bodies the plan moves are `fixed` and re-placed, not kinematic: Rapier's character controller stuck fast on the slope of a kinematic bridge.

## Known limits

- Frame rate has not been measured on a real GPU or phone. Draw load per frame: see `node e2e/hands.mjs load`.
- Surfaces are procedural rather than scanned, so close-ups look painted, not photographic.
- The Archive, stairwell and covered passage are separate rooms reached by a cut at the door.
