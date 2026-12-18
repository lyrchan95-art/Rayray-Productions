#!/bin/bash
# Part 2 (20-40 s): build scene + path-trace 240 frames (12 unique fps).  Part 1 frames come from render_all.sh.
cd "$(dirname "$0")"
SP=${FRAMES_DIR:-/tmp/claude-0/-home-user-Rayray-Productions/44ba156e-8817-5008-97d1-64ee8a915a26/scratchpad/p2}
mkdir -p $SP; rm -f $SP/g_*.png
export RES_X=416 RES_Y=234 FUZZ=0 THREADS=4 SAMPLES=3 SHUTTER=1.0 OUT=$SP/g_
START=$(date +%s)
python3 scene.py 483 961 2 2>&1 | grep -E "rendered|Error|Trace" | awk 'NR%30==0{print}'
END=$(date +%s)
echo "RENDER_SECONDS $((END-START))"
