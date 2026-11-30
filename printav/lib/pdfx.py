# printav — 프린트 PDF 의 문항 자리(bbox)를 읽는다: 글자(분수 · 대분수 · 위 첨자를 무대 수식 글자로) · 선과 칠(벡터 길) · 흐린 글씨
# 보관함 저장소(difnif/ashrainout_prints — 비공개)의 library/<코드>/{print.json, q.pdf, as.pdf …}를 읽는다.
#   PRINTS_REPO=<보관함 저장소 뿌리>(기본: 이 레포 옆 ../ashrainout_prints)
# 좌표는 PDF pt(왼쪽 위 0, 아래로 갈수록 y 가 커짐).
import os, json, re, math
import pymupdf as fitz

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PRINTS = os.environ.get("PRINTS_REPO") or os.path.abspath(os.path.join(ROOT, "..", "ashrainout_prints"))
LIB = os.path.join(PRINTS, "library")

def meta(code):
    with open(os.path.join(LIB, code, "print.json"), encoding="utf-8") as f:
        return json.load(f)

def has_file(code, key):
    return os.path.exists(os.path.join(LIB, code, key))

_DOCS = {}
def doc(code, key="q.pdf"):
    k = (code, key)
    if k not in _DOCS:
        _DOCS[k] = fitz.open(os.path.join(LIB, code, key))
    return _DOCS[k]

def rgb_of(c):
    """span 색(정수 0xRRGGBB) · 길 색(0~1 세 수) → (r, g, b) 0~1"""
    if c is None:
        return None
    if isinstance(c, int):
        return ((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
    c = tuple(c)
    if len(c) == 1:
        return (c[0], c[0], c[0])
    if len(c) == 4:            # CMYK
        k = c[3]
        return tuple((1 - min(1, x + k)) for x in c[:3])
    return c

def lum(c):
    if c is None:
        return 1.0
    r, g, b = c
    return 0.299 * r + 0.587 * g + 0.114 * b

def chroma(c):
    if c is None:
        return 0.0
    return max(c) - min(c)

class Span:
    __slots__ = ("t", "x0", "y0", "x1", "y1", "size", "rgb", "bold", "font", "used", "kind", "oy", "sa", "sb", "chars")
    def __init__(self, t, bb, size, rgb, bold, font, oy=None):
        self.t, (self.x0, self.y0, self.x1, self.y1), self.size, self.rgb, self.bold, self.font = t, bb, size, rgb, bold, font
        self.used, self.kind, self.sa, self.sb, self.chars = False, "span", False, False, None
        self.oy = oy if oy is not None else self.y1 - size * 0.22          # 글자 바탕선
    @property
    def cx(self): return (self.x0 + self.x1) / 2
    @property
    def cy(self): return self.oy - self.size * 0.33                       # 글자 몸의 가운데(바탕선 기준 — 글꼴마다 다른 줄 높이에 흔들리지 않게)
    @property
    def top(self): return self.oy - self.size * 0.74
    @property
    def faint(self): return lum(self.rgb) > 0.5 and chroma(self.rgb) < 0.2       # 흐린 글씨(따라 쓰기 · 예시 답)
    @property
    def colored(self): return chroma(self.rgb) >= 0.2
    def __repr__(self): return f"Span({self.t!r} {self.x0:.0f},{self.y0:.0f}-{self.x1:.0f},{self.y1:.0f} {self.size:.1f})"

class Path:
    """벡터 길 하나 — items: ('l', (x,y), (x,y)) · ('c', p0, p1, p2, p3) · ('re', (x0,y0,x1,y1)) · ('qu', (4점))"""
    __slots__ = ("items", "stroke", "fill", "w", "closed", "dash", "rect", "eo", "fo", "so", "tag")
    def __init__(self, d):
        self.items = []
        for it in d["items"]:
            k = it[0]
            if k == "l":
                self.items.append(("l", (it[1].x, it[1].y), (it[2].x, it[2].y)))
            elif k == "c":
                self.items.append(("c", (it[1].x, it[1].y), (it[2].x, it[2].y), (it[3].x, it[3].y), (it[4].x, it[4].y)))
            elif k == "re":
                r = it[1]
                self.items.append(("re", (r.x0, r.y0, r.x1, r.y1)))
            elif k == "qu":
                q = it[1]
                self.items.append(("qu", ((q.ul.x, q.ul.y), (q.ur.x, q.ur.y), (q.lr.x, q.lr.y), (q.ll.x, q.ll.y))))
        self.stroke = rgb_of(d.get("color"))
        self.fill = rgb_of(d.get("fill"))
        self.w = d.get("width") or 0
        self.closed = bool(d.get("closePath"))
        ds = d.get("dashes") or ""
        self.dash = bool(re.search(r"\[\s*[\d.]+", ds)) and "[] 0" not in ds
        r = d["rect"]
        self.rect = (r.x0, r.y0, r.x1, r.y1)
        self.eo = bool(d.get("even_odd"))
        self.fo = d.get("fill_opacity") if d.get("fill_opacity") is not None else 1
        self.so = d.get("stroke_opacity") if d.get("stroke_opacity") is not None else 1
        self.tag = None
    @property
    def w_(self): return self.rect[2] - self.rect[0]
    @property
    def h_(self): return self.rect[3] - self.rect[1]
    def __repr__(self): return f"Path({[i[0] for i in self.items][:6]} rect={tuple(round(v) for v in self.rect)} s={self.stroke and round(lum(self.stroke),2)} f={self.fill and round(lum(self.fill),2)})"

_IMGS = {}
def page_images(code, pno, key="q.pdf"):
    """쪽의 그림(래스터 — 줄 안에 든 그림도) — [{rect 보이는 자리, full 그림 전체 자리, data, ext, mask, clipped}]
    clipped: 그림 전체가 아니라 일부만 보인다(빗금 무늬 같은 채움 무늬를 모양대로 자른 것)"""
    k = (code, key, pno)
    if k not in _IMGS:
        pg = doc(code, key)[pno]
        out, seen = [], set()
        for b in pg.get_text("dict")["blocks"]:
            if b.get("type") != 1:
                continue
            x0, y0, x1, y1 = b["bbox"]
            if x1 - x0 < 1.5 or y1 - y0 < 1.5 or b.get("width", 0) < 2 or b.get("height", 0) < 2:
                continue
            a_, _, _, d_, e_, f_ = b["transform"]
            full = (e_, f_, e_ + a_, f_ + d_)
            r = tuple(round(v, 1) for v in (x0, y0, x1, y1))
            sig = (r, len(b.get("image") or b""))
            if sig in seen:
                continue
            seen.add(sig)
            clipped = abs(full[0] - x0) > 2 or abs(full[1] - y0) > 2 or abs(full[2] - x1) > 2 or abs(full[3] - y1) > 2
            out.append({"rect": r, "full": full, "data": b.get("image"), "ext": b.get("ext"), "mask": b.get("mask"), "clipped": clipped})
        _IMGS[k] = out
    return _IMGS[k]

def image_png(im, maxw=900, tint=None):
    """그림 하나 → (PNG 바이트, 색이 있나). tint="ink": 진하기를 투명도로(흰 바탕은 투명) — 화면 테마 색으로 칠할 가림막"""
    import io
    from PIL import Image
    pic = Image.open(io.BytesIO(im["data"]))
    pic = pic.convert("RGBA")
    if im.get("mask"):
        try:
            mk = Image.open(io.BytesIO(im["mask"])).convert("L").resize(pic.size)
            pic.putalpha(mk)
        except Exception:
            pass
    if pic.width > maxw:
        pic = pic.resize((maxw, round(pic.height * maxw / pic.width)), Image.LANCZOS)
    px = list(pic.getdata())
    colored = sum(1 for r, g, b, a in px if a > 40 and max(r, g, b) - min(r, g, b) > 60) > len(px) * 0.03
    if tint == "ink" and not colored:
        out = Image.new("LA", pic.size)
        out.putdata([(255, round((255 - (0.299 * r + 0.587 * g + 0.114 * b)) * a / 255)) for r, g, b, a in px])
        pic = out
    buf = io.BytesIO()
    pic.save(buf, "PNG", optimize=True)
    return buf.getvalue(), colored

def _inter(a, b, pad=0):
    return not (a[2] < b[0] - pad or a[0] > b[2] + pad or a[3] < b[1] - pad or a[1] > b[3] + pad)

def _inside(a, b, pad=0):
    return a[0] >= b[0] - pad and a[1] >= b[1] - pad and a[2] <= b[2] + pad and a[3] <= b[3] + pad

def _bold(sp):
    f = sp.get("font") or ""
    return bool(sp["flags"] & 16) or "Bold" in f or "Black" in f or "Heavy" in f or "SemiBold" in f

_PAGES = {}
def page_data(code, pno, key="q.pdf"):
    """쪽 하나의 글자 조각 · 길 (캐시)"""
    k = (code, key, pno)
    if k in _PAGES:
        return _PAGES[k]
    pg = doc(code, key)[pno]
    spans = []
    D = pg.get_text("rawdict")
    for b in D["blocks"]:
        for l in b.get("lines", []):
            # 줄 하나의 글자를 모두 늘어놓고(조각마다 글자 모양이 다를 수 있다) 끊는다:
            #   빈칸 글자 · 글자 사이가 벌어진 곳(빈칸) · 바탕선이 바뀐 곳(분자처럼 뜬 글자) · 글자 모양(크기 · 색 · 굵기)이 바뀐 곳
            chs = [(ch, sp) for sp in l["spans"] for ch in sp["chars"]]
            runs, cur = [], []
            def flush():
                nonlocal cur
                if cur:
                    runs.append(cur)
                cur = []
            for ch, sp in chs:
                c, oy = ch["c"], ch["origin"][1]
                if c.isspace():
                    flush()
                    runs.append(None)
                    continue
                if cur:
                    pc, psp = cur[-1]
                    if abs(oy - pc["origin"][1]) > 0.8 or psp["size"] != sp["size"] or psp["color"] != sp["color"] or _bold(psp) != _bold(sp):
                        flush()
                    elif ch["bbox"][0] - pc["bbox"][2] > sp["size"] * 0.22:
                        flush()
                        runs.append(None)
                cur.append((ch, sp))
            flush()
            # 빈칸으로 끊긴 같은 모양 · 같은 바탕선 조각은 다시 잇는다(낱말 사이 빈칸은 글자에 남긴다)
            merged, flags = [], []
            gap = False
            for r in runs:
                if r is None:
                    gap = True
                    if flags:
                        flags[-1][1] = True
                    continue
                if merged and gap:
                    pr = merged[-1]
                    (pc, psp), (fc, fsp) = pr[-1], r[0]
                    same = abs(pc["origin"][1] - fc["origin"][1]) <= 0.8 and psp["size"] == fsp["size"] and psp["color"] == fsp["color"] and _bold(psp) == _bold(fsp)
                    if same and fc["bbox"][0] - pc["bbox"][2] < fsp["size"] * 0.6:
                        merged[-1] = pr + [({"c": " ", "bbox": pc["bbox"], "origin": pc["origin"]}, psp)] + r
                        gap = False
                        continue
                merged.append(r)
                flags.append([gap, False])
                gap = False
            for r, (sb, sa) in zip(merged, flags):
                t = "".join(ch["c"] for ch, _ in r).strip()
                if not t:
                    continue
                sp = r[0][1]
                xs0 = [ch["bbox"][0] for ch, _ in r if not ch["c"].isspace()]
                xs1 = [ch["bbox"][2] for ch, _ in r if not ch["c"].isspace()]
                ys0 = [ch["bbox"][1] for ch, _ in r]; ys1 = [ch["bbox"][3] for ch, _ in r]
                bb = (min(xs0), min(ys0), max(xs1), max(ys1))
                S = Span(t, bb, sp["size"], rgb_of(sp["color"]), _bold(sp), sp["font"], r[0][0]["origin"][1])
                S.sb, S.sa = sb, sa
                S.chars = [(ch["c"], ch["bbox"][0], ch["bbox"][2]) for ch, _ in r if not ch["c"].isspace()]
                spans.append(S)
    # 흰 글씨가 같은 자리의 진한 글씨와 겹치면(글씨 테두리) 뺀다
    dark = [x for x in spans if lum(x.rgb) < 0.9]
    spans = [x for x in spans if lum(x.rgb) < 0.97 or not any(d.t == x.t and abs(d.x0 - x.x0) < 1 and abs(d.oy - x.oy) < 1 for d in dark)]
    paths = [Path(d) for d in pg.get_drawings()]
    _PAGES[k] = (spans, paths, (pg.rect.x0, pg.rect.y0, pg.rect.x1, pg.rect.y1))
    return _PAGES[k]

class Region:
    """문항 하나의 자리 — spans · paths 는 bbox 안(걸친 것 포함 · pad)"""
    def __init__(self, code, item, key="q.pdf", pad=0.5, bbox=None, page=None):
        self.code, self.item = code, item
        self.bbox = tuple(bbox or item["bbox"])
        self.page = (page or item["page"]) - 1
        spans, paths, prect = page_data(code, self.page, key)
        bb = self.bbox
        self.spans = [s for s in spans if _inter((s.x0, s.y0, s.x1, s.y1), bb, -min(2, (s.x1 - s.x0) / 2)) and bb[0] - 2 <= s.cx <= bb[2] + 2 and bb[1] - 2 <= s.cy <= bb[3] + 2]
        self.paths = [p for p in paths if _inter(p.rect, bb, pad) and not (p.rect[2] - p.rect[0] > (bb[2] - bb[0]) * 1.5 and p.rect[3] - p.rect[1] > (bb[3] - bb[1]) * 1.5)]
        for s in self.spans:
            s.used = False
        for p in self.paths:
            p.tag = None

    # ── 거르기 ──
    def bars(self, maxh=1.8, minw=3, maxw=120):
        """분수 막대 후보 — 얇은 가로 막대(칠한 네모 · 가로 선). 표의 칸 테두리(끝끼리 이어진 막대 · 세로 막대에 닿은 막대)는 뺀다"""
        thin = []
        for p in self.paths:
            if len(p.items) != 1:
                continue
            k = p.items[0][0]
            w, h = p.w_, p.h_
            if k == "re" and h <= maxh and minw <= w <= maxw and (p.fill is not None or p.stroke is not None):
                thin.append(p)
            elif k == "l" and h <= 0.6 and minw <= w <= maxw and p.stroke is not None and p.w <= 1.6:
                thin.append(p)
        vert = [p for p in self.paths if p.w_ <= 1.8 and p.h_ > 4 and len(p.items) == 1]
        out = []
        for p in thin:
            x0, y0, x1, y1 = p.rect
            cy = (y0 + y1) / 2
            row = any(q is not p and abs((q.rect[1] + q.rect[3]) / 2 - cy) < 0.8 and (abs(q.rect[0] - x1) < 1.6 or abs(q.rect[2] - x0) < 1.6) for q in thin)
            post = any(abs(v.rect[0] - x0) < 1.6 or abs(v.rect[2] - x1) < 1.6 for v in vert if v.rect[1] - 1.5 <= cy <= v.rect[3] + 1.5)
            if not row and not post:
                out.append(p)
        return out

    def text_lines(self, spans=None, bars=None, join_gap=0.28, faint=None, extra=None):
        """글자 조각 → 줄(위에서 아래로) — 분수 막대 위아래 조각은 {분자/분모}, 앞의 정수와 붙으면 대분수.
        faint: None 이면 모두 · True 면 흐린 글씨만 · False 면 흐린 글씨 빼고"""
        S = [s for s in (spans if spans is not None else self.spans)]
        if faint is not None:
            S = [s for s in S if s.faint == faint]
        B = bars if bars is not None else self.bars()
        toks = []
        used = set()
        for b in B:
            bx0, by0, bx1, by1 = b.rect
            bcy = (by0 + by1) / 2
            # 분자: 바탕선이 막대 바로 위 · 분모: 글자 머리가 막대 바로 아래 — 둘 다 막대 가운데에
            num = [s for s in S if id(s) not in used and bx0 - 3 <= s.cx <= bx1 + 3 and -1.5 <= by0 - s.oy <= s.size * 0.6 and s.x0 >= bx0 - s.size * 0.6 and s.x1 <= bx1 + s.size * 0.6]
            den = [s for s in S if id(s) not in used and bx0 - 3 <= s.cx <= bx1 + 3 and -1.5 <= s.top - by1 <= s.size * 0.6 and s.x0 >= bx0 - s.size * 0.6 and s.x1 <= bx1 + s.size * 0.6]
            if not num or not den:
                continue
            nw = max(s.x1 for s in num) - min(s.x0 for s in num)
            dw = max(s.x1 for s in den) - min(s.x0 for s in den)
            if (bx1 - bx0) > max(nw, dw) + max(s.size for s in num + den) * 2.2:
                continue                          # 막대가 글자보다 훨씬 넓으면 분수가 아니다(칸 테두리)
            for s in num + den:
                used.add(id(s))
            nt = _join(sorted(num, key=lambda s: s.x0))
            dt = _join(sorted(den, key=lambda s: s.x0))
            sz = max(s.size for s in num + den)
            toks.append(_Tok("{%s/%s}" % (nt, dt), bx0, min(s.y0 for s in num), bx1, max(s.y1 for s in den), sz, bcy, all(s.faint for s in num + den), "frac", num + den))
            b.tag = "bar"
        for s in S:
            if id(s) in used:
                continue
            toks.append(_Tok(s.t, s.x0, s.y0, s.x1, s.y1, s.size, s.cy, s.faint, "t", [s], s.sb, s.sa))
        toks += list(extra or [])
        # 줄 묶기 — 세로 가운데가 가까운 것끼리(분수는 막대 높이가 가운데)
        toks.sort(key=lambda t: (t.cy, t.x0))
        lines = []
        for t in toks:
            for L in lines:
                if abs(L["cy"] - t.cy) <= max(L["sz"], t.size) * 0.42 and not any(_hov(t, u) for u in L["toks"]):
                    L["toks"].append(t); L["cy"] = (L["cy"] * (len(L["toks"]) - 1) + t.cy) / len(L["toks"]); L["sz"] = max(L["sz"], t.size)
                    break
            else:
                lines.append({"cy": t.cy, "sz": t.size, "toks": [t]})
        out = []
        for L in sorted(lines, key=lambda L: L["cy"]):
            ts = sorted(L["toks"], key=lambda t: t.x0)
            out.append(Line(self.join_toks(ts, join_gap, L["cy"]), ts, L["cy"], L["sz"]))
        return out

    def join_toks(self, ts, join_gap=0.28, cy=None):
        """같은 줄 조각들 → 글자 — 위 첨자(작고 위에 뜬 숫자) · 대분수(정수 바로 뒤 분수) · 띄어쓰기"""
        ts = sorted(ts, key=lambda t: t.x0)
        if cy is None:
            cy = sum(t.cy for t in ts) / len(ts)
        s = ""
        prev = None
        for t in ts:
            txt = t.t
            if prev is not None:
                gap = t.x0 - prev.x1
                sup = t.kind == "t" and t.size < prev.size * 0.8 and t.cy < cy - prev.size * 0.18 and re.fullmatch(r"[0-9−\-]+", txt) and gap < prev.size * 0.3
                if sup:
                    txt = "^{" + txt + "}"
                elif t.kind == "frac" and prev.kind == "t" and re.search(r"\d$", prev.t) and gap < prev.size * 0.45:
                    pass                        # 대분수 — 붙여 쓴다
                elif gap > max(prev.size, t.size) * join_gap or ((prev.sa or t.sb) and gap > max(prev.size, t.size) * 0.12) or "box" in (t.kind, prev.kind):
                    s += " "
            s += txt
            prev = t
        return s

    def label(self):
        return str(self.item.get("no", ""))

class _Tok:
    __slots__ = ("t", "x0", "y0", "x1", "y1", "size", "cy", "faint", "kind", "spans", "sb", "sa")
    def __init__(self, t, x0, y0, x1, y1, size, cy, faint, kind, spans, sb=False, sa=False):
        self.t, self.x0, self.y0, self.x1, self.y1, self.size, self.cy, self.faint, self.kind, self.spans = t, x0, y0, x1, y1, size, cy, faint, kind, spans
        self.sb, self.sa = sb, sa

def _hov(a, b):
    """가로로 크게 겹치는 두 조각(위아래로 쌓인 것 — 같은 줄로 보지 않음)"""
    ov = min(a.x1, b.x1) - max(a.x0, b.x0)
    return ov > min(a.x1 - a.x0, b.x1 - b.x0) * 0.6

class Line:
    __slots__ = ("s", "toks", "cy", "size")
    def __init__(self, s, toks, cy, size):
        self.s, self.toks, self.cy, self.size = s, toks, cy, size
    @property
    def x0(self): return min(t.x0 for t in self.toks)
    @property
    def x1(self): return max(t.x1 for t in self.toks)
    @property
    def y0(self): return min(t.y0 for t in self.toks)
    @property
    def y1(self): return max(t.y1 for t in self.toks)
    @property
    def faint(self): return all(t.faint for t in self.toks)
    @property
    def bold(self): return any(sp.bold for t in self.toks for sp in t.spans)
    def __repr__(self): return f"Line({self.s!r} y={self.cy:.0f} x={self.x0:.0f}-{self.x1:.0f})"

def _join(spans):
    s, prev = "", None
    for t in spans:
        if prev is not None and t.x0 - prev.x1 > max(prev.size, t.size) * 0.28:
            s += " "
        s += t.t
        prev = t
    return s

# ── 해설 문서(as.pdf · s.pdf · a.pdf)에서 문항마다의 글 ──────────────────────────
def doc_lines(code, key):
    """문서 전체를 쪽 · 단(왼쪽 · 오른쪽) 차례로 줄 목록 — [(쪽, Line)]"""
    d = doc(code, key)
    out = []
    for pno in range(d.page_count):
        spans, paths, prect = page_data(code, pno, key)
        W = prect[2] - prect[0]
        R = Region.__new__(Region)
        R.code, R.item, R.bbox, R.page = code, {}, prect, pno
        R.spans, R.paths = spans, paths
        for s in spans:
            s.used = False
        lines = R.text_lines()
        # 두 단이면 단마다(가운데를 넘지 않는 줄들이 양쪽에 있으면)
        mid = prect[0] + W / 2
        left = [L for L in lines if L.x1 <= mid + 4]
        right = [L for L in lines if L.x0 >= mid - 4]
        if len(left) > 5 and len(right) > 5 and len(left) + len(right) >= len(lines) * 0.8:
            both = [L for L in lines if L not in left and L not in right]
            out += [(pno, L) for L in sorted(both + left, key=lambda L: L.cy)] + [(pno, L) for L in sorted(right, key=lambda L: L.cy)]
        else:
            out += [(pno, L) for L in lines]
    return out
