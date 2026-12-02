#!/bin/bash
# Assemble final film: interpolate 12->24 fps per part, concat, upscale to 1080p, captions, mux audio.
# usage: assemble.sh PART1_FRAMES_DIR PART2_FRAMES_DIR AUDIO.wav OUT.mp4 CAPTION_CHAIN.txt
# Frame globs: part1 f_*.png, part2 g_*.png (12 fps, 240 frames each).  Captions: one drawtext per line in chain file,
# separated by commas/newlines (textfile=... avoids escaping).  DejaVuSerif-Italic is NOT installed; use DejaVuSerif/Inter.
P1=$1; P2=$2; AUD=$3; OUT=$4; CH=$5
INT="minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,tpad=stop_mode=clone:stop_duration=0.5,trim=duration=20,setpts=PTS-STARTPTS"
ffmpeg -y -loglevel error -framerate 12 -pattern_type glob -i "$P1/f_*.png" -framerate 12 -pattern_type glob -i "$P2/g_*.png" -i "$AUD" \
 -filter_complex "[0:v]$INT[a];[1:v]$INT[b];[a][b]concat=n=2:v=1:a=0,scale=1920:1080:flags=lanczos,unsharp=5:5:0.6:5:5:0.0,vignette=PI/6,$(tr '\n' ' ' < $CH)[v]" \
 -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p -c:a aac -b:a 256k -t 40 -movflags +faststart "$OUT"
