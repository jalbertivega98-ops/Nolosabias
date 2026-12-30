# Submarino v2 — fuentes (Blender 5.2 + Python)
- `pip install bpy==5.2.3`; `apt-get install libegl1 libgl1-mesa-dri libegl-mesa0 libgbm1`; ejecutar con `EGL_PLATFORM=surfaceless`.
- Modelos (descargar a dl/): readyplayer.me.glb y Soldier.glb de raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/.
- Render: `bl/render_all.sh [planos]` (648x1152, EEVEE 6 muestras, reanudable) → frames/. Montaje: `python3 bl/compose.py out/video_noaudio.mp4`. Portada: `bl/portada.py`.
- Audio: voz original (audio/raw del vídeo 1), `audio/music.py` + `audio/mix.py`, loudnorm a -14 LUFS en 2 pasadas; subtítulos `audio/subs.py`.
