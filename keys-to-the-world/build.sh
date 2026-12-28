#!/bin/sh
# Joins src/ into the single page that gets published.
cd "$(dirname "$0")" && python3 - <<'PY'
import glob,re
js='\n'.join(re.sub(r'if \(typeof module.*\n','',open(f,encoding='utf8').read()) for f in sorted(glob.glob('src/[1-9]*.js')))
open('../keys-to-the-world.html','w',encoding='utf8').write(open('src/0-page.html',encoding='utf8').read().replace('/*SCRIPT*/',js))
PY
