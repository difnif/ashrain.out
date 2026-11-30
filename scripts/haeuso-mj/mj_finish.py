# 잘라 낸 세 모습을 게임용으로: python3 -I finpets.py <cut_dir> <out_dir> [k,k,...|all]
import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
#  배경 찌꺼기 걷기(원본 바탕색으로 가장자리에서 메우기) · 바닥 그림자 걷기 · 자투리 지우기 · 가장자리 바탕빛 빼기 · 세 모습 같은 배율
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
cut, out = sys.argv[1], sys.argv[2]
which = sys.argv[3] if len(sys.argv) > 3 else 'all'
os.makedirs(out, exist_ok=True)
idx = json.load(open(WORK + '/index.json')); met = json.load(open(WORK + '/metrics.json')); picks = json.load(open(WORK + '/picks.json'))
TARGET = int(os.environ.get("MJ_TARGET", 300))   # 가장 큰 모습의 높이(펫 300 · 사람 640)
_j = lambda n, d: json.load(open(os.path.join(WORK, n))) if os.path.exists(os.path.join(WORK, n)) else d
OPEN_BAND = _j('open_band.json', {})     # 색으로 다시 잡은 그림의 발밑 땅 선 걷기 세기(번호별)
TOGGLE = set(_j('toggle.json', []))       # 옆모습 방향을 눈으로 확인해 뒤집을 번호

def region(k, v):
    j = idx[int(k)]; c = picks[k]
    f = [x for x in j['files'] if x.endswith(f'_{c}.png')][0]
    im = Image.open(os.path.join(WORK + '/raw', f)).convert('RGB'); W, H = im.size
    bx = met[f]['boxes']
    cuts = [0, (bx[0][2] + bx[1][0]) // 2, (bx[1][2] + bx[2][0]) // 2, W]
    return np.asarray(im.crop((cuts[v], 0, cuts[v + 1], H))).astype(np.float32)

def clean(k, v):
    rgb = region(k, v)
    al = np.asarray(Image.open(os.path.join(cut, f'{k}-{"fsb"[v]}.png')).convert('RGBA'))[..., 3].astype(np.float32)
    H, W = al.shape
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg = np.median(border, axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(-1))
    # 1) 가장자리에서 이어지는 바탕색은 모두 바탕(모델이 남긴 안개 · 네모 찌꺼기 걷기)
    lab, n = ndimage.label(dist < 20)
    bl = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); bl = bl[bl > 0]
    bgm = np.isin(lab, bl)
    m0 = al > 30
    semi = ((al > 30) & (al < 220)).sum() / max(m0.sum(), 1)
    bord = (np.concatenate([al[0], al[-1], al[:, 0], al[:, -1]]) > 30).mean()
    if semi > 0.2 or bord > 0.05:
        # 모델이 헤맨 그림(바탕까지 반투명하게 잡음) — 윤곽 안쪽을 색으로 다시 잡는다
        lab2, n2 = ndimage.label(dist < 14)
        bl2 = np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]])); bl2 = bl2[bl2 > 0]
        fgm = ndimage.binary_fill_holes(~np.isin(lab2, bl2))
        fgm = ndimage.binary_opening(fgm, iterations=2)
        ys0 = np.where(fgm.any(1))[0]
        if len(ys0):   # 바닥에 그려진 가는 땅 선(~~)은 걷는다 — 아래 띠만 굵은 것만 남기기
            yb = ys0.max() - int((ys0.max() - ys0.min()) * 0.18)
            o = OPEN_BAND.get(k, 5); band = fgm[yb:]; fgm[yb:] = ndimage.binary_opening(band, structure=np.ones((o, o), bool))
        lab3, n3 = ndimage.label(fgm)
        if n3 > 1:
            sz = ndimage.sum(np.ones(fgm.shape), lab3, range(1, n3 + 1)); big = np.argmax(sz) + 1
            near = ndimage.binary_dilation(lab3 == big, iterations=2)
            keep3 = np.zeros(n3 + 1, bool); keep3[big] = True
            for i in range(1, n3 + 1):
                if i != big and (near & (lab3 == i)).any(): keep3[i] = True
            fgm = keep3[lab3]
        al = fgm.astype(np.float32) * 255
        BAD.append(k + '-' + 'fsb'[v])
    else:
        al[bgm & (al < 235)] = 0          # 반투명 바탕 찌꺼기만(흰 털이 바탕색과 닮아도 몸은 건드리지 않게)
    # 2) 바닥 그림자 — 아래 띠 안에 다 들어가고, 바닥에 닿고, 옆으로 납작한 푸르스름한 덩어리
    m = al > 24
    ys, xs = np.where(m)
    if len(ys):
        y0, y1 = ys.min(), ys.max(); fh = y1 - y0 + 1
        top = y1 - int(fh * 0.24)
        R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1); lum = rgb.mean(-1)
        cand = m & (B - R > -8) & (sat < 0.5) & (lum > 55)
        cand[:top] = False
        cl, cn = ndimage.label(cand, structure=np.ones((3, 3), bool))
        area = m.sum()
        for i, sl in enumerate(ndimage.find_objects(cl), 1):
            if sl is None: continue
            h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
            n_px = (cl[sl] == i).sum()
            if sl[0].start <= top: continue                 # 띠 위로 이어지는 것은 몸
            touches = sl[0].stop >= y1 + 1 - max(3, int(fh * 0.04))
            if n_px >= area * 0.0015 and touches and w >= 1.6 * h:
                al[cl == i] = 0
    # 3) 자투리 — 가장 큰 덩어리와 그 곁(귀 · 꼬리 끝)만
    m = al > 24
    lab, n = ndimage.label(m)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(al), lab, range(1, n + 1))
        big = np.argmax(sizes) + 1
        near = ndimage.binary_dilation(lab == big, iterations=6)
        keep = np.zeros(n + 1, bool)
        ysA = np.where(m.any(1))[0]; ybot = ysA.max() - int((ysA.max() - ysA.min()) * 0.12)
        objs = ndimage.find_objects(lab)
        for i in range(1, n + 1):
            if i == big or (sizes[i - 1] >= sizes.max() * 0.004 and (near & (lab == i)).any()) or sizes[i - 1] >= sizes.max() * 0.05:
                keep[i] = True
            # 발밑에 따로 떨어진 작은 조각(땅에 그은 선 · 서명 같은 것)
            if i != big and keep[i] and objs[i - 1][0].start >= ybot and sizes[i - 1] < sizes.max() * 0.015:
                keep[i] = False
        al = al * keep[lab]
    # 4) 가장자리의 바탕빛 빼기(반투명 테두리가 밤에 밝은 줄로 보이지 않게)
    a = al / 255.0
    a = np.clip((a - 0.08) / 0.92, 0, 1)
    edge = (a > 0) & (a < 0.98)
    fg = rgb.copy()
    aa = np.maximum(a, 0.35)[..., None]
    un = np.clip((rgb - (1 - aa) * bg) / aa, 0, 255)
    fg[edge] = un[edge]
    o = np.dstack([fg, a * 255]).astype(np.uint8)
    im = Image.fromarray(o, 'RGBA')
    bb = im.getchannel('A').point(lambda t: 255 if t > 10 else 0).getbbox()
    return im.crop(bb)

def facing(im):
    # 옆모습이 어느 쪽을 보는가: 머리(위 45%)의 무게중심이 몸 전체보다 어느 쪽에 있는가 + 눈(어두운 점)의 자리
    a = np.asarray(im)[..., 3].astype(np.float32) / 255; H, W = a.shape
    xs = np.arange(W)[None, :]
    cx = (a * xs).sum() / a.sum()
    hd = a[: int(H * 0.45)]; hx = (hd * xs).sum() / max(hd.sum(), 1)
    rgb = np.asarray(im)[..., :3].astype(np.float32); lum = rgb.mean(-1)
    head = (lum < 60) & (a > 0.9); head[int(H * 0.5):] = False
    ex = np.argwhere(head)[:, 1].mean() if head.sum() > 20 else None
    s1 = (hx - cx) / W
    s2 = ((ex - (np.argwhere(hd > 0.5)[:, 1].mean())) / W) if ex is not None and (hd > 0.5).sum() else 0
    return s1, s2

keys = list(picks.keys()) if which == 'all' else which.split(',')
info = {}
BAD = []
for k in keys:
    try:
        views = [clean(k, v) for v in range(3)]
    except FileNotFoundError:
        print('missing', k); continue
    s1, s2 = facing(views[1])
    right = (s1 + s2 * 0.6) >= 0
    if k in TOGGLE: right = not right          # 눈으로 확인해 바로잡은 것(옆모습이 왼쪽을 보던 것)
    if not right: views[1] = views[1].transpose(Image.FLIP_LEFT_RIGHT)
    mh = max(v.height for v in views); sc = TARGET / mh
    dims = []
    for v, im in zip('fsb', views):
        w, h = max(1, round(im.width * sc)), max(1, round(im.height * sc))
        r = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
        r.save(os.path.join(out, f'{k}-{v}.webp'), 'WEBP', quality=86, alpha_quality=90, method=6)
        dims.append([w, h])
    info[k] = {'dims': dims, 'flip': not right, 's1': round(float(s1), 3), 's2': round(float(s2), 3)}
    print(k, dims, 'flip' if not right else '', round(float(s1), 3), round(float(s2), 3), flush=True)
prev = json.load(open(os.path.join(out, 'info.json'))) if os.path.exists(os.path.join(out, 'info.json')) else {}
prev.update(info)
json.dump(prev, open(os.path.join(out, 'info.json'), 'w'))
print('color-fallback views:', BAD)
