import json, sys, os, collections
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W = '/tmp/mj3B2'
idx = json.load(open(f'{W}/index_all.json')); met = json.load(open(f'{W}/metrics.json'))
def consist(f, m):
    im = np.asarray(Image.open(os.path.join(W, 'raw', f)).convert('RGB').resize((728, 408))).astype(np.int32)
    sx = 728 / 1456 if Image.open(os.path.join(W, 'raw', f)).size[0] == 1456 else 728 / Image.open(os.path.join(W, 'raw', f)).size[0]
    bg = np.array(m['bg']); hs = []
    for b in m['boxes']:
        x0, y0, x1, y1 = [int(v * sx) for v in b]
        reg = im[y0:y1, x0:x1].reshape(-1, 3)
        fg = reg[np.sqrt(((reg - bg) ** 2).sum(1)) > 30]
        if len(fg) < 50: return 0.0
        q = (fg // 32); h = np.bincount(q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2], minlength=512).astype(float); hs.append(h / h.sum())
    if len(hs) < 3: return 0.0
    return float(np.mean([np.minimum(hs[a], hs[b]).sum() for a, b in [(0, 1), (0, 2), (1, 2)]]))
by = collections.defaultdict(list)
for j in idx:
    for f in j['files']:
        m = met[f]; s = 0.0
        s += 0 if m['n'] == 3 else -10
        s -= 3 if m['edge'] else 0
        s -= 0.4 * min(m['stray'], 8)
        s -= 4 * max(0, m['hratio'] - 1.06)
        s -= 2 * max(0, m['shadow'] - 0.15)
        s -= 0.5 * max(0, m['gapratio'] - 2.0) if m['gapratio'] else 0
        c = consist(f, m) if m['n'] == 3 else 0
        s += 3 * c
        by[(j['code'], tuple(j['combo']))].append((round(s, 2), f, j['job'], m['n'], m['edge'], m['stray'], round(m['hratio'], 2), round(c, 2)))
out = {}
for k, v in sorted(by.items()):
    v.sort(reverse=True)
    out['%s %s' % (k[0], '-'.join(map(str, k[1])))] = v
json.dump(out, open(f'{W}/rank.json', 'w'), indent=0)
bad = [k for k, v in out.items() if v[0][3] != 3 or v[0][4]]
print('combos', len(out), 'no clean candidate:', bad)
