# 긴 문장제 1 ~ 4판 — 식 보고 빈칸 채우기 (초6 · 6-1 분수의 나눗셈, 2026-12-16) — 컨셉 문제 초등부 공용
#   긴 문장제(UFHESH …)와 같은 글을 단계 안에서 순서만 섞은 판. 문제마다 식(나눌 양 ÷ 나누는 수 = 답)을 먼저 주고,
#   글의 나눌 양 · 나누는 수(수 · 말 · 요일) 자리와 답 문장을 빈칸으로. 자료는 p/data/<코드>.json(빈칸 차례 blanks · 답 answer),
#   프린트 글 조각에는 식의 수(나눌 양 · 나누는 수)가 다 있는지만 맞춘다.
import json, os, re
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
    1: "식의 나눌 양 · 나누는 수 · 답이 문장의 어느 자리에 들어가는지 찾아요 — 분수 칸에는 나눌 양, 수 칸에는 나누는 수.",
    2: "문장이 길어도 빈칸은 같아요 — 나눌 양은 물건 이름 뒤, 나누는 수는 ‘몇 개 · 몇 명 · 며칠’ 자리예요.",
    3: "문제에 쓰지 않는 수가 섞여 있어요 — 그 수들은 그대로 두고, 식의 수만 빈칸에 넣어요.",
    4: "나누는 수를 말로 써요 — 3이면 ‘세 개’, 4일이면 ‘나흘’처럼.",
    5: "긴 이야기예요 — ‘그중 몇 개에만’ · ‘월요일부터 ○요일까지’ 자리에 나누는 수가 들어가요.",
}
LV = {1: "하", 2: "하", 3: "중", 4: "중", 5: "상"}
TYPE = {"A": "(자연수) ÷ (자연수)", "B": "분자만 나누기", "C": "조각 더 잘게", "D": "대분수 ÷ 자연수"}

def parts_of(it):
    ps = []
    for kd, v in it["blanks"]:
        if kd == "Q":
            m = re.fullmatch(r"(\d+)\{(\d+)/(\d+)\}", v)
            f = re.fullmatch(r"\{(\d+)/(\d+)\}", v)
            if m:
                ps += [{"l": "나눌 양의 자연수 부분", "k": "int", "v": int(m.group(1))},
                       {"l": "나눌 양의 분수 부분", "k": "frac", "n": int(m.group(2)), "d": int(m.group(3))}]
            elif f:
                ps.append({"l": "나눌 양", "k": "frac", "n": int(f.group(1)), "d": int(f.group(2))})
            else:
                ps.append({"l": "나눌 양", "k": "int", "v": int(v)})
        else:
            if v.isdigit():
                ps.append({"l": "나누는 수", "k": "int", "v": int(v)})
            elif v.endswith("요일"):
                ps.append({"l": "마지막 요일", "k": "txt", "v": [v, v[0]]})
            else:
                ps.append({"l": "나누는 수(말로)", "k": "txt", "v": [v]})
    An, Ad = it["A"]
    ps.append({"l": "답", "k": "frac", "n": An, "d": Ad})
    return ps

def solve_fill(c, code, short):
    D = data(code)
    it = D["items"][int(c.no) - 1]
    need(it["no"] == int(c.no), "번호")
    need(it["answer"] == c.ans0, f"답 {it['answer']} · 등록 {c.ans0}")
    got = set(ints(" ".join(s.t for s in c.x.R.spans)))
    need(all(v in got for v in it["nums"]) and it["k"] in got, f"프린트 식에 {it['nums']} ÷ {it['k']} 없음")
    u = it["unit"]
    An, Ad = it["A"]
    A = F(An, Ad)
    sik = f"{it['Qs']} ÷ {it['k']} = {A}"
    lines = [(f"식 {sik}", 1)]
    for kd, v in it["blanks"]:
        if kd == "Q": lines.append((f"나눌 양 {v}{sp(u)} → 물건 이름 뒤 빈칸", 0))
        elif v.isdigit(): lines.append((f"나누는 수 {v} → ‘몇 개 · 몇 명 · 며칠’ 빈칸", 0))
        else: lines.append((f"나누는 수 {it['k']} → 말로 ‘{v}’ ({it['kwhy']})", 0))
    if not any(kd == "K" for kd, _ in it["blanks"]):
        lines.append((f"나누는 수 {it['k']}는 글에 이름으로 — {it['kwhy']}", 0))
    lines.append((f"답 문장 — {it['tail'].replace('□', A)}", 0))
    q = f"식 {sik} 을 보고 빈칸을 채우세요.  {it['text']}  → {it['tail']}"
    st = it["st"]
    return dict(st=st, q=q, plan=PLAN[st], lines=[L(s, nc=not ok) for s, ok in lines], ans=it["answer"].replace("/", "/"), chk=it["answer"],
                fig=None, cs=dict(lv=LV[st], cat="6-1 분수의 나눗셈", ty=D["stages"][str(st)], sp=f"{short} · {TYPE[it['t']]}",
                                  a={"k": "multi", "parts": parts_of(it)}, stem=q, check=f"원래 긴 문장제 {D['p']}판 {it['orig']}번과 같은 글이에요."))
