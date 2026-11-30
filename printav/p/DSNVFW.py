# 5학년 다각형 — 그림 보고 답하기 60문제 (DSN-VFW · 초5) — 꼭짓점 · 변 · 각의 수 · 이름 · 모든 각의 합 · 정다각형의 한 각
#   그림: 프린트 도형에 꼭짓점마다 번호를 하나씩(한 바퀴 빠뜨리지 않고) — 오목한 도형도 다각형
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.pdfx import doc
from lib.item import _verts
from lib.fracs import mixed

FRAME = "eprint"
TITLE = "다각형 — 그림 보고 답하기 60문제"
SHORT = "그림 보고 다각형 60"
ICON = "🔺"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:다각형", "e-shape"
DESC = "꼭짓점에 하나씩 번호를 붙여 세고 — 꼭짓점 · 변 · 각의 수는 언제나 같아요 · 모든 각의 합 (변의 수 − 2) × 180° · 정다각형의 한 각(60문항)."
STAGES = {1: "꼭짓점 · 변 · 각의 수", 2: "몇 각형?", 3: "모든 각의 크기의 합", 4: "정다각형의 한 각"}
KIND_ST = {"각": 1, "변": 1, "꼭짓점": 1, "이름": 2, "모든 각의 합": 3, "한 각": 4}
CODE = "DSNVFW"
D1 = {"삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9}
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {m.group(1): (m.group(2), m.group(3).strip(), m.group(4).strip())
               for m in re.finditer(r"(?m)^(\d+) (각|변|꼭짓점|이름|모든 각의 합|한 각) →(.+)\n(.+)$", t)}
    return _AS

def n_of(name):
    s = re.sub(r"\(.*?\)", "", name).replace("정", "", 1).replace("각형", "").strip()
    if s.startswith("십"):
        return 10 + (D1.get(s[1:], 0) if len(s) > 1 else 0) + (2 if s[1:] == "이" else 1 if s[1:] == "일" else 0)
    return D1[s]

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    kind, a, desc = S
    name = re.sub(r"\(.*?\)", "", desc).strip()
    n = n_of(name)
    x = c.x
    ps = x.fig_paths()
    need(ps, "도형")
    big = max(ps, key=lambda p: (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]))
    V = []
    for v in _verts(big):
        if not any(abs(v[0] - u[0]) < 0.6 and abs(v[1] - u[1]) < 0.6 for u in V):
            V.append(v)
    need(len(V) == n, f"꼭짓점 {len(V)} · {name}")
    lines = []
    seq = ", ".join(map(str, range(1, n + 1))) if n <= 5 else f"1, 2, …, {n}"
    S_ = (n - 2) * 180
    if kind in ("각", "변", "꼭짓점"):
        lines = [L(f"꼭짓점에 번호: {seq}", "한 바퀴 돌며 빠뜨리지 않게"),
                 L(f"{kind} {n}개", "꼭짓점 · 변 · 각의 수는 언제나 같아요")]
        ans = f"{n}개"
    elif kind == "이름":
        lines = [L(f"꼭짓점에 번호: {seq}", "변 · 각도 같은 수"), L(f"변이 {n}개 → {name}", "변이 □개인 다각형은 □각형")]
        ans = name
    elif kind == "모든 각의 합":
        lines = [L(f"꼭짓점에 번호: {seq} → {name}", "변의 수를 먼저"),
                 L(f"모든 각의 합 = ({n} − 2) × 180° = {S_}°", f"삼각형 {n - 2}개로 나뉘어요")]
        ans = f"{S_}°"
    else:
        A = Fr(S_, n)
        q_, r_ = divmod(S_, n)
        lines = [L(f"{name}: 모든 각의 합 = ({n} − 2) × 180° = {S_}°", "변의 수 − 2 = 삼각형 수"),
                 L(f"한 각 = {S_}° ÷ {n} = {mixed(A)}°" if r_ else f"한 각 = {S_}° ÷ {n} = {q_}°",
                   (f"{S_} ÷ {n} = {q_} … {r_} → 대분수" if r_ else "정다각형은 각의 크기가 모두 같아요"), nc=bool(r_))]
        ans = f"{mixed(A)}°"
    need(ans.replace("{", "").replace("}", "").replace("/", "/") .replace(" ", "") == a.replace(" ", "").replace("{", "").replace("}", "") or
         re.sub(r"[{}\s]", "", ans) == re.sub(r"\s", "", a).replace(" ", ""), f"답 {ans} · {a}")
    fig = c.fig()
    need(fig, "그림")
    C = x.conv
    mx, my = sum(v[0] for v in V) / n, sum(v[1] for v in V) / n
    if kind != "한 각":
        for i, (vx, vy) in enumerate(V):
            dx, dy = vx - mx, vy - my
            ln_ = max(1e-6, (dx * dx + dy * dy) ** 0.5)
            px, py = C.X(vx) + dx / ln_ * 30, C.Y(vy) + dy / ln_ * 30
            dl = min(420, 4200 // n) * i
            fig["els"].append({"k": "D", "x": C.X(vx), "y": C.Y(vy), "r": 7, "f": "red", "at": 0, "dl": dl})
            fig["els"].append({"k": "T", "x": round(px, 1), "y": round(py + 9, 1), "s": str(i + 1), "z": 26, "c": "red", "b": 800, "at": 0, "dl": dl})
    q = re.sub(r"\s*□\s*(개|°)?\s*$", "", c.q).strip()
    return dict(st=KIND_ST[kind], q=q, plan={"각": "꼭짓점에 번호를 붙여 세기 — 꼭짓점 · 변 · 각의 수는 같다", "변": "꼭짓점에 번호를 붙여 세기 — 꼭짓점 · 변 · 각의 수는 같다",
                "꼭짓점": "꼭짓점에 번호를 붙여 세기", "이름": "변의 수를 세어 □각형", "모든 각의 합": "변의 수를 세고 (변의 수 − 2) × 180°",
                "한 각": "모든 각의 합 ÷ 변의 수(나누어떨어지지 않으면 대분수)"}[kind],
                lines=lines, ans=ans, fig=fig)
