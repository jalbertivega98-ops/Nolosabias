# Cola de render de varios proyectos: mantiene N procesos Blender (desligados con setsid) repartiendo los huecos de fotogramas.
# Uso: python3 rq.py N proj1 proj2 ...   (proj = /home/user/<dir> con bl/shots.py y bl/run_shot.py)
import os, sys, time, subprocess, re, json
N = int(sys.argv[1]); PROJ = sys.argv[2:]
LOG = '/home/user/rq.log'
def log(*a):
    with open(LOG, 'a') as f: f.write(time.strftime('%H:%M:%S ') + ' '.join(map(str, a)) + '\n')

def shots_of(p):
    src = open(f'{p}/bl/shots.py').read(); i = src.index('SHOTS = ['); j = src.index(')]', i)+2
    ns = {}; exec(src[i:j], ns)
    return [(a, round(c*24)-round(b*24)) for a, b, c in ns['SHOTS']]

def state(p):
    """devuelve lista de (shot, n, missing_list, zero_list)"""
    out = []
    for s, n in shots_of(p):
        d = f'{p}/frames/{s}'; miss = []; zero = []
        for k in range(1, n+1):
            f = f'{d}/{k:04d}.png'
            if not os.path.exists(f): miss.append(k)
            elif os.path.getsize(f) < 1000: zero.append(k)
        out.append((s, n, miss, zero))
    return out

workers = []   # (Popen-pid, proj, shot, start, t0)
def alive():
    global workers
    workers = [w for w in workers if os.path.exists(f'/proc/{w[0]}') and open(f'/proc/{w[0]}/stat').read().split()[2] != 'Z']
    # recoge zombis
    try:
        while True:
            r = os.waitpid(-1, os.WNOHANG)
            if r == (0, 0): break
    except ChildProcessError: pass
    return workers

def running_elsewhere():
    """procesos run_shot.py no lanzados por esta cola (p.ej. el render del cielo)"""
    r = subprocess.run(['pgrep', '-f', 'python3 run_shot.py'], capture_output=True, text=True).stdout.split()
    mine = {str(w[0]) for w in workers}
    return [x for x in r if x not in mine]

def gaps(miss):
    g = [];
    for k in miss:
        if g and k == g[-1][1]+1: g[-1][1] = k
        else: g.append([k, k])
    return g

finished = set(); fails = {}
log('start', N, PROJ)
while True:
    alive()
    # limpiar marcadores vacíos huérfanos (>20 min sin tocar)
    now = time.time()
    active = [p for p in PROJ if p not in finished]
    if not active and not workers: log('ALL DONE'); break
    slots = N - len(workers) - len(running_elsewhere())
    for p in active:
        st = state(p)
        for s, n, miss, zero in st:
            for k in zero:
                f = f'{p}/frames/{s}/{k:04d}.png'
                if now - os.path.getmtime(f) > 1200: os.remove(f); log('stale', f)
        todo = sum(len(m) for _, _, m, _ in st); pend = sum(len(z) for _, _, _, z in st)
        if todo == 0 and pend == 0 and not any(w[1] == p for w in workers):
            finished.add(p); log('FINISHED', p)
            subprocess.Popen(f'cd {p}/out && python3 ../bl/portada.py && bash ../bl/finish.sh > {p}/logs/finish.log 2>&1', shell=True, start_new_session=True)
            continue
        while slots > 0:
            st = state(p)
            best = None
            for s, n, miss, zero in st:
                if fails.get((p, s), 0) >= 3: continue
                for a, b in gaps(miss):
                    L = b-a+1
                    # si hay un worker de este plano justo antes del hueco, partir por la mitad; si no, empezar al principio
                    near = any(w[1] == p and w[2] == s and w[3] <= a for w in workers)
                    start = (a+b)//2 if near and L > 6 else a
                    if near and L <= 6: continue
                    if best is None or L > best[0]: best = (L, s, start)
            if not best: break
            L, s, start = best
            env = dict(os.environ, NORT='1', RW='648', RH='1152', SMP='8', OUT=f'{p}/frames', LP_NUM_THREADS='1', EGL_PLATFORM='surfaceless')
            lf = open(f'{p}/logs/rq_{s}_{start}.log', 'w')
            pr = subprocess.Popen(['python3', 'run_shot.py', s, str(start)], cwd=f'{p}/bl', env=env, stdout=lf, stderr=subprocess.STDOUT, start_new_session=True)
            workers.append((pr.pid, p, s, start, time.time())); slots -= 1
            log('launch', p.split('/')[-1], s, start, 'gap', L)
            time.sleep(20)   # que cree su primer marcador antes de decidir el siguiente
        if slots <= 0: break
    # detectar fallos (traceback rápido)
    for w in list(workers):
        pass
    for p in active:
        for f in os.listdir(f'{p}/logs'):
            if f.startswith('rq_') and f.endswith('.log'):
                fp = f'{p}/logs/{f}'
                try:
                    if 'Traceback' in open(fp, errors='ignore').read():
                        s = f.split('_')[1]; key = (p, s)
                        if fp not in fails: fails[fp] = 1; fails[key] = fails.get(key, 0)+1; log('FAIL', fp)
                except Exception: pass
    time.sleep(45)
