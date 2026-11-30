# 좌표평면 · 대칭인 점 찾기 50 (WJF-2TY · 중1 · 권도예) — x축 대칭: y의 부호만 · y축 대칭: x의 부호만 · 원점 대칭: 둘 다(180° 돌리기 = × (−1))
import re
from lib.kit import *
from lib.coord import plane, walk, fmt

FRAME = "mprint"
TITLE = "좌표평면 · 대칭인 점 찾기 50"
SHORT = "대칭인 점 50"
ICON = "🪞"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-coord"
DESC = "x축에 대하여는 y의 부호만, y축에 대하여는 x의 부호만, 원점에 대하여는 둘 다 반대로 — 점을 찍고 접거나 돌려 보며(50문항)."
STAGES = {1: "x축에 대하여 대칭", 2: "y축에 대하여 대칭", 3: "원점에 대하여 대칭"}
N = lambda s: int(s.replace("−", "-"))

def solve2(c):
    m = re.search(r"두 점 \((−?\d+|[a-z]), (−?\d+|[a-z])\), \((−?\d+|[a-z]), (−?\d+|[a-z])\)[이가] (x축|y축|원점)에 대하여", c.q)
    need(m, "발문")
    u1, v1, u2, v2, ax = m.groups()
    sx, sy = {"x축": (1, -1), "y축": (-1, 1), "원점": (-1, -1)}[ax]
    val = {}
    def pair(a, b, sg):
        if re.fullmatch(r"[a-z]", b) and not re.fullmatch(r"[a-z]", a):
            val[b] = sg * N(a)
        elif re.fullmatch(r"[a-z]", a) and not re.fullmatch(r"[a-z]", b):
            val[a] = sg * N(b)
    pair(u1, u2, sx); pair(v1, v2, sy)
    need(len(val) == 2, "미지수 둘")
    ks = sorted(val)
    ans = ", ".join(f"{k}={fmt(val[k])}" for k in ks)
    need(ans.replace("−", "-").replace(" ", "") == c.ans0.replace("−", "-").replace(" ", ""), f"답 {ans} · {c.ans0}")
    rule = {"x축": "x축 대칭: x좌표는 같고, y좌표는 부호만 반대", "y축": "y축 대칭: y좌표는 같고, x좌표는 부호만 반대", "원점": "원점 대칭: x좌표, y좌표 모두 부호만 반대"}[ax]
    lines = [L(rule, None, nc=True)]
    for a_, b_, sg, nm in ((u1, u2, sx, "x좌표"), (v1, v2, sy, "y좌표")):
        lines.append(L(f"{nm}: {a_} ↔ {b_} → " + ("같아요" if sg == 1 else "부호만 반대"), None, nc=True))
    lines.append(L(", ".join(f"{k} = {fmt(val[k])}" for k in ks), "구한 값", nc=True))
    q = re.sub(r"^\d+\.\s*", "", c.q)
    q = re.sub(r"\s*p = \(\s*\), q = \(\s*\)\s*$", "", q).strip()
    st = {"x축": 1, "y축": 2, "원점": 3}[ax]
    return dict(st=st, q=q, plan=rule, lines=lines, ans=", ".join(f"{k} = {fmt(val[k])}" for k in ks), fig=None)

def solve(c):
    if c.q.lstrip("0123456789. ").startswith("두 점"):
        return solve2(c)
    m = re.search(r"점 \((−?\d+), (−?\d+)\)[과와] (x축|y축|원점)에 대하여", c.q)
    need(m, "발문")
    x, y, ax = N(m.group(1)), N(m.group(2)), m.group(3)
    nx, ny = {"x축": (x, -y), "y축": (-x, y), "원점": (-x, -y)}[ax]
    ans = f"({fmt(nx)}, {fmt(ny)})"
    st = {"x축": 1, "y축": 2, "원점": 3}[ax]
    rule = {"x축": "x축에 대하여 대칭 → x좌표는 그대로, y좌표의 부호만 반대", "y축": "y축에 대하여 대칭 → y좌표는 그대로, x좌표의 부호만 반대",
            "원점": "원점에 대하여 대칭 → 180° 돌리기 — x좌표, y좌표의 부호가 모두 반대"}[ax]
    lines = [L(f"({fmt(x)}, {fmt(y)}) → {ans}", {"x축": "y좌표의 부호만 반대", "y축": "x좌표의 부호만 반대", "원점": "두 좌표의 부호가 모두 반대"}[ax], nc=True),
             L(f"{'x축' if ax == 'x축' else 'y축' if ax == 'y축' else '원점'}을 사이에 두고 마주 보는 자리", "그림으로 확인", nc=True)]
    R = max(8, abs(x) + 1, abs(y) + 1)
    els, X, Y = plane(-R, R, lab=2 if R <= 10 else 5)
    els += walk(X, Y, x, y, "q", "blue", f"({fmt(x)}, {fmt(y)})")
    els.append({"k": "L", "x": X(x), "y": Y(y), "x2": X(nx), "y2": Y(ny), "c": "gold", "sw": 3, "d": 1, "at": 0})
    els += walk(X, Y, nx, ny, 1, "red", ans)
    q = re.sub(r"^\d+\.\s*", "", c.q)
    q = re.sub(r"\s*\(\s*,\s*\)\s*$", "", q).strip()
    return dict(st=st, q=q, plan=rule, lines=lines, ans=ans, fig={"kind": "dsl", "els": els})
