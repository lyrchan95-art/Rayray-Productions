#!/usr/bin/env bash
# Assemble Garden Line: picture (render.js) + score (audio.py) + captions + title -> 1080p MP4.
set -euo pipefail
cd "$(dirname "$0")"
OUT=out; FONT=/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf
mkdir -p $OUT/captions

# Captions: one textfile per line (no escaping trouble with apostrophes), alpha fades in/out over 0.5 s.
python3 - <<'PY'
import json
c=json.load(open('cues.json'))['subs']
def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; return f"{h:02}:{m:02}:{int(s):02},{int(round((s%1)*1000)):03}"
srt=[]; filt=[]
for i,s in enumerate(c,1):
    open(f'out/captions/{i}.txt','w').write(s['text'])
    a,e=s['s'],s['e']
    srt.append(f"{i}\n{ts(a)} --> {ts(e)}\n{s['text']}\n")
    alpha=f"if(lt(t,{a+.5:.3f}),(t-{a:.3f})/0.5,if(gt(t,{e-.5:.3f}),({e:.3f}-t)/0.5,1))"
    filt.append(f"drawtext=fontfile=FONT:textfile=out/captions/{i}.txt:fontsize=52:fontcolor=0xF6EFE2:box=1:boxcolor=0x1A1512@0.38:boxborderw=18:"
                f"shadowcolor=black@0.65:shadowx=0:shadowy=3:borderw=1:bordercolor=black@0.25:"
                f"x=(w-text_w)/2:y=h*0.885:alpha='{alpha}':enable='between(t,{a:.3f},{e:.3f})'")
open('out/garden-line.srt','w').write("\n".join(srt))
title=("drawtext=fontfile=FONT:text='Garden Line':fontsize=120:fontcolor=0xF6EFE2:shadowcolor=black@0.55:shadowy=4:"
       "x=(w-text_w)/2:y=h*0.25:alpha='if(lt(t,1.2),(t-0.4)/0.8,if(gt(t,2.6),(3.4-t)/0.8,1))':enable='between(t,0.4,3.4)'")
open('out/filters.txt','w').write(",".join(["unsharp=5:5:0.35",title]+filt))
PY
sed -i "s#FONT#${FONT}#g" $OUT/filters.txt

ffmpeg -y -loglevel error -i $OUT/video.mp4 -i $OUT/score.wav -i $OUT/garden-line.srt \
  -filter_script:v $OUT/filters.txt \
  -map 0:v -map 1:a -map 2:s -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=eng \
  -t 150 -movflags +faststart $OUT/garden-line.mp4

# Score for the browser player (garden-line.html fetches it at 4x).
ffmpeg -y -loglevel error -i $OUT/score.wav -c:a libmp3lame -b:a 160k ../garden-line-score.mp3
ls -lh $OUT/garden-line.mp4 ../garden-line-score.mp3
