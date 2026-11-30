# 컬러링 밑그림 손질 — 가는 선 · 끊긴 선의 미드저니 선그림을 '칸이 닫힌' 밑그림으로: 칸 나누기 → 작은 칸 합치기 → 굵은 테두리 다시 긋기(+ 원래 선은 옅게 남김)
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
src, out, AMIN = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 900
im = Image.open(src).convert('RGB'); a = np.array(im).astype(float); lum = (a[:, :, 0] * 3 + a[:, :, 1] * 6 + a[:, :, 2]) / 10
H, W = lum.shape
line = ndi.binary_dilation(lum < 200, iterations=1)
lab, n = ndi.label(~line, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]])
# 선 자리는 가장 가까운 칸으로
idx = ndi.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); lab = lab[idx[0], idx[1]]
def merge(lab, amin):
    while True:
        area = np.bincount(lab.ravel()); small = [r for r in range(1, len(area)) if 0 < area[r] < amin]
        if not small: return lab
        # 이웃과 맞닿은 길이
        pairs = {}
        for A, B in ((lab[:, :-1], lab[:, 1:]), (lab[:-1, :], lab[1:, :])):
            m = A != B; u, c = np.unique(np.stack([A[m], B[m]], 1), axis=0, return_counts=True)
            for (x, y), k in zip(u, c): pairs.setdefault(int(x), {}).setdefault(int(y), 0); pairs[int(x)][int(y)] += int(k); pairs.setdefault(int(y), {}).setdefault(int(x), 0); pairs[int(y)][int(x)] += int(k)
        remap = np.arange(len(area)); done = set()
        for r in sorted(small, key=lambda r: area[r]):
            if r in done or r not in pairs: continue
            nb = max(pairs[r].items(), key=lambda kv: kv[1])[0]
            if nb in done: continue
            remap[r] = nb; done.add(r); done.add(nb)
        if not done: return lab
        lab = remap[lab]
lab = merge(lab, AMIN)
ids = np.unique(lab); print('regions', len(ids), 'largest %', round(np.bincount(lab.ravel()).max() / (W * H) * 100, 1))
# 테두리 — 2배로 키워 긋고 줄인다(매끈하게)
S = 2; big = np.kron(lab, np.ones((S, S), dtype=lab.dtype))
edge = np.zeros(big.shape, bool); edge[:, :-1] |= big[:, :-1] != big[:, 1:]; edge[:-1, :] |= big[:-1, :] != big[1:, :]
edge[:3 * S, :] = edge[-3 * S:, :] = True; edge[:, :3 * S] = edge[:, -3 * S:] = True
edge = ndi.binary_dilation(edge, iterations=3)
e = Image.fromarray((edge * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)); e = np.array(e).astype(float) / 255
e = np.clip((e - 0.32) / 0.28, 0, 1)                       # 다시 또렷하게(가장자리는 부드럽게)
e = np.array(Image.fromarray((e * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(float) / 255
faint = 255 - (255 - lum) * 0.26                            # 원래 선은 연필 자국처럼 옅게(칸을 가르지 않는다)
faint = np.maximum(faint, 176)
ink = np.array([24, 22, 30], float)
res = faint[:, :, None] * (1 - e[:, :, None]) + ink[None, None, :] * e[:, :, None]
Image.fromarray(np.clip(res, 0, 255).astype(np.uint8)).save(out, quality=90, method=6)
# 게임이 나누는 것과 같은 방법으로 확인(960px · 밝기 150)
w2 = 960; h2 = round(w2 * H / W); b = np.array(Image.open(out).convert('RGB').resize((w2, h2), Image.BILINEAR)).astype(float); l2 = (b[:, :, 0] * 3 + b[:, :, 1] * 6 + b[:, :, 2]) / 10
lab2, n2 = ndi.label(l2 >= 150, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]); ar = np.bincount(lab2.ravel())[1:]; bg = ar[ar >= 60]
print('game sees: big', len(bg), 'covered %', round(bg.sum() / (w2 * h2) * 100, 1), 'largest %', round(bg.max() / (w2 * h2) * 100, 1), 'sizes', sorted(int(x) for x in bg)[:6], '…')
