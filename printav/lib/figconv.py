# printav — 프린트의 그림(벡터 길 · 글자)을 해설 액자 그림 DSL(frames/figdsl.jsx)로
#   그림 칸 660 × 680 안에 비율을 지켜 넣는다. 길은 PDF 에 그려진 차례대로 — 해설 화면에서 선이 하나씩 그어진다.
#   M 요소(여러 꺾은선 · 곡선은 점으로 펴서) · R 네모 · C 원(곡선 넷으로 된 동그라미) · T 글자(무대 수식 글자).
#   색: 진한 색 → ink · 회색 → soft(옅으면 o 로 흐리게) · 옅은 칠 → soft(fo) · 흰 칠 → paper · 색 있는 것 → 가까운 팔레트 색.
import math
from .pdfx import lum, chroma

BOX_W, BOX_H = 660, 680

def hue_name(c):
    r, g, b = c
    mx, mn = max(c), min(c)
    if mx - mn < 0.2:
        return None
    if mx == r:
        h = (g - b) / (mx - mn) % 6
    elif mx == g:
        h = (b - r) / (mx - mn) + 2
    else:
        h = (r - g) / (mx - mn) + 4
    h *= 60
    if h < 18 or h >= 340:
        return "red"
    if h < 45:
        return "coral"
    if h < 70:
        return "gold"
    if h < 160:
        return "leaf" if h < 120 else "teal"
    if h < 200:
        return "teal"
    if h < 255:
        return "sky"
    return "lilac"

def stroke_style(c):
    """선 색 → (팔레트 이름, 진하기)"""
    if c is None:
        return None, 1
    hn = hue_name(c)
    if hn:
        return hn, 1
    L = lum(c)
    if L < 0.3:
        return "ink", 1
    if L < 0.62:
        return "soft", 1
    if L < 0.86:
        return "soft", 0.6
    return "soft", 0.35

def fill_style(c, fo=1):
    """칠 색 → (팔레트 이름, 칠 진하기)"""
    if c is None:
        return None, None
    hn = hue_name(c)
    if hn:
        return hn, round(0.38 * fo, 2)
    L = lum(c)
    if L < 0.3:
        return "ink", round(1 * fo, 2)
    if L >= 0.93:
        return "paper", 1
    return "soft", round(max(0.18, min(0.75, 0.2 + 0.75 * (1 - L))) * fo, 2)

def _bez(p0, p1, p2, p3, n=8):
    out = []
    for i in range(1, n + 1):
        t = i / n
        a = (1 - t) ** 3; b = 3 * (1 - t) ** 2 * t; c = 3 * (1 - t) * t * t; d = t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out

def subpaths(p):
    """길 → [(점 목록, 닫힘)]"""
    subs, cur = [], None
    def flush(closed=False):
        nonlocal cur
        if cur and len(cur) >= 2:
            subs.append((cur, closed))
        cur = None
    for it in p.items:
        k = it[0]
        if k == "re":
            flush()
            x0, y0, x1, y1 = it[1]
            subs.append(([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], True))
            continue
        if k == "qu":
            flush()
            subs.append((list(it[1]), True))
            continue
        a = it[1]
        if cur is None or math.hypot(cur[-1][0] - a[0], cur[-1][1] - a[1]) > 0.6:
            flush()
            cur = [a]
        if k == "l":
            cur.append(it[2])
        elif k == "c":
            cur += _bez(it[1], it[2], it[3], it[4], 8 if math.hypot(it[4][0] - it[1][0], it[4][1] - it[1][1]) > 6 else 3)
    if cur and len(cur) >= 2:
        closed = p.closed or (math.hypot(cur[0][0] - cur[-1][0], cur[0][1] - cur[-1][1]) < 0.6 and len(cur) > 3)
        subs.append((cur, closed))
    return subs

def circle_of(p):
    """곡선(넷 이상)으로만 된 닫힌 동그라미면 (cx, cy, r)"""
    cs = [it for it in p.items if it[0] == "c"]
    if len(cs) < 4 or len(cs) != len(p.items):
        return None
    x0, y0, x1, y1 = p.rect
    w, h = x1 - x0, y1 - y0
    if w < 1 or abs(w - h) > max(0.8, 0.06 * w):
        return None
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, (w + h) / 4
    for it in cs:
        for q in (it[1], it[4]):
            if abs(math.hypot(q[0] - cx, q[1] - cy) - r) > max(0.7, r * 0.08):
                return None
    return cx, cy, r

def _dedupe(a):
    out = a[:2]
    for i in range(2, len(a) - 1, 2):
        if a[i] != out[-2] or a[i + 1] != out[-1]:
            out += a[i:i + 2]
    return out if len(out) >= 4 else a[:2] + a[-2:]

def _r(v):
    """좌표 반올림 — 그림 칸 660 px 이라 0.5 px 까지면 충분(파일을 줄인다)"""
    v = round(v * 2) / 2
    return int(v) if v == int(v) else v

class Conv:
    """PDF 좌표의 그림 자리 src=(x0,y0,x1,y1) → DSL 칸. smax: 가장 크게 키우는 배율 · zmin: 글자 가장 작은 크기"""
    def __init__(self, src, smax=4.2, zmin=24, pad=14, wmax=BOX_W, hmax=BOX_H, align="c"):
        x0, y0, x1, y1 = src
        w, h = max(1, x1 - x0), max(1, y1 - y0)
        self.s = min((wmax - 2 * pad) / w, (hmax - 2 * pad) / h, smax)
        if align == "c":
            self.ox = (wmax - w * self.s) / 2 - x0 * self.s
            self.oy = (hmax - h * self.s) / 2 - y0 * self.s
        else:
            self.ox, self.oy = pad - x0 * self.s, pad - y0 * self.s
        self.zmin = zmin
    def X(self, x): return _r(self.ox + x * self.s)
    def Y(self, y): return _r(self.oy + y * self.s)
    def P(self, q): return [self.X(q[0]), self.Y(q[1])]
    def L(self, v): return _r(v * self.s)
    def sw(self, w):
        return round(min(6.0, max(1.5, (w or 0.6) * self.s * 0.9)), 1)

    def path(self, p, at="q", **kw):
        """길 하나 → DSL 요소 하나(없으면 None)"""
        sc, so = stroke_style(p.stroke)
        fc, fo = fill_style(p.fill, p.fo)
        if sc is None and fc is None:
            return None
        base = {} if at == "q" else {"at": at}
        if p.dash:
            base["d"] = 1
        circ = circle_of(p)
        if circ:
            cx, cy, r = circ
            el = {"k": "C", "x": self.X(cx), "y": self.Y(cy), "r": self.L(r), **base}
        elif len(p.items) == 1 and p.items[0][0] == "re":
            x0, y0, x1, y1 = p.items[0][1]
            el = {"k": "R", "x": self.X(x0), "y": self.Y(y0), "w": self.L(x1 - x0), "h": self.L(y1 - y0), **base}
        else:
            subs = subpaths(p)
            if not subs:
                return None
            pl = [[round(v) for q in pts for v in (self.ox + q[0] * self.s, self.oy + q[1] * self.s)] for pts, _ in subs]
            # 바로 앞 점과 같은 점은 뺀다(정수로 줄이며 겹친 점)
            pl = [_dedupe(a) for a in pl]
            el = {"k": "M", "pl": pl, **base}
            zs = [1 if cl else 0 for _, cl in subs]
            if any(zs):
                el["zc"] = zs if not all(zs) else 1
            if p.eo:
                el["eo"] = 1
        if sc is None:
            el["c"] = "none"
        else:
            if sc != "ink":
                el["c"] = sc
            if so < 1:
                el["o"] = so
            sw = self.sw(p.w)
            if sw != 3:
                el["sw"] = sw
        if fc is not None:
            el["f"] = fc
            if fo not in (None, 1):
                el["fo"] = fo
        el.update(kw)
        return el

    def text(self, s, x0, y0, x1, y1, size, cy=None, color=None, bold=False, at="q", a="m", **kw):
        z = max(self.zmin, round(size * self.s * 0.98))
        if a == "s":
            x = self.X(x0)
        elif a == "e":
            x = self.X(x1)
        else:
            x = self.X((x0 + x1) / 2)
        base_y = (cy if cy is not None else (y0 + y1) / 2) + size * 0.33         # 바탕선
        el = {"k": "T", "x": x, "y": self.Y(base_y), "s": s, "z": z}
        if at != "q":
            el["at"] = at
        if a != "m":
            el["a"] = a
        if bold:
            el["b"] = 760
        if color:
            el["c"] = color
        el["ho"] = 0
        el.update(kw)
        return el

def text_color(rgb):
    hn = hue_name(rgb) if rgb else None
    if hn:
        return hn
    if rgb and lum(rgb) > 0.45:
        return "soft"
    return None

def merge_runs(els, maxpts=1600):
    """같은 모양(색 · 굵기 · 점선 · 칠 없음)의 M 요소가 이어지면 하나로(요소 수를 줄여 그리기를 가볍게)"""
    out = []
    for el in els:
        if out and el["k"] == "M" and out[-1]["k"] == "M" and "f" not in el and "f" not in out[-1]:
            a, b = out[-1], el
            same = all(a.get(k) == b.get(k) for k in ("c", "sw", "d", "o", "at", "dl", "un", "hl"))
            if same and sum(len(x) for x in a["pl"]) + sum(len(x) for x in b["pl"]) <= maxpts:
                za = a.get("zc", 0); zb = b.get("zc", 0)
                la, lb = len(a["pl"]), len(b["pl"])
                zl = (za if isinstance(za, list) else [za] * la) + (zb if isinstance(zb, list) else [zb] * lb)
                a["pl"] = a["pl"] + b["pl"]
                if any(zl):
                    a["zc"] = 1 if all(zl) else zl
                elif "zc" in a:
                    del a["zc"]
                continue
        out.append(el)
    return out
