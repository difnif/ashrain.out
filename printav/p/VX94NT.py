# 모눈종이 대칭 도형 100문제 (VX9-4NT · 초5 합동과 대칭)
#   1 ~ 40 선대칭 · 41 ~ 80 점대칭: 「점선 화살표의 칸 수는 그대로, 대칭축을 넘는 방향만 바꾸어 대응점을 먼저 모두 찍은 뒤 ㄱ → ㄴ′ → ㄷ′ → … 순서로 잇기」(프린트 머리말)
#     판서: 변마다 칸 수 → 대응점의 칸 수(선대칭: 대칭축을 넘는 방향만 반대 · 점대칭: 두 방향 모두 반대) · 그림: 대응점이 칸을 따라 하나씩 → 마지막에 이어 그리기
#   81 ~ 100 선대칭이면서 점대칭인 도형 찾기: 보기 다섯을 하나씩 판정(답지의 판정 그대로)
import re
from lib.kit import *
from lib.pdfx import doc, lum
from lib.item import shape_kind

FRAME = "eprint"
TITLE = "모눈종이 대칭 도형 100문제"
SHORT = "대칭 도형 100"
ICON = "🦋"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:합동과 대칭", "e-shape"
DESC = "칸 수는 그대로, 대칭축을 넘는 방향만 바꿔 대응점을 먼저 찍고 잇기 — 선대칭 · 점대칭 도형 완성과 둘 다인 도형 찾기(100문항)."
STAGES = {1: "선대칭도형 완성하기", 2: "점대칭도형 완성하기", 3: "선대칭이면서 점대칭인 도형 찾기"}
CODE = "VX94NT"
PR = "′"
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {}
        for m in re.finditer(r"(?m)^(\d+)번 · (.+)$", t):
            _AS[m.group(1)] = m.group(2).split()
        for m in re.finditer(r"(?ms)^(8\d|9\d|100)\n((?:[①-⑤]\n.+?\n){5})정답\n(.+?)$", t):
            kinds = re.findall(r"([①-⑤])\n(.+?)\n", m.group(2))
            _AS[m.group(1)] = ("choice", kinds, m.group(3).strip())
    return _AS

def mv(dx, dy):
    out = []
    if dx:
        out.append(f"{'→' if dx > 0 else '←'}{abs(dx)}칸")
    if dy:
        out.append(f"{'↓' if dy > 0 else '↑'}{abs(dy)}칸")
    return " ".join(out) or "제자리"

def choice(c, S):
    _, kinds, _a = S
    ans = c.ans0
    fig = c.fig()
    lines = [L("선대칭: 한 직선으로 접으면 완전히 겹쳐요 · 점대칭: 한 점을 중심으로 180° 돌리면 겹쳐요", None, nc=True)]
    for sym, k in kinds:
        lines.append(L(f"{sym} {k}", "둘 다 → 정답" if k == "둘 다" else None, nc=True))
    picks = [s for s, k in kinds if k == "둘 다"]
    need(", ".join(picks) == ans, "둘 다 = 답")
    if fig:
        C = c.x.conv
        spans = {s.t.strip(): s for s in c.x.R.spans if s.t.strip() in "①②③④⑤" and s.t.strip()}
        xs = sorted((s.cx, k) for k, s in spans.items())
        for j, (sym, k) in enumerate(kinds):
            s = spans.get(sym)
            if not s:
                continue
            nxt = [xx for xx, kk in xs if xx > s.cx]
            x1 = nxt[0] - 4 if nxt else s.cx + 80
            col = "red" if k == "둘 다" else "soft"
            fig["els"].append({"k": "T", "x": C.X((s.x1 + x1) / 2), "y": C.Y(c.x.R.bbox[3]) - 6, "s": k, "z": 22, "c": col, "b": 760, "at": j + 1})
            if k == "둘 다":
                fig["els"].append({"k": "R", "x": C.X(s.x0 - 3), "y": C.Y(s.y0 - 12), "w": C.L(x1 - s.x0 + 3), "h": C.L(c.x.R.bbox[3] - s.y0), "rx": 12,
                                   "c": "red", "sw": 4, "at": "a"})
        fig["must"] = 1
    return dict(st=3, q="선대칭도형이면서 점대칭도형인 것을 모두 골라 번호를 쓰세요.", plan="보기마다 — 접어서 겹치나(선대칭)? 180° 돌려서 겹치나(점대칭)? 둘 다인 것만",
                lines=lines, ans=ans, fig=fig)

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    if isinstance(S, tuple):
        return choice(c, S)
    x = c.x
    P = [p for p in x.R.paths if p.tag not in ("frame", "badge", "bg")]
    gv = sorted({round((p.rect[0] + p.rect[2]) / 2, 1) for p in P if shape_kind(p) == "vline" and p.stroke and lum(p.stroke) > 0.5})
    gh = sorted({round((p.rect[1] + p.rect[3]) / 2, 1) for p in P if shape_kind(p) == "hline" and p.stroke and lum(p.stroke) > 0.5})
    need(len(gv) > 3 and len(gh) > 3, "모눈")
    s = min(b - a for a, b in zip(gv, gv[1:]) if b - a > 2)
    x0, y0 = gv[0], gh[0]
    lat2 = lambda X_, Y_: (round(2 * (X_ - x0) / s), round(2 * (Y_ - y0) / s))      # 반 칸 단위
    pdf = lambda q: (x0 + q[0] * s / 2, y0 + q[1] * s / 2)
    poly = [p for p in P if p.stroke and lum(p.stroke) < 0.2 and p.fill is None and all(i[0] == "l" for i in p.items)]
    need(len(poly) == 1, "주어진 선")
    pts = [poly[0].items[0][1]] + [it[2] for it in poly[0].items]
    V = [lat2(q[0], q[1]) for q in pts]
    class _T:
        def __init__(self, t, x0, x1, cy):
            self.t, self.x0, self.x1, self.cy = t, x0, x1, cy
    toks = []                                                   # 글자 하나하나(화살표 이름표와 붙은 것도)
    for sp in x.R.spans:
        ch = sp.chars or []
        for i, (cc, cx0, cx1) in enumerate(ch):
            if "ㄱ" <= cc <= "ㅎ":
                pr = i + 1 < len(ch) and ch[i + 1][0] == PR
                toks.append(_T(cc + (PR if pr else ""), cx0, cx1, sp.cy))
    # 꼭짓점 ↔ 이름표: 가까운 짝부터(이름표 하나는 한 번만)
    point = "대칭의 중심" in c.q
    plain = [t for t in toks if PR not in t.t and not (point and t.t == "ㅇ")]
    pairs = sorted((((t.x0 + t.x1) / 2 - pdf(q)[0]) ** 2 + (t.cy - pdf(q)[1]) ** 2, i, j) for i, q in enumerate(V) for j, t in enumerate(plain))
    names, used = [None] * len(V), set()
    for d2, i, j in pairs:
        if names[i] is None and j not in used and d2 < (s * 1.8) ** 2:
            names[i] = plain[j].t
            used.add(j)
    need(all(names) and not any(PR in n for n in names), f"꼭짓점 이름 {names}")
    opn = [p for p in P if shape_kind(p) == "circle" and p.fill is not None and lum(p.fill) > 0.9 and p.stroke]
    need(len(opn) == 1, "주어진 대응점")
    G = lat2(*((opn[0].rect[0] + opn[0].rect[2]) / 2, (opn[0].rect[1] + opn[0].rect[3]) / 2))
    gname = next((t.t for t in toks if PR in t.t), None)
    need(gname, "주어진 대응점 이름")
    k = int(c.no)
    W2, H2 = 2 * (gv[-1] - x0) / s, 2 * (gh[-1] - y0) / s
    if not point:
        ax = [p for p in P if p.fill is not None and lum(p.fill) < 0.2 and (p.rect[2] - p.rect[0]) <= 3 and (p.rect[3] - p.rect[1]) > 0.5 * (gh[-1] - gh[0])]
        ay = [p for p in P if p.fill is not None and lum(p.fill) < 0.2 and (p.rect[3] - p.rect[1]) <= 3 and (p.rect[2] - p.rect[0]) > 0.5 * (gv[-1] - gv[0])]
        vert = "세로" in c.q
        need((vert and ax) or (not vert and ay), "대칭축")
        if vert:
            a2 = round(2 * ((ax[0].rect[0] + ax[0].rect[2]) / 2 - x0) / s)
            mir = lambda q: (2 * a2 - q[0], q[1])
        else:
            a2 = round(2 * ((ay[0].rect[1] + ay[0].rect[3]) / 2 - y0) / s)
            mir = lambda q: (q[0], 2 * a2 - q[1])
        on_axis = lambda q: mir(q) == q
        need(on_axis(V[0]) and on_axis(V[-1]), "처음 · 마지막 점이 대칭축 위")
        flip = "좌우" if vert else "위아래"
        memo0 = f"칸 수는 그대로, {flip}만 반대로"
        st = 1
    else:
        dots = [p for p in P if shape_kind(p) == "circle" and p.fill is not None and lum(p.fill) < 0.2]
        dl2 = [lat2((p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2) for p in dots]
        off = [q for q in dl2 if q not in V]                     # 주어진 선의 꼭짓점이 아닌 점 = 대칭의 중심
        need(len(off) == 1, f"대칭의 중심 {len(off)}")
        O = off[0]
        mir = lambda q: (2 * O[0] - q[0], 2 * O[1] - q[1])
        on_axis = lambda q: mir(q) == q
        memo0 = "칸 수는 그대로, 방향은 모두 반대로"
        st = 2
    want = [n for n in S]
    # 대응점: 대칭축(중심) 위가 아닌 꼭짓점마다
    corr = [(n, q, mir(q)) for n, q in zip(names, V) if not on_axis(q)]
    need([n + PR for n, _, _ in corr] == want, f"대응점 {[n + PR for n, _, _ in corr]} · {want}")
    gq = next(m for n, q, m in corr if n + PR == gname)
    need(gq == G, "주어진 대응점 자리")
    for n, q, m in corr:
        need(0 <= m[0] <= W2 and 0 <= m[1] <= H2, "모눈 안")
    # 판서 — 변마다
    lines = []
    C_ = None
    fig = c.fig()
    need(fig, "그림")
    C_ = x.conv
    D = lambda q: (C_.X(pdf(q)[0]), C_.Y(pdf(q)[1]))
    path2 = [mir(q) for q in V]                                   # 대응점으로 이어 갈 길
    if st == 2:
        seq = [(names[i], V[i], names[i + 1], V[i + 1]) for i in range(len(V) - 1)]
    else:
        seq = [(names[i], V[i], names[i + 1], V[i + 1]) for i in range(len(V) - 1)]
    at = 0
    for a, qa, b, qb in seq:
        dx, dy = (qb[0] - qa[0]) // 2, (qb[1] - qa[1]) // 2
        ma, mb = mir(qa), mir(qb)
        mdx, mdy = (mb[0] - ma[0]) // 2, (mb[1] - ma[1]) // 2
        an = a if on_axis(qa) else a + PR
        bn = b if on_axis(qb) else b + PR
        lines.append(L(f"{a} → {b}: {mv(dx, dy)} ⇒ {an} → {bn}: {mv(mdx, mdy)}", memo0 if at == 0 else None, nc=True))
        # 그림: 대응점 쪽 칸 따라가기(가로 먼저, 세로 다음) → 점 · 이름
        (pax, pay), (pbx, pby) = D(ma), D(mb)
        mid = (pbx, pay)
        if mdx:
            fig["els"].append({"k": "L", "x": pax, "y": pay, "x2": mid[0], "y2": mid[1], "c": "red", "sw": 4, "d": 1, "ar": 0 if mdy else 1, "at": at, "dr": 1})
        if mdy:
            fig["els"].append({"k": "L", "x": mid[0], "y": mid[1], "x2": pbx, "y2": pby, "c": "red", "sw": 4, "d": 1, "ar": 1, "at": at, "dr": 1, "dl": 500 if mdx else 0})
        if not on_axis(qb):
            fig["els"].append({"k": "C", "x": pbx, "y": pby, "r": 11, "c": "red", "sw": 4, "at": at, "dl": 900})
            fig["els"].append({"k": "T", "x": pbx + 26, "y": pby - 14, "s": bn, "z": 28, "c": "red", "b": 800, "at": at, "dl": 900})
        at += 1
    order = [n if on_axis(q) else n + PR for n, q in zip(names, V)]
    if st == 2:                                                   # 점대칭: 마지막 점 → ㄱ′ → … → 마지막 대응점 → 처음 점 ㄱ 으로 닫기
        order = [names[-1]] + order + [names[0]]
        pl = [list(D(V[-1]))] + [list(D(q)) for q in path2] + [list(D(V[0]))]
        memo = "마지막 대응점을 처음 점과 이으면 닫혀요"
    else:
        pl = [list(D(q)) for q in path2]
        memo = "대응점을 먼저 다 찍고, 대칭축 위의 마지막 점까지"
    lines.append(L("이어 그리기: " + " → ".join(order), memo, nc=True))
    fig["els"].append({"k": "P", "pts": pl, "z": 0, "c": "gold", "sw": 6, "at": at, "dr": 1})
    fig["must"] = 1
    q = re.sub(r"\s*대응점 \d개 더 찍기.*$", "", c.q).strip()
    q = ("세로 대칭축" if "세로" in q else "가로 대칭축" if "가로" in q else "점 ㅇ이 대칭의 중심") + \
        f" — 대응점을 찍고 이어 {'선대칭' if st == 1 else '점대칭'}도형을 완성하시오."
    return dict(st=st, q=q, plan="점선 화살표의 칸 수는 그대로, " + ("대칭축을 넘는 방향만 바꾸어" if st == 1 else "방향은 모두 반대로") + " 대응점을 먼저 모두 찍은 뒤 차례로 잇기",
                lines=lines, ans=" · ".join(want) + " 찍고 잇기", chk=False, fig=fig)
