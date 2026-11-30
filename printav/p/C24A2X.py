# 정비례 그래프 그리기 100 — 위의 점 200 변형 (C24-A2X · 중1-1 · 권도예)
#   1~40 상황 → 관계식 → 순서쌍 → 그래프(x ≥ 0) · 41~100 관계식 → 점 완성 → 그래프
#   관계식 · 점은 등록 정보의 답에서, 빈칸(x 자리인지 y 자리인지)은 발문의 「( 2 , □ )」 · 「( □ , 8 )」에서 읽는다.
#   그림: 좌표평면에 판서 줄마다 점이 찍히고(원점에서 가로 → 세로), 마지막에 원점을 지나는 직선.
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.core import join_lines
from lib.coord import plane, fmt, walk
from p._lingraph import eq, line_el

FRAME = "mprint"
TITLE = "정비례 그래프 그리기 100 — 위의 점 200 변형"
SHORT = "정비례 그래프 그리기 100"
ICON = "📐"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "상황에서 관계식 → 순서쌍 → 그래프(x ≥ 0), 관계식에 값을 넣어 점을 완성하고 원점을 지나는 직선 긋기(100문항)."
STAGES = {1: "상황 → 관계식 → 순서쌍 → 그래프", 2: "관계식 → 점 완성 → 그래프"}

def N(s):
    s = s.replace("−", "-").strip()
    m = re.fullmatch(r"(-?)\{(\d+)/(\d+)\}", s)
    if m:
        return Fr(int(m.group(2)), int(m.group(3))) * (-1 if m.group(1) else 1)
    return Fr(s)

def P(v):
    return fmt(v) if v >= 0 else f"({fmt(v)})"

def blanks(lines):
    """점 칸 줄들 → ['y' | 'x', 주어진 값] (차례대로)"""
    out = []
    for s in lines:
        m = re.search(r"\(\s*(−?[\d{}/]+)\s*,\s*□", s)
        if m:
            out.append(("y", N(m.group(1)))); continue
        m = re.search(r"□\s*,\s*(−?[\d{}/]+)\s*\)", s)
        if m:
            out.append(("x", N(m.group(1))))
    return out

def solve(c):
    n = int(c.no)
    ql = [l.s for l in c.x.lines()]
    a0 = c.ans0
    pts = [(Fr(x.replace("−", "-")), Fr(y.replace("−", "-"))) for x, y in re.findall(r"\((−?[\d/]+),(−?[\d/]+)\)", a0)]
    bl = blanks(ql)
    need(len(bl) == len(pts), f"빈칸 {bl} · 점 {pts}")
    for (w, v), (x, y) in zip(bl, pts):
        need((w == "y" and v == x) or (w == "x" and v == y), "빈칸과 점")
    lines, ats = [], []
    if n <= 40:
        m = re.match(r"y=(−?[\d/]+)x", a0)
        need(m, "관계식")
        a = Fr(m.group(1).replace("−", "-"))
        txt = []
        for s in ql:
            if re.match(r"y = □", s):
                break
            txt.append(s)
        situ = re.sub(r"^\d+\.\s*", "", join_lines(txt)).rstrip(",").strip()
        situ = c.text(situ)
        lines.append(L(f"x가 1 늘 때 y는 {fmt(a)}씩 → {eq(a)}", "x의 값이 2배, 3배 …면 y도 2배, 3배 …", nc=True))
        st = 1
        q = f"{situ}, ① x와 y 사이의 관계식을 쓰고 ② 순서쌍 " + ", ".join(f"({fmt(x)}, □)" if w == "y" else f"(□, {fmt(y)})" for (w, _), (x, y) in zip(bl, pts)) + "을 완성한 뒤 ③ 그래프를 그리시오. (x ≥ 0)"
    else:
        a = Fr(pts[0][1], pts[0][0]) if pts[0][0] else Fr(pts[1][1], pts[1][0])
        need(all(y == a * x for x, y in pts), "점이 그래프 위")
        st = 2
        q = f"{eq(a)}의 그래프 위의 점 " + ", ".join(f"({fmt(x)}, □)" if w == "y" else f"(□, {fmt(y)})" for (w, _), (x, y) in zip(bl, pts)) + "을 완성하고 그래프를 그리시오."
    lastv = fmt(pts[-1][1]) if bl[-1][0] == "x" else "□"
    pj = (jo(lastv, "을를")[len(lastv):]) if lastv != "□" else "를"
    q = q.replace(")을 완성", f"){pj} 완성")
    for (w, _), (x, y) in zip(bl, pts):
        ats.append(len(lines))
        if w == "y":
            lines.append(L(f"x = {fmt(x)} → y = {fmt(a)} × {P(x)} = {fmt(y)}", f"점 ({fmt(x)}, {fmt(y)})"))
        else:
            lines.append(L(f"y = {fmt(y)} → x = {P(y)} ÷ {P(a) if a.denominator == 1 else '{' + str(abs(a.numerator)) + '/' + str(a.denominator) + '}' if a > 0 else P(a)} = {fmt(x)}", f"점 ({fmt(x)}, {fmt(y)})"))
    if n <= 40:
        lines.append(L("원점과 두 점을 잇는 직선 (x ≥ 0)", "상황이라 x ≥ 0 인 부분만", nc=True))
    else:
        lines.append(L(f"원점을 지나고 오른쪽 {'위로' if a > 0 else '아래로'} 향하는 직선", "제1 · 3사분면" if a > 0 else "제2 · 4사분면", nc=True))
    # 그림
    els = []
    if n <= 40:
        ymax = max(y for _, y in pts)
        cands = [a, a / 2, 2 * a, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]
        ystep = next((Fr(s_) for s_ in cands if Fr(s_) > 0 and ymax / Fr(s_) <= 6 and all((y / Fr(s_)).denominator == 1 for _, y in pts)), None)
        need(ystep, "눈금")
        u = 80
        ox, oy = 110, 590
        X = lambda v: round(ox + float(v) * u, 1)
        Y = lambda v: round(oy - float(Fr(v) / ystep) * u, 1)
        for i in range(0, 7):
            els.append({"k": "L", "x": X(i), "y": oy, "x2": X(i), "y2": oy - 6 * u, "c": "faint", "sw": 1.5})
            els.append({"k": "L", "x": ox, "y": oy - i * u, "x2": X(6), "y2": oy - i * u, "c": "faint", "sw": 1.5})
            if i:
                els.append({"k": "T", "x": X(i), "y": oy + 28, "s": str(i), "z": 20, "c": "soft"})
                els.append({"k": "T", "x": ox - 12, "y": oy - i * u + 7, "s": fmt(i * ystep), "z": 20, "c": "soft", "a": "e"})
        els.append({"k": "L", "x": ox, "y": oy, "x2": X(6) + 20, "y2": oy, "sw": 3, "ar": 1})
        els.append({"k": "L", "x": ox, "y": oy, "x2": ox, "y2": oy - 6 * u - 20, "sw": 3, "ar": 1})
        els.append({"k": "T", "x": X(6) + 26, "y": oy + 26, "s": "x", "z": 26})
        els.append({"k": "T", "x": ox - 18, "y": oy - 6 * u - 8, "s": "y", "z": 26})
        els.append({"k": "T", "x": ox - 12, "y": oy + 26, "s": "O", "z": 20, "a": "e"})
        for k, (x, y) in enumerate(pts):
            els += walk(X, Y, x, y, ats[k], col="red", name=f"({fmt(x)}, {fmt(y)})")
        xe = min(Fr(6), Fr(6 * ystep) / a)
        els.append({"k": "L", "x": X(0), "y": Y(0), "x2": X(xe), "y2": Y(a * xe), "c": "blue", "sw": 5, "at": len(lines) - 1})
    else:
        R = 6
        els, X, Y = plane(-R, R, lab=1)
        for k, (x, y) in enumerate(pts):
            els += walk(X, Y, x, y, ats[k], col="red", name=f"({fmt(x)}, {fmt(y)})")
        els.append(line_el(X, Y, a, R, len(lines) - 1, col="blue", sw=5))
    ans = (f"{eq(a)} · " if n <= 40 else "") + ", ".join(f"({fmt(x)}, {fmt(y)})" for x, y in pts) + " · 그래프"
    plan = ("상황에서 x가 1 늘 때 y가 얼마씩 느는지 → y = ax · 값을 넣어 순서쌍 · 원점과 점을 잇기" if n <= 40
            else "x 를 알면 y = ax 에 넣고, y 를 알면 x = y ÷ a · 원점과 점을 지나는 직선")
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, chk=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
