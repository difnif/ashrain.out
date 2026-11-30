# 수학과 문제 표현 — 주어 · 서술어 호응 36제 (3A3-BW6 · 초5 · 국어 · 수학 문장) — 컨셉 문제 초등부
#   문장(문제지 · 상자 속 문장 포함)에서 주어 · 서술어의 짝, 물음과 대답의 짝, 수학 낱말의 뜻을 맞추는 36문항(일상 표현 · 국어 · 수학 문장 × 12).
#   판서 = 정답지의 채점 포인트(뼈대 찾기 · 짝 맞추기). 답 꼴: 주어 · 서술어 칸 / 기호 · 낱말 칸 / 고쳐 쓰기(예시 답)는 스스로 확인.
import re
from lib.kit import *
from lib.core import join_lines
from lib.ansdoc import page_lines

FRAME = "concept"
TITLE = "수학과 문제 표현 — 주어 · 서술어 호응 36제"
SHORT = "주어 · 서술어 호응"
ICON = "✏️"
GRADE, LEVEL, UNIT = "초5", "초등", "e5-1:약수와 배수"
DESC = "주어와 서술어의 짝(누가 → 어찌한다), 물음과 대답의 짝(몇 → 수 · 어디 → 장소), 수학 낱말의 뜻 — 문제를 바르게 읽고 쓰는 36문항."
STAGES = {1: "일상 표현", 2: "국어", 3: "수학 문장"}
TOPIC = {"호응-일상 표현": 1, "호응-국어": 2, "호응-수학 문장": 3}
PLAN = {1: "꾸며 주는 말을 빼고 뼈대만 — 누가(무엇이) ↔ 어찌한다 · 어떠하다 · 무엇이다의 짝을 맞춰요",
        2: "뼈대(주어 + 서술어)를 먼저 찾고, ‘왜냐하면 ↔ 때문이다’ · ‘절대로 ↔ 않는다’처럼 짝이 되는 말을 맞춰요",
        3: "수학 낱말의 뜻을 정확히 — 묻는 말(몇 · 어디 · 언제)에 맞는 대답의 종류로 써요"}
_B = {}

def blocks():
    out, nxt, cur = {}, 1, None
    for _, t, *_ in page_lines("3A3BW6"):
        if re.fullmatch(r"\d단계 · .+|정답과 채점 포인트.*|수학과 문제 표현 · .+|코드 .+|다음 쪽에 계속|국어 · 수학|\d+ / \d+", t) or t.startswith("· 고쳐 쓰는"):
            continue
        if t == str(nxt):
            cur = {"ans": None, "pts": []}; out[t] = cur; nxt += 1
            continue
        if cur is None:
            continue
        if cur["ans"] is None:
            cur["ans"] = t
        else:
            cur["pts"].append(t)
    return out

def kind_of(a):
    m = re.fullmatch(r"주어: (.+) / 서술어: (.+)", a)
    if m:
        return {"k": "multi", "parts": [{"l": "주어", "k": "txt", "v": [m.group(1)], "x": 1}, {"l": "서술어", "k": "txt", "v": [m.group(2)], "x": 1}]}
    if a.startswith("예)") or len(a) > 16 or " / " in a or re.search(r"[.!]$", a) or "→" in a:
        return {"k": "open"}
    return {"k": "txt", "v": [a], "x": 1}                     # 빈칸이 둘이면 차례대로(「실선, 점선」)

def solve(c):
    if not _B:
        _B.update(blocks())
    b = _B.get(c.no)
    need(b and b["ans"], "정답지")
    st = TOPIC[c.topic]
    stem = [c.text(l.s) for l in c.x.lines() if l.s.strip() and not re.fullmatch(r"[^가-힣]*(주어|서술어|답)?\s*\(\s*\)\s*.*", l.s.strip()) or "(" not in l.s]
    sent = [c.text(x) for x in c.labels if re.search(r"[가-힣]{2}.*[.?!]$", x)]
    q = join_lines(stem) + (" ‹" + " ".join(sent) + "›" if sent else "")
    fig = c.fig()
    if fig and (len(fig["els"]) <= 3 or sent):
        fig = None
    a = kind_of(b["ans"])
    lines = [L(c.text(p), nc=True) for p in b["pts"]] + [L(f"답 {c.text(b['ans'])}", nc=True)]
    check = ("예시 답이에요 — 주어와 서술어의 짝, 물음과 대답의 종류가 맞으면 정답으로 봐요" if a["k"] == "open"
             else "다시 읽기 — 고른 말을 문장에 넣어 짝(누가 ↔ 어찌한다 · 몇 ↔ 수)이 맞는지 소리 내어 읽어 봐요")
    return dict(st=st, q=q, plan=PLAN[st], lines=lines, ans=c.text(b["ans"]), chk=c.ans0, fig=fig,
                cs=dict(lv="하" if int(c.no) % 12 in range(1, 5) else "중" if int(c.no) % 12 in range(5, 9) else "상",
                        cat="국어 · 수학 문장", ty=STAGES[st], sp=c.topic.replace("호응-", ""), a=a, check=check))
