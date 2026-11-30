# 정비례 그래프 그리기 60 (9N8-HBH · 중1-1 · 권도예) — 관계식에 x 를 넣어 표를 채우고, 순서쌍을 점으로 찍어 원점을 지나는 직선으로 잇기
#   표의 x 값은 프린트 생성기(프로젝트 SRC-권도예-정비례그래프그리기60-사분면140-v1.py)의 규칙(분모로 정함)을 따른다.
#   그림: 좌표평면에 판서 줄마다 점이 하나씩 찍히고, 마지막에 원점을 지나는 직선.
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.coord import plane, fmt, walk
from p._lingraph import read_a, eq, line_el

FRAME = "mprint"
TITLE = "정비례 그래프 그리기 60"
SHORT = "정비례 그래프 그리기 60"
ICON = "📈"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "y = ax 에 x 를 넣어 표를 채우고, 점을 찍어 원점을 지나는 직선으로 잇기 — 정수 · 분수 a(60문항)."
STAGES = {1: "따라 그리기(정수)", 2: "흐린 점 따라 찍기", 3: "점 스스로 찍기", 4: "표 스스로 채우기", 5: "표 스스로 채우기(분수)"}

def xs_for(a):
    cand = {1: [-2, -1, 0, 1, 2], 2: [-4, -2, 0, 2, 4], 3: [-3, 0, 3]}[a.denominator]
    return [x for x in cand if abs(a * x) <= 5]

def num(v):
    v = Fr(v)
    return f"−{-v}" if v < 0 else str(v)

def solve(c):
    n = int(c.no)
    a = read_a(c.q)
    xs = xs_for(a)
    want = f"y={num(a)}x; y: " + ", ".join(num(a * x) for x in xs)
    need(c.ans0.strip() == want, f"답 {c.ans0} vs {want}")
    lines = []
    P = lambda v: fmt(v) if v >= 0 else f"({fmt(v)})"
    for x in xs:
        y = a * x
        lines.append(L(f"x = {fmt(x)}일 때 y = {fmt(a)} × {P(x)} = {fmt(y)}", f"점 ({fmt(x)}, {fmt(y)})"))
    lines.append(L("점들을 이으면 원점을 지나는 직선", "정비례 y = ax 의 그래프", nc=True))
    R = 5
    els, X, Y = plane(-R, R, lab=1)
    for i, x in enumerate(xs):
        els += walk(X, Y, x, a * x, i, col="red")
    els.append(line_el(X, Y, a, R, len(xs), col="blue", sw=5))
    q = f"정비례 관계 {eq(a)}에서 x의 값이 " + ", ".join(fmt(x) for x in xs) + "일 때 y의 값을 구해 표를 채우고, 그래프를 그리시오."
    ans = ", ".join(fmt(a * x) for x in xs) + " · 원점을 지나는 직선"
    return dict(st=(n - 1) // 12 + 1, q=q, plan="x 의 값을 관계식에 넣어 y 를 구하고, 순서쌍 (x, y)를 점으로 찍어 원점을 지나는 직선으로 이어요",
                lines=lines, ans=ans, chk=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
