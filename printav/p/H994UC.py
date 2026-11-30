# 예비중1 복습 프린트 96 (H99-4UC) — 수직선 위에서 자리 가늠하기: 빈칸의 수 · 오른쪽 → 왼쪽 이동 · 시계 반 바퀴 · 0 중심 · 다른 수 중심 반 바퀴
#   문항 수치와 고르기 번호는 프린트 생성기(프로젝트 SRC-예비중1-정수유리수60제-소인수분해40세트-v1.py)를 그대로 따라 만든다(같은 난수 씨앗 1030).
#   소인수분해 40세트(세트 1~40)는 등록 정보에 문항이 없어 넣지 않는다.
#   그림: 수직선(눈금 · 고르기 번호) 위에서 화살표로 옮겨 가고, 반 바퀴는 바늘이 중심을 돌아 반대쪽으로 넘어간다.
import math, random
from fractions import Fraction as Fr
from lib.kit import *

FRAME = "mprint"
TITLE = "예비중1 복습 — 수직선 위 자리 가늠 96"
SHORT = "예비중1 수직선 96"
ICON = "🧭"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:정수와 유리수", "m-int"
DESC = "정수와 유리수 대비 — 수직선의 빈칸 · 오른쪽 → 왼쪽 이동 · 시계 반 바퀴 · 0이나 다른 수를 중심으로 반 바퀴 돌리기(96문항)."
STAGES = {1: "수직선의 빈칸", 2: "오른쪽 → 왼쪽 이동", 3: "시계 반 바퀴", 4: "0을 중심으로 반 바퀴", 5: "다른 수를 중심으로 반 바퀴", 6: "섞어서"}
CIRC = "①②③④⑤⑥⑦⑧⑨⑩"

def fmt(v):
    v = Fr(v)
    s = "−" if v < 0 else ""
    a = abs(v)
    if a.denominator == 1:
        return s + str(a.numerator)
    return s + f"{float(a):.2f}".rstrip("0").rstrip(".")

# ── 프린트 생성기와 같은 자료 ─────────────────────────────────────────────────
T1 = [(-4, 8, 1, [0, 1], [3, 6]), (-5, 7, 1, [0, 1, 2], [5]), (-3, 9, 1, [0, 1], [4, 8]), (-5, 7, 1, [0, 1], [2, 6]),
      (-4, 8, 1, [0, 3], [1, 7]), (-6, 12, 2, [0, 2], [6, 10]), (-6, 12, 2, [0, 4], [2, 8]), (-10, 25, 5, [0, 5], [15, 25]),
      (-2, 4, Fr(1, 2), [0, 1], [Fr(1, 2), 3]), (-2, 4, Fr(1, 2), [0, 1, 2], [Fr(3, 2), Fr(7, 2)]), (-4, 8, 1, [0, 2], [3, 7]),
      (-5, 7, 1, [0, 1], [4]), (-3, 9, 1, [0, 1], [2, 9]), (-6, 12, 2, [0, 2], [4, 12]), (-6, 15, 3, [0, 3], [9, 15]),
      (-2, 4, Fr(1, 2), [0, 1], [Fr(5, 2), 4])]
T2 = [(2, 1, 4), (1, 2, 5), (3, 1, 6), (0, 2, 4), (4, 1, 7), (2, 3, 6), (1, 1, 3), (5, 2, 9), (3, 2, 7), (0, 1, 3),
      (4, 2, 8), (2, 2, 5), (1, 3, 7), (0, 3, 5), (3, 1, 5), (2, 1, 6)]
T3 = [3, 12, 9, 1, 6, 7, 11, 2, 5, 8, 4, 10, 6, 12, 9, 3]
T4 = [3, 1, 4, 2, 5, 2, 6, 1, 3, 4, 5, 6, 2, 4, 1, 3]
T5 = [(1, 3), (5, 2), (4, 1), (0, 2), (3, 1), (6, 4), (2, 3), (1, 2), (4, 2), (5, 3), (2, 1), (0, 3), (5, 4), (3, 4), (6, 3), (1, 4)]
T6 = [(2, 0, "반시계"), (1, 3, "시계"), (4, 0, "시계"), (5, 1, "반시계"), (3, 0, "반시계"), (0, 1, "시계"), (6, 0, "반시계"), (2, 4, "반시계"),
      (1, 0, "시계"), (3, 2, "시계"), (5, 0, "시계"), (4, 2, "반시계"), (2, 0, "시계"), (6, 3, "반시계"), (0, 2, "시계"), (4, 0, "반시계")]

def auto_range(vals, step, minticks=14):
    step = Fr(step)
    lo = min(vals) - step; hi = max(vals) + step
    lo = Fr(math.floor(lo / step)) * step; hi = Fr(math.ceil(hi / step)) * step
    while (hi - lo) / step < minticks:
        lo -= step
        if (hi - lo) / step < minticks:
            hi += step
    return lo, hi

def _data():
    rng = random.Random(1030)
    def choices_for(correct, extras):
        seen = []
        for c in [correct] + extras + [correct + 1, correct - 1, correct + 2, correct - 2, correct + 3, correct - 3]:
            c = Fr(c)
            if c not in seen:
                seen.append(c)
        return sorted([seen[0]] + rng.sample(seen[1:7], 4))
    D = {}
    for i, t in enumerate(T1, 1):
        D[f"1-{i}"] = dict(t=1, d=t)
    def ch(key, typ, a, end, extras, cc=None, dr=None, r=None, l=None):
        chs = choices_for(Fr(end), extras)
        vals = chs + [Fr(a), Fr(0)] + ([Fr(cc)] if cc is not None else [])
        lo, hi = auto_range(vals, 1, 11)
        D[key] = dict(t=typ, a=a, end=end, ch=chs, lo=lo, hi=hi, cc=cc, dr=dr, r=r, l=l, idx=chs.index(Fr(end)))
    for i, (a, r, l) in enumerate(T2, 1):
        ch(f"2-{i}", 2, a, a + r - l, [a, a + r], r=r, l=l)
    for i, st in enumerate(T3, 1):
        D[f"3-{i}"] = dict(t=3, st=st, opp=(st + 6 - 1) % 12 + 1)
    for i, a in enumerate(T4, 1):
        ch(f"4-{i}", 4, a, -a, [a, -a + 1, -a - 1], cc=0, dr="반시계")
    for i, (a, cc) in enumerate(T5, 1):
        ch(f"5-{i}", 5, a, 2 * cc - a, [a, -a, 2 * cc + a], cc=cc, dr="시계")
    for i, (a, cc, d) in enumerate(T6, 1):
        ch(f"6-{i}", 6, a, 2 * cc - a, [a, -a, 2 * cc + a], cc=cc, dr=d)
    return D
DATA = _data()

# ── 그림: 수직선 ─────────────────────────────────────────────────────────────
Y, XL, XR = 420, 40, 620

def axis(lo, hi, step, labels=()):
    lo, hi, step = Fr(lo), Fr(hi), Fr(step)
    X = lambda v: round(XL + float((Fr(v) - lo) / (hi - lo)) * (XR - XL), 1)
    els = [{"k": "L", "x": XL - 26, "y": Y, "x2": XR + 26, "y2": Y, "sw": 3, "ar": 2}]
    v = lo
    while v <= hi:
        big = v.denominator == 1 and (step >= 1 or v.denominator == 1)
        h = 14 if v.denominator == 1 else 9
        els.append({"k": "L", "x": X(v), "y": Y - h, "x2": X(v), "y2": Y + h, "sw": 3 if v.denominator == 1 else 2})
        v += step
    for v in labels:
        els.append({"k": "T", "x": X(v), "y": Y + 50, "s": fmt(v), "z": 30})
    return els, X

def fig_t1(d, ats):
    lo, hi, st, lab, bx = d
    els, X = axis(lo, hi, st, lab)
    for k, b in enumerate(bx):
        x = X(b)
        els.append({"k": "L", "x": x, "y": Y - 18, "x2": x, "y2": Y - 44, "d": 1, "sw": 2, "c": "soft"})
        els.append({"k": "R", "x": x - 40, "y": Y - 108, "w": 80, "h": 60, "rx": 8, "c": "gold", "sw": 3})
        a = ats[k]
        els.append({"k": "L", "x": X(0), "y": Y - 150 - 34 * k, "x2": x, "y2": Y - 150 - 34 * k, "c": "blue", "sw": 5, "ar": 1, "at": a})
        els.append({"k": "T", "x": x, "y": Y - 64, "s": fmt(b), "z": 34, "c": "gold", "at": a, "dl": 600})
    return els

def fig_move(D, ats):
    els, X = axis(D["lo"], D["hi"], 1, sorted(set([Fr(0), Fr(D["a"])] + ([Fr(D["cc"])] if D["cc"] is not None else []))))
    for i, v in enumerate(D["ch"]):
        els.append({"k": "T", "x": X(v), "y": Y - 34, "s": CIRC[i], "z": 30, "c": "soft"})
    a, end = D["a"], D["end"]
    if D["t"] == 2:
        m = a + D["r"]
        els.append({"k": "D", "x": X(a), "y": Y, "r": 11, "f": "red"})
        els.append({"k": "L", "x": X(a), "y": Y - 90, "x2": X(m), "y2": Y - 90, "c": "blue", "sw": 5, "ar": 1, "at": ats[0]})
        els.append({"k": "T", "x": (X(a) + X(m)) / 2, "y": Y - 104, "s": f"오른쪽 {D['r']}칸", "z": 24, "c": "blue", "at": ats[0]})
        els.append({"k": "L", "x": X(m), "y": Y - 150, "x2": X(end), "y2": Y - 150, "c": "green", "sw": 5, "ar": 1, "at": ats[1]})
        els.append({"k": "T", "x": (X(m) + X(end)) / 2, "y": Y - 164, "s": f"왼쪽 {D['l']}칸", "z": 24, "c": "green", "at": ats[1]})
        els.append({"k": "D", "x": X(end), "y": Y, "r": 12, "f": "gold", "at": ats[1], "dl": 700})
        return els
    cc = D["cc"]
    xc = X(cc)
    els.append({"k": "C", "x": xc, "y": Y, "r": 17, "c": "blue", "sw": 3})
    els.append({"k": "T", "x": xc, "y": Y + 96, "s": "중심", "z": 24, "c": "blue"})
    els.append({"k": "L", "x": xc, "y": Y, "x2": X(a), "y2": Y, "c": "red", "sw": 8})
    els.append({"k": "D", "x": X(a), "y": Y, "r": 11, "f": "red"})
    r = abs(X(a) - xc)
    east = a > cc
    ccw = D["dr"] == "반시계"
    if east == ccw:                     # 위로 돈다
        a0, a1 = 0, 180
    else:
        a0, a1 = 180, 360
    rv = 1 if (east and not ccw) or (not east and not ccw) else 0
    els.append({"k": "A", "x": xc, "y": Y, "r": round(r, 1), "a0": a0, "a1": a1, "c": "gold", "sw": 4, "f": "gold", "fo": 0.12, "rv": rv, "at": ats[0]})
    els.append({"k": "L", "x": xc, "y": Y, "x2": X(end), "y2": Y, "c": "gold", "sw": 8, "at": ats[0], "dl": 900})
    els.append({"k": "D", "x": X(end), "y": Y, "r": 12, "f": "gold", "at": ats[0], "dl": 1100})
    return els

def fig_clock(st, opp):
    cx, cy, R = 330, 330, 250
    els = [{"k": "C", "x": cx, "y": cy, "r": R, "sw": 4}]
    for k in range(60):
        a = math.radians(k * 6 - 90)
        r1 = R - (22 if k % 5 == 0 else 10)
        els.append({"k": "L", "x": round(cx + r1 * math.cos(a), 1), "y": round(cy + r1 * math.sin(a), 1),
                    "x2": round(cx + R * math.cos(a), 1), "y2": round(cy + R * math.sin(a), 1), "sw": 3 if k % 5 == 0 else 1.5})
    for n in range(1, 13):
        a = math.radians(n * 30 - 90)
        els.append({"k": "T", "x": round(cx + (R - 60) * math.cos(a), 1), "y": round(cy + (R - 60) * math.sin(a) + 12, 1), "s": str(n), "z": 36})
    hand = lambda n, col, at=None, dl=0: {"k": "L", "x": cx, "y": cy, "x2": round(cx + (R - 105) * math.cos(math.radians(n * 30 - 90)), 1),
                                         "y2": round(cy + (R - 105) * math.sin(math.radians(n * 30 - 90)), 1), "c": col, "sw": 9, "ar": 1,
                                         **({"at": at} if at is not None else {}), **({"dl": dl} if dl else {})}
    els.append(hand(st, "red"))
    th = 90 - 30 * st                     # DSL 각(동쪽 0 · 시계 반대 +)
    els.append({"k": "A", "x": cx, "y": cy, "r": 120, "a0": (th - 180) % 360, "a1": th % 360, "c": "blue", "sw": 5, "f": "blue", "fo": 0.12, "rv": 1, "at": 1})
    els.append(hand(opp, "gold", 1, 900))
    els.append({"k": "A", "x": cx, "y": cy, "r": 90, "a0": th % 360, "a1": (th + 180) % 360, "c": "green", "sw": 5, "f": "green", "fo": 0.12, "at": 2})
    els.append({"k": "D", "x": cx, "y": cy, "r": 10})
    return els

def solve(c):
    key = c.no
    D = DATA[key]
    t = D["t"]
    if t == 1:
        lo, hi, st, lab, bx = D["d"]
        lines, ats = [], []
        if st == 1:
            lines.append(L("눈금 한 칸 = 1", "0과 1 사이가 한 칸", nc=True))
        else:
            k = int(Fr(lab[1]) / Fr(st))
            lines.append(L(f"0과 {fmt(lab[1])} 사이가 {k}칸 → 한 칸 = {fmt(lab[1])} ÷ {k} = {fmt(st)}", "눈금 한 칸의 크기부터"))
        for b in bx:
            k = int(Fr(b) / Fr(st))
            ats.append(len(lines))
            lines.append(L(f"□: 0에서 오른쪽으로 {k}칸 → {fmt(st)} × {k} = {fmt(b)}" if st != 1 else f"□: 0에서 오른쪽으로 {k}칸 → {fmt(b)}",
                           "한 칸의 크기 × 칸 수" if st != 1 else None))
        q = "네모 칸에 알맞은 수를 쓰세요." + ("" if st == 1 else " (눈금 한 칸의 크기부터!)")
        ans = ", ".join(fmt(b) for b in sorted(bx))
        return dict(st=1, q=q, plan="0에서 몇 칸 떨어졌는지 세고, 한 칸의 크기를 곱해요", lines=lines, ans=ans,
                    fig={"kind": "dsl", "els": fig_t1(D["d"], ats), "must": 1})
    if t == 3:
        st, opp = D["st"], D["opp"]
        seq = lambda s, k: " → ".join(str((s + k * j - 1) % 12 + 1) for j in range(7))
        lines = [L("반 바퀴(180°) = 숫자 6칸", "한 바퀴 = 12칸 = 360°", nc=True),
                 L(f"시계 방향 6칸: {seq(st, 1)}", "↻", nc=True),
                 L(f"반시계 방향 6칸: {seq(st, -1)}", "↺", nc=True),
                 L(f"어느 쪽으로 돌려도 반 바퀴면 {opp}", "반 바퀴는 정반대 자리", nc=True)]
        q = f"바늘이 {jo(str(st), '을를')} 가리킵니다. 반 바퀴(180°) 돌리면 바늘 끝이 가리키는 수는? (시계 방향 · 반시계 방향 각각)"
        return dict(st=3, q=q, plan="반 바퀴 = 6칸 — 시계 방향 · 반시계 방향으로 6칸씩 세어 봐요", lines=lines, ans=f"{opp}, {opp}",
                    fig={"kind": "dsl", "els": fig_clock(st, opp), "must": 1})
    a, end, idx = D["a"], D["end"], D["idx"]
    lines = []
    if t == 2:
        r, l = D["r"], D["l"]
        lines.append(L(f"● = {a}", "출발하는 곳", nc=True))
        lines.append(L(f"오른쪽 {r}칸 → {a} + {r} = {a + r}", "오른쪽은 커져요"))
        lines.append(L(f"왼쪽 {l}칸 → {a + r} − {l} = {fmt(end)}", "왼쪽은 작아져요" if end >= 0 else f"0보다 왼쪽으로 {-end}칸 — 중학교에서는 {fmt(end)}로 써요"))
        ats = [1, 2]
        q = f"●에서 오른쪽 {r}칸 → 왼쪽 {l}칸 가면 어디에 도착할까요? (도착하는 곳의 번호)"
        plan = "오른쪽으로 가면 더하고, 왼쪽으로 가면 빼요"
    else:
        cc, dr = D["cc"], D["dr"]
        dist = abs(a - cc)
        side = "오른쪽" if a > cc else "왼쪽"
        other = "왼쪽" if a > cc else "오른쪽"
        lines.append(L(f"중심 {fmt(cc)}에서 ●({fmt(a)})까지 {side}으로 {dist}칸", "중심까지의 거리", nc=True))
        if cc == 0:
            lines.append(L(f"반 바퀴 → 반대쪽으로 {dist}칸 → {a} × (−1) = {fmt(end)}", "0을 중심으로 반 바퀴 = (−1)을 곱한 자리"))
        else:
            lines.append(L(f"반 바퀴 → {other}으로 {dist}칸 → {cc} {'−' if a > cc else '+'} {dist} = {fmt(end)}", "같은 거리만큼 반대쪽"))
        ats = [1]
        q = f"●이 바늘 끝입니다. 중심 {fmt(cc)}, {dr} 방향으로 반 바퀴(180°) 돌리면 어디에 도착할까요? (도착하는 곳의 번호)"
        plan = "중심까지의 거리를 반대쪽으로 그대로 옮겨요 — 시계 방향이든 반시계 방향이든 반 바퀴면 같은 곳"
    lines.append(L(f"도착한 곳 {fmt(end)} → {CIRC[idx]}", None, nc=True))
    return dict(st=t, q=q, plan=plan, lines=lines, ans=f"{CIRC[idx]} ({fmt(end)})", chk=str(idx + 1),
                fig={"kind": "dsl", "els": fig_move(D, ats), "must": 1})
