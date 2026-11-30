# 정비례 · 반비례 그래프 위의 점 200 (권도예) 두 장이 함께 쓰는 풀이 — y = ax · y = a/x 에 수를 넣어 빈칸 구하기 · 상황에서 관계식
#   그림: 좌표평면에 그래프를 그리고, 구한 점을 원점에서 x만큼 → y만큼 가서 찍기
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.coord import plane, walk, fmt

N = lambda s: Fr(s.replace("−", "-").replace(" ", ""))

def rel(s, inv):
    """「y= −6x」 · 「y=x」 · 「y= − {18/x}」 → a"""
    s = s.replace(" ", "")
    if inv:
        m = re.search(r"y=(−|-)?\{(\d+)/x\}", s) or re.search(r"y=(−|-)?(\d+)/x", s)
        need(m, "관계식")
        return Fr(int(m.group(2))) * (-1 if m.group(1) else 1)
    m = re.search(r"y=(−?)(\d*(?:\{\d+/\d+\})?)x", s)
    need(m, "관계식")
    k = m.group(2)
    mm = re.fullmatch(r"(\d*)\{(\d+)/(\d+)\}", k) if k else None
    a = (Fr(int(mm.group(2)), int(mm.group(3))) * (int(mm.group(1)) if mm.group(1) else 1)) if mm else Fr(int(k) if k else 1)
    return a * (-1 if m.group(1) else 1)

def eq_s(a, inv):
    if inv:
        return f"y = {'−' if a < 0 else ''}{{{abs(a)}/x}}"
    return "y = " + ("x" if a == 1 else "−x" if a == -1 else f"{fmt(a)}x")

def fy(a, x, inv):
    return a / x if inv else a * x

def fx(a, y, inv):
    return a / y if inv else y / a

def P(v):
    t = fmt(v)
    return f"({t})" if v < 0 else t

def graph(a, inv, pts, at=1):
    R = int(max([6] + [abs(v) + 1 for p in pts for v in p]) + 0.999)
    lab = 2 if R <= 10 else 5 if R <= 30 else 10
    els, X, Y = plane(-R, R, lab=lab)
    if inv:
        for sg in (1, -1):
            xs = [sg * (abs(a) / R) * (R * abs(a) / abs(a)) ** (i / 40) for i in range(41)] if False else None
            seg = []
            for i in range(1, 400):
                x = sg * R * i / 400
                y = a / x
                if abs(y) <= R:
                    seg.append([X(x), Y(y)])
            if len(seg) > 1:
                els.append({"k": "P", "pts": thin(seg, 5), "z": 0, "c": "blue", "sw": 4, "at": "p"})
    else:
        x1 = min(R, R / abs(a)) if a else R
        els.append({"k": "L", "x": X(-x1), "y": Y(-a * x1), "x2": X(x1), "y2": Y(a * x1), "c": "blue", "sw": 4, "at": "p"})
    for k_, (x, y) in enumerate(pts):
        els += walk(X, Y, x, y, at if isinstance(at, int) else at, "red", f"({fmt(x)}, {fmt(y)})", dl=300 * k_)
    return {"kind": "dsl", "els": els}

def solve(c, inv):
    topic = c.it["topic"]
    q = re.sub(r"^\d+\.\s*", "", c.q)
    a0 = c.ans0
    st = 1 if "상황" in topic else 2 if "x → y" in topic else 3 if "y → x" in topic else 4 if "좌표 여러" in topic else 1
    plan = ("반비례: x × y = a (일정) → y = {a/x}" if inv else "정비례: y는 x의 a배 → y = ax") + " · 수를 넣어 빈칸 구하기"
    if st == 1:
        a = rel(a0.replace("y=", "y= "), inv)
        q = re.sub(r"\s*y = □\s*$", "", q).strip()
        if inv:
            lines = [L(f"(x) × (y) = {fmt(a)} — 늘 같아요", "곱이 일정하면 반비례"), L(eq_s(a, inv), "y = {a/x}", nc=True)]
        else:
            lines = [L(f"x = 1 → y = {fmt(a)}, x = 2 → y = {fmt(2 * a)}, x = 3 → y = {fmt(3 * a)}", "x가 2배, 3배 …면 y도 2배, 3배 …"),
                     L(eq_s(a, inv), f"y는 x의 {fmt(a)}배", nc=True)]
        return dict(st=st, q=q, plan=plan, lines=lines, ans=eq_s(a, inv), fig=None, chk=False)
    m = re.match(r"(y=.*?)(?:에서|의 그래프)", q.replace(" ", "").replace("y=", "y=")) or re.match(r"(y=.+?)(에서|의)", q)
    a = rel(q, inv)
    if st in (2, 3):
        mm = re.search(r"([xy]) = (−?\s?\d+)\s*일 때", q)
        need(mm, "주어진 값")
        v = N(mm.group(2))
        if mm.group(1) == "x":
            y = fy(a, v, inv)
            lines = [L(f"{eq_s(a, inv)}에 x = {fmt(v)}", "x에 수를 넣어요", nc=True),
                     L(f"y = {'{' + fmt(a) + '/' + P(v) + '}' if inv else fmt(a) + ' × ' + P(v)} = {fmt(y)}".replace("{" + fmt(a) + "/" + P(v) + "}", f"{fmt(a)} ÷ {P(v)}"), None)]
            pts, ans = [(v, y)], fmt(y)
        else:
            x = fx(a, v, inv)
            if inv:
                lines = [L(f"{fmt(v)} = {{{fmt(a)}/x}} → x × {P(v)} = {fmt(a)}", "곱이 일정해요"), L(f"x = {fmt(a)} ÷ {P(v)} = {fmt(x)}", None)]
            else:
                lines = [L(f"{fmt(v)} = {fmt(a)} × x" if a != 1 else f"{fmt(v)} = x", "y에 수를 넣어요", nc=True),
                         L(f"x = {fmt(v)} ÷ {P(a)} = {fmt(x)}" if a != 1 else f"x = {fmt(x)}", None, nc=(a == 1))]
            pts, ans = [(x, v)], fmt(x)
        lines.append(L(f"순서쌍 ({fmt(pts[0][0])}, {fmt(pts[0][1])})", "그래프 위의 점", nc=True))
        q = re.sub(r"\s*순서쌍.*$", "", q).strip() + " 빈칸에 알맞은 수를 구하시오."
    else:
        prs = re.findall(r"\(\s*(□|−?\s?\d+)\s*,\s*(□|−?\s?\d+)\s*\)", q)
        need(prs, "순서쌍")
        lines, pts, outs = [], [], []
        for px, py in prs:
            if px == "□":
                yv = N(py); xv = fx(a, yv, inv)
                lines.append(L(f"(□, {fmt(yv)}): {fmt(yv)} = " + (f"{{{fmt(a)}/x}}" if inv else ("x" if a == 1 else f"{fmt(a)}x")) + f" → x = {fmt(xv)}", None, nc=True))
                outs.append(fmt(xv))
            else:
                xv = N(px); yv = fy(a, xv, inv)
                lines.append(L(f"({fmt(xv)}, □): y = " + (f"{fmt(a)} ÷ {P(xv)}" if inv else f"{fmt(a)} × {P(xv)}") + f" = {fmt(yv)}", None))
                outs.append(fmt(yv))
            pts.append((xv, yv))
        lines[0]["memo"] = "점마다 관계식에 수를 넣어요"
        ans = ", ".join(outs)
        q = re.sub(r"\s*\(.*$", "", q).strip() + " — 빈칸에 알맞은 수를 차례로 구하시오. " + " ".join(f"({x_}, {y_})" for x_, y_ in prs)
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig=graph(a, inv, pts, at=len(lines) - 1))
