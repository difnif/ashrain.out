# printav — 소인수분해 · 최대공약수 · 최소공배수(거듭제곱으로) — 중1 소인수분해
from math import gcd
from functools import reduce

def factor(n):
    f, p = {}, 2
    while p * p <= n:
        while n % p == 0:
            f[p] = f.get(p, 0) + 1
            n //= p
        p += 1
    if n > 1:
        f[n] = f.get(n, 0) + 1
    return f

def pw(f):
    """{2: 3, 5: 1} → 「2^{3} × 5」"""
    return " × ".join(f"{p}^{{{e}}}" if e > 1 else str(p) for p, e in sorted(f.items())) or "1"

def value(f):
    v = 1
    for p, e in f.items():
        v *= p ** e
    return v

def g_f(fs):
    ps = set.intersection(*(set(f) for f in fs))
    return {p: min(f[p] for f in fs) for p in ps}

def l_f(fs):
    ps = set().union(*(set(f) for f in fs))
    return {p: max(f.get(p, 0) for f in fs) for p in ps}

lcm = lambda a, b: a * b // gcd(a, b)
def lcm_all(xs):
    return reduce(lcm, xs)
def gcd_all(xs):
    return reduce(gcd, xs)
