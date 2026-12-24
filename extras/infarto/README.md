Vídeo «Nochebuena, la hora con más infartos» (24 dic 2026, 21:00). Formato anatomía 3D realista (ver ../anatomia3d/README.md para montar hv/ con assets BodyParts3D).
Copiar inf.js/inf.html/rend.cjs/pv.cjs/cov.cjs a hv/ (necesita hv/fonts con Montserrat.ttf e Inter.ttf de submarino/assets/fonts).
Render: 3 procesos `node rend.cjs A B out/c_A.mp4` (0-506, 506-1012, 1012-1518), ~2,5 s/fotograma cada uno, ~21 min.
Audio: voz atempo 1.2 → words.json (wt.py, faster-whisper small) → mix.py (pad + latidos sincronizados + whooshes) → sidechain + loudnorm -14.
Truco clave: plano de recorte (CLIP z<=0.07) en arterias/venas/huesos/pulmón durante los primeros planos del corazón; si no, la pared torácica lo tapa.
