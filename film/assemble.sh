#!/usr/bin/env bash
# Builds film/landed-demo.mp4: drawn story open, real app footage under narration lines 04-11, drawn ending.
set -euo pipefail
cd "$(dirname "$0")"
B=build; R=raw; V=vo; S=story/out/story.mp4
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
VF="scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0b0b0c,fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=20"
# line|source|start-second
SEG="04|live/a-home.webm|47
05|live/a-home.webm|54
06|live/b-send.webm|41
07|live/b-send.webm|27
08|id/page@85ce2d0b619e2a38361dcfed3cd5c3b1.webm|7|1.75
09|live/d-request.webm|12
10|live/c-token-alert.webm|21
11|live/e-provenance.webm|16"
# story open (0-25 s) with lines 01-03 placed on its beats
ffmpeg -nostdin -v error -y -t 25 -i $S -i $V/01.wav -i $V/02.wav -i $V/03.wav -filter_complex \
 "[1]adelay=800:all=1[a];[2]adelay=8300:all=1[b];[3]adelay=18600:all=1[c];[a][b][c]amix=3:normalize=0,apad=whole_dur=25[aout]" \
 -map 0:v -map "[aout]" -c:v libx264 -crf 18 -preset fast -c:a aac -ar 48000 -ac 2 -t 25 $B/00-open.mp4
: > $B/list.txt; echo "file '00-open.mp4'" >> $B/list.txt
while IFS='|' read n src ss slow; do
  d=$(python3 -c "print(round($(dur $V/$n.wav)+0.7,2))")
  ffmpeg -nostdin -v error -y -ss $ss -i "$R/$src" -i $V/$n.wav -filter_complex \
   "[0:v]setpts=${slow:-1}*PTS,$VF,fade=in:st=0:d=0.25,fade=out:st=$(python3 -c "print($d-0.25)"):d=0.25[v];[1]adelay=300:all=1,apad[a]" \
   -map "[v]" -map "[a]" -t $d -c:v libx264 -crf 18 -preset fast -c:a aac -ar 48000 -ac 2 $B/$n.mp4
  echo "file '$n.mp4'" >> $B/list.txt
done <<< "$SEG"
# story ending (25-37 s): the landing, then line 12 over the end card
ffmpeg -nostdin -v error -y -ss 25 -i $S -i $V/12.wav -filter_complex "[1]adelay=5500:all=1,apad=whole_dur=12[a]" \
 -map 0:v -map "[a]" -t 12 -c:v libx264 -crf 18 -preset fast -c:a aac -ar 48000 -ac 2 $B/99-end.mp4
echo "file '99-end.mp4'" >> $B/list.txt
ffmpeg -nostdin -v error -y -f concat -safe 0 -i $B/list.txt -c copy $B/joined.mp4
# captions from the narration lines, timed to where each wav sits in the cut
python3 - <<'PY'
import subprocess
d=lambda f: float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
lines=dict(l.rstrip("\n").split("|",1) for l in open("vo/lines.txt") if "|" in l)
t=lambda s:("%02d:%02d:%06.3f"%(s//3600,s%3600//60,s%60)).replace(".",",")
cues=[("01",0.8),("02",8.3),("03",18.6)]; off=25.0
for n in ["04","05","06","07","08","09","10","11"]:
    cues.append((n,off+0.3)); off+=round(d(f"vo/{n}.wav")+0.7,2)
# line 12 is spoken over the end card, which already shows those words
out=[]
for i,(n,s) in enumerate(cues,1):
    words=lines[n].split(); L=d(f"vo/{n}.wav"); chunks=[words[k:k+12] for k in range(0,len(words),12)]
    per=L/len(chunks)
    for j,c in enumerate(chunks):
        a=s+j*per; out.append(f"{len(out)+1}\n{t(a)} --> {t(a+per)}\n{' '.join(c)}\n")
open("build/captions.srt","w").write("\n".join(out))
PY
ffmpeg -nostdin -v error -y -i $B/joined.mp4 -vf "subtitles=$B/captions.srt:force_style='FontName=IBM Plex Sans,FontSize=20,PrimaryColour=&H00E6EFF3,OutlineColour=&H00000000,BorderStyle=3,BackColour=&H40000000,Outline=6,Shadow=0,MarginV=14'" \
 -c:v libx264 -crf 19 -preset medium -c:a aac -b:a 192k -movflags +faststart landed-demo.mp4
echo "landed-demo.mp4 $(dur landed-demo.mp4)s"
