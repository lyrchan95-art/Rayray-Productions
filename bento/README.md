# bento! Sticker Lunch Lab

Design a lunchbox with food stickers, then make it real. Build 1: a local-only, mobile-first PWA prototype.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # core logic
npm run build    # static site in dist/, works from any sub-folder
```

## How it's put together

| Folder | What lives there | Ports to iOS? |
|---|---|---|
| `src/core` | Snap geometry, nutrition, recipes, groceries, swaps, packs. Pure TypeScript, no DOM | As is |
| `src/data` | Mock JSON: 50 stickers, community boxes, layout geometry | As is |
| `src/design/tokens.ts` | Colours, spring settings, touch size. The web shell turns the colours into CSS variables | As is |
| `src/store` | Zustand store, persisted through the storage adapter | As is |
| `src/services` | Adapters for storage, camera, sharing, haptics. `index.ts` picks the implementation | Replace `web.ts` |
| `src/ui`, `src/screens` | React, Tailwind, Framer Motion | Capacitor: as is. React Native: rewrite views |
| `art` | Blender scripts that render every sticker, the box and the table | Build-time only |

Sticker positions are stored in box units measured from the rim centre, never pixels. That is why the builder,
thumbnails, share card and "real" photo always show the same box.

## Stand-ins to replace in Build 2

- **Smart swaps**: `src/core/swaps.ts` is rule-based. Keep the signature and call the API instead.
- **Grocery tagging**: the sample photo has pre-made tags. For their own photos, people circle and name each item.
- **Community, battle votes, partner kitchens**: sample data in `src/data`. Orders are demo only.
- **Plus**: a local switch (`prefs.plus`), no payment.
- Nutrition and prices are hand-entered estimates. Replace them with a real food database before launch.

## Re-rendering the art

Needs Python 3.13 with `bpy==5.2.6 pillow numpy scipy`. Run inside `art/`:

```bash
python render_foods.py out/food            # or: render_foods.py out/food salmon egg
python render_box.py out/scene box         # run twice: box, then table (create out/scene first)
python pack_assets.py out/food out/scene ../public ../src/data
python render_groceries.py ../public ../src/data out/scene
```

To add a sticker: write a function in `art/foods.py`, render and pack it, then add a row with the same id to `src/data/stickers.json`.
