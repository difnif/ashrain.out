# 긴 문장 · 상 문제 끝까지 읽기 5단계 50제 (82A-JMK · 초2 · 2-2 표와 그래프 · 규칙 찾기) — 컨셉 문제 초등부
#   발문 · 표 · 그래프는 문제지에서(단계 첫 문항의 단계 머리 · 읽는 요령 줄은 빼고 방침으로), 풀이 줄은 정답지의 「· …」 줄 그대로
#   (묻는 것 → 기준 → 계산 — 식은 lib/elemcheck 로 검산). 답 꼴은 답 글에서: 수(+ 단위) · 낱말 · 둘 이상(차례 상관없이).
import re
from lib.kit import *
from lib.core import join_lines
from lib.ansdoc import page_lines
from lib.elemcheck import eq_check

FRAME = "concept"
TITLE = "긴 문장 · 상 문제 끝까지 읽기 5단계 50제"
SHORT = "상 문제 끝까지 읽기"
ICON = "🔎"
GRADE, LEVEL, UNIT = "초2", "초등", "e2-2:표와 그래프"
DESC = "묻는 것 찾기 · ‘보다’ 바르게 바꾸기 · 합계와 조건 두 개 · 눈금 · 방향 · 줄과 칸 · 끝까지 읽기 — 표와 그래프 · 규칙 찾기 상 문제 50문항(5단계 × 10)."
STAGES = {}
_B, _TIPS = None, {}

def blocks():
    """정답지 → {번호: {st, ans, lines}} · STAGES 채우기"""
    out, cur, st, nxt = {}, None, 0, 1
    for _, t, *_ in page_lines("82AJMK"):
        m = re.match(r"^(\d)단계 · (.+)$", t)
        if m:
            st = int(m.group(1)); STAGES[st] = m.group(2).strip(); cur = None
            continue
        if not st:
            continue
        m = re.match(r"^(\d+)\s+(.+)$", t)
        if m and int(m.group(1)) == nxt:
            cur = {"st": st, "ans": m.group(2).strip(), "lines": []}
            out[str(nxt)] = cur; nxt += 1
            continue
        if cur is not None and t.startswith("·"):
            cur["lines"].append(t.lstrip("· ").strip())
        elif cur is not None and cur["lines"] and not re.match(r"^(수학 · |다음 쪽에 계속|코드 |\d+ / \d+$)", t):
            cur["lines"][-1] = join_lines([cur["lines"][-1], t])
    return out

def answer_kind(a):
    m = re.fullmatch(r"(\d+)(명|개|번|일|층|권|장|씩|살|원|cm|m|가지|마리|시간|분)?", a)
    if m:
        return {"k": "int", "v": int(m.group(1)), **({"u": m.group(2)} if m.group(2) else {})}
    if ", " in a:
        xs = a.split(", ")
        import itertools
        return {"k": "txt", "v": [", ".join(p) for p in itertools.permutations(xs)], "x": 1}
    if re.search(r"\d", a):
        return {"k": "txt", "v": [a, a.replace("집니다", "져요")], "x": 1}
    return {"k": "txt", "v": [a]}

def solve(c):
    global _B
    if _B is None:
        _B = blocks()
    b = _B.get(c.no)
    need(b, "정답지")
    need(b["ans"] == c.ans0.strip(), f"답 {b['ans']} vs 등록 {c.ans0}")
    L_ = [l.s.strip() for l in c.x.lines()]
    L_ = [s for s in L_ if s and not re.match(r"^답\s*\(", s)]
    if L_ and re.match(r"^\d단계 · ", L_[0]):
        k = next((i for i, s in enumerate(L_) if s.endswith("요.")), 0)
        _TIPS[b["st"]] = join_lines(L_[1:k + 1])
        L_ = L_[k + 1:]
    stem = [c.text(s) for s in L_ if not re.fullmatch(r"[★●○■□▲△♥◆…\s]+", s)]
    need(stem, "발문")
    lines = []
    for s in b["lines"]:
        s = c.text(s)
        n, bad, skip = eq_check(s)
        c.P.checks += n
        need(not bad, f"계산 {bad}")
        lines.append(L(s, nc=True))
    need(lines, "풀이 줄")
    st = b["st"]
    plan = _TIPS.get(st) or STAGES.get(st, "")
    ask = next((x["s"] for x in lines if x["s"].startswith("묻는 것")), None)
    check = f"다시 읽기 — {ask}" if ask else "구한 답을 문장의 조건에 다시 넣어 맞는지 확인해요"
    a = answer_kind(b["ans"])
    syms = [ch for ch in dict.fromkeys(" ".join(L_)) if ch in "★●○■□▲△♥◆◇☆"]
    if b["ans"] in syms and len(syms) >= 2:                   # 기호 답(●) — 휴대폰 자판에 없으니 보기로
        a = {"k": "opt", "v": "①②③④⑤"[syms.index(b["ans"])], "o": [{"m": "①②③④⑤"[i], "t": x} for i, x in enumerate(syms[:5])]}
    return dict(st=st, q=join_lines(stem), plan=plan, lines=lines, ans=c.text(b["ans"]), chk=c.ans0,
                cs=dict(lv="하" if st <= 2 else "중" if st <= 4 else "상", cat=f"2-2 {c.topic.split(' · ')[-1]}", ty=STAGES.get(st, ""),
                        sp=c.topic.split(" · ")[-1], a=a, check=check))
