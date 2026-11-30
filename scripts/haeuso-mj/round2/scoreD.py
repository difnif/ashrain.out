import json, os, collections
import numpy as np
from PIL import Image
from scipy import ndimage
raw = '/tmp/mj2/raw'
res = json.load(open('/tmp/mj2/index2.json'))
def load(p, w=364):
    im = Image.open(p).convert('RGB'); W0, H0 = im.size
    return np.asarray(im.resize((w, round(w * H0 / W0)), Image.BILINEAR)).astype(np.float32)
def fgmask(a, thr=30):
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); bg = np.median(border, axis=0)
    return np.sqrt(((a - bg) ** 2).sum(-1)) > thr, bg
def score(code, p):
    a = load(p); H, W = a.shape[:2]; L = a.mean(-1)
    if code.startswith('D1'):
        fg, bg = fgmask(a); cov = fg.any(0).mean(); top = fg[: H // 4].mean(); fill = fg.mean()
        white = float(bg.mean() > 200)
        return 2 * cov - 3 * top - 2 * max(0, fill - 0.6) + white, {'cov': round(float(cov), 2), 'top': round(float(top), 2), 'fill': round(float(fill), 2)}
    if code == 'D2':
        fg, bg = fgmask(a); fg = ndimage.binary_opening(fg, iterations=1)
        cols = ndimage.uniform_filter1d(fg.any(0).astype(float), 3) > 0
        runs = np.diff(np.concatenate([[0], cols.astype(int), [0]])); n = int((runs == 1).sum())
        edge = fg[:, :2].any() or fg[:, -2:].any() or fg[:2].any() or fg[-2:].any()
        return -abs(n - 5) - 2 * edge, {'n': n, 'edge': bool(edge)}
    if code == 'D3':
        fg, bg = fgmask(a); edge = fg[:, :3].mean() + fg[:, -3:].mean() + fg[:3].mean() + fg[-3:].mean(); fill = fg.mean()
        return -10 * edge - abs(fill - 0.3), {'edge': round(float(edge), 3), 'fill': round(float(fill), 2)}
    if code == 'D5':
        wh = (L > 225).mean(); dk = (L < 70).mean(); gray = 1 - wh - dk
        return wh - 3 * gray - 2 * max(0, dk - 0.18), {'white': round(float(wh), 2), 'dark': round(float(dk), 2), 'gray': round(float(gray), 2)}
    # D4 · D6: 선명도, D6은 종이가 가장자리에 닿지 않게
    sharp = float(np.log(ndimage.laplace(L).var() + 1)); s = sharp; ex = {'sharp': round(sharp, 2)}
    if code == 'D6':
        fg, bg = fgmask(a, 22); edge = fg[:, :3].mean() + fg[:, -3:].mean() + fg[:3].mean() + fg[-3:].mean(); s -= 6 * edge; ex['edge'] = round(float(edge), 3)
    return s, ex
by = collections.defaultdict(list)
for r in res:
    if not r['code'].startswith('D'): continue
    for f in r['files']:
        s, ex = score(r['code'], os.path.join(raw, f))
        by['%s %s' % (r['code'], '-'.join(map(str, r['combo'])))].append((round(float(s), 3), f, ex))
for k in by: by[k].sort(key=lambda t: -t[0])
json.dump(by, open('/tmp/mj2/rankD.json', 'w'), indent=0)
print(len(by), 'D combos')
for k in sorted(by):
    if k.startswith('D2'): print(k, by[k][0][2])
