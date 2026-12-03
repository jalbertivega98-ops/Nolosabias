# Genera docs/guion.md y docs/publicacion.md. Uso: cd ~/work/<n> && python3 ../lib/docs.py <n> <modulo_meta>
import sys, os, json, importlib
n, mod = sys.argv[1], sys.argv[2]; sys.path.insert(0, os.path.expanduser('~/work/meta')); sys.path.insert(0, 'audio')
m = importlib.import_module(mod).M[n]; import cues as C
tl = json.load(open('audio/tl.json')); K = C.K
dur = tl['end']
rows = '\n'.join(f"| {a/K:.1f}–{b/K:.1f} | {tx.replace(chr(10), ' ')} |".replace('.', ',', 2) for a, b, tx in C.CUES)
os.makedirs('docs', exist_ok=True)
open('docs/guion.md', 'w').write(f"""# {m['tema']} — Guion de narración

**Formato:** Reel/TikTok vertical 9:16 · 1080×1920 · 30 fps · {dur:.1f} s
**Voz:** ElevenLabs eleven_v4, voz «Álvaro», una toma, montaje acelerado ×1,2. Voz siempre por delante (ducking), máster a −14 LUFS.
**Fuentes:** {m['src']}
**Estructura:** gancho que desmonta una creencia en el primer segundo y curiosidad encadenada.

## Narración con tiempos

| Tiempo (s) | Narración |
|---|---|
{rows}
""")
open('docs/publicacion.md', 'w').write(f"""# Texto de publicación — Instagram Reels / TikTok

**Título/portada:** {m['title']}

**Texto:**
{m['text']}
¿NO LO SABÍAS?

**Hashtags:**
{m['tags']} #tiktokespaña #aprendeentiktok

**Comentario para fijar:** {m['pin']}

Fuentes: {m['src']}
""")
print('docs ok', n)
