# printav — 프린트 모듈이 함께 쓰는 도우미: 판서 줄 · 수 글자 · 그림 DSL 덧그리기(시계 바늘 · 표시) · PDF 그림 읽기(시계 바늘 · 점)
import math, re
from fractions import Fraction as Fr
from .core import AV, Fail, MI
from .item import shape_kind

N, MX, plain, J, RO = AV.N, AV.MX, AV.plain, AV.J, AV.RO

def L(s, memo=None, pre=None, nc=False):
    d = {"s": s}
    if nc:
        d["_nc"] = 1
    if pre:
        d["pre"] = pre
    if memo:
        d["memo"] = memo
    return d

def com(n):
    """천 단위 쉼표 1,200"""
    return f"{int(n):,}"

def ints(s):
    t = re.sub(r"(?<=\d),(?=\d{3})", "", plain(s))
    return [int(v) for v in re.findall(r"\d+", t)]

def need(cond, msg="읽기 실패"):
    if not cond:
        raise Fail(msg)

# ── PDF 그림 읽기 ────────────────────────────────────────────────────────────
def circles(x, rmin=12):
    """그림의 큰 동그라미(시계 판 · 원) — [(cx, cy, r, path)] 왼쪽부터"""
    out = []
    for p in x.fig_paths():
        if shape_kind(p) == "circle":
            x0, y0, x1, y1 = p.rect
            r = (x1 - x0 + y1 - y0) / 4
            if r >= rmin:
                out.append(((x0 + x1) / 2, (y0 + y1) / 2, r, p))
    return sorted(out, key=lambda c: c[0])

def hands(x, c, tol=1.6):
    """시계 판 c 의 바늘 — 가운데에서 나가는 선 [(각(12시 0 · 시계 방향 도), 길이, 굵기)]"""
    cx, cy, r, _ = c
    out = []
    for p in x.fig_paths():
        if len(p.items) != 1 or p.items[0][0] != "l":
            continue
        a, b = p.items[0][1], p.items[0][2]
        for s, e in ((a, b), (b, a)):
            if math.hypot(s[0] - cx, s[1] - cy) <= tol:
                L_ = math.hypot(e[0] - cx, e[1] - cy)
                if L_ >= r * 0.3:
                    ang = math.degrees(math.atan2(e[0] - cx, -(e[1] - cy))) % 360
                    out.append((ang, L_, p.w))
                break
    return out

def read_clock(x, c):
    """시계 판 c 의 시각 (시, 분) — 바늘이 없으면 None. 긴바늘 = 더 긴 것(같으면 더 가는 것)"""
    hs = hands(x, c)
    if len(hs) < 2:
        return None
    hs = sorted(hs, key=lambda h: (-h[1], h[2]))
    mn, hr = hs[0], hs[1]
    m = round(mn[0] / 6) % 60
    h = round((hr[0] - m * 0.5) / 30) % 12
    return (12 if h == 0 else h, m)

# ── 그림 DSL 덧그리기 ────────────────────────────────────────────────────────
def to_dsl(x, pt):
    C = x.conv
    return (C.X(pt[0]), C.Y(pt[1]))

def hand_el(x, c, ang, k, at, col="red", sw=None, dl=0, hl=0):
    """시계 판 c 에 바늘 하나(각 ang · 길이 k × 반지름) — 판서 at 줄에 그어진다"""
    cx, cy, r, _ = c
    X0, Y0 = to_dsl(x, (cx, cy))
    R = r * x.conv.s
    t = math.radians(ang)
    el = {"k": "L", "x": X0, "y": Y0, "x2": round(X0 + R * k * math.sin(t), 1), "y2": round(Y0 - R * k * math.cos(t), 1),
          "c": col, "sw": sw or (7 if k < 0.65 else 4.5), "at": at, "dr": 1}
    if dl:
        el["dl"] = dl
    if hl:
        el["hl"] = 1
    return el

def clock_hands(x, c, h, m, at, col="red", dl=0):
    """시계 판 c 에 h시 m분 — 짧은바늘 · 긴바늘"""
    return [hand_el(x, c, ((h % 12) * 30 + m * 0.5), 0.55, at, col, 7.5, dl),
            hand_el(x, c, m * 6, 0.82, at, col, 4.5, dl + 350)]

def sweep_el(x, c, a0, a1, at, col="gold", fo=0.35, k=0.9, rv=False):
    """시계 판 c 위 부채꼴 칠(12시 0 · 시계 방향 a0 → a1 도) — 바늘이 지나간 자리"""
    cx, cy, r, _ = c
    X0, Y0 = to_dsl(x, (cx, cy))
    # DSL 의 A: 동쪽 0 · 시계 반대 + → 변환: 시계 방향 θ(12시 0) ↔ 90 − θ
    b0, b1 = 90 - a1, 90 - a0
    return {"k": "A", "x": X0, "y": Y0, "r": round(r * x.conv.s * k, 1), "a0": round(b0 % 360, 1), "a1": round(b1 % 360, 1),
            "f": col, "fo": fo, "c": col, "sw": 3, "at": at, "rv": 1 if not rv else 0}

def ring_el(x, pt, r, at, col="red", sw=4):
    X0, Y0 = to_dsl(x, pt)
    return {"k": "C", "x": X0, "y": Y0, "r": r, "c": col, "sw": sw, "at": at, "dr": 1}

# ── 해설지(지도서)의 그림 — 답이 채워진 그림에서 「답 칸」(옅은 회색 칠) 안의 것을 답과 함께 드러나게 ─────────────
def guide_regions(code, key="s.pdf"):
    """지도서 쪽마다 문항 자리 — 번호 동그라미(흰 굵은 숫자) 위 ~ 「정답」 칸 위. [(번호, 쪽, bbox)]"""
    from .pdfx import doc as _doc, page_data as _pd, lum as _lum
    d = _doc(code, key)
    out = []
    for pno in range(d.page_count):
        sp, paths, pr = _pd(code, pno, key)
        badges = sorted([s for s in sp if s.t.isdigit() and s.bold and _lum(s.rgb) > 0.9 and s.size >= 10], key=lambda s: s.y0)
        ans = sorted([s for s in sp if s.t.startswith("정답") and _lum(s.rgb) > 0.9], key=lambda s: s.y0)
        for b in badges:
            nxt = [a for a in ans if a.y0 > b.y1]
            if not nxt:
                continue
            out.append((int(b.t), pno + 1, (pr[0] + 20, b.y0 - 4, pr[2] - 20, nxt[0].y0 - 12)))
    # 번호가 1, 2, 3 … 차례로 이어지는 것만(다른 검은 칸 안의 흰 숫자는 뺀다)
    seq, want = [], 1
    for r in out:
        if r[0] == want:
            seq.append(r); want += 1
    return seq

def answer_cells(x, lo=0.84, hi=0.95):
    """옅은 회색으로 칠한 칸(지도서의 답 칸) — PDF 네모들"""
    from .pdfx import lum as _lum
    return [p.rect for p in x.R.paths if p.fill is not None and lo <= _lum(p.fill) <= hi and (p.rect[2] - p.rect[0]) > 6 and (p.rect[3] - p.rect[1]) > 6]

def _el_center(e):
    k = e["k"]
    if k == "T":
        return e["x"], e["y"] - e.get("z", 30) * 0.35
    if k in ("C", "D", "X", "A"):
        return e["x"], e["y"]
    if k in ("R", "I"):
        return e["x"] + e["w"] / 2, e["y"] + e["h"] / 2
    if k == "L":
        return (e["x"] + e["x2"]) / 2, (e["y"] + e["y2"]) / 2
    if k == "M":
        xs = [v for a in e["pl"] for v in a[0::2]]; ys = [v for a in e["pl"] for v in a[1::2]]
        return (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    if k == "P":
        xs = [q[0] for q in e["pts"]]; ys = [q[1] for q in e["pts"]]
        return (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    return None

def reveal_inside(fig, x, rects, at, unfill=True, stagger=120):
    """그림 요소 가운데 가운데점이 rects(PDF 네모) 안인 것 → at 때 나타나게(차례로 조금씩). 칸 자체(칠한 네모)는 칠만 지운다."""
    C = x.conv
    R = [(C.X(r[0]), C.Y(r[1]), C.X(r[2]), C.Y(r[3])) for r in rects]
    n = 0
    for e in fig["els"]:
        if e["k"] == "R" and e.get("f") and unfill and any(abs(e["x"] - r[0]) < 2 and abs(e["y"] - r[1]) < 2 for r in R):
            e.pop("f", None); e.pop("fo", None)
            continue
        c = _el_center(e)
        if c and any(r[0] - 1 <= c[0] <= r[2] + 1 and r[1] - 1 <= c[1] <= r[3] + 1 for r in R):
            if e["k"] == "R" and any(abs(e["x"] - r[0]) < 3 and abs(e["y"] - r[1]) < 3 for r in R):
                continue                                 # 칸 테두리는 문제 때부터
            e["at"] = at
            if stagger:
                e["dl"] = min(2400, n * stagger)
            n += 1
    return n

# ── 세로셈 그림(자리 칸 · 받아올림 · 받아내림) — 판서 한 줄(at) 동안 일의 자리부터 차례로 ─────────────────────
PLACE = ["일", "십", "백", "천", "만", "십만", "백만", "천만", "억"]
def vert(a, b, op, at=0, heads=True, unit=None, y0=150, step=300):
    """a op b (op "+" · "−") 세로셈 그림 요소 — 칸 수는 자리 수에 맞춰 줄인다"""
    res = a + b if op == "+" else a - b
    n = max(len(str(a)), len(str(b)), len(str(res)))
    dx = min(96, 560 / (n + 1))
    z = round(min(60, dx * 0.62))
    x_of = lambda p: 600 - dx * 0.6 - p * dx
    ra, rb, rl, rr = y0 + 80, y0 + 80 + dx * 1.15, y0 + 80 + dx * 1.15 + 32, y0 + 80 + dx * 2.3 + 30
    els = []
    if heads:
        for p in range(n):
            els.append({"k": "T", "x": round(x_of(p), 1), "y": y0, "s": PLACE[p], "z": 20 if len(PLACE[p]) > 1 else 24, "c": "soft"})
    for row, v in ((ra, a), (rb, b)):
        for i, ch in enumerate(reversed(str(v))):
            els.append({"k": "T", "x": round(x_of(i), 1), "y": round(row, 1), "s": ch, "z": z})
    els.append({"k": "T", "x": round(x_of(n - 1) - dx * 0.95, 1), "y": round(rb, 1), "s": op, "z": z})
    els.append({"k": "L", "x": round(x_of(n - 1) - dx * 1.3, 1), "y": round(rl, 1), "x2": round(x_of(0) + dx * 0.55, 1), "y2": round(rl, 1), "sw": 4})
    if unit:
        els.append({"k": "T", "x": round(x_of(0) + dx * 0.7, 1), "y": round(ra, 1), "s": unit, "z": round(z * 0.6), "a": "s", "c": "soft"})
    da = [int(ch) for ch in reversed(str(a))]
    db = [int(ch) for ch in reversed(str(b))]
    dr = [int(ch) for ch in reversed(str(res))]
    if op == "+":
        c = 0
        for p in range(n):
            s = (da[p] if p < len(da) else 0) + (db[p] if p < len(db) else 0) + c
            if p < len(dr):
                els.append({"k": "T", "x": round(x_of(p), 1), "y": round(rr, 1), "s": str(dr[p]), "z": z, "c": "gold", "at": at, "dl": p * step, "b": 700})
            c = 1 if s >= 10 else 0
            if c and p + 1 < n:
                els.append({"k": "T", "x": round(x_of(p + 1), 1), "y": round(ra - z * 0.95, 1), "s": "1", "z": round(z * 0.5), "c": "red", "at": at, "dl": p * step + 120, "b": 760})
    else:
        cur = da[:] + [0] * (n - len(da))
        for p in range(n):
            y = db[p] if p < len(db) else 0
            if cur[p] < y:
                q = p + 1
                while cur[q] == 0:
                    q += 1
                for r in range(q, p, -1):
                    old = cur[r]
                    cur[r] = (cur[r] - 1) if r == q else 9
                    els.append({"k": "X", "x": round(x_of(r), 1), "y": round(ra - z * 0.33, 1), "s": round(z * 0.38), "c": "red", "sw": 3, "at": at, "dl": p * step})
                    els.append({"k": "T", "x": round(x_of(r), 1), "y": round(ra - z * 0.95, 1), "s": str(cur[r]), "z": round(z * 0.48), "c": "red", "at": at, "dl": p * step + 100, "b": 760})
                cur[p] += 10
                els.append({"k": "T", "x": round(x_of(p) - dx * 0.32, 1), "y": round(ra - z * 0.95, 1), "s": "10", "z": round(z * 0.42), "c": "red", "at": at, "dl": p * step + 160, "b": 760})
            v = cur[p] - y
            if p < len(dr) and (p < len(dr)):
                els.append({"k": "T", "x": round(x_of(p), 1), "y": round(rr, 1), "s": str(v), "z": z, "c": "gold", "at": at, "dl": p * step + 220, "b": 700})
    return els

def needle(x, c, minlen=0.45):
    """눈금판 c 의 바늘 — 가운데를 지나거나 가운데에서 나가는 가장 긴 선의 끝 각(12시 0 · 시계 방향 도)"""
    cx, cy, r, _ = c
    best = None
    for p in x.R.paths:                                   # 가로로 누운 바늘은 분수 막대로 잘못 골라질 수 있어 길 전부에서
        if len(p.items) != 1 or p.items[0][0] != "l":
            continue
        a, b = p.items[0][1], p.items[0][2]
        # 가운데에서 선까지 거리
        dx, dy = b[0] - a[0], b[1] - a[1]
        L2 = dx * dx + dy * dy
        if L2 < 1:
            continue
        t = max(0, min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / L2))
        px, py = a[0] + t * dx, a[1] + t * dy
        if math.hypot(px - cx, py - cy) > 3.2:
            continue
        tip = a if math.hypot(a[0] - cx, a[1] - cy) > math.hypot(b[0] - cx, b[1] - cy) else b
        ln = math.hypot(tip[0] - cx, tip[1] - cy)
        if ln < r * minlen:
            continue
        if best is None or ln > best[1]:
            best = (math.degrees(math.atan2(tip[0] - cx, -(tip[1] - cy))) % 360, ln, tip, p)
    if best and best[3].tag == "bar":
        best[3].tag = "fig"                               # 그림에도 넣는다
        for cl in x.clusters:
            if best[3] not in cl["ps"] and cl["r"][0] <= cx <= cl["r"][2] and cl["r"][1] <= cy <= cl["r"][3]:
                cl["ps"].append(best[3]); break
    return best[:3] if best else None

def dial_ticks(x, c, inner=0.7, outer=1.05):
    """눈금판 c 의 눈금 — [(각, 길이)] 각 차례로"""
    cx, cy, r, _ = c
    out = []
    for p in x.fig_paths():
        if len(p.items) == 1 and p.items[0][0] == "l":
            a, b = p.items[0][1], p.items[0][2]
            da, db = math.hypot(a[0] - cx, a[1] - cy), math.hypot(b[0] - cx, b[1] - cy)
            if min(da, db) > inner * r and max(da, db) < outer * r:
                ang = math.degrees(math.atan2(a[0] - cx, -(a[1] - cy))) % 360
                out.append((round(ang, 2), abs(da - db)))
    return sorted(out)

# ── 조사: 수 · 분수 · 한글 끝 소리에 맞추기 ─────────────────────────────────────
#   8{4/9}(팔과 구분의 사) → 는 · 10(십) → 은 · 30(삼십) → 으로 · 7(칠, ㄹ 받침) → 로
_DIGIT_BAT = {"0": 21, "1": 8, "2": 0, "3": 16, "4": 0, "5": 0, "6": 1, "7": 8, "8": 8, "9": 0}   # 영 일 이 삼 사 오 육 칠 팔 구 (받침 번호, 0 = 없음, 8 = ㄹ)
_ZEROS_BAT = {1: 17, 2: 1, 3: 4}                                                                 # 십(ㅂ) 백(ㄱ) 천(ㄴ) · 만 이상(ㄴ)
_UNIT_BAT = {"mm": 0, "cm": 0, "m": 0, "km": 0, "mg": 16, "g": 16, "kg": 16, "t": 4, "mL": 0, "ml": 0, "L": 0, "l": 0, "kL": 0}
def _tail(s):
    s = re.sub(r"[\s)）」’'\"`]+$", "", str(s))
    m = re.search(r"(?<![A-Za-z])([A-Za-z]{1,2})$", s)            # 단위 글자는 읽는 소리로(그램 · 톤 · 미터 · 리터)
    if m and m.group(1) in _UNIT_BAT:
        return _UNIT_BAT[m.group(1)]
    m = re.search(r"\{(\d+(?:\.\d+)?)/\d+\}$", s)            # 분수는 분자를 나중에 읽는다
    if m:
        s = m.group(1)
    m = re.search(r"(\d+(?:\.\d+)?)$", s)
    if m:
        n = m.group(1)
        if "." in n:
            return _DIGIT_BAT[n[-1]]
        z = len(n) - len(n.rstrip("0"))
        if z == 0 or n == "0":
            return _DIGIT_BAT[n[-1]]
        return _ZEROS_BAT.get(z, 4)
    ch = s[-1] if s else "가"
    if "\u3131" <= ch <= "\u314e":                          # 낱자 ㄱ ㄴ ㄷ ㄹ … — 기역 · 니은 · 디귿 · 리을(받침 있음, ㄹ 은 ㄹ 받침)
        return 8 if ch == "ㄹ" else 1
    o = ord(ch) - 0xAC00
    if 0 <= o < 11172:
        return o % 28
    return 0
def jo(s, pair):
    """s 뒤에 받침에 맞는 조사 — pair: "은는" · "이가" · "을를" · "과와" · "으로" · "이에요" … (받침 있을 때, 없을 때)"""
    pairs = {"은는": ("은", "는"), "이가": ("이", "가"), "을를": ("을", "를"), "과와": ("과", "와"), "아야": ("아", "야"),
             "으로": ("으로", "로"), "이에요": ("이에요", "예요"), "이다": ("이다", "다")}
    a, b = pairs[pair]
    t = _tail(s)
    if pair == "으로" and t == 8:
        return str(s) + "로"
    return str(s) + (a if t else b)

def numline(lo, hi, at="q", y=330, x0=60, x1=600, z=30, sw=3, lab=True):
    """수직선 lo ~ hi (자연수 눈금) → (els, X) — X(v): 값 v 의 x"""
    n = hi - lo
    X = lambda v: round(x0 + (x1 - x0) * (float(v) - lo) / n, 1)
    els = [{"k": "L", "x": x0 - 24, "y": y, "x2": x1 + 24, "y2": y, "sw": sw, **({} if at == "q" else {"at": at})}]
    for v in range(lo, hi + 1):
        els.append({"k": "L", "x": X(v), "y": y - 12, "x2": X(v), "y2": y + 12, "sw": sw, **({} if at == "q" else {"at": at})})
        if lab:
            els.append({"k": "T", "x": X(v), "y": y + 48, "s": str(v), "z": z, **({} if at == "q" else {"at": at})})
    return els, X

# ── PDF 한 부분을 그대로 그림으로(래스터) — 자르기(clip)로 그린 그림처럼 길로 옮기기 어려운 것 ─────────────────────
def raster_fig(code, page, rect, key="q.pdf", dpi=200, box=(660, 680), pad=16, maxw=1100):
    """PDF 쪽(page, 1부터)의 rect 를 그림 요소 I 하나로 — 흰 바탕은 투명, 진하기만 테마 글자색으로(흑백 그림이 어두운 화면에서도 보이게)"""
    import base64, io
    from PIL import Image
    from .pdfx import doc as _doc
    import pymupdf
    pg = _doc(code, key)[page - 1]
    r = pymupdf.Rect(*rect)
    pix = pg.get_pixmap(dpi=dpi, clip=r, colorspace=pymupdf.csGRAY, alpha=False)
    im = Image.frombytes("L", (pix.width, pix.height), pix.samples)
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    out = Image.new("LA", im.size)
    out.putdata([(255, 255 - v) for v in im.getdata()])
    buf = io.BytesIO()
    out.save(buf, "PNG", optimize=True)
    w, h = rect[2] - rect[0], rect[3] - rect[1]
    s = min((box[0] - 2 * pad) / w, (box[1] - 2 * pad) / h)
    W, H = round(w * s, 1), round(h * s, 1)
    el = {"k": "I", "x": round((box[0] - W) / 2, 1), "y": round((box[1] - H) / 2, 1), "w": W, "h": H,
          "src": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()}
    conv = lambda px, py: (round(el["x"] + (px - rect[0]) * s, 1), round(el["y"] + (py - rect[1]) * s, 1))
    return {"kind": "dsl", "els": [el]}, conv, s

def cell_fig(c, x0, x1, smax=4.2, zmin=24, pad=2, box=None, off=(0, 0), y0=None, y1=None):
    """표의 한 칸(x0 ~ x1, 문항 자리 높이) 안의 길과 글자를 모두 그림으로 — 칸 안의 글(「옆면 둘레」 · 「a cm」)도 이름표.
    칸 테두리(가는 세로 · 가로 막대)는 뺀다. → (그림 DSL, Conv, 길 목록) · 그릴 것이 없으면 (None, None, [])"""
    from .figconv import Conv
    R, bb = c.x.R, list(c.it["bbox"])
    H = bb[3] - bb[1]                      # 칸 테두리 가늠은 문항 자리 전체 높이로
    if y0 is not None:
        bb[1] = y0
    if y1 is not None:
        bb[3] = y1
    def ok(p):
        r = p.rect
        if p.tag in ("bg", "sep", "badge", "pill"):
            return False
        cx, cy = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
        if not (x0 <= cx <= x1 and bb[1] - pad <= cy <= bb[3] + pad):
            return False
        w, h = r[2] - r[0], r[3] - r[1]
        return not ((w <= 2 and h >= H * 0.6) or (h <= 2 and w >= (x1 - x0) * 0.8))
    ps = [p for p in R.paths if ok(p)]
    sp = [s for s in R.spans if s.x0 >= x0 - pad and s.x1 <= x1 + pad and bb[1] - pad <= s.cy <= bb[3] + pad and s.t.strip()]
    if not ps:
        return None, None, []
    rs = [p.rect for p in ps] + [(s.x0, s.y0, s.x1, s.y1) for s in sp]
    kw = dict(wmax=box[0], hmax=box[1]) if box else {}
    C = Conv((min(r[0] for r in rs), min(r[1] for r in rs), max(r[2] for r in rs), max(r[3] for r in rs)), smax=smax, zmin=zmin, **kw)
    C.ox += off[0]; C.oy += off[1]
    els = [e for e in (C.path(p) for p in ps) if e]
    from .core import unit_fix, hide_names
    uf = (lambda t: t) if getattr(c.P.mod, "NO_UNIT_FIX", False) else unit_fix
    for s in sp:
        el = C.text(s.t.strip(), s.x0, s.y0, s.x1, s.y1, s.size, cy=s.cy)
        el["s"] = uf(hide_names(el["s"], c.P.who))
        els.append(el)
    return {"kind": "dsl", "els": els}, C, ps

def thin(pts, d=4.0):
    """꺾은선 점 줄이기 — 바로 앞에 남긴 점에서 d 보다 가까운 점은 뺀다(첫 점 · 끝 점은 남김)"""
    if len(pts) < 3:
        return pts
    out = [pts[0]]
    for p in pts[1:-1]:
        if math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) >= d:
            out.append(p)
    out.append(pts[-1])
    return out
