#!/bin/sh
# Joins src/ into the single page ../hotel-empire.html
cd "$(dirname "$0")" && python3 - <<'PY'
import glob
page=open('src/0-page.html').read()
js='\n'.join(open(f).read() for f in ['src/1-base.js','src/4-engine.js','src/2-plans.js','src/3-sim.js','src/5-arch.js','src/6-people.js','src/7-view.js','src/8-sound.js','src/9-ui.js'])
open('../hotel-empire.html','w').write(page.replace('/*SCRIPT*/',js))
PY
