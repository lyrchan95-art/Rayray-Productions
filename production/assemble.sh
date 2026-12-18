#!/usr/bin/env bash
# Assemble Garden Line: picture (render.js) + score (audio.py) (subtitles + title burned in by the page) -> 1080p MP4 with EN / 繁中 soft tracks.
set -euo pipefail
cd "$(dirname "$0")"
OUT=out; FONT=/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf
mkdir -p $OUT

# Subtitles are burned in by garden-line.html itself (bilingual, 繁中 over English).
# Here we only add two soft subtitle tracks for players that want them.
python3 - <<'PY'
import json
c=json.load(open('cues.json'))['subs']
def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; ms=int(round((s%1)*1000)); return f"{h:02}:{m:02}:{int(s)+ms//1000:02},{ms%1000:03}"
for key,name in (('text','en'),('zh','zh-Hant')):
    open(f'out/garden-line.{name}.srt','w').write("\n".join(f"{i}\n{ts(s['s'])} --> {ts(s['e'])}\n{s[key]}\n" for i,s in enumerate(c,1)))
PY

ffmpeg -y -loglevel error -i $OUT/video.mp4 -i $OUT/score.wav -i $OUT/garden-line.zh-Hant.srt -i $OUT/garden-line.en.srt \
  -vf unsharp=5:5:0.35 \
  -map 0:v -map 1:a -map 2:s -map 3:s -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=chi -metadata:s:s:0 title="繁體中文" \
  -metadata:s:s:1 language=eng -metadata:s:s:1 title=English -disposition:s:0 0 -disposition:s:1 0 \
  -t 150 -movflags +faststart $OUT/garden-line.mp4
cp $OUT/garden-line.en.srt $OUT/garden-line.zh-Hant.srt ..

# Score for the browser player (garden-line.html fetches it at 4x).
ffmpeg -y -loglevel error -i $OUT/score.wav -c:a libmp3lame -b:a 160k ../garden-line-score.mp3
ls -lh $OUT/garden-line.mp4 ../garden-line-score.mp3
