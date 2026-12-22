#!/usr/bin/env bash
# Assemble One String: picture (render.js) + score (audio.py) -> 1080x1920 MP4 with 繁中 / English soft subtitles + browser MP3.
set -euo pipefail
cd "$(dirname "$0")"
OUT=out; mkdir -p $OUT
node -e '
const fs=require("fs"),src=fs.readFileSync("../one-string.html","utf8");
const subs=eval(src.match(/const SUBS=(\[[\s\S]*?\]\]);/)[1]);
const ts=x=>{const ms=Math.round(x*1000);return `00:00:${String(Math.floor(ms/1000)).padStart(2,"0")},${String(ms%1000).padStart(3,"0")}`};
for(const [k,n] of [[2,"zh-Hant"],[3,"en"]])fs.writeFileSync(`out/one-string.${n}.srt`,subs.map((s,i)=>`${i+1}\n${ts(s[0])} --> ${ts(s[1])}\n${s[k]}\n`).join("\n"));'
ffmpeg -y -loglevel error -i $OUT/video.mp4 -i $OUT/score.wav -i $OUT/one-string.zh-Hant.srt -i $OUT/one-string.en.srt \
  -map 0:v -map 1:a -map 2:s -map 3:s -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -tune animation \
  -c:a aac -b:a 192k -c:s mov_text -metadata:s:s:0 language=chi -metadata:s:s:0 title="繁體中文（粵語）" \
  -metadata:s:s:1 language=eng -metadata:s:s:1 title=English -disposition:s:0 0 -disposition:s:1 0 \
  -t 20 -movflags +faststart $OUT/one-string.mp4
cp $OUT/one-string.mp4 $OUT/one-string.en.srt $OUT/one-string.zh-Hant.srt ..
ffmpeg -y -loglevel error -i $OUT/score.wav -c:a libmp3lame -b:a 160k ../one-string-score.mp3
ls -lh ../one-string.mp4 ../one-string-score.mp3
