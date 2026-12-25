"""python render_creatures.py OUT_DIR [--draft] [--spin N] [id ...]
Four faces of each companion, or with --spin a full turn in N steps."""
import sys
import time
import traceback
from pathlib import Path
import creatures
import grand
from kit import *

args = sys.argv[1:]; out = Path(args.pop(0)); out.mkdir(parents=True, exist_ok=True); draft = '--draft' in args; steps = 0
if '--spin' in args:
    i = args.index('--spin'); steps = int(args[i + 1]); del args[i:i + 2]
ids = [a for a in args if not a.startswith('-')]


def sheet_box(objs, margin):
    """where some objects land on the picture, as a sheet rectangle"""
    bpy.context.view_layer.update(); p = np.array([o.matrix_world @ Vector(c) for o in objs for c in o.bound_box])
    x, y = p[:, 0] * S + 256, 462 - p[:, 2] * S; return x.min() - margin, y.min() - margin, x.max() + margin, y.max() + margin


for make in creatures.ALL + grand.ALL:
    name = make.__name__
    if ids and name not in ids:
        continue
    t = time.time()
    try:
        reset(); b, f, yaw, shape = creatures.build(make); body = list(bpy.context.scene.collection.objects)

        def pose(kind):
            made = face(b, kind=kind, **f)
            if shape:
                lengthen(made, *shape)
            return made
        made = pose('open')
        if shape:
            lengthen(body, *shape)
        if steps:
            studio(yaw=0.001, res=384, samples=18); bpy.context.scene.render.use_persistent_data = True; turn = bpy.data.objects['turn']
            for i in range(steps):
                frame = out / f'{name}_{i:02d}.png'
                if not frame.exists():  # so a stopped run can carry on
                    turn.rotation_euler[2] = math.radians(yaw + i * 360 / steps); shoot(frame)
        else:
            studio(yaw=yaw, res=360 if draft else 576, samples=16 if draft else 48); turn = bpy.data.objects['turn']; shoot(out / f'{name}.png')
            box = sheet_box([o for o in made if o.type == 'MESH' or o.type == 'CURVE'], 26)
            for kind in ('happy',) if draft else ('happy', 'asleep', 'hurt'):
                remove(made); made = pose(kind)
                for o in made:
                    o.parent = turn
                shoot(out / f'{name}-{kind}.png', box); (out / f'{name}.box').write_text(' '.join(str(round(v, 1)) for v in box))
        print('DONE', name, round(time.time() - t, 1), flush=True)
    except Exception:
        traceback.print_exc(); print('FAIL', name, flush=True)
