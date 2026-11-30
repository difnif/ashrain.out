# printav — 달력 · 요일 문제 도우미 (2학년 달력 프린트들)
# Park 의 달력 풀이(2026-10-27): 달력 전체를 그리지 않고, 주어진 날짜 · 요일을 메모한 뒤 이전 날짜는 위로 · 다음 날짜는 아래로
#   1주일씩 옮겨 가며 찾는다 — 숫자 · 동그라미 · 휘어진 화살표로. memo_fig 가 그 메모를 그림 DSL 로 그린다.
import math, re
from .kit import L

WD = "일월화수목금토"
DAYS = {1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31}

def doy(m, d, feb=28):
    return sum((DAYS[k] if k != 2 else feb) for k in range(1, m)) + d

def diff(m1, d1, m2, d2, feb=28, wrap=False):
    """(m1, d1) → (m2, d2) 의 날 수(뒤면 +). wrap: 다음 해로 넘어가면(12월 → 1월)"""
    a, b = doy(m1, d1, feb), doy(m2, d2, feb)
    if wrap and b < a:
        b += 365 if feb == 28 else 366
    return b - a

def add(m, d, k, feb=28):
    """(m, d) 에서 k 날 뒤(앞이면 −) → (m, d) (해를 넘으면 돌아간다)"""
    n = (doy(m, d, feb) - 1 + k) % (365 if feb == 28 else 366)
    for mm in range(1, 13):
        L_ = DAYS[mm] if mm != 2 else feb
        if n < L_:
            return mm, n + 1
        n -= L_
    raise ValueError

def wd_of(w0, k):
    return WD[(WD.index(w0) + k) % 7]

def md(m, d, show_m=True):
    return f"{m}월 {d}일" if show_m else f"{d}일"

def arc_pts(x0, y0, x1, y1, bend=50, n=14):
    """(x0, y0) → (x1, y1) 휘어진 화살 — 왼쪽(bend > 0)으로 부푼 2차 곡선 점들"""
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    dx, dy = x1 - x0, y1 - y0
    L_ = math.hypot(dx, dy) or 1
    nx, ny = -dy / L_, dx / L_
    cx, cy = mx + nx * bend, my + ny * bend
    out = []
    for i in range(n + 1):
        t = i / n
        x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1
        y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1
        out += [round(x), round(y)]
    return out

def month_note(nodes, sgn, feb=28):
    """주를 옮기며 달을 넘으면 그 달의 날 수 — 뒤로 가면 떠나는 달, 앞으로 가면 들어가는 달"""
    seen = []
    for (a, _), (b, _) in zip(nodes, nodes[1:]):
        if a != b:
            mm = a if sgn > 0 else b
            if mm not in seen:
                seen.append(mm)
    return "".join(f" · {mm}월은 {DAYS[mm] if mm != 2 else feb}일까지" for mm in seen)

def memo_fig(m1, d1, w1, m2, d2, feb=28, at0=0, wrap=False, k=None):
    """주어진 날(m1, d1, 요일 w1)에서 물은 날(m2, d2)까지 — 1주씩 위 · 아래로 옮기고, 남은 날은 옆으로.
    → (그림 요소, 판서 줄, 답 요일, 쓴 줄 수)"""
    if k is None:
        k = diff(m1, d1, m2, d2, feb, wrap)
    sgn = 1 if k >= 0 else -1
    weeks, rest = divmod(abs(k), 7)
    nodes = [(m1, d1)]
    cur = (m1, d1)
    for _ in range(weeks):
        cur = add(cur[0], cur[1], 7 * sgn, feb)
        nodes.append(cur)
    W = WD[(WD.index(w1)) % 7]
    target_w = wd_of(w1, k)
    # 배치: 달력처럼 — 이전 주는 위, 다음 주는 아래, 하루 전은 왼쪽, 하루 뒤는 오른쪽
    n = len(nodes)
    step = min(150, 560 / max(1, n - 1)) if n > 1 else 0
    X0 = 330 if not rest else (430 if sgn < 0 else 230)
    top = 60 + (680 - 120 - step * (n - 1)) / 2
    ys = [top + i * step for i in range(n)] if sgn > 0 else [top + (n - 1 - i) * step for i in range(n)]
    els, lines = [], []
    at = at0
    BW_, BH_ = 200, 76
    def node(x, y, m, d, w, at, col=None):
        e = [{"k": "R", "x": x - BW_ / 2 - 30, "y": y - BH_ / 2, "w": BW_, "h": BH_, "rx": 16, "c": col or "soft", "sw": 3, "at": at},
             {"k": "T", "x": x - 30, "y": y + 14, "s": md(m, d, True), "z": 40, "at": at}]
        if w:
            e += [{"k": "C", "x": x + 108, "y": y, "r": 36, "c": col or "teal", "sw": 4, "at": at, "dr": 1},
                  {"k": "T", "x": x + 108, "y": y + 14, "s": w, "z": 40, "b": 760, "at": at}]
        return e
    els += node(X0, ys[0], m1, d1, w1, "q" if at0 == 0 else at0)
    if weeks:
        for i in range(1, n):
            (pm, pd), (cm, cd) = nodes[i - 1], nodes[i]
            y0, y1 = ys[i - 1], ys[i]
            xa = X0 - BW_ / 2 - 36
            pts = arc_pts(xa, y0 + (BH_ / 2 - 10) * sgn, xa, y1 - (BH_ / 2 - 10) * sgn, bend=min(70, step * 0.45) * sgn)
            els += [{"k": "M", "pl": [pts], "c": "coral", "sw": 4, "ar": 1, "at": at, "dr": 1},
                    {"k": "T", "x": xa - min(70, step * 0.45) - 14, "y": (y0 + y1) / 2 + 12, "s": "+7" if sgn > 0 else "−7", "z": 34, "c": "coral", "a": "e", "at": at, "b": 760}]
            els += node(X0, y1, cm, cd, w1, at)
        last = nodes[-1]
        mon = month_note(nodes, sgn, feb)
        lines.append(L(f"{md(m1, d1)}({w1})에서 {'아래로' if sgn > 0 else '위로'} 1주씩 {weeks}번 → {md(*last)}({w1})", "같은 요일은 7일마다" + mon))
        at += 1
    else:
        last = nodes[-1]
    if rest:
        ly = ys[-1]
        X1 = X0 + 330 * sgn
        if sgn > 0:
            x_from, x_to = X0 + 150, X1 - BW_ / 2 - 34
        else:
            x_from, x_to = X0 - BW_ / 2 - 34, X1 + 150
        pts = arc_pts(x_from, ly - BH_ / 2 - 4, x_to, ly - BH_ / 2 - 4, bend=-46 if sgn > 0 else 46)
        lab = (f"+{rest}" if sgn > 0 else f"−{rest}") + "일"
        els += [{"k": "M", "pl": [pts], "c": "coral", "sw": 4, "ar": 1, "at": at, "dr": 1},
                {"k": "T", "x": (x_from + x_to) / 2, "y": ly - BH_ / 2 - 60, "s": lab, "z": 34, "c": "coral", "at": at, "b": 760}]
        els += node(X1, ly, m2, d2, target_w, at, col="gold")
        steps = []
        mm, dd = last
        for i in range(rest):
            mm, dd = add(mm, dd, sgn, feb)
            steps.append(f"{dd}일" if mm == last[0] else md(mm, dd))
        word = ("하루 뒤" if sgn > 0 else "하루 전") if rest == 1 else (f"{rest}일 뒤" if sgn > 0 else f"{rest}일 전")
        if (m2 != last[0]) and sgn > 0:
            steps.insert(0, f"{last[0]}월은 {DAYS[last[0]] if last[0] != 2 else feb}일까지:")
        lines.append(L(f"{md(*last)}({w1})의 {word} → {md(m2, d2)}({target_w})",
                       (", ".join(steps) + " — 요일도 하나씩 " + ("넘겨요" if sgn > 0 else "거꾸로")) if rest > 1 else ("요일도 하나 넘겨요" if sgn > 0 else "요일도 하나 거꾸로")))
        at += 1
    else:
        for e in els[-4:]:
            if e["k"] in ("R", "C"):
                e["c"] = "gold"
    return els, lines, target_w, at - at0

# ── 그림 속 달력(프린트에서 옮긴 그림 DSL) 읽기 · 표시 ──────────────────────────
class CalFig:
    """그림 DSL 의 달력 — 요일 머리(T 일 … 토) · 칸(R) · 날짜(T 숫자)"""
    def __init__(self, els):
        self.els = els
        hs = [e for e in els if e["k"] == "T" and e["s"] in list(WD)]
        hs.sort(key=lambda e: e["x"])
        self.heads = hs
        self.col_x = [e["x"] for e in hs[:7]]
        self.strip = len(hs) >= 14
        Rs = [e for e in els if e["k"] == "R"]
        self.cells = Rs
        self.cw = sorted(e["w"] for e in Rs)[len(Rs) // 2] if Rs else 70
        hy = hs[0]["y"] if hs else 0
        rows = {}
        for e in Rs:
            cy = e["y"] + e["h"] / 2
            if hs and e["y"] <= hy <= e["y"] + e["h"] + 4:
                continue                                  # 요일 머리 칸
            rows.setdefault(round(cy / 4), []).append(e)
        self.rows = [sorted(v, key=lambda e: e["x"]) for k, v in sorted(rows.items())]
        self.ch = (self.rows[0][0]["h"] if self.rows else 50)
        self.dates = {}
        for e in els:
            if e["k"] == "T" and re.fullmatch(r"\d{1,2}", e["s"]):
                self.dates.setdefault(int(e["s"]), e)
    def col_of(self, x):
        return min(range(len(self.col_x)), key=lambda j: abs(self.col_x[j] - x))
    def wd_of_date(self, d):
        e = self.dates.get(d)
        return WD[self.col_of(e["x"])] if e else None
    def anchor(self):
        """보이는 날짜 하나와 그 요일 — (d, 요일 글자)"""
        d = min(self.dates)
        return d, self.wd_of_date(d)
    def ring(self, d, at, col="red", dl=0):
        e = self.dates[d]
        z = e.get("z", 30)
        el = {"k": "C", "x": e["x"], "y": round(e["y"] - z * 0.36, 1), "r": round(max(z * 0.82, 22), 1), "c": col, "sw": 4, "at": at, "dr": 1}
        if dl:
            el["dl"] = dl
        return el
    def row_y(self, i):
        """i 번째 날짜 줄의 가운데 y (보이는 줄을 넘으면 같은 간격으로 이어서)"""
        if not self.rows:
            return 0
        if i < len(self.rows):
            r = self.rows[i][0]
            return r["y"] + r["h"] / 2
        last = self.rows[-1][0]
        return last["y"] + last["h"] / 2 + (i - len(self.rows) + 1) * self.ch
    def row_of_y(self, y):
        best, bi = 1e9, 0
        for i in range(len(self.rows)):
            v = abs(self.row_y(i) - (y - 12))
            if v < best:
                best, bi = v, i
        return bi
    def ghost(self, row, col, text, at, col_ink="soft", dl=0, gold=False):
        """보이지 않는 칸에 이어 그린 칸(점선) + 날짜"""
        cx, cy = self.col_x[col], self.row_y(row)
        w, h = self.cw - 6, self.ch - 6
        out = [{"k": "R", "x": round(cx - w / 2, 1), "y": round(cy - h / 2, 1), "w": round(w, 1), "h": round(h, 1), "rx": 6,
                "c": "gold" if gold else col_ink, "d": 1, "sw": 2.5, "at": at},
               {"k": "T", "x": cx, "y": round(cy + 11, 1), "s": str(text), "z": 30, "at": at, "b": 760 if gold else 600,
                **({"c": "gold"} if gold else {})}]
        if dl:
            for e in out:
                e["dl"] = dl
        return out
    def write(self, row, col, text, at, dl=0, col_ink=None):
        cx, cy = self.col_x[col], self.row_y(row)
        e = {"k": "T", "x": cx, "y": round(cy + 11, 1), "s": str(text), "z": 30, "at": at, "b": 700}
        if col_ink:
            e["c"] = col_ink
        if dl:
            e["dl"] = dl
        return e
