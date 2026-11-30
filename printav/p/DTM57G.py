# 정비례 그래프가 지나는 사분면 140 (DTM-57G · 중1-1 · 권도예) — y = ax 의 그래프는 원점을 지나는 직선:
#   a > 0 → 오른쪽 위로 → 제1 · 3사분면 · a < 0 → 오른쪽 아래로 → 제2 · 4사분면. 그림: 좌표평면에 직선을 긋고 지나는 두 사분면을 칠한다.
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.coord import plane, fmt
from p._lingraph import read_a, eq, line_el

FRAME = "mprint"
TITLE = "정비례 그래프가 지나는 사분면 140"
SHORT = "정비례 사분면 140"
ICON = "↗️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "정비례 관계 y = ax 의 그래프가 지나는 사분면 — a 의 부호만 보면 돼요: 양수 → 제1 · 3사분면, 음수 → 제2 · 4사분면(140문항)."
STAGES = {1: "정수 a", 2: "분수 · 소수 a"}

def solve(c):
    n = int(c.no)
    a = read_a(c.q)
    dec = bool(re.search(r"\d\.\d", c.q))
    pos = a > 0
    ans = "제1사분면과 제3사분면" if pos else "제2사분면과 제4사분면"
    need(c.ans0.replace(" ", "") == ("1,3" if pos else "2,4"), "답")
    lines = [L(f"a = {fmt(a) if not dec else eq(a, True)[4:-1]} {'> 0 (양수)' if pos else '< 0 (음수)'}", "x 앞의 수의 부호만 봐요", nc=True),
             L(f"원점을 지나 오른쪽 {'위로' if pos else '아래로'} 향하는 직선", "y = ax 의 그래프", nc=True),
             L(f"→ {ans}", None, nc=True)]
    R = 6
    els, X, Y = plane(-R, R, lab=2)
    quads = [(1, 1, "제1사분면"), (-1, 1, "제2사분면"), (-1, -1, "제3사분면"), (1, -1, "제4사분면")]
    for sx, sy, nm in quads:
        on = (sx * sy > 0) == pos
        x0, y0 = (X(0) if sx > 0 else X(-R)), (Y(R) if sy > 0 else Y(0))
        els.append({"k": "T", "x": X(sx * R / 2), "y": Y(sy * R / 2) + 10, "s": nm, "z": 26, "c": "soft"})
        if on:
            els.append({"k": "R", "x": x0, "y": y0, "w": X(R) - X(0), "h": Y(0) - Y(R), "c": "none", "f": "gold", "fo": 0.22, "at": 2})
    els.append(line_el(X, Y, a, R, 1, col="red", sw=6))
    q = f"정비례 관계 {eq(a, dec)}의 그래프가 지나는 사분면을 모두 구하시오."
    return dict(st=1 if n <= 20 else 2, q=q, plan="y = ax 의 그래프 — a > 0 이면 제1 · 3사분면, a < 0 이면 제2 · 4사분면", lines=lines,
                ans=ans, chk=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
