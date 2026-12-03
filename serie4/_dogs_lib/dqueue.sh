#!/bin/bash
# Cola perros 3D: tramos de 150 fotogramas, 3 en paralelo, reanudable; luego portada, montaje y entrega.
Q=${Q:-sh=6}
for N in "$@"; do
  cd /root/work/dogs/$N || continue; echo "== $N $(date -u +%H:%M)"
  E=$(python3 -c "import json;print(json.load(open('audio/tl.json'))['end'])"); NF=$(python3 -c "print(round($E*30))")
  seq 0 150 $((NF-1)) | xargs -P 3 -I{} bash -c 'a={}; [ -f out/c_$a.done ] && exit 0; b=$((a+150)); [ $b -gt '$NF' ] && b='$NF'; node ../lib/render_all.mjs out/c_$a.mp4 "'$Q'" $(python3 -c "print($a/30)") $(python3 -c "print($b/30)") > out/clog_$a.txt 2>&1 && grep -q "^done" out/clog_$a.txt && touch out/c_$a.done'
  ls out/c_*.mp4 | sort -t_ -k2 -n | sed "s#out/#file '#; s#\$#'#" > out/list.txt; ffmpeg -y -v error -f concat -safe 0 -i out/list.txt -c copy out/video_noaudio.mp4
  HAVE=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 out/video_noaudio.mp4); echo "$N frames $HAVE / $NF"
  if [ "$HAVE" != "$NF" ]; then echo "$N FRAME MISMATCH $HAVE/$NF" >> /root/work/queue_done.txt; continue; fi
  node ../lib/cover.mjs out/portada.png "$Q" >/dev/null 2>&1
  nice -n 5 ../lib/build.sh nolosabias_$N | tail -2
  TP=$(ffmpeg -hide_banner -i out/nolosabias_${N}_sin_subtitulos.mp4 -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input (Integrated|True Peak)" | awk '{print $3}' | tr '\n' ' ')
  ../lib/deliver.sh $N > /dev/null
  echo "$N OK $TP $(date -u +%H:%M)" >> /root/work/queue_done.txt
done
