"""python render_creatures.py OUT_DIR [--draft] [id ...]  Renders four faces of each companion."""
import sys
import time
import traceback
from pathlib import Path
import kit
import creatures
from kit import *

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); draft = '--draft' in sys.argv; ids = [a for a in sys.argv[2:] if not a.startswith('-')]
for make in creatures.ALL:
    if ids and make.__name__ not in ids:
        continue
    t = time.time(); name = make.__name__
    try:
        reset(); b, f, yaw = make(); a = math.radians(yaw)
        made = face(b, kind='open', **f); studio(yaw=yaw, res=300 if draft else 576, samples=14 if draft else 48)
        shoot(out / f'{name}.png')
        if not draft:
            p = b.front(f['cx'], f['cy'] + 20 * f['s']); cx = 256 + S * (p[0] * math.cos(a) - p[1] * math.sin(a)); w = (f['gap'] + 44 * f['s']); box = (cx - w, f['cy'] - 62 * f['s'], cx + w, f['my'] + 40 * f['s']); turn = bpy.data.objects['turn']
            for kind in ('happy', 'asleep', 'hurt'):
                remove(made); made = face(b, kind=kind, **f)
                for o in made:
                    o.parent = turn
                shoot(out / f'{name}-{kind}.png', box); (out / f'{name}.box').write_text(' '.join(str(round(v, 1)) for v in box))
        print('DONE', name, round(time.time() - t, 1), flush=True)
    except Exception:
        traceback.print_exc(); print('FAIL', name, flush=True)
