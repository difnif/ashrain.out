import json, os, sys, collections
import numpy as np
from PIL import Image
from scipy import ndimage
raw = '/tmp/mj2/raw'
res = json.load(open('/tmp/mj2/index2.json'))
codes = sys.argv[1].split(','); out = sys.argv[2]
def feats(p):
    im = Image.open(p).convert('RGB'); w, h = im.size
    a = np.asarray(im.resize((364, round(364 * h / w)), Image.BILINEAR)).astype(np.float32)
    L = a.mean(-1); H, W = L.shape
    rows = L.mean(1)
    band = 0
    for side in (rows[: H // 6], rows[::-1][: H // 6]):
        k = 0
        while k < len(side) and side[k] < 22: k += 1
        band = max(band, k / H)
    m = max(3, H // 30)
    edges = np.concatenate([a[:m].reshape(-1, 3), a[-m:].reshape(-1, 3), a[:, :m].reshape(-1, 3), a[:, -m:].reshape(-1, 3)])
    inner = a[H // 5: -H // 5, W // 5: -W // 5].reshape(-1, 3)
    frame = float(edges.std(0).mean() < 10 and edges.mean() > 200 and abs(edges.mean() - inner.mean()) > 25)
    lap = ndimage.laplace(L); sharp = float(lap.var())
    left = float(L[:, : W // 3].mean() - L[:, -W // 3:].mean())
    return {'band': round(band, 3), 'frame': frame, 'sharp': sharp, 'left': round(left, 1)}
by = collections.defaultdict(list)
for r in res:
    if r['code'] not in codes: continue
    for f in r['files']:
        by[(r['code'], tuple(r['combo']))].append((f, feats(os.path.join(raw, f))))
allsh = np.array([x[1]['sharp'] for v in by.values() for x in v]); mu, sd = np.log(allsh).mean(), np.log(allsh).std()
pick = {}
for k, v in by.items():
    sc = []
    for f, x in v:
        s = (np.log(x['sharp']) - mu) / sd * 0.6 + np.clip(x['left'] / 25, -1, 1) * 0.8
        s -= 5 if x['band'] > 0.015 else 0
        s -= 5 if x['frame'] else 0
        sc.append((round(float(s), 2), f, x))
    sc.sort(key=lambda t: -t[0])
    pick['%s %s' % (k[0], '-'.join(map(str, k[1])))] = sc
json.dump(pick, open(out, 'w'), indent=0)
bad = [k for k, v in pick.items() if v[0][2]['band'] > 0.015 or v[0][2]['frame']]
print(len(pick), 'combos; all candidates flagged:', bad)
