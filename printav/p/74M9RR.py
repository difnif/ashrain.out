# 5학년 다각형 — 보기에서 나머지 한 각 · 정다각형 찾기 28문제 (74M-9RR · 초5)
#   그림: 그 쪽의 보기(도형 열 개)를 그대로 — 묻는 도형에 금색 테두리, 답의 각 자리에 빨간 수 · 고르는 문제는 답 도형마다 테두리
#   풀이: 정답지 말 그대로 — ① 변의 수 ② 모든 각의 합 (변의 수 − 2) × 180° ③ 아는 각들을 모두 빼기
import re
from lib.kit import *
from lib.pdfx import doc
from lib.item import X

FRAME = "eprint"
TITLE = "다각형 — 보기에서 나머지 한 각 · 정다각형 찾기"
SHORT = "보기에서 한 각 · 정다각형"
ICON = "⬠"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:다각형", "e-shape"
DESC = "보기의 도형에서 모든 각의 합 (변의 수 − 2) × 180°를 구해 나머지 한 각을 찾고, 변과 각이 모두 같은 정다각형을 골라요(28문항)."
STAGES = {1: "나머지 한 각 구하기", 2: "정다각형 · 각의 합으로 고르기"}
CODE = "74M9RR"
NUM = {"삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9, "십": 10}
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {}
        for sec in re.split(r"(?m)^(?=\d쪽$)", t)[1:]:
            p = sec.split("\n", 1)[0].replace("쪽", "")
            body = sec.split("\n", 1)[1]
            for m in re.finditer(r"(?ms)^(\d+)\. (.+?) — (.+?)(?=^\d+\. |\Z)", body):
                _AS[f"{p}-{m.group(1)}"] = (m.group(2).strip(), re.sub(r"\s*\n\s*", " ", m.group(3)).strip())
    return _AS

_BOX = {}
def bogi(c):
    """그 쪽 보기 상자의 그림(한 번만) — (그림, 칸 {이름: (x0, y0, x1, y1)}, X)"""
    pno = c.it["page"]
    if pno in _BOX:
        return _BOX[pno]
    x = X(CODE, {"no": "보기", "page": pno, "bbox": [28, 46, 577, 425]}, opts={"box_hmax": 0, "box_hmin": 99})
    lsp = [s for s in x.R.spans if re.fullmatch(r"\([ㄱ-ㅎ]\)", s.t.strip())]
    labs = sorted([(s.x0, s.cy, s.t.strip()) for s in lsp], key=lambda t: (round(t[1] / 40), t[0]))
    need(len(labs) == 10, f"보기 이름표 {len(labs)}")
    rows = [labs[:5], labs[5:]]
    cells = {}
    for ri, row in enumerate(rows):
        y0 = row[0][1] - 8
        y1 = rows[1][0][1] - 10 if ri == 0 else 418
        for j, (lx, ly, s) in enumerate(row):
            x1 = row[j + 1][0] - 4 if j + 1 < len(row) else 570
            cells[s] = (lx - 6, y0, x1, y1)
    f = x.figure(drop_labels=r"^보기$|^\([ㄱ-ㅎ]\)$")
    need(f, "보기 그림")
    C = x.conv
    bg = [sp for sp in x.R.spans if sp.t.strip() == "보기"]
    if bg:                                            # 「보기」 꼬리표 상자 빼기
        b0 = bg[0]
        bx0, by0, bx1, by1 = C.X(b0.x0 - 8), C.Y(b0.y0 - 6), C.X(b0.x1 + 8), C.Y(b0.y1 + 6)
        def _in(e):
            if e["k"] == "R":
                return bx0 <= e["x"] + e["w"] / 2 <= bx1 and by0 <= e["y"] + e["h"] / 2 <= by1
            if e["k"] == "M":
                xs = [v for pl in e["pl"] for v in pl[0::2]]; ys = [v for pl in e["pl"] for v in pl[1::2]]
                return bx0 <= (min(xs) + max(xs)) / 2 <= bx1 and by0 <= (min(ys) + max(ys)) / 2 <= by1
            return False
        f["els"] = [e for e in f["els"] if not _in(e)]
    for sp in lsp:
        f["els"].append({"k": "T", "x": C.X(sp.cx), "y": C.Y(sp.oy), "s": sp.t.strip(), "z": max(24, C.L(sp.size)), "b": 760})
    _BOX[pno] = (f, cells, x)
    return _BOX[pno]

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    a, expl = S
    need(a == c.ans0, f"답지 {a} · {c.ans0}")
    f0, cells, bx = bogi(c)
    fig = {"kind": "dsl", "els": [dict(e) for e in f0["els"]]}
    C = bx.conv
    def ring(name, at, dl=0, col="gold"):
        x0, y0, x1, y1 = cells[name]
        return {"k": "R", "x": C.X(x0), "y": C.Y(y0), "w": C.L(x1 - x0), "h": C.L(y1 - y0), "rx": 14, "c": col, "sw": 5, "at": at, "dl": dl}
    k = int(c.no.split("-")[1])
    lines = []
    if k <= 4:
        m = re.match(r"(\([ㄱ-ㅎ]\)) (.)각형: 모든 각의 합 (\d+)° − \((.+?)\) = (\d+)°$", expl)
        need(m, "풀이 꼴")
        nm, n, tot = m.group(1), NUM[m.group(2)], int(m.group(3))
        known = [int(v) for v in re.findall(r"(\d+)°", m.group(4))]
        ans = int(m.group(5))
        need((n - 2) * 180 == tot and tot - sum(known) == ans and f"{ans}°" == a, "각 검산")
        lines = [L(f"{nm} {m.group(2)}각형: 변 {n}개", "① 변(꼭짓점)의 수 세기"),
                 L(f"모든 각의 합 = ({n} − 2) × 180° = {tot}°", "② 삼각형 " + str(n - 2) + "개로 나뉘어요"),
                 L(f"{tot}° − ({' + '.join(f'{v}°' for v in known)}) = {ans}°", "③ 아는 각들을 모두 빼요")]
        # 그 도형 칸만 크게 — 묻는 각 이름(ㄱ …) 바깥쪽에 답
        x0, y0, x1, y1 = cells[nm]
        xc = X(CODE, {"no": nm, "page": c.it["page"], "bbox": [x0, y0 + 12, x1, y1]}, opts={"box_hmax": 0, "box_hmin": 99})
        fc = xc.figure(smax=3.2, drop_labels=r"^\([ㄱ-ㅎ]\)$")
        need(fc, "도형 칸 그림")
        Cc = xc.conv
        tgt = re.search(r"각 ([ㄱ-ㅎ])", c.q)
        sp = [s for s in xc.R.spans if tgt and s.t.strip() == tgt.group(1)]
        need(sp, "각 이름")
        s0 = sp[0]
        fr = xc.fig_rect()
        mx, my = (fr[0] + fr[2]) / 2, (fr[1] + fr[3]) / 2
        vx, vy = s0.cx - mx, s0.cy - my
        ln_ = max(1e-6, (vx * vx + vy * vy) ** 0.5)
        ax, ay = Cc.X(s0.cx) + vx / ln_ * 62, Cc.Y(s0.cy) + vy / ln_ * 62
        fc["els"] += [{"k": "T", "x": 330, "y": 40, "s": f"{nm} {m.group(2)}각형", "z": 32, "b": 760, "c": "gold"},
                      {"k": "C", "x": Cc.X(s0.cx), "y": Cc.Y(s0.cy) - 8, "r": 24, "c": "red", "sw": 4, "at": "p"},
                      {"k": "T", "x": round(ax, 1), "y": round(ay + 10, 1), "s": f"{ans}°", "z": 36, "c": "red", "b": 800, "at": "a"}]
        fig = fc
        st, plan = 1, "변의 수 → 모든 각의 합 (변의 수 − 2) × 180° → 아는 각들을 빼기"
    else:
        picks = re.findall(r"\([ㄱ-ㅎ]\)", a)
        need(picks, "고른 도형")
        for sent in re.split(r"(?<=[.요])\s+(?=\(|변)", expl):
            sent = sent.strip()
            if sent:
                lines.append(L(sent, None, nc=True))
        for j, p in enumerate(picks):
            fig["els"].append(ring(p, "a", 250 * j, "red"))
        mm = re.search(r"(\d+)° ÷ (\d+) = (\d+)°", expl)
        if mm:
            need(int(mm.group(1)) // int(mm.group(2)) == int(mm.group(3)) and int(mm.group(1)) % int(mm.group(2)) == 0, "한 각 검산")
        st, plan = 2, ("정다각형: 변의 길이도, 각의 크기도 모두 같은 다각형 — 같은 표시가 모두 있는지" if "정다각형" in c.q and "합" not in c.q
                       else "모든 각의 합 = (변의 수 − 2) × 180°, 정다각형의 한 각 = 합 ÷ 변의 수")
    q = re.sub(r"^\d+\.\s*", "", c.q)
    q = re.sub(r"\s*□\s*°?\s*$", "", q).strip()
    q = re.sub(r"\s*기호\s*한 각의 크기\s*°?$", "", q).strip()
    fig["must"] = 1
    return dict(st=st, q=q, plan=plan, lines=lines, ans=a, fig=fig)
