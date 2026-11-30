# 겨냥도와 전개도 — 길이 채우기 192 (86K-S5E · 초5 · 박러비)
#   1부 겨냥도 → 전개도 길이 · 2부 전개도 → 겨냥도 길이: □ 칸마다 옆의 선분이 어느 모서리인지 — 답은 빠른 정답 차례(위에서 아래로, 같은 높이는 왼쪽부터)
#   3부 · 4부 모든 모서리의 길이의 합: 같은 길이의 모서리가 4개씩 3묶음 → (가로 + 세로 + 높이) × 4
import re
from lib.kit import *
from lib.pdfx import lum
from lib.item import shape_kind

FRAME = "eprint"
TITLE = "겨냥도와 전개도 — 길이 채우기 192"
SHORT = "겨냥도 · 전개도 길이 192"
ICON = "🧊"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:직육면체", "e-box"
DESC = "겨냥도의 모서리 길이를 전개도 선분에 옮겨 쓰고(거꾸로도), 모든 모서리의 길이의 합은 (가로 + 세로 + 높이) × 4(192문항)."
STAGES = {1: "겨냥도 → 전개도 길이", 2: "전개도 → 겨냥도 길이", 3: "겨냥도 — 모든 모서리의 합", 4: "전개도 — 모든 모서리의 합"}
TOPIC = {"겨냥도→전개도 길이": 1, "전개도→겨냥도 길이": 2, "겨냥도 모서리 합": 3, "전개도 모서리 합": 4}

def boxes(x, wmax=34, hmax=30):
    out = []
    for p in x.R.paths:
        if p.tag in ("badge", "frame", "bg", "pill"):
            continue
        w, h = p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]
        if shape_kind(p) == "rrect" and p.stroke is not None and (p.fill is None or lum(p.fill) > 0.9) and 13 <= w <= wmax and 13 <= h <= hmax:
            out.append(p.rect)
    return out

def segs(x, skip):
    """그림의 곧은 선분들(칸 테두리는 빼고)"""
    out = []
    for p in x.fig_paths():
        if any(abs(p.rect[0] - r[0]) < 0.5 and abs(p.rect[1] - r[1]) < 0.5 for r in skip):
            continue
        for it in p.items:
            if it[0] == "l":
                out.append((it[1][0], it[1][1], it[2][0], it[2][1]))
            elif it[0] == "re":
                r = it[1]
                out += [(r[0], r[1], r[2], r[1]), (r[2], r[1], r[2], r[3]), (r[2], r[3], r[0], r[3]), (r[0], r[3], r[0], r[1])]
            elif it[0] == "qu":
                q = [tuple(map(float, v)) for v in it[1]]
                out += [(q[0][0], q[0][1], q[1][0], q[1][1]), (q[1][0], q[1][1], q[3][0], q[3][1]), (q[3][0], q[3][1], q[2][0], q[2][1]), (q[2][0], q[2][1], q[0][0], q[0][1])]
    return [s for s in out if ((s[2] - s[0]) ** 2 + (s[3] - s[1]) ** 2) ** 0.5 > 6]

def seg_dist(s, px, py):
    x1, y1, x2, y2 = s
    dx, dy = x2 - x1, y2 - y1
    t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / max(1e-9, dx * dx + dy * dy)))
    return ((x1 + t * dx - px) ** 2 + (y1 + t * dy - py) ** 2) ** 0.5

def cm_fig(c, bx):
    """그림 + 길이 이름표(「8cm」 — 글줄로 읽혀 빠지던 것)를 제자리에 · □ 칸 테두리 · 흐린 글씨는 빼고"""
    x = c.x
    cms = [s for s in x.R.spans if re.fullmatch(r"\d+cm", s.t.strip())]
    fig = c.fig(extra_rects=[(s.x0, s.y0, s.x1, s.y1) for s in cms] + [tuple(r) for r in bx])
    need(fig, "그림")
    C = x.conv
    have = {(e.get("s"), round(e["x"])) for e in fig["els"] if e["k"] == "T"}
    for s in cms:
        if (s.t.strip(), round(C.X(s.cx))) not in have:
            fig["els"].append({"k": "T", "x": C.X(s.cx), "y": C.Y(s.oy), "s": s.t.strip(), "z": max(26, C.L(s.size)), "b": 700})
    return fig, cms

def solve(c):
    st = TOPIC[c.it.get("topic")]
    x = c.x
    q0 = re.search(r"^.*?(?:써넣으시오|구하시오)\.", c.q.replace("□ 안에", "□안에"))
    need(q0, "발문")
    q = q0.group(0).replace("□안에", "□ 안에")
    q = re.sub(r"\s*\d+cm\s*", " ", q)
    q = re.sub(r"\s*→\s*", " ", q)
    q = re.sub(r"(?<=[가-힣])\s*□(?!\s*안)", "", q)
    q = re.sub(r"\s+", " ", q).strip()
    if st <= 2:
        vals = [int(v) for v in re.findall(r"\d+", c.ans0)]
        bx = boxes(x)
        need(len(bx) == len(vals), f"칸 {len(bx)} · 답 {len(vals)}")
        bx.sort(key=lambda r: (round((r[1] + r[3]) / 2 / 8), (r[0] + r[2]) / 2))
        fig, cms = cm_fig(c, bx)
        C = x.conv
        # 칸 안 흐린 글씨(따라 쓰기)는 지우고, 답을 판서 줄마다 하나씩
        def inside(e, r):
            if e["k"] != "T":
                return False
            return C.X(r[0]) - 2 <= e["x"] <= C.X(r[2]) + 2 and C.Y(r[1]) - 2 <= e["y"] - e.get("z", 30) * 0.35 <= C.Y(r[3]) + 2
        fig["els"] = [e for e in fig["els"] if not any(inside(e, r) for r in bx)]
        given = cms
        SG = segs(x, bx)
        lines = []
        ks = []
        for i, (r, v) in enumerate(zip(bx, vals)):
            cx, cy = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
            s = min(SG, key=lambda s: seg_dist(s, cx, cy)) if SG else None
            memo = None
            if given:
                hit = [l for l in given if int(l.t.strip()[:-2]) == v]
                memo = ("겨냥도" if st == 1 else "전개도") + f"의 {v}cm와 같은 길이" if hit else None
            lines.append(L(f"□ → {v}cm", memo or "접으면 맞닿는 모서리 — 길이가 같아요"))
            at = len(lines) - 1
            fig["els"].append({"k": "T", "x": C.X(cx), "y": C.Y(cy) + 11, "s": str(v), "z": 30, "c": "red", "b": 800, "at": at})
            fig["els"].append({"k": "R", "x": C.X(r[0]), "y": C.Y(r[1]), "w": C.L(r[2] - r[0]), "h": C.L(r[3] - r[1]), "rx": 8, "c": "red", "sw": 4, "at": at})
            if s and seg_dist(s, cx, cy) < 30:
                fig["els"].append({"k": "L", "x": C.X(s[0]), "y": C.Y(s[1]), "x2": C.X(s[2]), "y2": C.Y(s[3]), "c": "gold", "sw": 8, "at": at})
            for l in given:
                if int(l.t.strip()[:-2]) == v:
                    fig["els"].append({"k": "R", "x": C.X(l.x0 - 3), "y": C.Y(l.y0 - 3), "w": C.L(l.x1 - l.x0 + 6), "h": C.L(l.y1 - l.y0 + 6), "rx": 8, "c": "gold", "sw": 3, "at": at})
        fig["must"] = 1
        plan = ("겨냥도의 가로 · 세로 · 높이가 전개도의 어느 선분이 되는지 — 접으면 맞닿는 선분은 길이가 같다" if st == 1 else
                "전개도의 선분 길이가 겨냥도의 어느 모서리인지 — 같은 방향의 모서리는 길이가 같다")
        return dict(st=st, q=q, plan=plan, lines=lines, ans=c.ans0, fig=fig)
    m = re.fullmatch(r"\((\d+)\+(\d+)\+(\d+)\)×4 = (\d+)cm", c.ans0.replace(" ", "").replace("=", " = "))
    need(m, "합 꼴")
    a, b, d, S = map(int, m.groups())
    need((a + b + d) * 4 == S, "합 검산")
    cube = a == b == d
    lines = [L("직육면체의 모서리 12개 — 길이가 같은 모서리가 4개씩 3묶음" if not cube else "정육면체의 모서리 12개 — 길이가 모두 같아요", None, nc=True),
             L(f"({a} + {b} + {d}) × 4 = {S}", "세 길이의 합 × 4"),
             L(f"{S}cm", "모든 모서리의 길이의 합")]
    bx = boxes(x, 70, 44)
    fig, cms = cm_fig(c, [])
    C = x.conv
    def is_box(e):
        cx_cy = None
        if e["k"] == "R":
            cx_cy = (e["x"] + e["w"] / 2, e["y"] + e["h"] / 2)
        elif e["k"] == "M":
            xs = [v for pl in e["pl"] for v in pl[0::2]]; ys = [v for pl in e["pl"] for v in pl[1::2]]
            cx_cy = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
        if cx_cy is None:
            return False
        return any(C.X(r[0]) - 2 <= cx_cy[0] <= C.X(r[2]) + 2 and C.Y(r[1]) - 2 <= cx_cy[1] <= C.Y(r[3]) + 2 for r in bx)
    def in_bx(px, py):
        return any(C.X(r[0]) - 2 <= px <= C.X(r[2]) + 2 and C.Y(r[1]) - 2 <= py <= C.Y(r[3]) + 2 for r in bx)
    for e in fig["els"]:                                    # 여러 칸이 한 묶음(M)이면 칸마다 따로 뺀다
        if e["k"] == "M":
            keep = [not in_bx((min(pl[0::2]) + max(pl[0::2])) / 2, (min(pl[1::2]) + max(pl[1::2])) / 2) for pl in e["pl"]]
            e["pl"] = [pl for pl, k_ in zip(e["pl"], keep) if k_]
            if isinstance(e.get("zc"), list):
                e["zc"] = [z for z, k_ in zip(e["zc"], keep) if k_]
    fig["els"] = [e for e in fig["els"] if not (e["k"] == "M" and not e["pl"])]
    fig["els"] = [e for e in fig["els"] if not is_box(e) and not (e["k"] == "T" and re.fullmatch(r"\d+", str(e.get("s", ""))) and
                  any(C.X(r[0]) - 2 <= e["x"] <= C.X(r[2]) + 2 and C.Y(r[1]) - 2 <= e["y"] - 10 <= C.Y(r[3]) + 2 for r in bx))]
    for s_ in cms:
        fig["els"].append({"k": "R", "x": C.X(s_.x0 - 3), "y": C.Y(s_.y0 - 3), "w": C.L(s_.x1 - s_.x0 + 6), "h": C.L(s_.y1 - s_.y0 + 6), "rx": 8, "c": "gold", "sw": 3, "at": 1})
    fig["must"] = 1
    return dict(st=st, q=q, plan="(가로 + 세로 + 높이) × 4 — 같은 길이의 모서리가 4개씩", lines=lines,
                ans=f"({a} + {b} + {d}) × 4 = {S}cm", fig=fig)
