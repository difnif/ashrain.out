# 원뿔대의 전개도에서 모르는 길이 50 (7HM-WVB · 중1-2) — 안쪽 호 = 작은 밑면의 둘레(2πr) · 바깥쪽 호 = 큰 밑면의 둘레(2πR) · 양쪽 모선은 같다
#   발문은 오른쪽 칸 글(• 풀이 가이드 줄은 빼고) · 그림은 왼쪽 칸 전개도를 옮기고, 판서 줄마다 안쪽 호 + 작은 원(빨강) · 바깥쪽 호 + 큰 원(파랑) · 모선(노랑)을 짝지어 칠한다.
import math, re
from lib.kit import *
from lib.core import join_lines
from lib.figconv import circle_of

FRAME = "mprint"
TITLE = "원뿔대의 전개도에서 모르는 길이 50"
SHORT = "원뿔대 전개도 50"
ICON = "🧁"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-2:입체도형", "m-solid"
DESC = "원뿔대의 전개도 — 안쪽 호 = 작은 밑면의 둘레, 바깥쪽 호 = 큰 밑면의 둘레, 양쪽 모선은 같다 · 중심각 · 옆면의 둘레까지(50문항)."
STAGES = {1: "기본 구성 — 모선과 반지름", 2: "작은 밑면 → 안쪽 호", 3: "큰 밑면 → 바깥쪽 호", 4: "두 호를 함께", 5: "안쪽 호 → 작은 밑면의 반지름",
          6: "바깥쪽 호 → 큰 밑면의 반지름", 7: "두 호 → 두 반지름", 8: "원뿔대와 전개도 비교", 9: "원뿔을 잘라 만든 원뿔대", 10: "중심각으로 호의 길이",
          11: "중심각으로 밑면의 반지름", 12: "옆면의 둘레", 13: "종합 — 중심각 · 회전체"}
PLAN = {1: "전개도에서 옆면의 양 끝 선분 = 원뿔대의 모선 · 두 원 = 두 밑면",
        2: "안쪽 호의 길이 = 작은 밑면의 둘레 = 2π × (작은 반지름)",
        3: "바깥쪽 호의 길이 = 큰 밑면의 둘레 = 2π × (큰 반지름)",
        4: "안쪽 호 = 2π × (작은 반지름) · 바깥쪽 호 = 2π × (큰 반지름)",
        5: "안쪽 호 = 2π × (작은 반지름) — 거꾸로 반지름 구하기",
        6: "바깥쪽 호 = 2π × (큰 반지름) — 거꾸로 반지름 구하기",
        7: "두 호를 각각 2π × (반지름)으로 놓고 반지름 구하기",
        8: "윗면 → 작은 원 · 아랫면 → 큰 원 · 모선 → 옆면의 양 끝 선분",
        9: "큰 원뿔의 모선 = 잘라 낸 작은 원뿔의 모선 + 원뿔대의 모선",
        10: "부채꼴의 호 = 2π × (부채꼴의 반지름) × {(중심각)/360}",
        11: "중심각으로 구한 호의 길이 = 밑면의 둘레(2π × 반지름)",
        12: "옆면의 둘레 = 안쪽 호 + 바깥쪽 호 + 양쪽 모선",
        13: "중심각 → 호의 길이 → 밑면의 반지름 · 회전체는 반지름과 모선부터"}

IN, OUT, SIDE = "in", "out", "side"
def l(s, memo=None, hl=None, nc=False):
    d = L(s, memo, nc=nc)
    if hl:
        d["_hl"] = hl
    return d

arc_in = lambda r: l(f"x = 2π × {r} = {2 * r}π", "안쪽 호 = 작은 밑면의 둘레", IN)
arc_out = lambda R: l(f"x = 2π × {R} = {2 * R}π", "바깥쪽 호 = 큰 밑면의 둘레", OUT)
def back(a, who, v, var="x"):
    return [l(f"2π × {var} = {a}π", ("안쪽 호 = 작은 밑면의 둘레" if who == IN else "바깥쪽 호 = 큰 밑면의 둘레"), who),
            l(f"{var} = {{{a}π/2π}} = {v}", "양쪽을 2π로 나눠요", who)]

S = {
    1: [l("전개도를 접으면 양 끝 선분(모선)이 맞닿아요", None, SIDE, nc=True), l("x = 6", "왼쪽 모선과 길이가 같아요", SIDE, nc=True)],
    2: [l("x = 원뿔대의 모선 = 8", "옆면의 양 끝 선분 = 모선", SIDE)],
    3: [l("x = 4 (작은 밑면의 반지름), y = 7 (큰 밑면의 반지름)", "모선 9 cm는 쓰지 않아요", "both", nc=True), l("x + y = 4 + 7 = 11")],
    4: [l("x = 6 ÷ 2 = 3, y = 10 ÷ 2 = 5", "반지름 = 지름 ÷ 2", "both"), l("x + y = 3 + 5 = 8")],
    5: [arc_in(2)], 6: [arc_in(3)], 7: [arc_in(4)],
    8: [l("작은 밑면의 반지름 = 10 ÷ 2 = 5", "지름의 반"), arc_in(5)],
    9: [arc_out(5)], 10: [arc_out(6)], 11: [arc_out(7)],
    12: [l("큰 밑면의 반지름 = 16 ÷ 2 = 8", "지름의 반"), arc_out(8)],
    13: [l("x = 2π × 2 = 4π", "안쪽 호 = 작은 밑면의 둘레", IN), l("y = 2π × 5 = 10π", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("x + y = 4π + 10π = 14π")],
    14: [l("x = 2π × 3 = 6π", "안쪽 호 = 작은 밑면의 둘레", IN), l("y = 2π × 7 = 14π", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y − x = 14π − 6π = 8π")],
    15: [l("x = 2π × 4 = 8π", "안쪽 호 = 작은 밑면의 둘레", IN), l("y = 5", "양쪽 모선은 길이가 같아요", SIDE, nc=True)],
    16: [l("x = 2π × 5 = 10π", "안쪽 호 = 작은 밑면의 둘레", IN), l("y = 2π × 9 = 18π", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y − x = 18π − 10π = 8π")],
    17: back(6, IN, 3), 18: back(8, IN, 4), 19: back(10, IN, 5),
    20: [l("π × x = 12π", "원의 둘레 = π × (지름)", IN), l("x = {12π/π} = 12", "양쪽을 π로 나눠요", IN)],
    21: back(10, OUT, 5), 22: back(14, OUT, 7), 23: back(16, OUT, 8),
    24: [l("π × x = 20π", "원의 둘레 = π × (지름)", OUT), l("x = {20π/π} = 20", "양쪽을 π로 나눠요", OUT)],
    25: [l("2π × x = 4π → x = 2", "안쪽 호 = 작은 밑면의 둘레", IN), l("2π × y = 12π → y = 6", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("x + y = 2 + 6 = 8")],
    26: [l("2π × x = 6π → x = 3", "안쪽 호 = 작은 밑면의 둘레", IN), l("2π × y = 16π → y = 8", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y − x = 8 − 3 = 5")],
    27: [l("2π × x = 8π → x = 4", "안쪽 호 = 작은 밑면의 둘레", IN), l("2π × y = 18π → y = 9", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("x + y = 4 + 9 = 13")],
    28: [l("2π × x = 10π → x = 5", "안쪽 호 = 작은 밑면의 둘레", IN), l("2π × y = 22π → y = 11", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y − x = 11 − 5 = 6")],
    29: [l("x = 2π × 2 = 4π", "안쪽 호 = 윗면(반지름 2 cm)의 둘레", IN)],
    30: [l("x = 2π × 6 = 12π", "바깥쪽 호 = 아랫면(반지름 6 cm)의 둘레", OUT)],
    31: [l("x = π × 8 = 8π", "안쪽 호 = 윗면의 둘레 = π × (지름)", IN), l("y = π × 14 = 14π", "바깥쪽 호 = 아랫면의 둘레", OUT), l("x + y = 8π + 14π = 22π")],
    32: [l("2π × x = 16π → x = 8", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y = 7", "원뿔대의 모선", SIDE, nc=True), l("x + y = 8 + 7 = 15")],
    33: [l("x = 10 − 4 = 6", "전체 모선 − 잘라 낸 작은 원뿔의 모선", SIDE)],
    34: [l("x = 5 + 7 = 12", "작은 부채꼴의 반지름 + 원뿔대의 모선", SIDE)],
    35: [l("x = 12 − 6 = 6", "전체 모선 − 작은 원뿔의 모선", SIDE), l("y = 2π × 3 = 6π", "안쪽 호 = 작은 밑면의 둘레", IN)],
    36: [l("x = 2π × 4 = 8π", "안쪽 호 = 윗면의 둘레", IN), l("y = 2π × 8 = 16π", "바깥쪽 호 = 아랫면의 둘레", OUT), l("y − x = 16π − 8π = 8π")],
    37: [l("x = 2π × 4 × {180/360} = 4π", "작은 부채꼴의 호", IN)],
    38: [l("큰 부채꼴의 반지름 = 3 + 5 = 8", "작은 부채꼴의 반지름 + 모선", SIDE), l("x = 2π × 8 × {180/360} = 8π", "큰 부채꼴의 호", OUT)],
    39: [l("x = 2π × 6 × {120/360} = 4π", "작은 부채꼴의 호", IN)],
    40: [l("큰 부채꼴의 반지름 = 6 + 6 = 12", "작은 부채꼴의 반지름 + 모선", SIDE), l("x = 2π × 12 × {120/360} = 8π", "큰 부채꼴의 호", OUT)],
    41: [l("안쪽 호 = 2π × 6 × {180/360} = 6π", "작은 부채꼴의 호", IN), l("2π × x = 6π → x = 3", "안쪽 호 = 작은 밑면의 둘레", IN)],
    42: [l("큰 부채꼴의 반지름 = 4 + 6 = 10", "작은 부채꼴의 반지름 + 모선", SIDE), l("바깥쪽 호 = 2π × 10 × {180/360} = 10π", "큰 부채꼴의 호", OUT),
         l("2π × x = 10π → x = 5", "바깥쪽 호 = 큰 밑면의 둘레", OUT)],
    43: [l("안쪽 호 = 2π × 9 × {120/360} = 6π", "작은 부채꼴의 호", IN), l("2π × x = 6π → x = 3", "안쪽 호 = 작은 밑면의 둘레", IN)],
    44: [l("2π × x = 2π × 8 × {90/360} → x = 8 × {90/360} = 2", "작은 부채꼴의 호 = 작은 밑면의 둘레", IN),
         l("큰 부채꼴의 반지름 = 8 + 8 = 16", "작은 부채꼴의 반지름 + 모선", SIDE),
         l("2π × y = 2π × 16 × {90/360} → y = 16 × {90/360} = 4", "큰 부채꼴의 호 = 큰 밑면의 둘레", OUT), l("x + y = 2 + 4 = 6")],
    45: [l("안쪽 호 = 2π × 2 = 4π", "작은 밑면의 둘레", IN), l("바깥쪽 호 = 2π × 5 = 10π", "큰 밑면의 둘레", OUT),
         l("둘레 = 4π + 10π + 6 + 6 = 14π + 12", "두 호 + 양쪽 모선", SIDE)],
    46: [l("안쪽 호 = 2π × 3 = 6π", "작은 밑면의 둘레", IN), l("바깥쪽 호 = 2π × 6 = 12π", "큰 밑면의 둘레", OUT),
         l("둘레 = 6π + 12π + 7 + 7 = 18π + 14", "두 호 + 양쪽 모선", SIDE)],
    47: [l("두 모선의 합 = (16π + 10) − (6π + 10π) = 10", "둘레 − 두 호", SIDE), l("x = 10 ÷ 2 = 5", "두 모선은 길이가 같아요", SIDE)],
    48: [l("두 호 = 2π × 4 + 2π × 7 = 8π + 14π = 22π", "작은 밑면 + 큰 밑면의 둘레", "both"),
         l("두 모선의 합 = (22π + 16) − 22π = 16", "둘레 − 두 호", SIDE), l("x = 16 ÷ 2 = 8", "두 모선은 길이가 같아요", SIDE)],
    49: [l("{216/360} = {3/5}", "중심각은 한 바퀴의 {3/5}"),
         l("2π × x = 2π × 5 × {3/5} → x = 5 × {3/5} = 3", "작은 부채꼴의 호 = 작은 밑면의 둘레", IN),
         l("큰 부채꼴의 반지름 = 5 + 5 = 10", "작은 부채꼴의 반지름 + 모선", SIDE),
         l("2π × y = 2π × 10 × {3/5} → y = 10 × {3/5} = 6", "큰 부채꼴의 호 = 큰 밑면의 둘레", OUT), l("x + y = 3 + 6 = 9")],
    50: [l("윗변 3 → 작은 밑면의 반지름, 아랫변 6 → 큰 밑면의 반지름, 빗변 5 → 모선", "회전축에서 잰 길이가 반지름", nc=True),
         l("x = 2π × 6 = 12π", "바깥쪽 호 = 큰 밑면의 둘레", OUT), l("y = 5", "모선 = 빗변", SIDE, nc=True)],
}
assert len(S) == 50

def stage(n):
    return next(k for k, (a, b) in enumerate(((1, 4), (5, 8), (9, 12), (13, 16), (17, 20), (21, 24), (25, 28), (29, 32), (33, 36), (37, 40), (41, 44), (45, 48), (49, 50)), 1) if a <= n <= b)

def bez(p, n=24):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = p
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c_, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
        out.append((a * x0 + b * x1 + c_ * x2 + d * x3, a * y0 + b * y1 + c_ * y2 + d * y3))
    return out

def overlay(f, C, paths, at):
    """전개도 그림 위에 칠하기 — at: {"in"|"out"|"side"|"both": 줄 번호들}"""
    circ, sect = [], None
    for p in paths:
        co = circle_of(p)
        if co and co[2] > 4:
            circ.append(co)
        elif [i[0] for i in p.items] == ["c", "l", "c", "l"] and sect is None:
            sect = p
    if sect is None or len(circ) < 2:
        return
    a1 = [tuple(q) for q in sect.items[0][1:]]
    a2 = [tuple(q) for q in sect.items[2][1:]]
    ch = lambda a: math.dist(a[0], a[3])
    inner, outer = (a1, a2) if ch(a1) < ch(a2) else (a2, a1)
    small, big = sorted(circ, key=lambda t: t[2])[0], sorted(circ, key=lambda t: t[2])[-1]
    sides = [[tuple(q) for q in sect.items[1][1:]], [tuple(q) for q in sect.items[3][1:]]]
    pl = lambda pts: [C.P(q) for q in pts]
    for k, ats in at.items():
        for a in ats:
            if k in (IN, "both"):
                f["els"].append({"k": "P", "pts": pl(bez(inner)), "z": 0, "c": "red", "sw": 7, "at": a})
                f["els"].append({"k": "C", "x": C.X(small[0]), "y": C.Y(small[1]), "r": C.L(small[2]), "c": "red", "sw": 6, "at": a, "dl": 350})
            if k in (OUT, "both"):
                f["els"].append({"k": "P", "pts": pl(bez(outer)), "z": 0, "c": "blue", "sw": 7, "at": a, "dl": 0 if k == OUT else 700})
                f["els"].append({"k": "C", "x": C.X(big[0]), "y": C.Y(big[1]), "r": C.L(big[2]), "c": "blue", "sw": 6, "at": a, "dl": 350 if k == OUT else 1050})
            if k == SIDE:
                for j, sd in enumerate(sides):
                    f["els"].append({"k": "L", "x": C.X(sd[0][0]), "y": C.Y(sd[0][1]), "x2": C.X(sd[1][0]), "y2": C.Y(sd[1][1]), "c": "gold", "sw": 7, "at": a, "dl": 300 * j})

def solve(c):
    n = int(c.no)
    st = stage(n)
    R = c.x.R
    X_ = c.x
    TL = R.text_lines(spans=[s for s in X_.text_spans + [s for c_ in X_.label_lines() for t in c_.toks for s in t.spans] if s.x0 >= 270], bars=X_.bars, extra=[b for b in X_.boxes if b.x0 >= 270])
    keep, hint = [], False
    for t in TL:
        s = t.s.strip()
        if s.startswith("•"):
            hint = True
            continue
        if hint and 284 <= t.x0 <= 292:
            continue
        if re.search(r"=\s*□\s*(cm)?$", s) or re.fullmatch(r"\d+", s):
            continue
        keep.append(s)
    q = c.text(join_lines(keep))
    q = re.sub(r"^\d+\s+", "", q).replace("그전개도", "그 전개도")
    q = re.sub(r"(?<=[xy]) (?=[를의와])", "", q)
    q = re.sub(r"(?<=[가-힣])([xy])(?=[를의와])", r" \1", q)
    lines = [dict(d) for d in S[n]]
    at = {}
    for i, d in enumerate(lines):
        h = d.pop("_hl", None)
        if h:
            at.setdefault(h, []).append(i)
    f, C, ps = cell_fig(c, 34, 268)
    if f:
        f["must"] = 1
        overlay(f, C, ps, at)
    unit = " cm" if re.search(r"□\s*cm", " ".join(t.s for t in TL)) else ""
    a0 = c.ans0.strip()
    ans = re.sub(r"\s*,\s*", ", ", a0.replace("=", " = ").replace("  ", " "))
    if unit and "," not in ans:
        ans = (f"({ans})" if "+" in ans else ans) + unit
    return dict(st=st, q=q, plan=PLAN[st], lines=lines, ans=ans, chk=a0, fig=f)
