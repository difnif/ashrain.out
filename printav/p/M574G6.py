# 좌표평면 · 문자 좌표 점 찍기 400제 (M57-4G6 · 중1 · 권도예) — 문자에 수를 넣어 좌표를 구하고(음수는 괄호에 넣어), 원점에서 x만큼 → y만큼 가서 점 찍기
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.coord import plane, walk, fmt

FRAME = "mprint"
TITLE = "좌표평면 · 문자 좌표 점 찍기 400제"
SHORT = "문자 좌표 점 찍기 400"
ICON = "📍"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-coord"
DESC = "문자에 주어진 수를 넣어 좌표를 구하고(음수 · 분수는 괄호에 넣어서), 원점에서 x만큼 가로로 → y만큼 세로로 가서 점을 찍어요(400문항)."
STAGES = {1: "문자 하나", 2: "문자 둘", 3: "곱 · 거듭제곱 · 분수가 섞인 식"}
NO_UNIT_FIX = True                         # t · m 은 단위가 아니라 문자

def ev(expr, env):
    """「−2m + n」 · 「st」 · 「2m − 5」 → 수(분수 그대로)"""
    s = expr.replace("−", "-").replace("×", "*").replace("÷", "/").replace(" ", "")
    s = re.sub(r"\^\{(\d+)\}", r"\1", s)                       # p^{2} → p2 (아래에서 지수로)
    for _ in range(3):
        s = re.sub(r"\{([^{}]+)/([^{}]+)\}", r"((\1)/(\2))", s)
    s = re.sub(r"([a-z])(\d)", r"\1**\2", s)                 # 문자 뒤의 수는 지수(p² → p2 로 읽힘)
    s = re.sub(r"(\d)([a-z(])", r"\1*\2", s)
    s = re.sub(r"([a-z)])([a-z(])", r"\1*\2", s)
    s = re.sub(r"(?<!\*)\b(\d+)\b(?!\*\*)", lambda m: f"_F({m.group(1)})", s)
    return Fr(eval(s, {"_F": Fr}, dict(env)))

def show(expr, env):
    """식에 수를 넣은 모양 — 음수 · 분수는 괄호"""
    def rep(m):
        v = env[m.group(0)]
        t = fmt(v)
        return f"({t})" if v < 0 or v.denominator != 1 else t
    s = re.sub(r"([a-z])(\d)", r"\1^{\2}", expr)
    s = re.sub(r"(?<=\d)(?=[a-z])", " × ", s)
    s = re.sub(r"(?<=[a-z])(?=[a-z])", " × ", s)
    return re.sub(r"[a-z]", rep, s)

def sup(expr):
    return re.sub(r"([a-z])(\d)", r"\1^{\2}", expr)

def solve(c):
    q = re.sub(r"^\d+\.\s*", "", c.q)
    q = re.sub(r"\s*[A-Z]\(\s*,\s*\)\s*$", "", q).strip()
    q = re.sub(r"(?<=[a-z])(\d)(?=[\s,)+−])", r"^{\1}", q)
    m = re.match(r"(.+?)일 때, 점 ([A-Z])\((.+), (.+?)\)의 위치", q)
    need(m, "발문")
    env = {}
    for nm, sg, v in re.findall(r"([a-z]) = (−\s?)?(\{\d+/\d+\}|\d+)", m.group(1)):
        neg = bool(sg)
        mm = re.fullmatch(r"\{(\d+)/(\d+)\}", v)
        env[nm] = (Fr(int(mm.group(1)), int(mm.group(2))) if mm else Fr(int(v))) * (-1 if neg else 1)
    need(env, "문자 값")
    P, ex, ey = m.group(2), m.group(3), m.group(4)
    x, y = ev(ex, env), ev(ey, env)
    ans = f"{P}({fmt(x)}, {fmt(y)})"
    lines = [L(f"x좌표: {sup(ex)} = {show(ex, env)} = {fmt(x)}", "문자에 수를 넣어요 — 음수는 괄호에"),
             L(f"y좌표: {sup(ey)} = {show(ey, env)} = {fmt(y)}", None),
             L(f"{ans} → 원점에서 x만큼, 그다음 y만큼", "점 찍기", nc=True)]
    R = int(max(6, abs(x) + 1, abs(y) + 1) + 0.999)
    els, X, Y = plane(-R, R, lab=2 if R <= 10 else 5)
    els += walk(X, Y, x, y, 2, "red", P)
    st = 1 if len(env) == 1 else 2
    if re.search(r"[a-z][a-z]|\{", ex + ey) or any(v.denominator != 1 for v in env.values()):
        st = 3
    return dict(st=st, q=q, plan="문자에 수 넣기(음수 · 분수는 괄호) → 좌표 → 원점에서 x만큼 가로로, y만큼 세로로", lines=lines, ans=ans,
                fig={"kind": "dsl", "els": els})
