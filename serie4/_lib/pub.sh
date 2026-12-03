#!/bin/bash
# Sube sin_subtitulos + portada de N al repo público y verifica. Uso: pub.sh N
set -e; N=$1; D=/mnt/project-files/nolosabias-$N; M=/root/work/media
F=$D/nolosabias_${N}_sin_subtitulos.mp4; S=$(stat -c %s $F); [ $S -gt 99000000 ] && F=$D/nolosabias_${N}_sin_subtitulos_ligero.mp4
cp $F $M/nolosabias_$N.mp4; cp $D/portada.png $M/portada_$N.png
cd $M; git add nolosabias_$N.mp4 portada_$N.png; git commit -qm "Añade vídeo y portada: $N"
for i in 1 2 3 4; do git push -q origin claude/project-thread-ri4ilo && break; sleep $((i*4)); done
B=https://raw.githubusercontent.com/jalbertivega98-ops/enigmia-lab-media/refs/heads/claude/project-thread-ri4ilo
for u in $B/nolosabias_$N.mp4 $B/portada_$N.png; do echo "$(curl -sIL -o /dev/null -w '%{http_code} %{size_download}' $u) $u"; done
