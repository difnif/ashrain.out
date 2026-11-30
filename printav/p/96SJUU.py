# 좌표평면 · 그래프 해석 50 (96S-JUU · 중1-1 · 권도예) — 상황 그래프에서 값 읽기 · 가장 큰 값 · 변하지 않는 구간 · 증가 · 감소
#   그래프(꺾은선)는 PDF 의 길에서 꼭짓점을 읽고, 눈금 이름표로 좌표를 맞춘다. 그림은 프린트 그래프를 옮기고 그 위에
#   읽는 자리(점선 · 점) · 평평한 구간 · 변하는 구간을 칠한다.
import re
from lib.kit import *

FRAME = "mprint"
TITLE = "좌표평면 · 그래프 해석 50"
SHORT = "그래프 해석 50"
ICON = "📉"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-coord"
DESC = "산책 · 물통 · 기온 · 드론 그래프에서 값 읽기, 가장 큰 값, 변하지 않는 구간, 증가 · 감소 찾기(50문항)."
STAGES = {1: "그래프 값 읽기", 2: "가장 큰 값", 3: "변하지 않는 구간", 4: "증가 · 감소 해석"}
ST = {"그래프 값 읽기": 1, "가장 큰 값": 2, "변하지 않는 구간": 3, "증가·감소 해석": 4}

def fit(pairs):
    """[(화면 좌표, 값)] → 화면 좌표 → 값(일차식)"""
    (p0, v0), (p1, v1) = min(pairs), max(pairs)
    k = (v1 - v0) / (p1 - p0)
    return lambda p: v0 + (p - p0) * k, lambda v: p0 + (v - v0) / k

def solve(c):
    st = ST[c.it["topic"]]
    x, R = c.x, c.x.R
    line = [p for p in R.paths if p.tag == "fig" and p.stroke == (0.0, 0.0, 0.0) and len(p.items) >= 3 and all(i[0] == "l" for i in p.items)]
    need(line, "꺾은선")
    pl = max(line, key=lambda p: len(p.items))
    V = [(pl.items[0][1][0], pl.items[0][1][1])] + [(i[2][0], i[2][1]) for i in pl.items]
    labs = [l for l in x.label_lines() if re.fullmatch(r"\d+", l.s)]
    ybase = max(l.cy for l in labs)
    xl = [((l.x0 + l.x1) / 2, int(l.s)) for l in labs if abs(l.cy - ybase) < 2]
    yl = [(l.cy, int(l.s)) for l in labs if abs(l.cy - ybase) >= 2]
    need(len(xl) >= 3 and len(yl) >= 3, "눈금")
    fx, gx = fit(xl)
    fy, gy = fit(yl)
    # 꺾은선 꼭짓점 → 값(가장 가까운 눈금 · y 는 이름표 간격)
    ystep = abs(yl[0][1] - yl[1][1]) if len(yl) > 1 else 1
    P = [(round(fx(a)), round(fy(b) / ystep) * ystep) for a, b in V]
    q0 = c.q
    unit_y = re.search(r"y\s?(m|cm|℃)\s?라", q0)
    yu = unit_y.group(1) if unit_y else ""
    lines, ov = [], []
    f = c.fig()
    need(f, "그림")
    C = x.conv
    X = lambda v: C.X(gx(v))
    Y = lambda v: C.Y(gy(v))
    x0v = min(v for _, v in xl)
    els = f["els"]
    # x축 이름(「x(분)」)은 발문 줄로 읽혔으면 그림에 다시 붙인다
    for l in x.lines():
        if re.fullmatch(r"x\((분|초|시)\)", l.s):
            els.append({"k": "T", "x": C.X(l.x1), "y": C.Y(l.cy) + 10, "s": l.s, "z": 26, "a": "e"})
    xu = re.search(r"x\((분|초|시)\)", q0 + " ".join(l.s for l in x.lines()))
    xu = xu.group(1) if xu else ""
    q = re.sub(r"\s*x\((분|초|시)\)\s*", " ", q0)
    q = re.sub(r"^\d+\.\s*", "", q).replace("빼기도하였다", "빼기도 하였다")
    q = re.sub(r"\s*\(\s*\)\s*(m|cm|℃|시간|분|초|시)?\s*$", "", q).strip()
    ymin = min(v for _, v in yl)
    if st == 1:
        m = re.search(r"(\d+)(분|초|시)", q.split("다.")[-1] if "다." in q else q)
        mm = re.findall(r"(\d+)\s?(분 후|초 후|시)의 y", q)
        need(mm, "읽을 x")
        xv = int(mm[-1][0])
        pt = next(((a, b) for a, b in P if a == xv), None)
        need(pt, "꼭짓점")
        yv = pt[1]
        lines.append(L(f"x = {xv}에서 위로 → 그래프와 만나는 점 ({xv}, {yv})", "x축에서 출발해 그래프까지", nc=True))
        lines.append(L(f"그 점에서 왼쪽으로 → y = {yv}", "y축 눈금 읽기", nc=True))
        els.append({"k": "L", "x": X(xv), "y": Y(ymin), "x2": X(xv), "y2": Y(yv), "c": "blue", "sw": 4, "d": 1, "at": 0})
        els.append({"k": "D", "x": X(xv), "y": Y(yv), "r": 10, "f": "gold", "at": 0, "dl": 500})
        els.append({"k": "L", "x": X(xv), "y": Y(yv), "x2": X(x0v), "y2": Y(yv), "c": "blue", "sw": 4, "d": 1, "at": 1})
        ans, plan = f"{yv} {yu}", "x의 값에서 위로 올라가 그래프와 만나는 점의 y좌표"
    elif st == 2:
        top = max(b for _, b in P)
        pts = [(a, b) for a, b in P if b == top]
        lines.append(L(f"가장 높은 점: ({pts[0][0]}, {top})", "그래프의 가장 높은 곳", nc=True))
        lines.append(L(f"그 점에서 왼쪽으로 → y = {top}", "y축 눈금 읽기", nc=True))
        for k, (a, b) in enumerate(pts):
            els.append({"k": "D", "x": X(a), "y": Y(b), "r": 11, "f": "gold", "at": 0, "dl": 300 * k})
        els.append({"k": "L", "x": X(pts[0][0]), "y": Y(top), "x2": X(x0v), "y2": Y(top), "c": "blue", "sw": 4, "d": 1, "at": 1})
        ans, plan = f"{top} {yu}", "그래프에서 가장 높은 점을 찾아 y좌표를 읽어요"
    elif st == 3:
        segs = [(P[i - 1], P[i]) for i in range(1, len(P)) if P[i][1] == P[i - 1][1]]
        need(len(segs) == 1, "평평한 구간")
        (a0, b0), (a1, _) = segs[0]
        d = a1 - a0
        u = "시간" if xu == "시" else xu
        lines.append(L(f"평평한 구간: x = {a0}부터 x = {a1}까지", "가로로 평평 → y가 변하지 않아요", nc=True))
        lines.append(L(f"{a1} − {a0} = {d}", f"끝 x값 − 처음 x값 ({u})"))
        els.append({"k": "L", "x": X(a0), "y": Y(b0), "x2": X(a1), "y2": Y(b0), "c": "gold", "sw": 9, "at": 0})
        for a in (a0, a1):
            els.append({"k": "L", "x": X(a), "y": Y(b0), "x2": X(a), "y2": Y(ymin), "c": "blue", "sw": 3, "d": 1, "at": 1})
        ans, plan = f"{d} {u}", "그래프가 가로로 평평한 구간의 길이 = 끝 x값 − 처음 x값"
    else:
        mm = re.search(r"x의 값이 (\d+)에서 (\d+)까지", q)
        need(mm, "구간")
        a0, a1 = int(mm.group(1)), int(mm.group(2))
        p0 = next(((a, b) for a, b in P if a == a0), None)
        p1 = next(((a, b) for a, b in P if a == a1), None)
        need(p0 and p1, "구간 끝점")
        w = "증가한다" if p1[1] > p0[1] else "감소한다" if p1[1] < p0[1] else "변하지 않는다"
        shape = {"증가한다": "오른쪽 위로 올라가요", "감소한다": "오른쪽 아래로 내려가요", "변하지 않는다": "가로로 평평해요"}[w]
        lines.append(L(f"x = {a0}일 때 y = {p0[1]}, x = {a1}일 때 y = {p1[1]}", "두 점의 높이 비교", nc=True))
        lines.append(L(f"그래프가 {shape} → {w.replace('한다', '')}", None, nc=True))
        col = {"증가한다": "red", "감소한다": "blue", "변하지 않는다": "gold"}[w]
        els.append({"k": "D", "x": X(a0), "y": Y(p0[1]), "r": 10, "f": col, "at": 0})
        els.append({"k": "D", "x": X(a1), "y": Y(p1[1]), "r": 10, "f": col, "at": 0, "dl": 300})
        els.append({"k": "L", "x": X(a0), "y": Y(p0[1]), "x2": X(a1), "y2": Y(p1[1]), "c": col, "sw": 9, "at": 1})
        ans, plan = w, "오른쪽 위로 → 증가 · 오른쪽 아래로 → 감소 · 가로로 평평 → 변하지 않는다"
    f["must"] = 1
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig=f)
