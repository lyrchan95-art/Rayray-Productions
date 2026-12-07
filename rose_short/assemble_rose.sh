#!/bin/bash
# usage: assemble_rose.sh FRAMES_DIR AUDIO.wav OUT.mp4   (run from rose_short/)
cd "$(dirname "$0")"
FR=$1; AUD=$2; OUT=$3
ffmpeg -y -loglevel error -framerate 12 -pattern_type glob -i "$FR/r_*.png" -i "$AUD" \
 -filter_complex "[0:v]minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,tpad=stop_mode=clone:stop_duration=0.5,trim=duration=20,setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6:5:5:0.0,vignette=PI/6,$(tr '\n' ' ' < captions/chain.txt)[v]" \
 -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -c:a aac -b:a 256k -t 20 -movflags +faststart "$OUT"
