# 단위 바꿔 셈하기(km m · L mL · kg g — 1000) — 2XR-CWY 가로셈 · A2R-THS · RXR-HP7 세로셈 공용
import re
from lib.kit import *

BIG = {"km": "m", "L": "mL", "kg": "g"}
def parse_q(q):
    t = q.replace("`", "")
    m = re.search(r"((?:\d+ (?:km|kg|L))?(?: ?\d+ (?:mL|m|g))?) ([+−]) ((?:\d+ (?:km|kg|L))?(?: ?\d+ (?:mL|m|g))?)(?: = □ ?(mL|m|g|km|kg|L))?", t)
    need(m, "식")
    a, op, b, ask = m.group(1).strip(), m.group(2), m.group(3).strip(), m.group(4)
    U = re.search(r"(km|kg|L)", t).group(1)
    u = BIG[U]
    def val(s):
        mm = re.fullmatch(r"(?:(\d+) (?:km|kg|L))? ?(?:(\d+) (?:mL|m|g))?", s.strip())
        need(mm, f"수 {s}")
        return int(mm.group(1) or 0) * 1000 + int(mm.group(2) or 0)
    return val(a), op, val(b), U, u, ask, a, b

def mixed(v, U, u):
    w, r = divmod(v, 1000)
    if w and r:
        return f"{w} {U} {r} {u}"
    return f"{w} {U}" if w else f"{r} {u}"

def solve_units(c, vertical, st_of):
    va, op, vb, U, u, ask, sa, sb = parse_q(c.q)
    res = va + vb if op == "+" else va - vb
    lines = []
    lines.append(L(f"{sa} = {va} {u}", f"1 {U} = 1000 {u}", nc=True))
    lines.append(L(f"{sb} = {vb} {u}", nc=True))
    lines.append(L(f"{va} {op} {vb} = {res}", "같은 단위로 바꾸어 자리를 맞춰 계산해요" if vertical else None))
    if vertical or ask in (None, U):
        lines.append(L(f"{res} {u} = {mixed(res, U, u)}", f"1000 {u} = 1 {U}", nc=True))
        ans = mixed(res, U, u)
    else:
        lines.append(L(f"{res} {u} = {mixed(res, U, u)}", "답은 작은 단위로 — 큰 단위로 읽으면", nc=True))
        ans = f"{res} {u} ({mixed(res, U, u)})"
    fig = {"kind": "dsl", "els": vert(va, vb, op, at=2, unit=u), "must": 1}
    carry = op == "+" and (va % 1000 + vb % 1000) >= 1000
    borrow = op == "−" and (va % 1000) < (vb % 1000)
    return dict(st=st_of(c, op, carry, borrow), q=c.q if not vertical else f"{sa} {op} " + jo(sb, "을를") + " 계산하시오.",
                plan="큰 단위를 작은 단위로 바꾸고(1 " + U + " = 1000 " + u + "), 자리를 맞춰 계산한 뒤 다시 읽는다", lines=lines, ans=ans, fig=fig)
