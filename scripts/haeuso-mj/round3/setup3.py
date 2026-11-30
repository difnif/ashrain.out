import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
SRC = '/tmp/mj3B'; W = '/tmp/mj3P'
os.makedirs(W, exist_ok=True)
if not os.path.exists(W + '/raw'): os.symlink('/tmp/mj3/raw', W + '/raw')
rank = json.load(open(SRC + '/rank.json'))
PICK = {  # 눈으로 고른 순위 번호(얼굴 1순위)
 'P1': {0:5, 1:0, 2:0, 3:1, 4:0, 5:1, 6:0, 7:3, 8:1, 9:0},
 'P2': {0:5, 1:3, 2:0, 3:0, 4:1, 5:0, 6:2, 7:1, 8:2, 9:2},
 'P3': {0:0, 1:0, 2:3, 3:1, 4:0, 5:3, 6:1, 7:3, 8:1, 9:0},
 'P4': {0:2, 1:2, 2:0, 3:4, 4:5, 5:0, 6:0, 7:0, 8:0, 9:0},
 'P5a': {0:0, 1:0, 2:3, 3:2, 4:1, 7:1, 8:0},
 'P5b': {0:3, 1:0, 2:1, 3:0, 4:1, 5:3, 6:1, 7:2, 8:0, 9:1},
 'P6': {0:1, 1:1, 2:0, 3:3, 4:2, 5:0, 6:0, 7:1, 8:1, 9:0},
 'P7': {0:0, 1:2, 2:2, 3:2, 4:1, 5:0, 6:0, 7:1, 8:0},
 'P8': {0:1, 1:0, 2:1, 3:1, 4:0, 5:1, 6:0, 7:0, 8:2, 9:0},
 'P9': {0:0, 1:0, 2:6, 3:1, 4:2, 5:0, 6:0},
}
WOMEN = {'P1', 'P2', 'P5a', 'P6', 'P7'}
def valley(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); H, Wd = im.shape[:2]
    border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]]); bg = np.median(border, axis=0)
    fg = np.sqrt(((im - bg) ** 2).sum(-1)) > 28
    col = ndimage.uniform_filter1d(fg.sum(0).astype(float), 9)
    cuts = []
    for a, b in [(0.22, 0.46), (0.54, 0.78)]:
        lo, hi = int(Wd * a), int(Wd * b); seg = col[lo:hi]; mn = seg.min()
        zs = np.where(seg <= mn + 0.5)[0]
        runs = np.split(zs, np.where(np.diff(zs) > 1)[0] + 1); r = max(runs, key=len)
        cuts.append(lo + int(r[len(r) // 2]))
    return cuts, [float(col[c]) for c in cuts], H, Wd
idx, picks, met, roster = [], {}, {}, {}
i = 0
for code in PICK:
    for a, ci in PICK[code].items():
        k = f'{code} {a}'; c = rank[k][ci]; f = c[1]
        num = int(f.rsplit('_', 1)[1][:-4]); job = f.rsplit('_', 1)[0]
        files = sorted(x for x in os.listdir(W + '/raw') if x.startswith(job + '_'))
        pid = f"{'w' if code in WOMEN else 'm'}-{code.lower()}-{a}"
        idx.append({'files': files, 'subj': pid, 'key': k, 'job': c[2]}); picks[str(i)] = num
        cuts, depth, H, Wd = valley(os.path.join(W, 'raw', f))
        met[f] = {'boxes': [[0, 0, cuts[0], H], [cuts[0], 0, cuts[1], H], [cuts[1], 0, Wd, H]], 'depth': depth}
        roster[str(i)] = [pid, code, a, ci, f]; i += 1
json.dump(idx, open(W + '/index.json', 'w'), indent=0); json.dump(picks, open(W + '/picks.json', 'w'))
json.dump(met, open(W + '/metrics.json', 'w'), indent=0); json.dump(roster, open(W + '/roster.json', 'w'), indent=0)
deep = {roster[str(j)][0]: [round(x, 1) for x in met[roster[str(j)][4]]['depth']] for j in range(len(idx)) if max(met[roster[str(j)][4]]['depth']) > 3}
print(len(idx), 'people; cut lines crossing something:', deep)
