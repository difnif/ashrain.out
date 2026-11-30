import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
raw = '/tmp/mj3/raw'; O = '/tmp/mj3/out2'
picks = json.load(open('/tmp/mj3/picks_fresh_D1.json')); res = {r['job']: r for r in json.load(open('/tmp/mj3/index3.json'))}
def bgmodel(a, seeds):
    q = (seeds // 12).astype(np.int32); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
    u, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    cols = np.array([seeds[inv == i].mean(0) for i in np.argsort(-cnt)[:12] if cnt[i] > len(seeds) * 0.01])
    d = np.min(np.stack([np.sqrt(((a - c) ** 2).sum(-1)) for c in cols]), axis=0)
    return d
def shadows(al, a):
    m = al > 0.1; ys = np.where(m.any(1))[0]
    if not len(ys): return al
    R, G, B = a[..., 0], a[..., 1], a[..., 2]; mx = a.max(-1); mn = a.min(-1); sat = (mx - mn) / np.maximum(mx, 1)
    cand = m & (B - R > -8) & (sat < 0.45) & (a.mean(-1) > 60)
    lab, n = ndimage.label(cand)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None: continue
        h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
        if w >= 1.6 * h and (lab[sl] == i).sum() > 40: al[lab == i] = 0
    return al
def matte(a, lo=16, hi=42, seeds=None):
    H, W = a.shape[:2]
    if seeds is None: seeds = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    d = bgmodel(a, seeds)
    al = np.clip((d - lo) / (hi - lo), 0, 1)
    return al
def keep_big(al, frac=0.002):
    m = al > 0.3; lab, n = ndimage.label(m)
    if n == 0: return al
    sz = ndimage.sum(np.ones_like(al), lab, range(1, n + 1)); keep = np.zeros(n + 1, bool); keep[1:] = sz >= m.size * frac
    near = ndimage.binary_dilation(keep[lab], iterations=3)
    return al * near
def save(al, a, path, crop=True):
    o = np.dstack([a, al * 255]).astype(np.uint8); im = Image.fromarray(o, 'RGBA')
    if crop:
        bb = im.getchannel('A').point(lambda t: 255 if t > 10 else 0).getbbox()
        if bb: im = im.crop(bb)
    im.save(path, 'WEBP', quality=86, alpha_quality=90, method=6); return im.size
idx = {}
def rec(folder, out, code, c, f, size):
    r = res[f.rsplit('_', 1)[0][-36:]]
    idx.setdefault(folder, {})[out] = {'line': code, 'combo': c, 'job': r['job'], 'num': int(f.rsplit('_', 1)[1][:-4]), 'prompt': r['desc'].split(' Job ID:')[0], 'size': list(size)}
for k, f in sorted(picks.items()):
    code, cb = k.split(); c = [int(x) for x in cb.split('-')]
    if not code.startswith(('D1', 'D2', 'D3')): continue
    a = np.asarray(Image.open(os.path.join(raw, f)).convert('RGB')).astype(np.float32); H, W = a.shape[:2]
    if code.startswith('D1'):
        os.makedirs(f'{O}/running', exist_ok=True)
        depth = {'D1a': 'far', 'D1b': 'mid', 'D1c': 'near'}[code]
        # 바탕: 위 · 아래 가장자리(띠는 좌우 끝까지 닿으므로 좌우는 씨앗에서 뺀다) + 위 15% 줄
        seeds = a[: max(2, H // 7)].reshape(-1, 3)
        bot = a[-3:].reshape(-1, 3)
        if bot.mean() > 200: seeds = np.concatenate([seeds, bot])
        lo, hi = (26, 62) if c[1] == 0 else (18, 50)
        al = keep_big(matte(a, lo, hi, seeds), 0.004)
        lab, n = ndimage.label(al > 0.3)
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            if sl is None: continue
            px = a[lab == i]; mx = px.max(1); mn = px.min(1)
            if px.mean() > 205 and ((mx - mn) / np.maximum(mx, 1)).mean() < 0.12: al[lab == i] = 0
        name = f'run{c[0] + 1}-{depth}-{["flat", "paint"][c[1]]}.webp'
        size = save(al, a, f'{O}/running/{name}', crop=False); rec('running', name, code, c, f, size)
    elif code == 'D2':
        os.makedirs(f'{O}/grow', exist_ok=True)
        al = shadows(keep_big(matte(a), 0.0004), a)
        m = ndimage.binary_opening(al > 0.3, iterations=2)
        lab, n = ndimage.label(m)
        if n:
            sz = ndimage.sum(np.ones_like(al), lab, range(1, n + 1)); keepc = np.zeros(n + 1, bool); keepc[1:] = sz >= 300
            al = al * ndimage.binary_dilation(keepc[lab], iterations=2)
        colc = (al > 0.3).sum(0).astype(float); occ = colc > max(4, 0.006 * H)
        runs = []; x = 0
        while x < W:
            if occ[x]:
                y = x
                while y < W and occ[y]: y += 1
                if runs and x - runs[-1][1] < 6: runs[-1][1] = y
                else: runs.append([x, y])
                x = y
            else: x += 1
        mass = lambda r: colc[r[0]:r[1]].sum(); tot = sum(mass(r) for r in runs)
        runs = [r for r in runs if mass(r) >= 0.005 * tot]
        while len(runs) > 5:
            i = min(range(len(runs) - 1), key=lambda i: runs[i + 1][0] - runs[i][1])
            runs[i] = [runs[i][0], runs[i + 1][1]]; del runs[i + 1]
        while len(runs) < 5:
            i = max(range(len(runs)), key=lambda i: runs[i][1] - runs[i][0]); r0, r1 = runs[i]
            m0, m1 = r0 + int((r1 - r0) * 0.2), r0 + int((r1 - r0) * 0.8)
            cs = ndimage.uniform_filter1d(colc, 9); cut = m0 + int(np.argmin(cs[m0:m1]))
            runs[i:i + 1] = [[r0, cut], [cut, r1]]
        cuts = [0] + [(runs[i][1] + runs[i + 1][0]) // 2 for i in range(4)] + [W]
        plant = 'apple barley cosmos sunflower tulip strawberry pumpkin lavender camellia persimmon'.split()[c[0]]; st = ['g', 'cp'][c[1]]
        for s in range(5):
            sub = np.zeros_like(al); sub[:, cuts[s]:cuts[s + 1]] = al[:, cuts[s]:cuts[s + 1]]
            name = f'grow-{plant}-{st}-{s + 1}.webp'; size = save(sub, a, f'{O}/grow/{name}'); rec('grow', name, code, c + [s + 1], f, size)
    elif code == 'D3':
        os.makedirs(f'{O}/props', exist_ok=True)
        al = shadows(keep_big(matte(a), 0.002), a)
        name = 'prop-%s.webp' % 'stonewall dam bottle paperboat logbook lens rowboat mailbox stonelantern bench'.split()[c[0]]
        size = save(al, a, f'{O}/props/{name}'); rec('props', name, code, c, f, size)
for folder, v in idx.items():
    json.dump(v, open(f'{O}/{folder}/index.json', 'w'), ensure_ascii=False, indent=1); print(folder, len(v))
