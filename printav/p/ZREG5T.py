# 4학년 큰 수의 몇 배 220문제 (ZRE-G5T · 초4) — 0 붙이기: 0이 아닌 수끼리 곱하고, 0의 개수만큼 붙이고, 단위(만 · 억 · 조)를 읽는다
import re
from lib.kit import *

FRAME = "eprint"
TITLE = "큰 수의 몇 배 220문제"
SHORT = "큰 수의 몇 배"
ICON = "✖️"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-1:큰 수", "e-big"
DESC = "0 붙이기 연습 — 0이 아닌 수끼리 곱하고 0의 개수만큼 붙여요. 만 · 억 · 조가 붙으면 단위까지, 10000만은 1억으로(220문항)."
STAGES = {1: "10배 · 100배 · 1000배", 2: "만 · 억 · 조가 붙은 수", 3: "몇십 · 몇백 · 몇천의 몇 배", 4: "만 · 억이 있는 수의 몇 배", 5: "단위가 바뀌는 곱"}
UNITV = {"": 1, "만": 10 ** 4, "억": 10 ** 8, "조": 10 ** 12}

def reading(v):
    for u, k in (("조", 10 ** 12), ("억", 10 ** 8), ("만", 10 ** 4)):
        if v >= k and v % k == 0:
            return f"{v // k}{u}"
    return None

def nz(n):
    """3000 → (3, 3)"""
    s = str(n)
    t = s.rstrip("0")
    return int(t), len(s) - len(t)

def solve(c):
    q = c.q.replace(" ", "")
    m = re.match(r"(\d+)(만|억|조)?의(\d+)(만|억|조)?배", q)
    need(m, "발문")
    a, ua, b, ub = int(m.group(1)), m.group(2) or "", int(m.group(3)), m.group(4) or ""
    v = a * UNITV[ua] * b * UNITV[ub]
    an, az = nz(a)
    bn, bz = nz(b)
    p = an * bn
    z = az + bz
    num = p * 10 ** z
    A = f"{a}{ua}"; Bt = f"{b}{ub}"
    lines = [L(f"{an} × {bn} = {p}", f"0이 아닌 수끼리 곱하기"),
             L(f"0의 개수: {az} + {bz} = {z}개 → {num:,}" if z else f"0이 없어요 → {num}", "0을 개수만큼 붙여요")]
    if ua or ub:
        U = UNITV[ua] * UNITV[ub]
        uname = {10 ** 4: "만", 10 ** 8: "억", 10 ** 12: "조", 10 ** 16: "경"}.get(U, "")
        if ua and ub:
            lines.append(L(f"{ua} × {ub} = {uname} → {num:,}{uname}", "단위끼리도 곱해요", nc=True))
        else:
            lines.append(L(f"단위 {ua or ub}를 그대로 → {num:,}{ua or ub}", nc=True))
        rd = reading(v)
        if rd and rd != f"{num}{ua or ub}" and (num >= 10000):
            lines.append(L(f"{num:,}{uname or ua or ub} = {rd}", "10000만 = 1억 · 10000억 = 1조", nc=True))
    rd = reading(v)
    lines.append(L(f"= {v:,}" + (f"({rd})" if rd and v >= 10000 else ""), nc=True))
    n = int(c.no)
    st = 1 if n <= 40 else 2 if n <= 90 else 3 if n <= 150 else 4 if n <= 200 else 5
    if ua == "" and ub == "" and n > 90 and n <= 150:
        st = 3
    ans = f"{v:,}" + (f" ({rd})" if rd and v >= 10000 else "")
    q2 = f"{A}의 {Bt}배는 얼마입니까?"
    return dict(st=st, q=q2, plan="0이 아닌 수끼리 곱하고, 0의 개수만큼 붙이고, 단위를 읽는다", lines=lines, ans=ans, fig=None)
