# 4학년 점 하나 옮겨 사각형 만들기 100문제 (GDR-7A7 · 초4) — 모눈 점 위 사각형 ㄱㄴㄷㄹ 에서 점 하나만 옮기기
#   평행사변형 · 마름모 · 직사각형 · 정사각형: 「맞은편 점에서 이웃 점까지 몇 칸? 다른 이웃 점에서 똑같이」(프린트 답지의 말) → 옮길 자리 한 곳
#   사다리꼴: 옮기지 않는 변 하나와 평행하게 — 답지의 예시 한 곳 + ○ 어디든 정답(답지 ○ 자리와 맞춰 봄)
#   그림: 점이 새 자리로 미끄러지고(이름표도 함께), 처음 모양은 회색 점선 · 새 모양은 빨강
import re
from lib.kit import *
from lib.pdfx import doc

FRAME = "eprint"
TITLE = "점 하나 옮겨 사각형 만들기 100문제"
SHORT = "점 옮겨 사각형"
ICON = "🔷"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-2:사각형", "e-shape"
DESC = "모눈 점 위 사각형에서 점 하나만 옮겨 사다리꼴 · 평행사변형 · 마름모 · 직사각형 · 정사각형을 만들어요 — 맞은편 점에서 이웃 점까지 간 만큼, 다른 이웃 점에서 똑같이(100문항)."
STAGES = {1: "사다리꼴", 2: "평행사변형", 3: "마름모", 4: "직사각형", 5: "정사각형"}
SHAPES = ["사다리꼴", "평행사변형", "마름모", "직사각형", "정사각형"]
XOPTS = {"cluster_gap": 24}
NAMES = "ㄱㄴㄷㄹ"
CODE = "GDR7A7"

def mv(d):
    dx, dy = d
    out = []
    if dx:
        out.append(f"{'오른쪽' if dx > 0 else '왼쪽'} {abs(dx)}칸")
    if dy:
        out.append(f"{'아래' if dy > 0 else '위'} {abs(dy)}칸")
    return ", ".join(out) or "제자리"

def parse_mv(s):
    dx = dy = 0
    for w, n in re.findall(r"(오른쪽|왼쪽|위|아래)\s*(\d+)칸", s):
        n = int(n)
        if w == "오른쪽": dx += n
        elif w == "왼쪽": dx -= n
        elif w == "아래": dy += n
        else: dy -= n
    return (dx, dy)

sub = lambda a, b: (a[0] - b[0], a[1] - b[1])
add = lambda a, b: (a[0] + b[0], a[1] + b[1])
cross = lambda u, v: u[0] * v[1] - u[1] * v[0]
dot = lambda u, v: u[0] * v[0] + u[1] * v[1]

def _seg_x(p1, p2, q1, q2):
    """두 선분이 (끝점이 아닌 곳에서) 만나나"""
    d1, d2 = cross(sub(p2, p1), sub(q1, p1)), cross(sub(p2, p1), sub(q2, p1))
    d3, d4 = cross(sub(q2, q1), sub(p1, q1)), cross(sub(q2, q1), sub(p2, q1))
    return d1 * d2 < 0 and d3 * d4 < 0

def quad_ok(P, A, B, C):
    """사각형 P-A-B-C(차례대로)가 꼬이지 않고 납작하지 않은가"""
    if len({P, A, B, C}) < 4:
        return False
    for u, v, w in ((P, A, B), (A, B, C), (B, C, P), (C, P, A)):
        if cross(sub(v, u), sub(w, u)) == 0:
            return False
    return not _seg_x(P, A, B, C) and not _seg_x(A, B, C, P)

def shape_of(P, A, B, C):
    """P-A-B-C 의 이름들(평행 · 길이 · 직각)"""
    pa, bc, ab, cp = sub(A, P), sub(C, B), sub(B, A), sub(P, C)
    par1, par2 = cross(pa, bc) == 0, cross(ab, cp) == 0
    s = set()
    if par1 or par2:
        s.add("사다리꼴")
    if par1 and par2:
        s.add("평행사변형")
        eq = dot(ab, ab) == dot(bc, bc)
        rt = dot(ab, bc) == 0
        if eq: s.add("마름모")
        if rt: s.add("직사각형")
        if eq and rt: s.add("정사각형")
    return s

# ── 답지: 칸마다 번호 · 옮긴 말 · ○ 자리(모눈 좌표) ──
_AS = None
def answer_sheet():
    global _AS
    if _AS is not None:
        return _AS
    out = {}
    for pg in doc(CODE, "as.pdf"):
        dr = pg.get_drawings()
        cells = [p["rect"] for p in dr if p["type"] == "s" and 120 < p["rect"].width < 135 and 120 < p["rect"].height < 150]
        lines = []
        for b in pg.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                if t:
                    lines.append((t, l["bbox"]))
        for cr in cells:
            inside = lambda r: cr.x0 - 1 <= (r[0] + r[2]) / 2 <= cr.x1 + 1 and cr.y0 - 1 <= (r[1] + r[3]) / 2 <= cr.y1 + 1
            hd = [re.match(r"^(\d+)\s*([ㄱ-ㄹ]):\s*(.+)$", t) for t, bb in lines if inside(bb)]
            hd = [m for m in hd if m]
            if len(hd) != 1:
                continue
            m = hd[0]
            dots = [p["rect"] for p in dr if p["type"] == "f" and 1.2 < p["rect"].width < 1.9 and inside(p["rect"])]
            xs = sorted({round((r.x0 + r.x1) / 2, 1) for r in dots}); ys = sorted({round((r.y0 + r.y1) / 2, 1) for r in dots})
            sp = min(b - a for a, b in zip(xs, xs[1:]) if b - a > 2)
            ox, oy = xs[0], ys[0]
            lat = lambda x, y: (round((x - ox) / sp), round((y - oy) / sp))
            rings = [p["rect"] for p in dr if p["type"] == "s" and 4.5 < p["rect"].width < 5.8 and inside(p["rect"])]
            out[m.group(1)] = dict(v=m.group(2), mv=parse_mv(m.group(3)), txt=m.group(3).strip(),
                                   rings={lat((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2) for r in rings}, size=(len(xs), len(ys)))
    _AS = out
    return out

def solve(c):
    x = c.x
    q = c.q
    mshape = re.search("|".join(SHAPES), q)
    mvx = re.search(r"점 ([ㄱ-ㄹ])만", q)
    need(mshape and mvx, "발문")
    shape, pn = mshape.group(0), mvx.group(1)
    st = SHAPES.index(shape) + 1
    # 모눈 점
    dots = [p for p in x.R.paths if p.fill is not None and p.stroke is None and 2 <= p.rect[2] - p.rect[0] <= 3.2]
    cen = lambda r: ((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)
    xs = sorted({round(cen(p.rect)[0], 1) for p in dots}); ys = sorted({round(cen(p.rect)[1], 1) for p in dots})
    sp = min(b - a for a, b in zip(xs, xs[1:]) if b - a > 2)
    ox, oy = xs[0], ys[0]
    ncol, nrow = round((xs[-1] - ox) / sp) + 1, round((ys[-1] - oy) / sp) + 1
    need(len(dots) == ncol * nrow, "모눈 점 수")
    lat = lambda pt: (round((pt[0] - ox) / sp), round((pt[1] - oy) / sp))
    pdf = lambda L_: (ox + L_[0] * sp, oy + L_[1] * sp)
    # 사각형(꼭짓점 넷) · 이름표
    poly = [p for p in x.R.paths if p.tag == "fig" and p.stroke is not None and p.fill is None and (p.rect[2] - p.rect[0]) > sp and all(i[0] in ("qu", "l") for i in p.items)]
    need(len(poly) == 1, "사각형")
    poly = poly[0]
    pts = []
    for it in poly.items:
        cand = list(it[1]) if it[0] == "qu" else [it[1], it[2]] if it[0] == "l" else []
        for pt in cand:
            pt = (float(pt[0]), float(pt[1]))
            if not any(abs(pt[0] - q_[0]) < 0.5 and abs(pt[1] - q_[1]) < 0.5 for q_ in pts):
                pts.append(pt)
    need(len(pts) == 4, "꼭짓점 넷")
    labs = [t for l in x.label_lines() for t in l.toks if t.t in NAMES]
    V = {}
    for pt in pts:
        t = min(labs, key=lambda t: (cen((t.x0, t.y0, t.x1, t.y1))[0] - pt[0]) ** 2 + (t.cy - pt[1]) ** 2)
        V[t.t] = lat(pt)
        need(all(abs(a - b) < 0.6 for a, b in zip(pdf(V[t.t]), pt)), "꼭짓점이 모눈 점 위에")
    need(sorted(V) == list(NAMES), "이름표 넷")
    # 그린 차례가 ㄱㄴㄷㄹ 차례(어느 쪽으로든)인지
    order = [next(n for n in NAMES if pdf(V[n]) and abs(pdf(V[n])[0] - pt[0]) < 0.6 and abs(pdf(V[n])[1] - pt[1]) < 0.6) for pt in pts]
    E = lambda seq: {frozenset((seq[i], seq[(i + 1) % 4])) for i in range(4)}
    alt = [order[0], order[1], order[3], order[2]]
    need(E(order) == E(NAMES) or E(alt) == E(NAMES), "사각형 차례")
    i = NAMES.index(pn)
    An, Bn, Cn = NAMES[(i + 1) % 4], NAMES[(i + 2) % 4], NAMES[(i + 3) % 4]
    P, A, B, C = V[pn], V[An], V[Bn], V[Cn]
    need(quad_ok(P, A, B, C), "처음 사각형")
    need(shape not in shape_of(P, A, B, C), "처음부터 그 모양")
    inside = lambda Q: 0 <= Q[0] < ncol and 0 <= Q[1] < nrow
    AS = answer_sheet().get(c.no)
    need(AS and AS["v"] == pn and AS["size"] == (ncol, nrow), "답지 칸")
    # ── 풀이 ──
    lines = []
    if st >= 2:
        # 맞은편 점 B 에서 이웃 점까지 → 다른 이웃 점에서 똑같이
        opts = []
        for X1n, X2n in ((An, Cn), (Cn, An)):
            d = sub(V[X1n], B)
            opts.append((abs(d[0]) + abs(d[1]) + (2 if d[0] and d[1] else 0), X1n, X2n, d))
        _, X1n, X2n, d = min(opts)
        Pn = add(V[X2n], d)
        need(inside(Pn) and quad_ok(Pn, A, B, C), "새 자리")
        need(shape in shape_of(Pn, A, B, C), "새 모양 확인")
        move = sub(Pn, P)
        need(move == AS["mv"], f"답지와 다름 {mv(move)} · {AS['txt']}")
        # 한 곳뿐인지(답지 「정답 자리가 한 곳뿐」)
        allp = [Q for Q in ((a, b) for a in range(ncol) for b in range(nrow)) if quad_ok(Q, A, B, C) and shape in shape_of(Q, A, B, C)]
        need(allp == [Pn], "자리가 한 곳")
        lines.append(L(f"맞은편 점 {Bn} → 이웃 점 {X1n}: {mv(d)}", "맞은편 점에서 이웃 점까지 몇 칸?"))
        lines.append(L(f"다른 이웃 점 {X2n}에서 똑같이: {mv(d)}", "그 자리가 새 점 " + pn))
        lines.append(L(f"점 {pn}: {mv(move)}", "처음 자리에서 옮긴 만큼"))
        ab, bc = sub(A, B), sub(C, B)
        extra = {"평행사변형": "마주 보는 두 쌍의 변이 서로 평행해요",
                 "마름모": f"변 {Bn}{An} · 변 {Bn}{Cn}의 길이가 같아 네 변의 길이가 모두 같아요",
                 "직사각형": f"각 {An}{Bn}{Cn}이 직각이라 네 각이 모두 직각이에요",
                 "정사각형": "네 변의 길이가 같고 네 각이 모두 직각이에요"}[shape]
        lines.append(L(extra, f"{shape} 완성"))
        plan = "맞은편 점에서 이웃 점까지 간 만큼, 다른 이웃 점에서 똑같이 가면 그 자리"
        ans = f"{pn}: {mv(move)}"
        sel = [(X1n, B, V[X1n], "gold", 0), (X2n, V[X2n], Pn, "red", 1)]
    else:
        valid = {Q for Q in ((a, b) for a in range(ncol) for b in range(nrow)) if quad_ok(Q, A, B, C) and "사다리꼴" in shape_of(Q, A, B, C)}
        need(valid == AS["rings"] | {add(P, AS["mv"])} or valid == AS["rings"], f"○ 자리 다름 {sorted(valid ^ AS['rings'])}")
        Pn = add(P, AS["mv"])
        need(Pn in valid, "답지 예시가 사다리꼴")
        move = AS["mv"]
        # 예시에서 평행한 변
        if cross(sub(A, Pn), sub(C, B)) == 0:
            s1, s2, base, thru = f"{pn}{An}", f"{Bn}{Cn}", sub(C, B), An
        else:
            s1, s2, base, thru = f"{Cn}{pn}", f"{An}{Bn}", sub(B, A), Cn
        lines.append(L(f"변 {s2}: {mv(base)}", "옮기지 않는 변 하나를 골라요"))
        lines.append(L(f"점 {jo(thru, '을를')} 지나고 변 {jo(s2, '과와')} 나란한 줄 위로 {jo(pn, '을를')} 옮기면 변 {s1} ∥ 변 {s2}",
                       "평행한 변이 한 쌍 생겨요"))
        lines.append(L(f"점 {pn}: {mv(move)}(예시)", f"○ 자리 {len(valid)}곳 어디든 정답"))
        plan = "옮기지 않는 변 하나와 평행하게 — 평행한 변이 한 쌍이라도 있으면 사다리꼴"
        ans = f"{pn}: {mv(move)} (예시 — ○ 자리 어디든)"
        sel = [(s2[0], V[s2[0]], V[s2[1]], "gold", 0)]
    # ── 그림 ──
    fig = c.fig()
    need(fig, "그림")
    Cv = x.conv
    D = lambda Lp: (Cv.X(pdf(Lp)[0]), Cv.Y(pdf(Lp)[1]))
    els = fig["els"]
    k_move = len(lines) - 2 if st >= 2 else len(lines) - 1
    px, py = D(P)
    nx, ny = D(Pn)
    for el in els:                                 # 점 · 동그라미 · 이름표가 함께 새 자리로
        if el["k"] in ("C", "D") and abs(el["x"] - px) < 2 and abs(el["y"] - py) < 2:
            el["mv"] = {"at": k_move, "dx": round(nx - px, 1), "dy": round(ny - py, 1)}
        if el["k"] == "T" and el.get("s") == pn:
            el["mv"] = {"at": k_move, "dx": round(nx - px, 1), "dy": round(ny - py, 1)}
        if el["k"] == "M" and len(el.get("pl", [[]])[0]) >= 8:
            el["un"] = k_move
    Q0 = [D(V[n]) for n in NAMES]
    Q1 = [D(Pn) if n == pn else D(V[n]) for n in NAMES]
    els.append({"k": "P", "pts": [list(q_) for q_ in Q0], "c": "soft", "d": 1, "sw": 2, "at": k_move})
    els.append({"k": "P", "pts": [list(q_) for q_ in Q1], "c": "red", "sw": 4, "at": k_move, "dl": 700, "dr": 1})
    for j, (nm, a_, b_, col, at) in enumerate(sel):
        (ax, ay), (bx, by) = D(a_), D(b_)
        els.append({"k": "L", "x": ax, "y": ay, "x2": bx, "y2": by, "c": col, "sw": 5, "ar": 1, "d": 1, "at": at, "dr": 1})
    els.append({"k": "L", "x": px, "y": py, "x2": nx, "y2": ny, "c": "red", "sw": 3, "ar": 1, "at": k_move, "d": 1})
    if st == 1:
        for j, Q in enumerate(sorted(valid, key=lambda Q: (Q[1], Q[0]))):
            qx, qy = D(Q)
            els.append({"k": "C", "x": qx, "y": qy, "r": max(10, round(Cv.L(sp) * 0.3, 1)), "c": "gold", "sw": 3, "at": "a", "dl": 60 * j})
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig=fig, chk=False)
