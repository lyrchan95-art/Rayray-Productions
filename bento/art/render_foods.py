"""usage: python render_foods.py OUTDIR [name ...]   -> one transparent PNG per food at 110 px per unit"""
import sys, time, os
from kit import *
import foods
out = sys.argv[1]; names = sys.argv[2:] or foods.ALL
os.makedirs(out, exist_ok=True)
for n in names:
    t = time.time(); reset()
    try: getattr(foods, n)()
    except Exception as e:
        import traceback; traceback.print_exc(); print('FAIL', n); continue
    stage((528, 528), 4.8, (0, 0, .35), int(os.environ.get('SPP', 40)))
    bpy.context.scene.render.filepath = os.path.abspath(f'{out}/{n}.png')
    bpy.ops.render.render(write_still=True); print('OK', n, round(time.time() - t, 1), flush=True)
