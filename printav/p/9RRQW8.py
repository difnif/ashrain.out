# 최대공약수 · 최소공배수 실수 없이 100 (9RR-QW8 · 중1 · 김세은) — 소인수분해해서 거듭제곱으로 · 공통 소인수의 지수가 작은 것 / 모든 소인수의 지수가 큰 것
import re
from lib.kit import *
from lib.numth import factor, pw, value, g_f, l_f, gcd_all, lcm_all

FRAME = "mprint"
TITLE = "최대공약수 · 최소공배수 실수 없이 100"
SHORT = "최대공약수 · 최소공배수 100"
ICON = "🔗"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:소인수분해", "m-prime"
DESC = "소인수분해해서 거듭제곱으로 정리한 뒤 — 최대공약수는 공통인 소인수의 지수가 작은 것, 최소공배수는 모든 소인수의 지수가 큰 것(100문항)."
STAGES = {1: "1단계", 2: "2단계", 3: "3단계", 4: "4단계", 5: "5단계"}

def solve(c):
    m = re.search(r"([\d, ]+)의 (최대공약수|최소공배수)", c.q)
    need(m, "발문")
    ns = [int(v) for v in re.findall(r"\d+", m.group(1))]
    kind = m.group(2)
    fs = [factor(n) for n in ns]
    lines = [L(f"{n} = {pw(f)}", "소인수분해" if i == 0 else None) for i, (n, f) in enumerate(zip(ns, fs))]
    if kind == "최대공약수":
        g = g_f(fs)
        v = value(g)
        assert v == gcd_all(ns)
        if g:
            lines.append(L(f"최대공약수 = {pw(g)} = {v}" if (len(g) > 1 or max(g.values()) > 1) else f"최대공약수 = {v}", "공통인 소인수 — 지수가 작은 것"))
        else:
            lines.append(L("공통인 소인수가 없어요 → 최대공약수 = 1", "서로소", nc=True))
    else:
        l = l_f(fs)
        v = value(l)
        assert v == lcm_all(ns)
        lines.append(L(f"최소공배수 = {pw(l)} = {v}", "모든 소인수 — 지수가 큰 것"))
    st = int(re.search(r"(\d)단계", c.it.get("topic", "1단계")).group(1))
    q = re.sub(r"\s*답 □\s*$", "", c.q)
    return dict(st=st, q=q, plan=("공통인 소인수를 모두 골라 지수가 작은 것끼리 곱한다" if kind == "최대공약수" else "모든 소인수를 골라 지수가 큰 것끼리 곱한다"),
                lines=lines, ans=str(v), fig=None)
