# Rendered art

Every creature, scene and object is modelled in Python and rendered with Blender's Cycles. No models, textures or pictures are downloaded.

```bash
python3.13 -m venv .venv && .venv/bin/pip install bpy scikit-image scipy pillow
```

| Command (from this folder) | Makes |
|---|---|
| `python render_creatures.py raw emberkit` then `python finish.py raw ../src/assets/companions` | A companion and its four faces |
| `python render_creatures.py spin --spin 24 emberkit` then `python finish.py spin ../src/assets/spins --spin` | The 24 angles for its profile page |
| `python zones.py out sunpetal-meadow` | A battle scene |
| `python worldmap.py out` | The world map |
| `python room.py out day evening night` | The cottage |
| `python props.py out items` | Items. Also `home`, `zones` and `ui`, or single names |

Add `--draft` for a small, quick, grainy version. Leave the names off to make everything in the set.

| File | What is in it |
|---|---|
| `kit.py` | Clay-like bodies, fur, faces, studio light. 512 by 512 drawing sheet |
| `creatures.py` | The first 24 companions |
| `grand.py` | The 15 grown forms: each starts from the smaller one and adds to it |
| `scenery.py` | Land, trees, buildings, sky |

`room.py` and `worldmap.py` print where things landed, in percent of the picture. The spots in `src/data/decor.ts` and `src/data/ui.ts` come from those numbers.
