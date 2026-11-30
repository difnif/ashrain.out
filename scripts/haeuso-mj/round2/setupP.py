import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
SRC = '/tmp/mjB'; W = '/tmp/mjP'
os.makedirs(W, exist_ok=True)
if not os.path.exists(W + '/raw'): os.symlink('/tmp/mj2/raw', W + '/raw')
rank = json.load(open(SRC + '/rank.json'))
OV = {'B1 1-3': 2, 'B1 6-1': 3, 'B1 6-2': 3, 'B1 7-0': 2, 'B1 9-3': 1, 'B2 1-1': 3, 'B2 1-2': 2, 'B2 3-3': 3,
      'B4 2-1': 2, 'B4 2-2': 2, 'B4 4-0': 0, 'B4 4-1': 0, 'B4 4-2': 3, 'B4 4-3': 0}
NAMES = {'B1': 'student artstudent nightowl baker grandma office hiker gardener nurse mom'.split(),
         'B2': 'musician bookworm photo skater hanbok silver dreamer athlete surfer cyclist'.split(),
         'B3': 'student engineer cook office uncle grandpa farmer barista fisher rider'.split(),
         'B4': 'ukulele painter bookish skater surfer hiker hanbok dreamer baller gamer'.split()}
ST = ['g', 'wc', 'cp', 'cel']
def valley(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32); H, Wd = im.shape[:2]
    border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]]); bg = np.median(border, axis=0)
    fg = np.sqrt(((im - bg) ** 2).sum(-1)) > 28
    col = ndimage.uniform_filter1d(fg.sum(0).astype(float), 9)
    cuts = []
    for a, b in [(0.22, 0.46), (0.54, 0.78)]:
        lo, hi = int(Wd * a), int(Wd * b); seg = col[lo:hi]; mn = seg.min()
        zs = np.where(seg <= mn + 0.5)[0]
        # 가장 긴 최솟값 구간의 가운데
        runs = np.split(zs, np.where(np.diff(zs) > 1)[0] + 1); r = max(runs, key=len)
        cuts.append(lo + int(r[len(r) // 2])); 
    return cuts, [float(col[c]) for c in cuts], H, Wd
idx, picks, met, roster = [], {}, {}, {}
for i, (k, cands) in enumerate(rank.items()):
    c = cands[OV.get(k, 0)]; f = c[1]
    num = int(f.rsplit('_', 1)[1][:-4])
    job = f.rsplit('_', 1)[0]
    files = sorted(x for x in os.listdir(W + '/raw') if x.startswith(job + '_'))
    code, cb = k.split(); a, b = map(int, cb.split('-'))
    pid = f"{'w' if code in ('B1', 'B2') else 'm'}-{NAMES[code][a]}-{ST[b]}"
    idx.append({'files': files, 'subj': pid, 'key': k, 'job': c[2]})
    picks[str(i)] = num
    cuts, depth, H, Wd = valley(os.path.join(W, 'raw', f))
    met[f] = {'boxes': [[0, 0, cuts[0], H], [cuts[0], 0, cuts[1], H], [cuts[1], 0, Wd, H]], 'depth': depth}
    roster[str(i)] = [pid, code, a, b, f]
json.dump(idx, open(W + '/index.json', 'w'), indent=0); json.dump(picks, open(W + '/picks.json', 'w'))
json.dump(met, open(W + '/metrics.json', 'w'), indent=0); json.dump(roster, open(W + '/roster.json', 'w'), indent=0)
deep = {roster[str(i)][0]: met[roster[str(i)][4]]['depth'] for i in range(len(idx)) if max(met[roster[str(i)][4]]['depth']) > 3}
print(len(idx), 'people; cut lines crossing something:', deep)
