# Prepara audio/cues.py desde ~/work/scripts/<n>.txt y audio/raw/vo.mp3 (alineación por silencios). Uso: cd ~/work/<n> && python3 ../lib/prep.py <n> [seed]
import sys, subprocess, re, os, json
sys.path.insert(0, os.path.dirname(__file__)); import mkcues
n = sys.argv[1]; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 70
fr = os.path.expanduser(f'~/work/scripts/{n}.txt')
out = subprocess.run(['python3', os.path.join(os.path.dirname(__file__), 'align.py'), 'audio/raw/vo.mp3', fr], capture_output=True, text=True).stdout
M = eval(re.search(r'MARKS (\{.*\})', out).group(1)); E = eval(re.search(r'ENDS (\[.*\])', out).group(1)); D = float(re.search(r'DUR ([\d.]+)', out).group(1))
S = [l.rstrip('\n').split('|', 1) for l in open(fr) if l.strip()]
cues = mkcues.make(S, M, E)
# la frase final de marca se queda en dos rótulos
bi = [i for i, c in enumerate(cues) if c[0] >= M['brand'] - .01]
if bi: a = M['brand']; b = E[-1]; m = (a + b) / 2; cues = cues[:bi[0]] + [(a, m - .05, '¿NO LO SABÍAS?'), (m, b, 'El mundo tiene más historias.')]
M['end'] = round(E[-1] + .6, 3)
keys = [k for k, _ in S]
CH = ['Dsus', 'D', 'Bb', 'F', 'C', 'Gm', 'Bb', 'F', 'D', 'Gm', 'C', 'F']
sections = [(k, CH[i % len(CH)]) for i, k in enumerate(keys[:-1])] + [('brand', 'END')]
music = dict(seed=seed, sections=sections, shimmer=(keys[1], 'end'), pulses=[], risers=keys[1:], hits=[(0.05, .8)] + [(k, .45) for k in keys[2:-1:2]] + [('brand', .5)])
sfx = [('impact_a', 'hook', 0, .85)] + [('whoosh_a' if i % 2 else 'whoosh_b', k, -.3, .4) for i, k in enumerate(keys[1:-1])] + [('impact_b', keys[len(keys)//2], 0, .4), ('whoosh_a', 'brand', -.3, .6)]
with open('audio/cues.py', 'w') as f:
    f.write(f"# {n} — voz ElevenLabs eleven_v4 «Álvaro» (1 toma, ×1,2); tiempos de la toma original (alineación por silencios)\nK = 1.2\n")
    f.write(f"MARKS = {M!r}\nCUES = {cues!r}\nMUSIC = {music!r}\nSFX = {sfx!r}\n")
print(n, 'dur', D, 'video', round(M['end'] / 1.2 + 1.6, 2)); print(M)
