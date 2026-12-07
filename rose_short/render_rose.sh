#!/bin/bash
# path-trace 240 frames (12 unique fps; 24 fps via minterpolate)
cd "$(dirname "$0")"; ./build.sh
SP=${FRAMES_DIR:-/tmp/claude-0/-home-user-Rayray-Productions/44ba156e-8817-5008-97d1-64ee8a915a26/scratchpad/rframes}
mkdir -p "$SP"; rm -f "${SP:?}"/r_*.png
export RES_X=416 RES_Y=234 FUZZ=0 THREADS=4 SAMPLES=3 SHUTTER=1.0 OUT=$SP/r_
START=$(date +%s)
python3 scene_rose.py 1 479 2 2>&1 | grep -E "rendered|Error|Trace" | awk 'NR%30==0{print}'
END=$(date +%s)
echo "RENDER_SECONDS $((END-START))"
