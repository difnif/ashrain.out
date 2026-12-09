# 약분 연습 ① ~ ③ (초5 · 5-1 약분과 통분, 2026-12-09) — 컨셉 문제 초등부 공용
#   ① 진분수 약분(r1) ② 가분수 약분 → 대분수(r2) ③ 가분수 약분 → 자연수(r3). 세트마다 5단계 × 20문제.
#   문항 자료는 생성기에서 옮긴 p/data/<코드>.json(kind · a/b · 최대공약수 g · 답), 프린트 글 조각에는 a · b 가 있는지만 맞춘다.
#   분수 답은 low(기약분수만 정답 — src/lib/conceptsets.js judge) — 약분을 덜 한 답은 틀림.
import json, os
from lib.kit import L, need, ints

_D = {}
def data(code):
    if code not in _D:
        _D[code] = json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))
    return _D[code]

_BAT = {0: 1, 1: 1, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 1, 9: 0}
def wa(n):
    return f"{n}{'과' if _BAT[int(str(n)[-1])] else '와'}"

def F(n, d):
    return "{%s/%s}" % (n, d)

def fr(n, d, l=None):
    a = {"k": "frac", "n": n, "d": d, "low": 1}
    if l: a["l"] = l
    return a

PLAN = {
    "r1": "분자와 분모의 최대공약수를 찾아 둘 다 나눠요 — 공약수가 1뿐이면 기약분수예요.",
    "r2": "먼저 약분해서 기약분수로, 그다음 대분수로 — 몫은 자연수 부분, 나머지는 분자예요.",
    "r3": "분모가 분자의 약수예요 — 분자 · 분모를 분모로 나누면 분모가 1, 곧 자연수예요.",
}
LV = {1: "하", 2: "하", 3: "중", 4: "중", 5: "상"}

def make(it):
    k, a, b, g = it["kind"], it["a"], it["b"], it["g"]
    n, d = it["ans"]
    if k == "r1":
        q = f"{F(a, b)} = □ (기약분수)"
        lines = [(f"{wa(a)} {b}의 최대공약수 → {g}", 0), (f"{F(a, b)} = {F(f'({a} ÷ {g})', f'({b} ÷ {g})')} = {F(n, d)}", 1),
                 (f"{wa(n)} {d}의 공약수는 1뿐 → 기약분수", 0)]
        return q, lines, F(n, d), fr(n, d), f"{F(n, d)} × {F(g, g)} = {F(a, b)} 로 거꾸로 확인해요."
    if k == "r2":
        w, r = divmod(n, d)
        q = f"{F(a, b)} = □(기약분수) = □(대분수)"
        lines = [(f"{wa(a)} {b}의 최대공약수 → {g}", 0), (f"{F(a, b)} = {F(f'({a} ÷ {g})', f'({b} ÷ {g})')} = {F(n, d)}", 1),
                 (f"{n} ÷ {d} = {w} … {r}", 1), (f"{F(n, d)} = {w}{F(r, d)}", 1)]
        an = {"k": "multi", "parts": [fr(n, d, "약분한 가분수"), {"l": "대분수의 자연수 부분", "k": "int", "v": w}, fr(r, d, "대분수의 분수 부분")]}
        return q, lines, f"{F(n, d)} = {w}{F(r, d)}", an, "약분을 먼저 하면 대분수로 바꾸는 나눗셈이 쉬워져요."
    if k == "r3":
        q = f"{F(a, b)} = □ (자연수)"
        lines = [(f"분모 {b}는 분자 {a}의 약수 → 최대공약수 {b}", 0), (f"{F(a, b)} = {F(f'({a} ÷ {b})', f'({b} ÷ {b})')} = {F(n, 1)} = {n}", 1)]
        return q, lines, str(n), {"k": "int", "v": n}, f"{n} × {b} = {a} 로 거꾸로 확인해요."
    raise ValueError(k)

def solve_reduce(c, code, short):
    D = data(code)
    it = D["items"][int(c.no) - 1]
    need(it["no"] == int(c.no), "번호")
    need(it["answer"] == c.ans0, f"답 {it['answer']} · 등록 {c.ans0}")
    got = set(ints(" ".join(sp.t for sp in c.x.R.spans)))
    need(it["a"] in got and it["b"] in got, f"프린트 글에 {it['a']}/{it['b']} 없음")
    q, lines, ans, an, check = make(it)
    st = it["st"]
    return dict(st=st, q=q, plan=PLAN[it["kind"]], lines=[L(s, nc=not ok) for s, ok in lines], ans=ans, chk=it["answer"], fig=None,
                cs=dict(lv=LV[st], cat="5-1 약분과 통분", ty=D["stages"][str(st)], sp=short, a=an, stem=q, check=check))
