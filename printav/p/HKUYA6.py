# 직육면체 면 찾기 합본 90 (HKU-YA6 · 초5 · 박러비) — 꼭짓점과 만나는 면 · 수직인 면 · 평행한(마주 보는) 면
#   그림의 꼭짓점 · 모서리(실선 · 점선)로 직육면체의 면 여섯 개를 찾아(4-고리) 이름을 맞춰 보고, 찾는 면을 하나씩 칠한다
#   2부 수직인 면: 「주어진 면의 모서리 4개를 하나씩 짚어요. 그 모서리를 함께 쓰는 면이 수직인 면 — 면 이름은 그 모서리 두 글자부터」(프린트 말)
import re
from itertools import combinations
from lib.kit import *
from lib.pdfx import lum
from lib.item import shape_kind

FRAME = "eprint"
TITLE = "직육면체 면 찾기 합본 90"
SHORT = "직육면체 면 찾기 90"
ICON = "📦"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:직육면체", "e-box"
DESC = "꼭짓점과 만나는 면 3개 · 한 면과 수직인 면 4개(모서리를 하나씩 짚어) · 평행한 면 1개 — 면을 하나씩 칠하며(90문항)."
STAGES = {1: "꼭짓점과 만나는 면", 2: "수직인 면", 3: "평행한(마주 보는) 면"}
COL = ["blue", "gold", "green", "purple"]

def cyc_eq(a, b):
    return set(a) == set(b)

def solve(c):
    x = c.x
    P = [p for p in x.R.paths if p.tag == "fig"]
    dots = [((p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2) for p in P if shape_kind(p) == "circle" and p.fill is not None and lum(p.fill) < 0.2]
    need(len(dots) == 8, f"꼭짓점 {len(dots)}")
    near = lambda q: min(range(8), key=lambda i: (dots[i][0] - q[0]) ** 2 + (dots[i][1] - q[1]) ** 2)
    dist = lambda i, q: ((dots[i][0] - q[0]) ** 2 + (dots[i][1] - q[1]) ** 2) ** 0.5
    E = set()
    for p in P:
        if shape_kind(p) == "circle":
            continue
        if p.stroke is not None and lum(p.stroke) < 0.2 and len(p.items) == 1 and p.items[0][0] == "l":
            a, b = p.items[0][1], p.items[0][2]
            i, j = near(a), near(b)
            if dist(i, a) < 2 and dist(j, b) < 2 and i != j:
                E.add(frozenset((i, j)))
        elif p.fill is not None and lum(p.fill) < 0.3 and len(p.items) > 3:          # 점선(조각을 칠한 것) — 직사각형 칸의 맞은 귀퉁이
            r = p.rect
            for qa, qb in (((r[0], r[1]), (r[2], r[3])), ((r[0], r[3]), (r[2], r[1]))):
                i, j = near(qa), near(qb)
                if dist(i, qa) < 6 and dist(j, qb) < 6 and i != j:
                    E.add(frozenset((i, j)))
                    break
    need(len(E) == 12, f"모서리 {len(E)}")
    adj = {i: {j for e in E for j in e if i in e and j != i} for i in range(8)}
    need(all(len(adj[i]) == 3 for i in range(8)), "꼭짓점마다 모서리 3개")
    faces = set()
    for a, cc in combinations(range(8), 2):
        com = adj[a] & adj[cc]
        if len(com) == 2 and cc not in adj[a]:
            b, d = sorted(com)
            faces.add((a, b, cc, d))
    F6 = {}
    for f in faces:
        F6[frozenset(f)] = f
    need(len(F6) == 6, f"면 {len(F6)}")
    # 이름표
    toks = [t for l in x.label_lines() for t in l.toks if re.fullmatch(r"[ㄱ-ㅎ]", t.t)]
    pairs = sorted((((t.x0 + t.x1) / 2 - dots[i][0]) ** 2 + (t.cy - dots[i][1]) ** 2, i, j) for i in range(8) for j, t in enumerate(toks))
    nm, used = [None] * 8, set()
    for d2, i, j in pairs:
        if nm[i] is None and j not in used:
            nm[i] = toks[j].t
            used.add(j)
    need(all(nm) and len(set(nm)) == 8, f"이름 {nm}")
    idx = {n: i for i, n in enumerate(nm)}
    fname = lambda f, start=None: "".join(nm[i] for i in f)
    def rot(f, first, second=None):
        """면 f(고리)를 first 부터, second 쪽으로 읽기"""
        f = list(f)
        k = f.index(first)
        f = f[k:] + f[:k]
        if second is not None and f[1] != second:
            f = [f[0]] + f[1:][::-1]
        return f
    ans_faces = re.findall(r"면 ([ㄱ-ㅎ]{4})", c.ans0)
    need(ans_faces, "등록 답")
    q = c.q
    lines = []
    C = None
    fig = c.fig()
    need(fig, "그림")
    C = x.conv
    pts = lambda f: [[C.X(dots[i][0]), C.Y(dots[i][1])] for i in f]
    def face_el(f, at, col, dl=0):
        return {"k": "P", "pts": pts(f), "c": col, "f": col, "fo": 0.3, "sw": 4, "at": at, "dl": dl}
    mv = re.search(r"꼭짓점 ([ㄱ-ㅎ])", q)
    mf = re.search(r"면 ([ㄱ-ㅎ]{4})", q)
    if mv and "만나는 면" in q:
        v = idx[mv.group(1)]
        got = [f for f in F6.values() if v in f]
        need(len(got) == 3, "면 3개")
        need(sorted(frozenset(nm.index(ch) for ch in a) for a in ans_faces) == sorted(frozenset(f) for f in got) or
             {frozenset(a) for a in ans_faces} == {frozenset(nm[i] for i in f) for f in got}, "답과 면")
        nb = sorted(adj[v], key=lambda j: nm[j])
        lines.append(L(f"꼭짓점 {nm[v]}에서 모서리 3개: " + ", ".join(nm[v] + nm[j] for j in nb), "한 꼭짓점에서 면 3개가 만나요"))
        fig["els"].append({"k": "C", "x": C.X(dots[v][0]), "y": C.Y(dots[v][1]), "r": 16, "c": "red", "sw": 4, "at": "p"})
        for k_, a in enumerate(ans_faces):
            f = next(f for f in got if {nm[i] for i in f} == set(a))
            lines.append(L(f"면 {a}", f"모서리 {a[0]}{a[1]}과(와) {a[0]}{a[3]}을(를) 품은 면".replace(f"{a[0]}{a[1]}과(와)", jo(a[0] + a[1], "과와")).replace(f"{a[0]}{a[3]}을(를)", jo(a[0] + a[3], "을를"))))
            fig["els"].append(face_el(f, len(lines) - 1, COL[k_]))
        st = 1
        plan = "꼭짓점에서 뻗은 모서리 3개 — 두 모서리씩 품은 면이 3개"
    elif mf and "수직" in q:
        F = mf.group(1)
        fi = frozenset(idx[ch] for ch in F)
        need(fi in F6, "주어진 면")
        ring = rot(F6[fi], idx[F[0]], idx[F[1]])
        got = [f for f in F6.values() if len(set(f) & fi) == 2]
        need(len(got) == 4, "수직인 면 4개")
        need({frozenset(a) for a in ans_faces} == {frozenset(nm[i] for i in f) for f in got}, "답과 면")
        fig["els"].append(face_el(F6[fi], "p", "red"))
        for k_ in range(4):
            e = (ring[k_], ring[(k_ + 1) % 4])
            a = next(a for a in ans_faces if set(a[:2]) == {nm[e[0]], nm[e[1]]} or ({nm[e[0]], nm[e[1]]} <= set(a)))
            f = next(f for f in got if {nm[i] for i in f} == set(a))
            lines.append(L(f"모서리 {nm[e[0]]}{nm[e[1]]} → 면 {a}", "그 모서리를 함께 쓰는 면" if k_ == 0 else None))
            fig["els"].append({"k": "L", "x": C.X(dots[e[0]][0]), "y": C.Y(dots[e[0]][1]), "x2": C.X(dots[e[1]][0]), "y2": C.Y(dots[e[1]][1]), "c": "red", "sw": 7, "at": len(lines) - 1})
            fig["els"].append(face_el(f, len(lines) - 1, COL[k_], 300))
        st = 2
        plan = "주어진 면의 모서리 4개를 하나씩 짚기 — 그 모서리를 함께 쓰는 면이 수직인 면(모두 4개)"
    else:
        need(mf, "주어진 면")
        F = mf.group(1)
        fi = frozenset(idx[ch] for ch in F)
        need(fi in F6, "주어진 면")
        got = [f for f in F6.values() if not (set(f) & fi)]
        need(len(got) == 1 and {nm[i] for i in got[0]} == set(ans_faces[0]), "평행한 면")
        rest = "".join(sorted((nm[i] for i in got[0]), key=lambda ch: ans_faces[0].index(ch)))
        lines = [L(f"면 {F}의 꼭짓점 {', '.join(F)}을 하나도 쓰지 않는 면", "마주 보는 면 = 평행한 면"),
                 L(f"남은 꼭짓점 {', '.join(rest)} → 면 {ans_faces[0]}", "차례대로 돌아 읽어요")]
        fig["els"].append(face_el(F6[fi], "p", "red"))
        fig["els"].append(face_el(got[0], 1, "blue", 200))
        st = 3
        plan = "주어진 면의 꼭짓점을 하나도 쓰지 않는 면 — 마주 보는 면"
    qq = re.sub(r"\s*(면 □ □ □ □\s*)+$", "", q)
    qq = re.sub(r"\s*\(\s*\)\s*$", "", qq).strip()
    fig["must"] = 1
    return dict(st=st, q=qq, plan=plan, lines=lines, ans=c.ans0, fig=fig)
