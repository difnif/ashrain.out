# 분수에 곱해 자연수 만들기 120 (S5W-U73 · 중1 · 김세은) — 어느 분수에 곱해도 자연수 → 분모들의 공배수(가장 작은 수는 최소공배수)
#   곱할 가장 작은 기약분수 = (분모들의 최소공배수) / (분자들의 최대공약수) · 범위 문제는 최소공배수의 배수 중에서
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.numth import factor, pw, value, l_f, gcd_all, lcm_all
from lib.fracs import mixed

FRAME = "mprint"
TITLE = "분수에 곱해 자연수 만들기 120"
SHORT = "분수에 곱해 자연수 120"
ICON = "✳️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:소인수분해", "m-prime"
DESC = "어느 분수에 곱해도 자연수가 되려면 분모들의 공배수 — 가장 작은 수 · 가장 작은 기약분수 · 범위 안의 수(120문항)."
STAGES = {1: "1단계", 2: "2단계", 3: "3단계", 4: "4단계", 5: "5단계"}

def solve(c):
    q = re.sub(r"\s*답 □\s*$", "", c.q)
    fr = re.findall(r"(\d+)?\{(\d+)/(\d+)\}", q)
    need(len(fr) >= 2, "분수")
    F = [Fr(int(w or 0)) + Fr(int(n), int(d)) for w, n, d in fr]
    names = [(f"{w}{{{n}/{d}}}" if w else f"{{{n}/{d}}}") for w, n, d in fr]
    lines = []
    for nm, f in zip(names, F):
        if nm != f"{{{f.numerator}/{f.denominator}}}":
            lines.append(L(f"{nm} = {{{f.numerator}/{f.denominator}}}", "기약분수(가분수)로"))
    dens = [f.denominator for f in F]
    nums = [f.numerator for f in F]
    L_ = lcm_all(dens)
    fs = [factor(d) for d in dens]
    lines.append(L("분모: " + ", ".join(f"{d} = {pw(factor(d))}" for d in dens), "곱해서 분모가 약분되어 없어지려면 분모의 배수"))
    lines.append(L(f"분모들의 최소공배수 = {pw(l_f(fs))} = {L_}", "모든 소인수 — 지수가 큰 것"))
    st = int(re.search(r"(\d)단계", c.it.get("topic", "1단계")).group(1))
    a0 = c.ans0.strip()
    if "기약분수" in q:
        G = gcd_all(nums)
        v = Fr(L_, G)
        lines.append(L(f"분자들의 최대공약수 = {G}", "분자가 클수록 곱하는 수는 작아져도 돼요"))
        lines.append(L(f"가장 작은 기약분수 = {{{L_}/{G}}}" + (f" = {mixed(v)}" if v.denominator != 1 and v > 1 else ""), "(분모들의 최소공배수) / (분자들의 최대공약수)", nc=True))
        ans = f"{{{v.numerator}/{v.denominator}}}" if v.denominator != 1 else str(v.numerator)
        plan = "곱할 분수 = (분모들의 최소공배수) / (분자들의 최대공약수)"
    elif re.search(r"이상|이하|보다 크고|보다 작은", q):
        m = re.search(r"(\d+) ?(이상|보다 크고)\s*(\d+) ?(이하|보다 작은)", q.replace("\n", " "))
        need(m, "범위")
        lo, hi = int(m.group(1)), int(m.group(3))
        lo_ok = (lambda v: v >= lo) if m.group(2) == "이상" else (lambda v: v > lo)
        hi_ok = (lambda v: v <= hi) if m.group(4) == "이하" else (lambda v: v < hi)
        cands = [k * L_ for k in range(1, hi // L_ + 2) if lo_ok(k * L_) and hi_ok(k * L_)]
        need(cands, "범위 안의 수")
        k0 = cands[0] // L_
        lines.append(L(f"{L_}의 배수: … {L_} × {k0} = {cands[0]}" + (f", {L_} × {k0 + 1} = {cands[1]}" if len(cands) > 1 else ""), "범위 안에 드는 것", nc=False))
        ans = ", ".join(map(str, cands))
        plan = "곱해서 자연수 → 분모들의 공배수 = 최소공배수의 배수 · 범위 안의 것"
    else:
        ans = str(L_)
        plan = "어느 분수에 곱해도 자연수 → 분모들의 공배수 — 가장 작은 것은 최소공배수"
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig=None)
