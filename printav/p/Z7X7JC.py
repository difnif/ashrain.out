# 5학년 분수의 곱셈 — 따라 쓰며 익히기 120문제 (Z7X-7JC · 초5) — 분자끼리 · 분모끼리 곱하고, 약분 · 대분수로
#   그림: (분수) × (자연수) — 분수 막대를 그 수만큼 · (분수) × (분수) — 넓이 모형(세로로 나눈 칸 × 가로로 나눈 칸, 겹친 칸)
import re
from fractions import Fraction as Fr
from math import gcd
from lib.kit import *
from lib.fracs import mixed

FRAME = "eprint"
TITLE = "분수의 곱셈 — 따라 쓰며 익히기 120문제"
SHORT = "분수의 곱셈 120"
ICON = "🍰"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:분수의 곱셈", "e-fmul"
DESC = "분자끼리 · 분모끼리 곱하고, 곱한 다음 약분하고, 가분수는 대분수로 — 분수 막대와 넓이 모형으로 보며 12단계(120문항)."
STAGES = {1: "(단위분수) × (자연수)", 2: "(진분수) × (자연수)", 3: "(진분수) × (자연수) — 답을 대분수로", 4: "(자연수) × (진분수)",
          5: "(단위분수) × (단위분수)", 6: "(진분수) × (진분수)", 7: "곱한 다음 약분하기", 8: "(가분수) × (자연수) — 답은 대분수로",
          9: "(가분수) × (자연수) — 수가 조금 큰 것", 10: "(대분수) × (자연수)", 11: "(대분수) × (자연수) — 자연수 부분이 큰 것",
          12: "(가분수) · (대분수) × (자연수) 섞어서"}
TERM = r"(\d+)?(\s?)\{(\d+)/(\d+)\}|(\d+)"

def fr_s(f):
    return f"{{{f.numerator}/{f.denominator}}}" if f.denominator != 1 else str(f.numerator)

def ans_val(a):
    """「2 2/3 (8/3)」 · 「2/5」 · 「3」 → 수"""
    a = re.sub(r"\(.*?\)", "", a).strip()
    m = re.fullmatch(r"(\d+) (\d+)/(\d+)|(\d+)/(\d+)|(\d+)", a)
    need(m, "답 꼴")
    if m.group(1):
        return Fr(int(m.group(1))) + Fr(int(m.group(2)), int(m.group(3)))
    if m.group(4):
        return Fr(int(m.group(4)), int(m.group(5)))
    return Fr(int(m.group(6)))

def read_expr(lines, target):
    """「1 {1/5}× 2」(1 은 문항 번호) · 「1{1/3}× 2」(대분수) · 「1 2 ×{1/5}」 — 답과 맞는 읽기를 고른다"""
    for s in lines:
        if "×" not in s:
            continue
        s = s.replace("□", " ").replace("=", " ")
        left, _, right = s.partition("×")
        toks_l = re.findall(r"\d+\{\d+/\d+\}|\{\d+/\d+\}|\d+", left)
        toks_r = re.findall(r"\d+\{\d+/\d+\}|\{\d+/\d+\}|\d+", right)
        if not toks_l or not toks_r:
            continue
        b = toks_r[0]
        cands = [toks_l[-1]]
        m = re.fullmatch(r"(\d+)\{(\d+)/(\d+)\}", toks_l[-1])
        if m:
            cands.append("{%s/%s}" % (m.group(2), m.group(3)))      # 붙은 수가 문항 번호였던 경우
        for a in cands:
            va, vb = val(a), val(b)
            if va * vb == target:
                return a, b
    raise Fail("식 읽기")

def val(t):
    m = re.fullmatch(r"(\d+)?\{(\d+)/(\d+)\}|(\d+)", t)
    if m.group(4):
        return Fr(int(m.group(4)))
    return Fr(int(m.group(1) or 0)) + Fr(int(m.group(2)), int(m.group(3)))

def bars(f, n, at_total):
    """분수 f(진분수) 막대 n 개 — 칠한 칸을 세면 곱"""
    els = []
    d, k = f.denominator, f.numerator
    W = 520
    cw = W / d
    h = min(56, 420 / n - 14)
    for i in range(n):
        y = 120 + i * (h + 14)
        for j in range(d):
            e = {"k": "R", "x": round(70 + j * cw, 1), "y": round(y, 1), "w": round(cw, 1), "h": round(h, 1), "sw": 2}
            if j < k:
                e.update({"f": "blue", "fo": 0.55, "dl": 120 * i})
            els.append(e)
    tot = k * n
    els.append({"k": "T", "x": 330, "y": round(120 + n * (h + 14) + 40, 1), "s": f"칠한 칸 {tot}개 → {{{tot}/{d}}}", "z": 34, "c": "gold", "b": 760, "at": at_total})
    return els

def area(fa, fb, at_a, at_b, at_x):
    """넓이 모형 — 세로 칸 fa, 가로 칸 fb, 겹친 칸이 곱"""
    da, ka, db, kb = fa.denominator, fa.numerator, fb.denominator, fb.numerator
    S = 420
    x0, y0 = 120, 110
    cw, ch = S / da, S / db
    els = [{"k": "R", "x": x0, "y": y0, "w": S, "h": S, "sw": 4}]
    for j in range(1, da):
        els.append({"k": "L", "x": round(x0 + j * cw, 1), "y": y0, "x2": round(x0 + j * cw, 1), "y2": y0 + S, "sw": 2, "c": "soft", "at": at_a})
    els.append({"k": "R", "x": x0, "y": y0, "w": round(ka * cw, 1), "h": S, "c": "none", "f": "blue", "fo": 0.35, "at": at_a, "dl": 300})
    for i in range(1, db):
        els.append({"k": "L", "x": x0, "y": round(y0 + i * ch, 1), "x2": x0 + S, "y2": round(y0 + i * ch, 1), "sw": 2, "c": "soft", "at": at_b})
    els.append({"k": "R", "x": x0, "y": y0, "w": S, "h": round(kb * ch, 1), "c": "none", "f": "gold", "fo": 0.35, "at": at_b, "dl": 300})
    els.append({"k": "R", "x": x0, "y": y0, "w": round(ka * cw, 1), "h": round(kb * ch, 1), "c": "red", "sw": 5, "at": at_x})
    els.append({"k": "T", "x": x0 + S / 2, "y": y0 + S + 50, "s": f"{ka * kb}칸 / 전체 {da * db}칸", "z": 32, "c": "red", "b": 760, "at": at_x, "dl": 300})
    return els

def solve(c):
    blk = int(c.no.split("-")[0])
    st = (blk - 1) // 2 + 1
    target = ans_val(c.ans0)
    a, b = read_expr(c.qlines(), target)
    va, vb = val(a), val(b)
    lines = []
    A, B = va, vb
    disp_a, disp_b = a, b
    if re.fullmatch(r"\d+\{\d+/\d+\}", a):                 # 대분수 → 가분수
        lines.append(L(f"{a} × {b} = {fr_s(va)} × {b}", "대분수를 가분수로 바꿔요"))
        disp_a = fr_s(va)
    n1, d1 = A.numerator, A.denominator
    n2, d2 = B.numerator, B.denominator
    pn, pd = n1 * n2, d1 * d2
    if d2 == 1:
        lines.append(L(f"{disp_a} × {b} = {{{n1} × {n2}/{d1}}} = {{{pn}/{pd}}}", "분자와 자연수를 곱해요 · 분모는 그대로"))
    elif d1 == 1:
        lines.append(L(f"{a} × {disp_b} = {{{n1} × {n2}/{d2}}} = {{{pn}/{pd}}}", "자연수와 분자를 곱해요 · 분모는 그대로"))
    else:
        lines.append(L(f"{disp_a} × {disp_b} = {{{n1} × {n2}/{d1} × {d2}}} = {{{pn}/{pd}}}", "분자끼리, 분모끼리 곱해요"))
    v = Fr(pn, pd)
    assert v == va * vb == target
    if gcd(pn, pd) > 1:
        g = gcd(pn, pd)
        lines.append(L(f"{{{pn}/{pd}}} = {{{pn} ÷ {g}/{pd} ÷ {g}}} = {fr_s(v)}", f"분자와 분모를 {g}로 나눠 약분" if True else ""))
        lines[-1]["memo"] = f"분자와 분모를 {jo(g, '으로')} 나눠 약분"
    if v.denominator != 1 and v > 1:
        lines.append(L(f"{fr_s(v)} = {mixed(v)}", f"{v.numerator} ÷ {v.denominator} = {v.numerator // v.denominator} … {v.numerator % v.denominator}"))
    ans = mixed(v) + (f" ({fr_s(v)})" if v.denominator != 1 and v > 1 else "")
    fig = None
    if d1 > 1 and d2 > 1 and d1 <= 12 and d2 <= 12 and A < 1 and B < 1:
        fig = {"kind": "dsl", "els": area(A, B, "q", "q", len(lines) - 1)}
    elif (d2 == 1 or d1 == 1) and v <= 1:
        f, n = (A, n2) if d2 == 1 else (B, n1)
        if f < 1 and n <= 6 and f.denominator <= 12:
            fig = {"kind": "dsl", "els": bars(f, n, 0)}
    plan = {1: "분자와 자연수를 곱하고 분모는 그대로", 4: "자연수와 분자를 곱하고 분모는 그대로", 7: "곱한 다음 분자와 분모를 같은 수로 나눠 약분",
            10: "대분수를 가분수로 바꾼 뒤 곱하고, 답은 대분수로"}.get(st) or ("분자끼리, 분모끼리 곱한다" if st in (5, 6) else
             "가분수 × 자연수 — 분자와 자연수를 곱하고, 답은 대분수로" if st in (8, 9) else "곱한 뒤 약분하고 대분수로" if st == 12 else
             "대분수를 가분수로 바꿔 곱하기" if st == 11 else "분자와 자연수를 곱하고 분모는 그대로 · 가분수는 대분수로")
    q = jo(f"{a} × {b}", "을를") + " 계산하시오."
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig=fig)
