# 둘레와 넓이, 수학 낱말 읽기 (YXK-39X · 초5 · 다각형의 둘레와 넓이) — 컨셉 문제 초등부
#   설명 프린트(1 ~ 8쪽)를 읽고 푸는 확인 10문제(9쪽): 괄호 속 낱말 · 식 가운데 알맞은 것 고르기.
#   보기는 괄호 속 낱말 차례대로 ①② … 로 — 판서는 낱말의 뜻(설명 프린트의 핵심) → 고른 까닭.
import re
from lib.kit import *
from lib.core import join_lines

FRAME = "concept"
TITLE = "둘레와 넓이, 수학 낱말 읽기"
SHORT = "둘레와 넓이 낱말"
ICON = "📏"
GRADE, LEVEL, UNIT = "초5", "초등", "e5-1:다각형의 둘레와 넓이"
DESC = "둘레 · 넓이 · cm와 cm² · 가로와 세로 · 높이 · 너비 · 모서리 · 둘레와 넓이를 구하는 식 — 낱말의 뜻을 바르게 읽는 확인 10문제."
STAGES = {1: "둘레 · 넓이 낱말"}
MEAN = {
    "둘레": ["둘레 — 도형(땅)의 가장자리를 한 바퀴 돈 길이", "운동장을 한 바퀴 달린 거리는 가장자리의 길이 → 둘레"],
    "넓이": ["넓이 — 평면에서 도형이 차지하는 크기(빈틈없이 덮은 부분)", "바닥을 빈틈없이 덮은 부분 → 넓이"],
    "cm²": ["넓이의 단위 — 한 변이 1 cm인 정사각형의 넓이가 1 cm²(1 제곱센티미터)", "넓이 → cm²"],
    "cm": ["둘레는 길이 — 길이의 단위 cm(센티미터)", "둘레 → cm"],
    "가로": ["직사각형에서 옆으로 누운 방향의 길이 → 가로, 위아래 방향 → 세로", "옆으로 누운 방향 → 가로"],
    "높이": ["높이 — 꼭짓점에서 밑변에 수직으로 그은 선분의 길이", "밑변에 수직 → 높이"],
    "길이": ["너비는 폭 — 한쪽 끝에서 다른 쪽 끝까지 잰 길이(넓이가 아니에요)", "8 m는 길이의 단위 → 길이"],
    "모서리": ["입체도형에서 면과 면이 만나는 선분 → 모서리, 모서리와 모서리가 만나는 점 → 꼭짓점", "면과 면이 만나는 선분 → 모서리"],
    "(가로 + 세로) × 2": ["직사각형의 둘레 = 가로 + 세로 + 가로 + 세로", "= (가로 + 세로) × 2"],
    "밑변 × 높이 ÷ 2": ["삼각형 두 개를 붙이면 평행사변형(밑변 × 높이)", "삼각형의 넓이 = 밑변 × 높이 ÷ 2"],
}
CH = "①②③④⑤"

def solve(c):
    s = join_lines([l.s for l in c.x.lines()])
    m = re.search(r"\(\s*(.+)\s*\)\s*$", s)
    need(m, "괄호 보기")
    inner = m.group(1)
    opts = [o.strip() for o in re.split(r"\s*,\s*(?![^()]*\))", inner) if o.strip()]
    need(c.ans0 in opts, f"답 {c.ans0} · 보기 {opts}")
    k = opts.index(c.ans0)
    stem = s[:m.start()].strip()
    mean = MEAN.get(c.ans0)
    need(mean, f"뜻 {c.ans0}")
    lines = [L(mean[0], nc=True), L(mean[1], nc=True)]
    a = {"k": "opt", "v": CH[k], "o": [{"m": CH[i], "t": o} for i, o in enumerate(opts)]}
    return dict(st=1, q=f"{stem}  " + "  ".join(f"{CH[i]} {o}" for i, o in enumerate(opts)), plan="낱말의 뜻을 떠올려요 — 길이(한 줄)인지, 크기(덮은 면)인지, 단위가 무엇인지",
                lines=lines, ans=f"{CH[k]} {c.ans0}", chk=c.ans0, fig=None,
                cs=dict(lv="하" if int(c.no) <= 4 else "중" if int(c.no) <= 8 else "상", cat="5-1 다각형의 둘레와 넓이", ty="수학 낱말 읽기", sp="낱말",
                        a=a, stem=stem, check=f"다시 읽기 — 「{stem}」 → {c.ans0}"))
