# Grand Epoch

A walk-around 3D hotel game: four hotels in four eras, each with its own building, floor plan, staff, guests, daily problem and story.

- `src/2-plans.js` is all the content: floor plans, building lists, chapters, guests, staff, furniture, decisions.
- `src/3-sim.js` is the running hotel, with no drawing in it. `5-arch.js` draws the four buildings, `7-view.js` everything that moves, `9-ui.js` the panels and controls.
- `./build.sh` joins them into `../hotel-empire.html`, the single page that is published.
- `node test/play.js [0-3|all] [skill 0..1] [runs]` plays the hotels without a screen, checks that every spot can be reached, and prints the minutes each hotel took.

"Test: see all hotels finished" on the title screen and in the Group panel opens a throwaway copy with every hotel complete (`openTour` in `9-ui.js`). It never saves and goes back to the player's own game.

`node test/play.js idle` opens each hotel, hires the first three staff and stands still for ten minutes: the rating has to hold. Drawing lives in `4-engine.js`; the finishing pass there (corner shade, lamp glow) steps down by itself on slow devices (`LV` in `9-ui.js`).
