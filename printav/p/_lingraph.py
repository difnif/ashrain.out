# 정비례 y = ax 두 장(9N8-HBH 그래프 그리기 60 · DTM-57G 지나는 사분면 140)이 함께 쓰는 것 — 발문에서 a 읽기 · 좌표평면 그리기
import re
from fractions import Fraction as Fr
from lib.kit import need
from lib.coord import plane, fmt

def read_a(q):
    """「y = −{5/2} x」 · 「y ={2/3} x」 · 「y = 0.4x」 · 「y = x」 → a"""
    t = q.replace(" ", "")
    m = re.search(r"y=(−|-)?(\{(\d+)/(\d+)\}|\d+(?:\.\d+)?)?x", t)
    need(m, "관계식")
    if m.group(3):
        a = Fr(int(m.group(3)), int(m.group(4)))
    elif m.group(2):
        a = Fr(m.group(2))
    else:
        a = Fr(1)
    return -a if m.group(1) else a

def eq(a, dec=False):
    if a == 1:
        return "y = x"
    if a == -1:
        return "y = −x"
    if dec and a.denominator != 1:
        s = f"{float(abs(a)):g}"
        return f"y = {'−' if a < 0 else ''}{s}x"
    return f"y = {fmt(a)}x"

def line_el(X, Y, a, R, at, col="blue", sw=5):
    """y = ax 를 좌표평면 −R ~ R 안으로 자른 선분"""
    xm = min(Fr(R), Fr(R) / abs(a)) if a else Fr(R)
    return {"k": "L", "x": X(-xm), "y": Y(-a * xm), "x2": X(xm), "y2": Y(a * xm), "c": col, "sw": sw, "at": at}
