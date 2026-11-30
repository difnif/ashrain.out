# 3학년 60의 분수 50문제 (CNM-NVJ · 초3) — 60을 「1시간 = 60분」으로: 분모로 나누고 분자만큼 곱한다
import re
from lib.kit import *

FRAME = "eprint"
TITLE = "60의 분수 50문제"
SHORT = "60의 분수"
ICON = "⏱️"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:분수", "e-fsize"
DESC = "60을 1시간(60분)으로 — 분모로 나누면 한 칸, 분자만큼 곱하면 답. 단위분수 · 진분수 · 가분수 · 대분수까지(50문항)."
STAGES = {1: "단위분수", 2: "진분수", 3: "가분수", 4: "대분수"}
THUMB = "13"

def pies(w, a, b, at_unit=0, at_fill=1):
    """시계 판 모양 원 — w 개는 다 칠하고, 하나는 b 칸 중 a 칸"""
    n = w + (1 if a else 0)
    r = 120 if n <= 2 else 92 if n <= 3 else 72
    gap = 2 * r + 34
    x0 = 330 - gap * (n - 1) / 2
    els = []
    for i in range(n):
        cx, cy = round(x0 + gap * i, 1), 340
        full = i < w
        k = b if full else a
        els.append({"k": "C", "x": cx, "y": cy, "r": r, "c": "ink", "sw": 3.5})
        for j in range(12):
            import math
            t = math.radians(j * 30)
            els.append({"k": "L", "x": round(cx + r * 0.9 * math.sin(t), 1), "y": round(cy - r * 0.9 * math.cos(t), 1),
                        "x2": round(cx + r * math.sin(t), 1), "y2": round(cy - r * math.cos(t), 1), "c": "soft", "sw": 2})
        for j in range(b):
            import math
            t = math.radians(j * 360 / b)
            els.append({"k": "L", "x": cx, "y": cy, "x2": round(cx + r * math.sin(t), 1), "y2": round(cy - r * math.cos(t), 1),
                        "c": "sky", "sw": 2.5, "at": at_unit, "dl": j * 90})
        for j in range(k):
            a0, a1 = j * 360 / b, (j + 1) * 360 / b
            els.append({"k": "A", "x": cx, "y": cy, "r": round(r - 2, 1), "a0": round(90 - a1, 2), "a1": round(90 - a0, 2), "f": "gold",
                        "fo": 0.45, "c": "gold", "sw": 2, "at": at_fill, "dl": j * 160 + (i * 300 if full else 0), "rv": 1})
        els.append({"k": "T", "x": cx, "y": cy + r + 44, "s": "60분" if full else f"{a}칸 / {b}칸", "z": 28, "c": "soft", "at": at_fill})
    return els

def solve(c):
    q = c.q
    m = re.search(r"60의 (?:(\d+))?\{(\d+)/(\d+)\}", q)
    need(m, "발문")
    w, a, b = int(m.group(1) or 0), int(m.group(2)), int(m.group(3))
    need(60 % b == 0, "60이 분모로 나누어떨어짐")
    u = 60 // b
    lines = []
    if w:
        lines.append(L(f"60 × {w} = {60 * w}", f"자연수 {w} → 1시간이 {w}번"))
        lines.append(L(f"60 ÷ {b} = {u}", f"1시간을 {b}칸으로 똑같이 나누면 한 칸은 {u}분"))
        if a > 1:
            lines.append(L(f"{u} × {a} = {u * a}", f"{a}칸"))
        v = 60 * w + u * a
        lines.append(L(f"{60 * w} + {u * a} = {v}"))
        st = 4
        fig = pies(w, a, b, 1, 2)
    else:
        lines.append(L(f"60 ÷ {b} = {u}", f"1시간을 {b}칸으로 똑같이 나누면 한 칸은 {u}분"))
        if a > 1:
            lines.append(L(f"{u} × {a} = {u * a}", f"{a}칸"))
        v = u * a
        st = 1 if a == 1 else 2 if a < b else 3
        ww, aa = divmod(a, b)
        fig = pies(ww, aa, b, 0, 1 if a > 1 else 0)
    hm = f"{v // 60}시간 {v % 60}분" if v >= 60 and v % 60 else (f"{v // 60}시간" if v >= 60 else f"{v}분")
    lines[-1]["memo"] = (lines[-1].get("memo", "") + " · " if lines[-1].get("memo") else "") + f"시간으로 말하면 {hm}"
    return dict(st=st, plan="분모로 나누기(÷) → 분자만큼 곱하기(×)" + (" · 자연수만큼 60을 먼저" if w else ""), lines=lines, ans=str(v),
                fig={"kind": "dsl", "els": fig, "must": 1})
