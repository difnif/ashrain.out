# 시트마다 세 모습이 고르게 나뉘었는지 재기: python3 -I analyze.py index.json raw_dir out.json
import json, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

def analyze(path, SW=728):
    im = Image.open(path).convert('RGB')
    W0, H0 = im.size
    SH = round(SW * H0 / W0)
    a = np.asarray(im.resize((SW, SH), Image.BILINEAR)).astype(np.float32)
    H, W = a.shape[:2]
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    bgl = dist < 24
    lab, n = ndimage.label(bgl)
    bl = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bl = bl[bl > 0]
    fg = ~np.isin(lab, bl)
    fg = ndimage.binary_opening(fg, iterations=1)
    lab2, n2 = ndimage.label(fg)
    objs = ndimage.find_objects(lab2)
    areas = ndimage.sum(np.ones_like(dist), lab2, range(1, n2 + 1)) if n2 else []
    big = [(objs[i], areas[i]) for i in range(n2) if areas[i] >= W * H * 0.004]
    small = [(objs[i], areas[i]) for i in range(n2) if W * H * 0.00004 <= areas[i] < W * H * 0.004]
    # x 범위가 겹치는 큰 덩어리끼리 한 모습으로 묶기
    boxes = sorted([[s[1].start, s[0].start, s[1].stop, s[0].stop, ar] for s, ar in big])
    cl = []
    for b in boxes:
        if cl:
            c = cl[-1]
            ov = min(c[2], b[2]) - max(c[0], b[0])
            if ov > 0.3 * min(c[2] - c[0], b[2] - b[0]):
                c[0] = min(c[0], b[0]); c[1] = min(c[1], b[1]); c[2] = max(c[2], b[2]); c[3] = max(c[3], b[3]); c[4] += b[4]
                continue
        cl.append(list(b))
    # 같은 모습 안의 작은 조각(꼬리 · 귀)은 무시하고, 큰 것만 센다
    if cl:
        mx = max(c[4] for c in cl)
        cl = [c for c in cl if c[4] >= mx * 0.12]
    hs = [c[3] - c[1] for c in cl]
    ws = [c[2] - c[0] for c in cl]
    gaps = [cl[i + 1][0] - cl[i][2] for i in range(len(cl) - 1)]
    edge = any(c[0] <= 2 or c[2] >= W - 2 or c[1] <= 2 or c[3] >= H - 2 for c in cl)
    stray = 0
    for s, ar in small:
        x0, y0, x1, y1 = s[1].start, s[0].start, s[1].stop, s[0].stop
        inside = any(x0 >= c[0] - 6 and x1 <= c[2] + 6 and y0 >= c[1] - 6 and y1 <= c[3] + 6 for c in cl)
        if not inside: stray += 1
    # 파란 바닥 그림자 비율(모습 아래쪽 15%에서 b > r 인 전경)
    shadow = 0.0
    for c in cl:
        y0 = c[1] + int((c[3] - c[1]) * 0.85)
        reg = a[y0:c[3], c[0]:c[2]]; fr = fg[y0:c[3], c[0]:c[2]]
        if fr.sum() > 0:
            blu = ((reg[..., 2] - reg[..., 0]) > 6) & fr
            shadow = max(shadow, float(blu.sum() / fr.sum()))
    return {
        'n': len(cl), 'boxes': [[round(v * W0 / W) for v in c[:4]] for c in cl],
        'hratio': (max(hs) / max(1, min(hs))) if hs else 0,
        'wratio': (max(ws) / max(1, min(ws))) if ws else 0,
        'mingap': (min(gaps) / W) if gaps else 0,
        'gapratio': (max(gaps) / max(1, min(gaps))) if len(gaps) > 1 else 0,
        'edge': edge, 'stray': stray, 'shadow': round(shadow, 2),
        'fill': float(fg.mean()), 'bg': [round(v) for v in bg],
    }

idx = json.load(open(sys.argv[1])); raw = sys.argv[2]
res = {}
for k, j in enumerate(idx):
    for f in j['files']:
        res[f] = analyze(os.path.join(raw, f))
    if k % 10 == 0: print(k, flush=True)
json.dump(res, open(sys.argv[3], 'w'), indent=0)
print('done', len(res))
