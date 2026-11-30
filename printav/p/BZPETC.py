# 5학년 다각형 — 정다각형의 각의 크기 따라 쓰기 18문제 (BZP-ETC · 초5) — 정삼각형 ~ 정이십각형
#   삼각형 수 (□ − 2) → 모든 각의 합 (□ − 2) × 180° → 한 각 = 합 ÷ □ (나누어떨어지지 않으면 대분수, 약분이 되면 약분)
#   그림: 정다각형을 그려 ● 꼭짓점에서 삼각형을 하나씩 칠하며 세고, 마지막에 한 각에 호와 크기
import math, re
from fractions import Fraction as Fr
from lib.kit import *
from lib.fracs import mixed

FRAME = "eprint"
TITLE = "정다각형의 각의 크기 따라 쓰기"
SHORT = "정다각형 한 각"
ICON = "🛑"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:다각형", "e-shape"
DESC = "정삼각형부터 정이십각형까지 — 한 꼭짓점에서 나눈 삼각형 수 × 180°가 모든 각의 합, 변의 수로 나누면 한 각(18문항)."
KN = {1: "일", 2: "이", 3: "삼", 4: "사", 5: "오", 6: "육", 7: "칠", 8: "팔", 9: "구", 10: "십"}
def kname(n):
    return ("정" + (KN[n] if n <= 10 else ("십" if n < 20 else "이십") + (KN[n % 10] if n % 10 else "")) + "각형")
STAGES = {1: "정삼각형 ~ 정칠각형", 2: "정팔각형 ~ 정십이각형", 3: "정십삼각형 ~ 정이십각형"}
TRI = ["blue", "gold"]

def solve(c):
    m = re.search(r"(정\S+각형) 변 (\d+)개", c.q)
    need(m, "도형")
    nm, n = m.group(1), int(m.group(2))
    need(kname(n) == nm, f"이름 {nm}")
    k, S = n - 2, (n - 2) * 180
    A = Fr(S, n)
    raw = Fr(S % n, n)                                        # 약분 전 나머지 분수
    lines = [L(f"삼각형의 수: {n} − 2 = {k}(개)", "● 꼭짓점에서 대각선을 그으면"),
             L(f"모든 각의 합: ({n} − 2) × 180° = {k} × 180° = {S}°", "삼각형 하나의 세 각의 합은 180°")]
    q_, r_ = divmod(S, n)
    if r_ == 0:
        lines.append(L(f"한 각: {{({n} − 2) × 180°/{n}}} = {{{S}°/{n}}} = {q_}°", "정다각형은 각이 모두 같아요 — 합 ÷ 변의 수"))
    else:
        g = math.gcd(r_, n)
        s3 = f"한 각: {{({n} − 2) × 180°/{n}}} = {{{S}°/{n}}} = {q_}{{{r_}/{n}}}°"
        if g > 1:
            s3 += f" = {q_}{{{r_ // g}/{n // g}}}°"
        lines.append(L(s3, f"{S} ÷ {n} = {q_} … {r_} → 나머지는 분자로" + (" · 약분" if g > 1 else "")))
    A_s = mixed(A)
    ans = f"삼각형 {k}개 · 합 {S}° · 한 각 {A_s}°"
    # 그림 — 정다각형(● 꼭짓점은 오른쪽 아래)
    R = 250 if n <= 12 else 260
    cx, cy = 330, 320
    th0 = math.pi / 2 - math.pi / n                           # 아래 변이 수평 — 오른쪽 아래 꼭짓점부터
    P = [(cx + R * math.cos(th0 - 2 * math.pi * i / n), cy + R * math.sin(th0 - 2 * math.pi * i / n)) for i in range(n)]
    P = [[round(x, 1), round(y, 1)] for x, y in P]
    els = [{"k": "P", "pts": P, "sw": 4}]
    for i in range(2, n - 1):
        els.append({"k": "L", "x": P[0][0], "y": P[0][1], "x2": P[i][0], "y2": P[i][1], "c": "soft", "sw": 2, "d": 1})
    els.append({"k": "D", "x": P[0][0], "y": P[0][1], "r": 11, "f": "red"})
    for j, i in enumerate(range(1, n - 1)):
        tri = [P[0], P[i], P[i + 1]]
        gx, gy = sum(q[0] for q in tri) / 3, sum(q[1] for q in tri) / 3
        els.append({"k": "P", "pts": tri, "c": "none", "f": TRI[j % 2], "fo": 0.3, "at": 0, "dl": min(500, 3600 // max(1, k)) * j})
        if n <= 12:
            els.append({"k": "T", "x": round(gx, 1), "y": round(gy + 10, 1), "s": str(j + 1), "z": 28 if n <= 9 else 22, "c": TRI[j % 2], "b": 800, "at": 0,
                        "dl": min(500, 3600 // max(1, k)) * j + 200})
    # 한 각 — 맨 위 꼭짓점 쪽 하나에 호
    v = n // 2
    a_in = 180 - 360 / n
    px, py = P[v]
    u1 = (P[v - 1][0] - px, P[v - 1][1] - py)
    ang1 = math.degrees(math.atan2(-u1[1], u1[0]))
    els.append({"k": "A", "x": px, "y": py, "r": 34, "a0": round(ang1 - a_in, 1), "a1": round(ang1, 1), "c": "red", "sw": 4, "at": 2})
    mid = math.radians(ang1 - a_in / 2)
    els.append({"k": "T", "x": round(px + 78 * math.cos(mid), 1), "y": round(py - 78 * math.sin(mid) + 10, 1), "s": f"{A_s}°", "z": 30, "c": "red", "b": 800, "at": 2})
    st = 1 if n <= 7 else 2 if n <= 12 else 3
    return dict(st=st, q=f"{nm}(변 {n}개)의 삼각형의 수, 모든 각의 크기의 합, 한 각의 크기를 구하시오.",
                plan="삼각형 수 (변의 수 − 2) → 모든 각의 합 = 삼각형 수 × 180° → 한 각 = 합 ÷ 변의 수",
                lines=lines, ans=ans, fig={"kind": "dsl", "els": els})
