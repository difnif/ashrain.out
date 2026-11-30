# 5학년 시간을 분수 · 소수로 — 단계별 240문제 (ED7-M9E · 초5) — □/60 을 약분하기, 분모를 10 · 100 으로 바꾸기
import re
from math import gcd
from fractions import Fraction as Fr
from lib.kit import *
from p.CNMNVJ import pies

FRAME = "eprint"
TITLE = "시간을 분수 · 소수로 단계별 240문제"
SHORT = "시간을 분수 · 소수로"
ICON = "⏳"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-1:약분과 통분", "e-red"
DESC = "결국 두 가지 — □/60 을 약분하기와 분모를 10 · 100 으로 바꾸기. 약분 → 소수로 → 초는 분으로 → 분은 시간으로 → 대분수 · 소수까지(240문항)."
STAGES = {1: "약분하기", 2: "기약분수를 소수로", 3: "초를 분으로", 4: "분을 시간으로", 5: "몇 분 몇 초를 분으로", 6: "몇 시간 몇 분을 시간으로"}

def red(a, b):
    g = gcd(a, b)
    return a // g, b // g, g

def dec_lines(f):
    """기약분수 → 소수 줄 (분모를 10 · 100 · 1000 으로)"""
    w, r = divmod(f.numerator, f.denominator)
    fr = Fr(r, f.denominator)
    for T in (10, 100, 1000):
        if T % fr.denominator == 0:
            k = T // fr.denominator
            nn = fr.numerator * k
            dv = ("{:.%df}" % len(str(T)[1:])).format(nn / T).rstrip("0")
            dv = dv if not dv.endswith(".") else dv[:-1]
            return T, k, nn, dv, w
    raise Fail("유한소수 아님")

def fs(w, n, d):
    if n == 0:
        return str(w)
    return f"{w}{{{n}/{d}}}" if w else f"{{{n}/{d}}}"

def solve(c):
    sec = int(c.no.split("-")[0]); k = int(c.no.split("-")[1])
    q = c.q
    lines = []
    want_dec = (sec >= 3 and k > 20) or sec == 2
    fig = None
    if sec == 1:
        m = re.search(r"\{(\d+)/(\d+)\}", q)
        a, b = int(m.group(1)), int(m.group(2))
        x, y, g = red(a, b)
        lines.append(L(f"{jo(a, '과와')} {b}의 최대공약수 {g}", "분자와 분모를 같은 수로 나눠요"))
        lines.append(L(f"{{{a}/{b}}} = {{{a // g}/{b // g}}}", f"{a} ÷ {g} = {x}, {b} ÷ {g} = {y}"))
        ans = f"{{{x}/{y}}}"
        qq = jo(f"{{{a}/{b}}}", "을를") + " 기약분수로 나타내시오."
        if b == 60 and y <= 12:
            fig = pies(0, x, y, 0, 1)
        return dict(st=1, q=qq, plan="분자와 분모를 최대공약수로 나눈다", lines=lines, ans=ans,
                    fig={"kind": "dsl", "els": fig} if fig else None)
    if sec == 2:
        m = re.search(r"(?:(\d+)\s*)?\{(\d+)/(\d+)\}\s*=", q)
        w = int(m.group(1) or 0) if m.group(1) and int(m.group(1)) != k else 0
        mm = re.search(r"\b(\d+)\{(\d+)/(\d+)\}", q)
        if mm and k > 20:
            w, a, b = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
        else:
            w, a, b = 0, int(m.group(2)), int(m.group(3))
        T, kk, nn, dv, _ = dec_lines(Fr(a, b))
        lines.append(L(f"{{{a}/{b}}} = {{{a} × {kk}/{b} × {kk}}} = {{{nn}/{T}}}", f"분모를 {jo(T, '으로')}"))
        val = f"{w + Fr(nn, T)}"
        dec = dv.replace("0.", "0.", 1)
        tot = (Fr(w) + Fr(nn, T))
        ds = (f"{float(tot):.{len(str(T)) - 1}f}").rstrip("0").rstrip(".")
        lines.append(L(f"{{{nn}/{T}}} = {dv}", f"{T}분의 {nn}"))
        if w:
            lines.append(L(f"{w} + {dv} = {ds}", "자연수는 그대로"))
        qq = jo(fs(w, a, b), "을를") + " 소수로 나타내시오."
        return dict(st=2, q=qq, plan="분모를 10 · 100 으로 바꾸어 소수로 읽는다" + (" — 자연수는 그대로" if w else ""), lines=lines, ans=ds)
    # 3 ~ 6 단계: 시간
    if sec in (3, 4):
        m = re.search(r"(\d+)(초|분) =", q)
        v, u = int(m.group(1)), m.group(2)
        U = "분" if u == "초" else "시간"
        w0 = 0
    else:
        m = re.search(r"(\d+)(분|시간) (\d+)(초|분) =", q)
        w0, U, v, u = int(m.group(1)), m.group(2), int(m.group(3)), m.group(4)
    x, y, g = red(v, 60)
    lines.append(L(f"{v}{u} = {{{v}/60}}{U}", f"1{U} = 60{u}", nc=True))
    if g > 1:
        lines.append(L(f"{{{v}/60}} = {{{x}/{y}}}", f"{jo(v, '과와')} 60을 {jo(g, '으로')} 나눠요"))
    f = Fr(x, y)
    if not want_dec:
        W, R = divmod(x, y)
        if W:
            lines.append(L(f"{{{x}/{y}}} = {fs(W, R, y)}", "가분수는 대분수로"))
        tot_w = w0 + W
        if w0:
            lines.append(L(f"{w0}{U} {v}{u} = {fs(tot_w, R, y)}{U}", "자연수는 그대로", nc=True))
        ans = fs(tot_w, R, y)
    else:
        T, kk, nn, dv, W = dec_lines(f)
        R = f - W
        if R:
            lines.append(L(f"{{{R.numerator}/{R.denominator}}} = {{{nn}/{T}}} = {dv}", f"분모를 {jo(T, '으로')}"))
        tot = Fr(w0) + f
        ds = (f"{float(tot):.3f}").rstrip("0").rstrip(".")
        if w0 or W:
            lines.append(L(f"{w0 + W} + {dv} = {ds}" if R else f"{ds}", "자연수 부분은 그대로"))
        ans = ds
    if y <= 12 and (w0 + (x // y)) <= 2:
        fig = pies(w0 + x // y, x % y, y, 0, 1)
    tgt = f"{w0}{U} {v}{u}" if w0 else f"{v}{u}"
    qq = jo(tgt, "은는") + f" 몇 {U}인지 " + ("소수로" if want_dec else "분수로") + " 나타내시오."
    return dict(st=sec, q=qq, plan=f"{u}는 {{□/60}}{U} — 약분하고, " + ("분모를 10 · 100 으로 바꿔 소수로" if want_dec else "가분수면 대분수로"),
                lines=lines, ans=ans, fig={"kind": "dsl", "els": fig} if fig else None)
