# printav — 수직선 그림(컬러 그림 DSL) · 무대 수 글자 — 절댓값(RP6NMW) · 수의 대소관계(FURXDS) 프린트 해설이 함께 쓴다 (2026-12-11)
#   프린트는 흑백이지만 해설은 색으로 그린다(frames/figdsl.jsx 의 팔레트 이름 — 다크 · 라이트가 알아서 바뀐다):
#     범위 띠 · 경계 teal(포함 ● 칠 · 빠짐 ○ 속 빈 동그라미) · 주어진 수 sky · 견주는 둘째 수 coral · 원점까지의 거리 gold(아래로 휜 화살)
#     답 coral(고리) · 지우는 후보 × red · 절댓값 조건처럼 덧붙는 범위 lilac(축 위 꺾쇠)
#   그림 칸 안 좌표(가로 40 ~ 620 이 축) — 해설 판이 글자 옆 빈자리에 맞춰 줄여 넣는다. 요소 at = 판서 줄(그 줄이 써질 때 그려짐).
import json, os, re
from fractions import Fraction as Fr
from math import floor, ceil

MI = "−"
NUM = r"[−+]?(?:\d+\{\d+/\d+\}|\{\d+/\d+\}|\d+(?:\.\d+)?)"     # −{7/3} · 2{1/3} · 1.7 · +5

_D = {}
def data(code):
    if code not in _D:
        _D[code] = json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))
    return _D[code]

# ── 수 글자 ────────────────────────────────────────────────────────────────
def val(t):
    t = str(t).strip()
    s = -1 if t[:1] in ("−", "-") else 1
    t = t.lstrip("−-+")
    m = re.fullmatch(r"(\d*)\{(\d+)/(\d+)\}", t)
    if m:
        return s * (int(m.group(1) or 0) + Fr(int(m.group(2)), int(m.group(3))))
    return s * Fr(t)

def jv(v):
    """자료 JSON 의 수(정수 · "p/q" · None)"""
    return None if v is None else Fr(v)

def vals(s):
    """「−5, 5」 → [Fr] (개 · 공백 무시)"""
    return [val(t) for t in re.findall(NUM, str(s))]

def absd(t):
    return str(t).strip().lstrip("−-+")

def neg(t):
    t = str(t).strip()
    if t in ("0", "+0"):
        return "0"
    return t[1:] if t[:1] in ("−", "-") else MI + t.lstrip("+")

def I(v):
    v = int(v)
    return (MI if v < 0 else "") + str(abs(v))

def _dec(a):
    a = Fr(a)
    k = 0
    while a.denominator != 1 and k < 8:
        a *= 10
        k += 1
    if a.denominator != 1:
        return None
    s = str(abs(int(a))).rjust(k + 1, "0")
    return (s[:-k] + "." + s[-k:]) if k else s

def form(v, like=""):
    """값 → 무대 글자 — like(문항에 쓰인 모양)를 따른다: 소수면 소수, 대분수면 대분수, 아니면 분수. 정수는 정수."""
    v = Fr(v)
    sg = MI if v < 0 else ""
    a = abs(v)
    if a.denominator == 1:
        return sg + str(int(a))
    if "." in str(like) and _dec(a) is not None:
        return sg + _dec(a)
    if re.search(r"\d\{", str(like)):
        w = a.numerator // a.denominator
        r = a - w
        return sg + (str(w) if w else "") + "{%d/%d}" % (r.numerator, r.denominator)
    return sg + "{%d/%d}" % (a.numerator, a.denominator)

def lst(vs, like=""):
    return ", ".join(form(v, like) for v in sorted(vs))

def has_bat(t):
    """보이는 모양으로 읽을 때 끝소리에 받침이 있나 — 분수는 분자, 대분수는 분수 부분 분자, 소수 · 정수는 끝 숫자"""
    t = str(t)
    m = re.search(r"\{(\d+)/(\d+)\}\s*$", t)
    d = int(m.group(1)) % 10 if m else int(re.findall(r"\d", t)[-1])
    return d in (0, 1, 3, 6, 7, 8)

def _bat_end(t):
    t = str(t).rstrip()
    return False if t.endswith("x") else has_bat(re.findall(NUM, t)[-1] if re.search(NUM + r"$", t) else t)

def eun(t): return f"{t}{'은' if has_bat(t) else '는'}"
def eul(t): return f"{t}{'을' if _bat_end(t) else '를'}"
def iga(t): return f"{t}{'이' if has_bat(t) else '가'}"
def wa(t):  return f"{t}{'과' if has_bat(t) else '와'}"

# ── 수직선 ─────────────────────────────────────────────────────────────────
class NL:
    """수직선 한 장. 요소는 층(base · band · arc · dot · text)으로 모았다가 fig() 에서 차례로 쌓는다.
    step: 눈금 간격(기본 1 — 가까운 두 수를 견줄 때는 zoom() 이 0.1 · 0.01 눈금으로 확대한 범위를 준다)."""
    def __init__(self, lo, hi, every=None, y=200, x0=40, x1=620, step=1):
        step = Fr(step)
        if step == 1:
            lo, hi = int(floor(lo)), int(ceil(hi))
            if hi - lo < 4:
                pad = (4 - (hi - lo) + 1) // 2
                lo, hi = lo - pad, hi + pad
        else:
            lo, hi = Fr(lo), Fr(hi)
        self.lo, self.hi, self.step, self.y, self.x0, self.x1 = lo, hi, step, y, x0, x1
        n = int((hi - lo) / step)
        self.n = n
        self.every = every or (1 if n <= 12 else 2 if n <= 24 else 5)
        self.layers = {k: [] for k in ("base", "band", "arc", "dot", "text")}
        self._base()

    def X(self, v):
        return round(self.x0 + (float(v) - float(self.lo)) * (self.x1 - self.x0) / float(self.hi - self.lo), 1)

    def has(self, v):
        return self.lo <= v <= self.hi

    def _base(self):
        y, B = self.y, self.layers["base"]
        B.append({"k": "L", "x": self.x0 - 30, "y": y, "x2": self.x1 + 30, "y2": y, "ar": 2, "sw": 3})
        for i in range(self.n + 1):
            k = self.lo + i * self.step
            x = self.X(k)
            whole = Fr(k).denominator == 1
            lab = i % self.every == 0 or k == 0 or (self.step < 1 and whole)
            h = 16 if k == 0 else 11 if lab else 7
            B.append({"k": "L", "x": x, "y": y - h, "x2": x, "y2": y + h, "sw": 4 if k == 0 else 3 if lab else 2})
            if lab:
                B.append({"k": "T", "s": I(k) if whole else form(k, "."), "x": x, "y": y + 46, "z": 24,
                          "c": "ink" if k == 0 or (self.step < 1 and whole) else "soft", "b": 700 if k == 0 else 600})

    # 범위 띠: a/b 가 None 이면 그쪽 끝까지(화살촉) · ac/bc 포함이면 ● 아니면 ○
    def band(self, a, ac, b, bc, at, col="teal", hl=1):
        y = self.y
        xa = self.X(a) if a is not None else self.x0 - 24
        xb = self.X(b) if b is not None else self.x1 + 24
        self.layers["band"].append({"k": "L", "x": xa, "y": y, "x2": xb, "y2": y, "c": col, "sw": 11, "o": 0.62, "at": at, "dr": 1, **({"hl": 1} if hl else {})})
        for v, side in ((a, -1), (b, 1)):
            if v is None:
                xe = xa if side < 0 else xb
                tip = xe + side * 16
                self.layers["band"].append({"k": "P", "pts": [[round(tip, 1), y], [round(xe - side * 4, 1), y - 13], [round(xe - side * 4, 1), y + 13]],
                                            "c": col, "f": col, "sw": 2, "at": at})
        for v, closed in ((a, ac), (b, bc)):
            if v is None:
                continue
            if closed:
                self.layers["dot"].append({"k": "D", "x": self.X(v), "y": y, "r": 11, "f": col, "at": at})
            else:
                self.layers["dot"].append({"k": "C", "x": self.X(v), "y": y, "r": 10, "c": col, "sw": 4.5, "f": "paper", "at": at})

    # 축 위 꺾쇠(덧붙는 조건 — |x| ≤ c 같은 것)
    def bracket(self, a, b, at, col="lilac", lab=None, up=46):
        y = self.y - up
        xa, xb = self.X(a), self.X(b)
        self.layers["band"].append({"k": "P", "pts": [[xa, y + 14], [xa, y], [xb, y], [xb, y + 14]], "z": 0, "c": col, "sw": 4, "at": at, "dr": 1})
        if lab:
            self.layers["text"].append({"k": "T", "s": lab, "x": round((xa + xb) / 2, 1), "y": y - 12, "z": 24, "c": col, "b": 700, "at": at})

    # 원점(또는 a)에서 b 까지의 거리 — 축 아래로 휜 화살 + 길이 글자
    def arc(self, a, b, at, col="gold", lab=None, depth=None):
        y = self.y + 14
        xa, xb = self.X(a), self.X(b)
        d = abs(xb - xa)
        h = depth or min(118, 46 + d * 0.22)
        pts = []
        for i in range(21):
            t = i / 20
            pts.append([round(xa + (xb - xa) * t, 1), round(y + 4 * h * t * (1 - t), 1)])
        self.layers["arc"].append({"k": "P", "pts": pts, "z": 0, "c": col, "sw": 4, "at": at, "dr": 1, "ar": 1})
        if lab:
            self.layers["text"].append({"k": "T", "s": lab, "x": round((xa + xb) / 2, 1), "y": round(y + h + 36, 1), "z": 28, "c": col, "b": 700, "at": at})

    def dot(self, v, at="q", col="sky", lab=None, r=11, high=False):
        """점 하나(+ 위 글자 — 글자 높이는 fig() 가 겹치지 않게 층을 나눠 정한다)"""
        x = self.X(v)
        self.layers["dot"].append({"k": "D", "x": x, "y": self.y, "r": r, "f": col, "at": at})
        if lab:
            self._label(x, lab, col, at)

    def hollow(self, v, at="q", col="soft", lab=None, high=False):
        x = self.X(v)
        self.layers["dot"].append({"k": "C", "x": x, "y": self.y, "r": 10, "c": col, "sw": 4, "f": "paper", "at": at})
        if lab:
            self._label(x, lab, col, at)

    def _label(self, x, lab, col, at):
        # 같은 자리 · 같은 글자(후보 → 답 색으로 다시 찍기)는 한 층에 겹쳐 둔다
        self.layers["text"].append({"k": "T", "s": lab, "x": x, "y": self.y - 28, "z": 28, "c": col, "b": 700, "at": at, "_lab": 1})

    def ring(self, v, at, col="coral"):
        self.layers["dot"].append({"k": "C", "x": self.X(v), "y": self.y, "r": 19, "c": col, "sw": 4, "at": at})

    def cross(self, v, at):
        self.layers["text"].append({"k": "X", "x": self.X(v), "y": self.y, "s": 16, "c": "red", "sw": 5, "at": at})

    def ints(self, vs, at, col="coral"):
        for v in vs:
            self.layers["dot"].append({"k": "D", "x": self.X(v), "y": self.y, "r": 9, "f": col, "at": at})

    def note(self, s, x, y, at, col="soft", z=24, a="m"):
        self.layers["text"].append({"k": "T", "s": s, "x": x, "y": y, "z": z, "c": col, "b": 700, "a": a, "at": at})

    def right_arrow(self, at, s="오른쪽으로 갈수록 큰 수"):
        """축 위 오른쪽 화살 — 「오른쪽일수록 크다」(높이는 fig() 가 점 글자 위로 맞춘다)"""
        y = self.y - 112
        self.layers["arc"].append({"k": "L", "x": self.x0 + 40, "y": y, "x2": self.x1 - 20, "y2": y, "c": "leaf", "sw": 4, "ar": 1, "at": at, "dr": 1, "_arrow": 0})
        self.layers["text"].append({"k": "T", "s": s, "x": (self.x0 + self.x1) / 2, "y": y - 16, "z": 24, "c": "leaf", "b": 700, "at": at, "_arrow": -16})

    def _place(self):
        """점 글자 높이 — 왼쪽부터 가장 낮은 층에(앞 글자와 가로로 겹치면 한 층 위로). 화살은 맨 위 글자 위로."""
        labs = sorted([e for e in self.layers["text"] if e.get("_lab")], key=lambda e: e["x"])
        levels, seen = [], {}
        for e in labs:
            key = (e["x"], e["s"])
            if key in seen:
                e["y"] = seen[key]
                continue
            w = lab_w(e["s"])
            a, b = e["x"] - w / 2 - 8, e["x"] + w / 2 + 8
            lv = 0
            while lv < len(levels) and any(not (b < p or a > q) for p, q in levels[lv]):
                lv += 1
            if lv == len(levels):
                levels.append([])
            levels[lv].append((a, b))
            e["y"] = self.y - (40 if "{" in e["s"] else 28) - lv * 58
            seen[key] = e["y"]
        top = min([e["y"] - (34 if "{" in e["s"] else 24) for e in labs], default=self.y - 40)
        ay = min(self.y - 112, top - 26)
        for k in ("arc", "text"):
            for e in self.layers[k]:
                if "_arrow" in e:
                    off = e.pop("_arrow")
                    e["y"] = ay + off
                    if e["k"] == "L":
                        e["y2"] = ay
        for e in labs:
            e.pop("_lab", None)

    def fig(self, must=False):
        self._place()
        els = [e for k in ("base", "band", "arc", "dot", "text") for e in self.layers[k]]
        return {"kind": "dsl", "els": els, **({"must": 1} if must else {})}

def lab_w(s, z=28):
    """점 글자 폭 어림(무대 글자 — 분수는 분자 · 분모 중 긴 쪽)"""
    m = re.fullmatch(r"([−+]?)(\d*)\{(\d+)/(\d+)\}", str(s))
    if m:
        return (0.62 * len(m.group(1)) + 0.6 * len(m.group(2)) + 0.5 * max(len(m.group(3)), len(m.group(4))) + 0.3) * z
    return 0.6 * len(str(s)) * z

def zoom(*vs, px=60):
    """가까운 수들이 보통 수직선(눈금 1)에서 px 보다 가깝게 붙으면 — 0.1(또는 0.01) 눈금으로 확대한 (lo, hi, step) · 아니면 None"""
    a, b = min(vs), max(vs)
    lo0, hi0 = span(*vs)
    if (b - a) / (hi0 - lo0) * 580 >= px:
        return None
    for step in (Fr(1, 10), Fr(1, 100)):
        lo = floor(a / step) * step - step
        hi = ceil(b / step) * step + step
        if (hi - lo) / step <= 14 and (b - a) / (hi - lo) * 580 >= px:
            return lo, hi, step
    return None

def span(*vs, pad=1, sym=False):
    """수들이 모두 들어가는 수직선 범위(정수) — sym 이면 원점 대칭"""
    xs = [float(v) for v in vs if v is not None] + [0.0]
    lo, hi = floor(min(xs)) - pad, ceil(max(xs)) + pad
    if sym:
        r = max(-lo, hi, 2)
        return -r, r
    return lo, hi

# ── 수직선의 범위 띠 → 부등호 글자 ─────────────────────────────────────────
def seg_text(seg, like=""):
    """[a, a포함, b, b포함] → 「−2 < x ≤ 3」 · 「x > 3」 · 「x ≤ −1」"""
    a, ac, b, bc = seg
    if a is None and b is None:
        return "x"
    if a is None:
        return f"x {'≤' if bc else '<'} {form(b, like)}"
    if b is None:
        return f"x {'≥' if ac else '>'} {form(a, like)}"
    return f"{form(a, like)} {'≤' if ac else '<'} x {'≤' if bc else '<'} {form(b, like)}"

def in_seg(v, seg):
    a, ac, b, bc = seg
    if a is not None and (v < a or (v == a and not ac)):
        return False
    if b is not None and (v > b or (v == b and not bc)):
        return False
    return True

def ends_text(seg, disp=None):
    """범위 띠의 두 끝 말 — 「−2 빠짐 ○ · 3 포함 ●」 · 「3 빠짐 ○ · 오른쪽 끝까지」"""
    a, ac, b, bc = seg
    f = lambda v: (disp or {}).get(v) or form(v)
    out = []
    out.append("왼쪽 끝까지" if a is None else f"{f(a)} {'포함 ●' if ac else '빠짐 ○'}")
    out.append("오른쪽 끝까지" if b is None else f"{f(b)} {'포함 ●' if bc else '빠짐 ○'}")
    return " · ".join(out)

def ineq_text(segs, disp=None):
    """범위 띠들 → 부등호 글자(둘이면 「또는」) — disp: 값 → 문항에 쓰인 모양"""
    out = []
    for a, ac, b, bc in segs:
        f = lambda v: (disp or {}).get(v) or form(v)
        if a is None and b is None:
            out.append("x")
        elif a is None:
            out.append(f"x {'≤' if bc else '<'} {f(b)}")
        elif b is None:
            out.append(f"x {'≥' if ac else '>'} {f(a)}")
        else:
            out.append(f"{f(a)} {'≤' if ac else '<'} x {'≤' if bc else '<'} {f(b)}")
    return " 또는 ".join(out)

def disp_of(*texts):
    """글자 속 수 → {값: 처음 쓰인 모양}"""
    d = {}
    for t in texts:
        for tok in re.findall(NUM, str(t)):
            d.setdefault(val(tok), tok.lstrip("+"))
    return d

# ── 말 → 범위 띠 (수의 대소관계 · 부등호) ───────────────────────────────────
def _alt(pairs):
    return "|".join(re.escape(k) for k, _ in sorted(pairs, key=lambda p: -len(p[0])))
ONE = [("보다 크다", ">"), ("보다 작다", "<"), (" 초과이다", ">"), (" 미만이다", "<"), (" 이상이다", "≥"), ("보다 작지 않다", "≥"),
       ("보다 크거나 같다", "≥"), (" 이하이다", "≤"), ("보다 크지 않다", "≤"), ("보다 작거나 같다", "≤")]
LEFT = [("보다 크고", "<"), (" 초과", "<"), (" 이상", "≤"), ("보다 작지 않고", "≤"), ("보다 크거나 같고", "≤"), (" 초과이고", "<"), (" 이상이고", "≤")]
RIGHT = [("보다 작다", "<"), (" 미만이다", "<"), (" 이하이다", "≤"), ("보다 크지 않다", "≤"), ("보다 작거나 같다", "≤")]
ORL = [("보다 작거나", "<"), (" 이하이거나", "≤"), (" 미만이거나", "<")]
ORR = [("보다 크다", ">"), (" 이상이다", "≥"), (" 초과이다", ">"), ("보다 크거나 같다", "≥")]
NOT = [(r"^({N}) 이상 ({N}) 미만이 아니다$", "<", "≥"), (r"^({N}) 이상 ({N}) 이하가 아니다$", "<", ">"),
       (r"^({N})보다 크고 ({N})보다 작은 수가 아니다$", "≤", "≥")]

def phrase(p):
    """「x는 …」의 … → dict(kind one|two|or|not|sign|abs, segs, a, b(글자), kw1, kw2, s1, s2). 못 읽으면 None"""
    p = p.strip().rstrip(".")
    m = re.fullmatch(rf"({NUM})({_alt(ONE)})", p)
    if m:
        a, kw = m.group(1), m.group(2)
        s = dict(ONE)[kw]
        va = val(a)
        seg = (va, s == "≥", None, False) if s in (">", "≥") else (None, False, va, s == "≤")
        return dict(kind="one", segs=[seg], a=a, kw1=kw.strip(), s1=s)
    m = re.fullmatch(rf"({NUM})({_alt(LEFT)}) ({NUM})({_alt(RIGHT)})", p)
    if m:
        a, k1, b, k2 = m.groups()
        s1, s2 = dict(LEFT)[k1], dict(RIGHT)[k2]
        return dict(kind="two", segs=[(val(a), s1 == "≤", val(b), s2 == "≤")], a=a, b=b, kw1=k1.strip(), kw2=k2.strip(), s1=s1, s2=s2)
    m = re.fullmatch(rf"({NUM})({_alt(ORL)}) ({NUM})({_alt(ORR)})", p)
    if m:
        a, k1, b, k2 = m.groups()
        s1, s2 = dict(ORL)[k1], dict(ORR)[k2]
        return dict(kind="or", segs=[(None, False, val(a), s1 == "≤"), (val(b), s2 == "≥", None, False)], a=a, b=b,
                    kw1=k1.strip(), kw2=k2.strip(), s1=s1, s2=s2)
    for pat, s1, s2 in NOT:
        m = re.fullmatch(pat.replace("{N}", NUM), p)
        if m:
            a, b = m.groups()
            return dict(kind="not", segs=[(None, False, val(a), s1 == "≤"), (val(b), s2 == "≥", None, False)], a=a, b=b, s1=s1, s2=s2)
    SIGN = {"양수이다": [(Fr(0), False, None, False)], "음수이다": [(None, False, Fr(0), False)],
            "음수가 아니다": [(Fr(0), True, None, False)], "양수가 아니다": [(None, False, Fr(0), True)],
            "0이 아니다": [(None, False, Fr(0), False), (Fr(0), False, None, False)]}
    if p in SIGN:
        return dict(kind="sign", segs=SIGN[p], word=p)
    m = re.fullmatch(rf"절댓값이 ({NUM}) 이상 ({NUM}) 미만이다", p)
    if m:
        A, B = val(m.group(1)), val(m.group(2))
        return dict(kind="abs", segs=[(-B, False, -A, True), (A, True, B, False)], c=m.group(1), c2=m.group(2), word="이상 미만")
    m = re.fullmatch(rf"절댓값이 ({NUM})(보다 작다|보다 크다| 이하이다| 이상이다)", p)
    if m:
        c, w = val(m.group(1)), m.group(2).strip()
        segs = {"보다 작다": [(-c, False, c, False)], "이하이다": [(-c, True, c, True)],
                "보다 크다": [(None, False, -c, False), (c, False, None, False)], "이상이다": [(None, False, -c, True), (c, True, None, False)]}[w]
        return dict(kind="abs", segs=segs, c=m.group(1), word=w)
    return None

# ── 프린트 해설 문항 마무리(등록 정보가 없는 사례 · 예시용 — 문항은 Ctx.finish) ──────────────────
def fin(P, r):
    from lib.core import AV, unit_fix
    fx = lambda v: unit_fix(AV.fixminus(v)) if isinstance(v, str) else v
    item = {"no": 0, "lab": r["lab"], "st": r["st"], "sub": P.mod.STAGES.get(r["st"], ""), "q": fx(r["q"]), "plan": fx(r["plan"]),
            "lines": [{k: fx(v) for k, v in ln.items()} for ln in r["lines"]], "ans": fx(r["ans"])}
    if r.get("fig"):
        item["fig"] = r["fig"]
    for ln in item["lines"]:
        if ln.pop("_nc", None):
            continue
        n, bad = AV.chain_check(ln["s"], mixed=True)
        P.checks += n
        for b in bad:
            P.errors.append(f"{r['lab']}: 계산 — {b}  [{ln['s']}]")
    return item

def plain_ans(s):
    """무대 글자 답 → 등록 정보의 꼴 — 「−2{1/3}」 → 「-2 1/3」 · 「{7/3}」 → 「7/3」"""
    s = re.sub(r"(\d)\{(\d+)/(\d+)\}", r"\1 \2/\3", str(s))
    s = re.sub(r"\{(\d+)/(\d+)\}", r"\1/\2", s)
    return s.replace("−", "-")

def common_line(pairs):
    """[(글자, 값)] → 「{7/3} = {35/15}, 2.4 = {36/15}」(통분 — 소수 · 대분수도 분수로) · 모두 정수거나 모두 소수면 None"""
    if all("." in t or Fr(v).denominator == 1 for t, v in pairs):       # 정수 · 소수끼리는 그대로 견준다
        return None
    from math import lcm
    L_ = 1
    for _, v in pairs:
        L_ = lcm(L_, Fr(v).denominator)
    out = []
    for t, v in pairs:
        n = Fr(v) * L_
        out.append(f"{t} = {MI if v < 0 else ''}{{{abs(int(n))}/{L_}}}")
    return ", ".join(out)

def cmp_line(pairs):
    """두 수를 견주기 좋게 바꾸는 줄(없으면 None) — ① 정수 · 소수끼리는 그대로 ② 소수가 끼어 있고 분수가 유한소수로 끝나면 분수 → 소수
    ③ 가분수는 대분수로 — 자연수 부분이 다르면 그것으로 끝 ④ 자연수 부분이 같으면 분수 부분만 통분"""
    if all("." in t or Fr(v).denominator == 1 for t, v in pairs):
        return None
    if any("." in t for t, _ in pairs) and all(_dec(abs(Fr(v))) is not None for _, v in pairs):
        return ", ".join(f"{t} = {form(v, '.')}" for t, v in pairs if "." not in t and Fr(v).denominator != 1)
    conv = [f"{t} = {form(v, '1{')}" for t, v in pairs if re.fullmatch(r"[−+]?\{\d+/\d+\}", t) and abs(Fr(v)) > 1]
    mags = [abs(Fr(v)) for _, v in pairs]
    wholes = [floor(m) for m in mags]
    if len(set(wholes)) > 1:
        return ", ".join(conv) or None
    parts = [m - w for m, w in zip(mags, wholes)]
    if any(p_ == 0 for p_ in parts):
        return ", ".join(conv) or None
    cl = common_line([("{%d/%d}" % (p_.numerator, p_.denominator), p_) for p_ in parts])
    return ", ".join(conv + ([cl] if cl else [])) or None

def check_pdf(c, *texts):
    """자료의 수(숫자 묶음)가 프린트의 그 문항 자리 글자에 다 있는지 — 자료가 그 프린트에서 왔는지"""
    from collections import Counter
    got = Counter(re.findall(r"\d+", " ".join(sp.t for sp in c.x.R.spans)))
    want = Counter(re.findall(r"\d+", " ".join(texts)))
    miss = [k for k, n in want.items() if got[k] < 1]
    if miss:
        from lib.core import Fail
        raise Fail(f"프린트 글에 수 {miss} 없음")
