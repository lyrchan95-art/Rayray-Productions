# Momo's Town 桃桃小鎮

A storm scattered the town's stickers. Peel them back into place, room by room, and each house on the island gets its colour and its neighbour back. 3 houses, 10 rooms, 197 stickers, one festival.

Open `index.html`. It is the whole game in one file: no libraries, no downloaded art or audio. Serve the folder over https to get the installable, offline version.

## Commands

```bash
node build.mjs
```

```bash
node tools/test.mjs
```

`sh tools/pack.sh out.zip` makes the zip for players. `build.mjs` writes `index.html` and `sw.js`; never edit those two by hand. `tools/test.mjs` needs Playwright and plays every room with real drags. `node tools/icons.mjs` redraws the app icons.

## Why it is built this way

| Decision | Reason |
| --- | --- |
| The room starts as a grey picture of itself | The player always sees the goal, and every drop visibly gives colour back. The map repeats the idea: grey house, coloured house. |
| Stickers rasterise once at the exact screen size | A drag only moves a finished bitmap, so script time per frame stays tiny however detailed the art is. |
| Levels are positions, never code | A new room is one JSON file. |
| The map is generated from plots | Coast, roads, pavement and props follow the plot list, so house 4 needs a line of data and no map drawing. |
| A wrong drop flies home | It costs a small bonus, never a sticker. |
| Unlocks are worked out from the save, never stored | An unlock cannot disagree with what the player has finished, and a story card or finale cut off by a closed tab plays on the next visit. |
| House 4 is a clock tower running backwards | It lets later chapters visit the same town in other eras, reusing the map and the characters. |

## Add a room

1. Copy a file in `data/levels/`, then change `id`, `title`, `zh` and the `background` colours. To use a painted background, set `"background": {"src": "rooms/attic.png"}` (1000 x 1080).
2. List the stickers. `x` and `y` run 0 to 1 across the room picture and mark where the sticker touches the floor or wall; higher `z` is drawn in front.

   ```json
   {"id": "fridge", "x": 0.4816, "y": 0.5675, "z": 44}
   ```

3. Add the room id to a house's `rooms` in `data/town.json` and rebuild.

`tolerance` is how close a drop must land, as a share of the room's width.

## Add a house

Add a plot (`houseId`, `gridX`, `gridY`) and a house entry to `data/town.json`. Roads reroute to its door. `art` picks a drawing from `HOUSE` in `src/30-map-art.js`; an existing one works as a placeholder. `unlock` takes `after` (a house id) and an optional `price`.

## Swap in PNG art

Add a line to `PNG` in `src/08-catalog.js`:

```js
const PNG={sofa:'stickers/sofa.png'};
```

The PNG is 900 x 900 with a transparent background, and its centre pixel is the sticker's floor or wall point. Levels do not change. PNGs need http or https, because browsers block pixel reads from `file://`.

## Files

| Path | Holds |
| --- | --- |
| `data/` | the ten levels, the town |
| `src/01` to `08` | drawing kit, sticker art per house, room backgrounds, catalogue |
| `src/10` to `19` | rasteriser, sound, particles, music, icons |
| `src/20-save.js` | coins, unlocks, save format and migration |
| `src/21-room.js` | the level engine |
| `src/30`, `31` | houses, props, town generator, camera |
| `src/40`, `50` | story, screens, game flow |

When the save format changes, raise `V` in `src/20-save.js` and add a step to `MIG`.
