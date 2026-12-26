set -e
cd /home/user/ca; N=nolosabias_calambres
printf "file '/home/user/hv/outc/c_%s.mp4'\n" 0 460 920 > v/list.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i v/list.txt -c copy v/noaudio.mp4
cp /home/user/hv/fonts/Montserrat.ttf v/
ffmpeg -loglevel error -y -i v/noaudio.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart del/${N}_sin_subtitulos.mp4
ffmpeg -loglevel error -y -i v/noaudio.mp4 -i audio/mix.wav -map 0:v -map 1:a -vf "ass=subs.ass:fontsdir=v" -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 28M -pix_fmt yuv420p -c:a aac -b:a 256k -shortest -movflags +faststart del/${N}.mp4
for n in $N ${N}_sin_subtitulos; do ffmpeg -loglevel error -y -i del/$n.mp4 -c:v libx264 -preset medium -b:v 1800k -maxrate 2500k -bufsize 5000k -c:a aac -b:a 128k -movflags +faststart del/${n}_ligero.mp4; done
python3 /home/user/ap/portada.py /home/user/hv/pvc/cov.jpg del/portada.png "LOS CALAMBRES|130|c" "NO SON FALTA|96|w" "DE POTASIO|110|w" "el plátano no los arregla|58|b"
ffmpeg -loglevel error -y -loop 1 -framerate 30 -t 0.0667 -i del/portada.png -f lavfi -t 0.0667 -i anullsrc=r=48000:cl=stereo -i del/${N}_sin_subtitulos.mp4 -filter_complex "[0:v]scale=1080:1920,format=yuv420p,fps=30,setsar=1[a];[2:v]scale=1080:1920,format=yuv420p,fps=30,setsar=1[b];[a][1:a][b][2:a]concat=n=2:v=1:a=1[v][au]" -map "[v]" -map "[au]" -c:v libx264 -preset fast -crf 19 -maxrate 12M -bufsize 24M -c:a aac -b:a 256k -movflags +faststart v/${N}_tiktok.mp4
ls -la del v
