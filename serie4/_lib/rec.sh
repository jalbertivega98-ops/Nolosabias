#!/bin/bash
# Registra un vídeo programado: rec.sh N "Descripción" "9 dic 20:00" IGID TKID
N=$1; DESC=$2; SLOT=$3; IG=$4; TK=$5; C=/mnt/project-files/nolosabias-calendario/orden_publicacion.md
NUM=$(( $(grep -c '^| [0-9]' $C) + 0 )); LAST=$(grep -o '^| [0-9]*' $C | tail -1 | tr -dc 0-9)
echo "| $((LAST+1)) | $DESC | $SLOT (IG $IG) | $SLOT (TikTok $TK) | ⏳ Programado |" >> $C
echo "- $(TZ=Europe/Madrid date +%Y-%m-%d\ %H:%M): $N scheduled $SLOT (IG $IG / TikTok $TK)." >> /tmp/claude/memory/team/silo/MEMORY.md
