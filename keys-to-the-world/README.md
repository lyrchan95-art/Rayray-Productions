# Keys to the World

A Sims-style hotel game: ten hotels, each with its own building, floor plan, staff, guests, daily problem, crisis and story.

- `src/` holds the game in reading order. `1-hotels.js` is all content (floor plans are drawn as text), `2-sim.js` the simulation, `3-local.js` what is special about each hotel, `4-render.js` and `5-scene.js` the 3D, `6-ui.js` the screens.
- `./build.sh` joins them into `../keys-to-the-world.html`, the single page that is published.
- `test/all.sh [skill 0..1] [runs]` plays every hotel without a screen and prints whether it was finished and the minutes of play at normal speed.
