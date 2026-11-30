# 4학년 한 꼭짓점에서 그은 대각선 100문제 (YH4-6XS · 초4) — 출발 꼭짓점에서 대각선을 모두 그어 대각선 · 작은 삼각형 세기
#   그림은 프린트 다각형(꼭짓점 · 출발 표시)을 다시 그린다: 점선 안내 → 대각선을 하나씩(번호) → 삼각형을 하나씩 칠하며(번호)
#   규칙(꼭짓점 − 3 · 꼭짓점 − 2)은 미리 말하지 않는다(답지: 「아이가 스스로 알아차리게」) — 마지막 줄에서 꼭짓점 수와 견주어 보게만
import re
from lib.kit import *
from lib.figconv import Conv
from lib.pdfx import lum

FRAME = "eprint"
TITLE = "한 꼭짓점에서 그은 대각선 100문제"
SHORT = "한 꼭짓점 대각선"
ICON = "✳️"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-2:다각형", "e-shape"
DESC = "출발 꼭짓점에서 대각선을 하나씩 그어 세고, 나누어진 작은 삼각형을 하나씩 칠하며 세어요 — 꼭짓점 수와 견주면 규칙이 보여요(100문항)."
PNAME = {4: "사각형", 5: "오각형", 6: "육각형", 7: "칠각형", 8: "팔각형", 9: "구각형", 10: "십각형"}
STAGES = {n - 3: PNAME[n] for n in PNAME}
TRI = ["blue", "gold", "green", "red", "purple", "blue", "gold", "green"]

def seq(k):
    return ", ".join(map(str, range(1, k + 1))) if k <= 4 else f"1, 2, …, {k}"

def solve(c):
    x = c.x
    cen = lambda r: ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
    dots = [p for p in x.R.paths if p.tag == "fig" and p.fill is not None and p.stroke is None and 3.5 <= p.rect[2] - p.rect[0] <= 11 and abs((p.rect[2] - p.rect[0]) - (p.rect[3] - p.rect[1])) < 0.6]
    need(len(dots) >= 4, "꼭짓점")
    big = max(dots, key=lambda p: p.rect[2] - p.rect[0])
    need(sum(1 for p in dots if p.rect[2] - p.rect[0] > 7) == 1, "출발 꼭짓점 하나")
    outline = [p for p in x.R.paths if p.stroke is not None and (p.fill is None or lum(p.fill) > 0.95) and p.tag in ("fig", "bg") and p.items and all(i[0] in ("l", "qu") for i in p.items) and (p.rect[2] - p.rect[0]) > 20]
    need(len(outline) == 1, "다각형 테두리")
    pts = []
    for it in outline[0].items:
        cand = list(it[1]) if it[0] == "qu" else [it[1], it[2]]
        for pt in cand:
            pt = (float(pt[0]), float(pt[1]))
            if not pts or (abs(pt[0] - pts[-1][0]) > 0.5 or abs(pt[1] - pts[-1][1]) > 0.5):
                if not (len(pts) > 2 and abs(pt[0] - pts[0][0]) < 0.5 and abs(pt[1] - pts[0][1]) < 0.5):
                    pts.append(pt)
    n = len(pts)
    need(n == len(dots), f"꼭짓점 수 {n} · 점 {len(dots)}")
    for p in dots:
        q_ = cen(p.rect)
        need(any(abs(q_[0] - a) < 0.8 and abs(q_[1] - b) < 0.8 for a, b in pts), "점이 꼭짓점 위에")
    S = cen(big.rect)
    s = min(range(n), key=lambda i: (pts[i][0] - S[0]) ** 2 + (pts[i][1] - S[1]) ** 2)
    pts = pts[s:] + pts[:s]                      # 출발 꼭짓점이 0번
    # 볼록한가(대각선이 모두 안쪽) — 아니면 따로 따져야 한다
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    sg = [cr(pts[i], pts[(i + 1) % n], pts[(i + 2) % n]) for i in range(n)]
    need(all(v > 0 for v in sg) or all(v < 0 for v in sg), "볼록 다각형")
    d, t = n - 3, n - 2
    assert len(range(2, n - 1)) == d and len(range(1, n - 1)) == t
    # 그림 — 다각형을 새로 그린다(프린트 점선은 가름줄로 잘못 읽히기도 해서)
    xs = [a for a, _ in pts]; ys = [b for _, b in pts]
    C = Conv((min(xs) - 12, min(ys) - 14, max(xs) + 12, max(ys) + 10), smax=4.0)
    P = [[C.X(a), C.Y(b)] for a, b in pts]
    els = []
    lab = next((l for l in x.label_lines() if l.s == "출발"), None)
    for i in range(2, n - 1):
        els.append({"k": "L", "x": P[0][0], "y": P[0][1], "x2": P[i][0], "y2": P[i][1], "c": "soft", "sw": 2, "d": 1})
    els.append({"k": "P", "pts": P, "sw": 4})
    for i in range(1, n):
        els.append({"k": "D", "x": P[i][0], "y": P[i][1], "r": 7})
    els.append({"k": "D", "x": P[0][0], "y": P[0][1], "r": 12, "f": "red"})
    if lab:
        lx, ly = (lab.x0 + lab.x1) / 2, lab.cy
        els.append({"k": "T", "x": C.X(lx), "y": C.Y(ly) + 10, "s": "출발", "z": 28, "c": "red", "b": 760})
    # 1줄: 대각선 하나씩
    for j, i in enumerate(range(2, n - 1)):
        els.append({"k": "L", "x": P[0][0], "y": P[0][1], "x2": P[i][0], "y2": P[i][1], "c": "red", "sw": 5, "at": 1, "dr": 1, "dl": 650 * j})
        ux, uy = P[i][0] - P[0][0], P[i][1] - P[0][1]
        ln_ = (ux * ux + uy * uy) ** 0.5
        mx, my = P[i][0] + ux / ln_ * 34, P[i][1] + uy / ln_ * 34          # 이어진 꼭짓점 바로 바깥에 번호
        els.append({"k": "C", "x": round(mx, 1), "y": round(my, 1), "r": 19, "c": "red", "sw": 3, "at": 1, "dl": 650 * j + 450})
        els.append({"k": "T", "x": round(mx, 1), "y": round(my + 10, 1), "s": str(j + 1), "z": 28, "c": "red", "b": 800, "at": 1, "dl": 650 * j + 450})
    # 2줄: 삼각형 하나씩
    for j, i in enumerate(range(1, n - 1)):
        tri = [P[0], P[i], P[i + 1]]
        gx, gy = sum(q_[0] for q_ in tri) / 3, sum(q_[1] for q_ in tri) / 3
        els.append({"k": "P", "pts": tri, "c": "none", "f": TRI[j % len(TRI)], "fo": 0.28, "at": 2, "dl": 600 * j})
        els.append({"k": "T", "x": gx, "y": gy + 11, "s": str(j + 1), "z": 34, "c": TRI[j % len(TRI)], "b": 800, "at": 2, "dl": 600 * j + 250})
    nm = PNAME.get(n, f"{n}각형")
    lines = [L("출발 꼭짓점에서 이웃하지 않은 꼭짓점으로 하나씩 이어요", "이웃한 꼭짓점과 이으면 변이에요"),
             L(f"대각선: {seq(d)} → {d}개", "하나씩 그으며 세기"),
             L(f"삼각형: {seq(t)} → {t}개", "대각선이 나눈 조각 세기"),
             L(f"{nm}: 꼭짓점 {n}개 → 대각선 {d}개 · 삼각형 {t}개", "꼭짓점 수와 견주어 보세요")]
    return dict(st=n - 3, q=f"{nm}의 출발 꼭짓점에서 대각선을 모두 그어 보세요. 대각선은 몇 개이고, 나누어진 삼각형은 몇 개입니까?",
                plan="출발 꼭짓점에서 이웃하지 않은 꼭짓점마다 하나씩 — 그으며 세고, 나누어진 삼각형도 하나씩 세기",
                lines=lines, ans=f"대각선 {d}개 · 삼각형 {t}개", fig={"kind": "dsl", "els": els})
