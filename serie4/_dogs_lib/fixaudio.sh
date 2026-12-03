#!/bin/bash
# Re-master audio with limiter and remux without re-encoding video. Usage from video folder: ../lib/fixaudio.sh N
N=nolosabias_$1; END=$(python3 -c "import json;print(json.load(open('audio/tl.json'))['end'])")
../lib/master.sh audio/build/premix.wav audio/build/mix.wav $END >/dev/null
for n in $N ${N}_sin_subtitulos; do for s in "" _ligero; do br=256k; [ -n "$s" ] && br=160k
 ffmpeg -y -v error -i out/$n$s.mp4 -i audio/build/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a $br -shortest -movflags +faststart /tmp/r_$1.mp4 && mv /tmp/r_$1.mp4 out/$n$s.mp4; done; done
ffmpeg -hide_banner -i out/${N}_sin_subtitulos.mp4 -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input (Integrated|True Peak)"
