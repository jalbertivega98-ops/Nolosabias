#!/bin/bash
set -e
cd /home/user/mir/out
N=nolosabias_perros_mirada_v2
python3 /home/user/mir/bl/compose.py video_noaudio.mp4
# sin subtítulos (master)
ffmpeg -y -loglevel error -i video_noaudio.mp4 -i audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest ${N}_sin_subtitulos.mp4
# con subtítulos
python3 - <<'P'
import re
head=open('/home/user/mir/src/lib/ass_head.txt').read()
def ts(s):
    h,m,r=s.split(':'); sec,ms=r.split(',')
    t=int(h)*3600+int(m)*60+int(sec)+int(ms)/1000
    return '%d:%02d:%05.2f'%(t//3600,(t%3600)//60,t%60)
out=[]
for b in open('subs_burn.srt').read().strip().split('\n\n'):
    l=b.split('\n'); a,z=l[1].split(' --> ')
    out.append('Dialogue: 0,%s,%s,Sub,,0,0,0,,%s'%(ts(a.strip()),ts(z.strip()),'\\N'.join(l[2:])))
open('subs.ass','w').write(head.rstrip('\n')+'\n'+'\n'.join(out)+'\n')
P
ffmpeg -y -loglevel error -i video_noaudio.mp4 -i audio.wav -map 0:v -map 1:a -vf "ass=subs.ass:fontsdir=/home/user/uv/fonts" -c:v libx264 -preset medium -b:v 9M -maxrate 11M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 192k -shortest ${N}.mp4
# metricool size (<100MB) versions
ffmpeg -y -loglevel error -i ${N}_sin_subtitulos.mp4 -c:v libx264 -preset medium -b:v 9M -maxrate 11M -bufsize 18M -pix_fmt yuv420p -c:a copy ${N}_sin_subtitulos_up.mp4
# tiktok: portada 2 frames first
ffmpeg -y -loglevel error -loop 1 -t 0.0834 -r 24 -i portada.png -f lavfi -t 0.0834 -i anullsrc=r=48000:cl=stereo -c:v libx264 -pix_fmt yuv420p -r 24 -b:v 9M -c:a aac -b:a 192k -ar 48000 cov.mp4
ffmpeg -y -loglevel error -i cov.mp4 -i ${N}_sin_subtitulos_up.mp4 -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -preset medium -b:v 9M -maxrate 11M -bufsize 18M -pix_fmt yuv420p -r 24 -c:a aac -b:a 192k ${N}_tiktok.mp4
for f in ${N}_sin_subtitulos ${N}; do ffmpeg -y -loglevel error -i $f.mp4 -vf scale=720:1280 -c:v libx264 -crf 26 -preset medium -c:a aac -b:a 128k ${f}_ligero.mp4; done
ls -la
