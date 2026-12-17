# 분수의 나눗셈 긴 문장제 1 ~ 4판 (초6 · 6-1, 2026-12-16) — 컨셉 문제 초등부 공용
#   판마다 100문제 = 연산 유형 ①~④ 25문제씩, 문장 길이 5단계 × 20. 계산은 연산 프린트(EK38DX …)처럼 쉽고, 읽기로 난이도를 올린다.
#   문항 글 · 나눌 양 · 나누는 수(말로 쓴 것 포함) · 쓰지 않는 수 · 식은 생성기에서 옮긴 p/data/<코드>.json,
#   프린트 글 조각에는 나눌 양의 수가 다 있는지만 맞춘다(쌓은 분수라 줄로 읽으면 흐트러짐).
import json, os
from lib.kit import L, need, ints

_D = {}
def data(code):
    if code not in _D:
        _D[code] = json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))
    return _D[code]

def F(n, d):
    return str(n) if d == 1 else "{%d/%d}" % (n, d)

def sp(u):
    return (" " if u in ("L", "kg", "m", "km", "m²") else "") + u

PLAN = {
    1: "구하는 것에 네모, 나눌 양과 나누는 수에 동그라미 — 식은 (나눌 양) ÷ (나누는 수)예요.",
    2: "문장이 길어도 할 일은 같아요 — 구하는 것 · 나눌 양 · 나누는 수를 찾아요.",
    3: "문제에 쓰지 않는 수가 섞여 있어요 — 나눌 양과 나누는 수만 골라요.",
    4: "나누는 수가 말(네 개 · 이틀 · 이름)로 적혀 있어요 — 세어서 수로 바꿔요.",
    5: "긴 이야기예요 — 빗금으로 끊어 읽고, 빠진 사람 · 그중 몇 개만 · 요일 세기에 조심해요.",
}
LV = {1: "하", 2: "하", 3: "중", 4: "중", 5: "상"}
TYPE = {"A": "(자연수) ÷ (자연수)", "B": "분자만 나누기", "C": "조각 더 잘게", "D": "대분수 ÷ 자연수"}

def solve_long(c, code, short):
    D = data(code)
    it = D["items"][int(c.no) - 1]
    need(it["no"] == int(c.no), "번호")
    need(it["answer"] == c.ans0, f"답 {it['answer']} · 등록 {c.ans0}")
    got = set(ints(" ".join(s.t for s in c.x.R.spans)))
    need(all(v in got for v in it["nums"]), f"프린트 글에 나눌 양 {it['nums']} 없음")
    u = it["unit"]
    An, Ad = it["A"]
    Qn, Qd = it["Q"]
    A = F(An, Ad)
    lines = [(f"구하는 것 — {it['ask']}", 0), (f"나눌 양 — {it['Qs']}{sp(u)}", 0), (f"나누는 수 — {it['kwhy']}", 0)]
    if it["dis"]:
        lines.append((f"쓰지 않는 수 — {', '.join(f'{d:,}' if d >= 10000 else str(d) for d in it['dis'])}", 0))
    lines.append((it["expr"], 1))
    ans = A + sp(u)
    if An > Ad:
        w, r = divmod(An, Ad)
        lines.append((f"{A} = {w}{F(r, Ad)}", 1))
        ans = f"{A} = {w}{F(r, Ad)}{sp(u)}"
    lines.append((f"답 {ans}", 0))
    st = it["st"]
    check = f"{A} × {it['k']} = {it['Qs']} 로 거꾸로 확인해요." if it["t"] != "A" else f"{A} × {it['k']} = {Qn} 로 거꾸로 확인해요."
    return dict(st=st, q=it["text"], plan=PLAN[st], lines=[L(s, nc=not ok) for s, ok in lines], ans=ans, chk=it["answer"], fig=None,
                cs=dict(lv=LV[st], cat="6-1 분수의 나눗셈", ty=D["stages"][str(st)], sp=f"{short} · {TYPE[it['t']]}",
                        a={"k": "frac", "n": An, "d": Ad}, stem=it["text"], check=check))
