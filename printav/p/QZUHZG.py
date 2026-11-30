# 2학년 길이 — 들렀다 간 길은 얼마나 더 멀까? 40 (QZU-HZG · 초2)
import re, math
from lib.kit import *
from lib.units import parse_mcm, mcm, add_lines, sub_lines

FRAME = "eprint"
TITLE = "길이 — 들렀다 간 길은 얼마나 더 멀까?"
SHORT = "들렀다 간 길"
ICON = "🚶"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:길이 재기", "e-unit"
DESC = "들렀다 간 길 = 두 길의 합, 더 걸은 길이 = 두 길의 차 — m는 m끼리, cm는 cm끼리 받아올림 · 받아내림까지(40문항)."
STAGES = {1: "받아올림 없이", 2: "cm에서 받아올림", 3: "cm에서 받아내림", 4: "받아올림 · 받아내림 함께", 5: "덜 걸은 길 · 섞어서"}
THUMB = "14"

def solve(c):
    n = int(c.no)
    labs = c.x.label_lines()
    ws = [l for l in labs if l.s.startswith("①")]
    clip = (0, 0, ws[0].x0 - 3, 2000) if ws else None
    fig = c.fig(clip=clip, drop_labels=r"^(m|cm)$")
    dist = [l for l in labs if re.fullmatch(r"\d+m \d+cm|\d+m|\d+cm", l.s) and (not clip or l.x1 < clip[2])]
    need(len(dist) == 3, f"거리 {len(dist)}")
    q = c.q
    way = re.search(r"([가-힣]+)에 들렀다", q).group(1)
    places = [l for l in labs if re.fullmatch(r"[가-힣]+", l.s) and (not clip or l.x1 < clip[2])]
    P = {l.s: ((l.x0 + l.x1) / 2, l.cy) for l in places}
    need(way in P, "들른 곳")
    ends = [k for k in P if k != way]
    need(len(ends) == 2, f"끝 {ends}")
    a, b, w = P[ends[0]], P[ends[1]], P[way]
    mid = lambda p, r: ((p[0] + r[0]) / 2, (p[1] + r[1]) / 2)
    # 바로 가는 길의 이름표 = 두 끝을 잇는 변의 가운데에 가장 가까운 것
    M = mid(a, b)
    dd = sorted(dist, key=lambda l: math.hypot((l.x0 + l.x1) / 2 - M[0], l.cy - M[1]))
    direct = dd[0]
    legs = [l for l in dist if l is not direct]
    v1, v2, vd = parse_mcm(legs[0].s), parse_mcm(legs[1].s), parse_mcm(direct.s)
    tot = v1 + v2
    diffv = tot - vd
    s1, m1 = add_lines(v1, v2)
    s2, m2 = sub_lines(tot, vd)
    lines = [L(s1, "① 들렀다 간 길 — " + m1), L(s2, "② 두 길의 차이 — " + m2)]
    # 그림: 들른 길 두 변이 빛나고(1줄) · 바로 가는 길이 빛남(2줄)
    for el in fig["els"]:
        if el["k"] == "T" and el["s"] in (legs[0].s, legs[1].s):
            el["hl"] = 1
    els = fig["els"]
    for l, at, col in ((legs[0], 0, "coral"), (legs[1], 0, "coral"), (direct, 1, "teal")):
        X0, Y0 = c.x.conv.X((l.x0 + l.x1) / 2), c.x.conv.Y(l.cy)
        w_ = c.x.conv.L(l.x1 - l.x0) + 26
        els.append({"k": "R", "x": round(X0 - w_ / 2, 1), "y": round(Y0 - 24, 1), "w": round(w_, 1), "h": 48, "rx": 12, "c": col, "sw": 3.5, "at": at})
    carry = (v1 % 100) + (v2 % 100) >= 100
    borrow = (tot % 100) < (vd % 100)
    st = 5 if "덜" in q else (4 if carry and borrow else 2 if carry else 3 if borrow else 1)
    plan = "들렀다 간 길(두 길의 합)을 구한 뒤, 바로 가는 길을 뺀다" if "덜" not in q else "덜 걸은 길이 = 들렀다 간 길 − 바로 간 길"
    return dict(st=st, plan=plan, lines=lines, ans=mcm(diffv), fig=fig)
