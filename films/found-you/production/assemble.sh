#!/usr/bin/env bash
# Assemble Found You: picture (render.js, subtitles + title burned in by the page) + score (audio.py)
# -> 1080p MP4 with 日本語 / English soft subtitle tracks, plus the MP3 the browser player uses.
set -euo pipefail
cd "$(dirname "$0")"
OUT=out; mkdir -p $OUT

python3 - <<'PY'
import json
c=json.load(open('cues.json'))['subs']
def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; ms=int(round((s%1)*1000)); return f"{h:02}:{m:02}:{int(s)+ms//1000:02},{ms%1000:03}"
for key,name in (('text','en'),('jp','ja')):
    open(f'out/found-you.{name}.srt','w').write("\n".join(f"{i}\n{ts(s['s'])} --> {ts(s['e'])}\n{s[key]}\n" for i,s in enumerate(c,1)))
PY

ffmpeg -y -loglevel error -i $OUT/video.mp4 -i $OUT/score.wav -i $OUT/found-you.ja.srt -i $OUT/found-you.en.srt \
  -vf unsharp=5:5:0.35 \
  -map 0:v -map 1:a -map 2:s -map 3:s -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=jpn -metadata:s:s:0 title="日本語" \
  -metadata:s:s:1 language=eng -metadata:s:s:1 title=English -disposition:s:0 0 -disposition:s:1 0 \
  -t 150 -movflags +faststart $OUT/found-you.mp4
cp $OUT/found-you.mp4 $OUT/found-you.en.srt $OUT/found-you.ja.srt ..
ffmpeg -y -loglevel error -i $OUT/score.wav -c:a libmp3lame -b:a 160k ../found-you-score.mp3
ls -lh ../found-you.mp4 ../found-you-score.mp3
