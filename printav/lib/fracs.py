# printav — 분수 덧셈 · 뺄셈 판서(통분 · 받아올림 · 받아내림) — 초등 5학년 방식: 자연수끼리 · 분수끼리
import re
from math import gcd
from fractions import Fraction as Fr
from .kit import L, jo

def lcm(a, b):
    return a * b // gcd(a, b)

def fs(w, n, d):
    if n == 0:
        return str(w)
    return f"{w}{{{n}/{d}}}" if w else f"{{{n}/{d}}}"

def parse_term(s):
    m = re.fullmatch(r"\s*(\d+)?\{(\d+)/(\d+)\}\s*|\s*(\d+)\s*", s)
    if not m:
        return None
    if m.group(4):
        return (int(m.group(4)), 0, 1)
    return (int(m.group(1) or 0), int(m.group(2)), int(m.group(3)))

def val(t):
    w, n, d = t
    return Fr(w) + Fr(n, d)

def mixed(f):
    w, r = divmod(f.numerator, f.denominator)
    return fs(w, r, f.denominator)

def addsub(t1, op, t2):
    """(w, n, d) op (w, n, d) → (판서 줄, 값) — 가분수는 대분수로 바꾼 뒤, 통분하고 자연수끼리 · 분수끼리"""
    lines = []
    T = []
    for t in (t1, t2):
        w, n, d = t
        if n >= d and d > 1:                       # 가분수 → 대분수
            w2, r = divmod(n, d)
            lines.append(L(f"{{{n}/{d}}} = {fs(w + w2, r, d)}", f"{n} ÷ {d} = {w2} … {r}"))
            t = (w + w2, r, d)
        T.append(t)
    (w1, n1, d1), (w2, n2, d2) = T
    D = lcm(d1, d2)
    a1, a2 = n1 * (D // d1), n2 * (D // d2)
    if d1 != d2 and n1 and n2:
        lines.append(L(f"{fs(w1, n1, d1)} {op} {fs(w2, n2, d2)} = {fs(w1, a1, D)} {op} {fs(w2, a2, D)}", f"분모를 {jo(D, '으로')} 통분"))
    if op == "+":
        s = a1 + a2
        if s >= D:
            lines.append(L(f"{fs(w1, a1, D)} + {fs(w2, a2, D)} = {fs(w1 + w2, s, D)} = {mixed(Fr(w1 + w2) + Fr(s, D))}", "분수 부분이 1을 넘으면 자연수로"))
        else:
            lines.append(L(f"{fs(w1, a1, D)} + {fs(w2, a2, D)} = {fs(w1 + w2, s, D)}", "자연수끼리 · 분수끼리"))
    else:
        if a1 < a2:
            lines.append(L(f"{fs(w1, a1, D)} = {fs(w1 - 1, a1 + D, D)}", "분수끼리 뺄 수 없으면 자연수 1을 받아내림"))
            w1, a1 = w1 - 1, a1 + D
        lines.append(L(f"{fs(w1, a1, D)} − {fs(w2, a2, D)} = {fs(w1 - w2, a1 - a2, D)}", "자연수끼리 · 분수끼리"))
    v = val(t1) + val(t2) if op == "+" else val(t1) - val(t2)
    r = Fr(v.numerator % v.denominator, v.denominator)
    last = mixed(v)
    if lines and not lines[-1]["s"].endswith(last):
        lines.append(L(f"= {last}", "약분"))
    return lines, v
