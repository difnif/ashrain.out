# 분수의 나눗셈 연산 ① ~ ④ (초6 · 6-1, 2026-12-09) — 컨셉 문제 초등부 공용
#   세트마다 5단계 × 20문제. 프린트의 칸은 분수 빈칸(□/□)이라 글을 읽어 오면 흐트러져서, 문항 자료는 프린트를 만든 생성기에서 옮긴
#   p/data/<코드>.json 을 쓰고(문제 꼴 kind · 수 · 답), 프린트 글에서는 그 수들이 칸 안에 다 있는지만 맞춰 본다(need).
#   kind: nn a÷b · nnm a÷b(가분수 · 대분수) · fd 분자 나누기 · feq 크기가 같은 분수 · fx × 1/k · mtoi 대분수 → 가분수 ·
#         md 대분수 ÷ k(가분수로) · msp 대분수 ÷ k(자연수 · 분수 부분 따로)
import json, os
from collections import Counter
from lib.kit import L, need, ints
from lib.core import join_lines

_D = {}
def data(code):
    if code not in _D:
        _D[code] = json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))
    return _D[code]

_BAT = {0: 1, 1: 1, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 1, 9: 0}     # 숫자 읽기 끝소리에 받침이 있나(영 일 이 삼 …)
def _b(n):
    return _BAT[int(str(n)[-1])]
def eul(n):  return f"{n}{'을' if _b(n) else '를'}"
def eun(n):  return f"{n}{'은' if _b(n) else '는'}"
def ro(n):   return f"{n}{'으로' if int(str(n)[-1]) in (0, 3, 6) else '로'}"
def gwa(n):  return f"{n}{'과' if _b(n) else '와'}"

def fr(n, d, l=None):
    a = {"k": "frac", "n": n, "d": d}
    if l: a["l"] = l
    return a

def F(n, d):
    return "{%s/%s}" % (n, d)

def mixed(n, d):
    w, r = divmod(n, d)
    return f"{w}{F(r, d)}"

PLAN = {
    "nn": "나누어지는 수는 분자, 나누는 수는 분모예요.",
    "nnm": "몫과 나머지를 구하고, 나머지도 나누는 수로 나눠요 — 가분수와 대분수로 써요.",
    "fd": "분자가 나누는 수로 나누어떨어져요 — 분모는 조각 이름이라 그대로, 분자만 나눠요.",
    "feq": "분자가 나누어떨어지지 않아요 — 분자 · 분모에 나누는 수를 곱해 크기가 같은 분수로 바꾼 다음 분자를 나눠요.",
    "fx": "÷ (자연수)는 × {1/(자연수)} — 나누는 수가 분모에 곱해져요.",
    "mtoi": "대분수는 (자연수 × 분모 + 분자)를 분자로 하는 가분수예요.",
    "md": "대분수를 가분수로 바꾼 다음 나눠요.",
    "msp": "자연수 부분과 분수 부분이 모두 나누어떨어져요 — 따로 나눠도 돼요.",
}

def make(it):
    """문항 자료 → (발문, 판서, 답 글, 답 꼴, 확인)"""
    k, g = it["kind"], it.get("guide")
    A = F(*it["ans"])
    if k in ("nn", "nnm"):
        a, b = it["a"], it["b"]
        if k == "nnm":
            w, r = divmod(a, b)
            q = f"{a} ÷ {b} = □(가분수) = □(대분수)"
            lines = [(f"{a} ÷ {b} = {w} … {r}", 1), (f"나머지 {r}도 {ro(b)} 나누면 {F(r, b)}", 0), (f"{a} ÷ {b} = {F(a, b)} = {w}{F(r, b)}", 1)]
            ans = f"{F(a, b)} = {w}{F(r, b)}"
            an = {"k": "multi", "parts": [fr(a, b, "가분수"), {"l": "대분수의 자연수 부분", "k": "int", "v": w}, fr(r, b, "대분수의 분수 부분")]}
            return q, lines, ans, an, f"몫 {w} → 자연수 부분, 나머지 {r} → 분자, 나누는 수 {b} → 분모"
        q = f"{a} ÷ {b} = □"
        if a == 1:
            lines = [(f"1을 {ro(b)} 똑같이 나눈 것 중 하나 → {F(1, b)}", 0), (f"1 ÷ {b} = {F(1, b)}", 1)]
        elif a < b:
            lines = [(f"{eul(a)} {ro(b)} 나눈 한 몫 = {F(1, b)}이 {a}개", 0), (f"{a} ÷ {b} = {F(a, b)}", 1)]
        else:
            lines = [(f"{a} ÷ {b} = {F(a, b)}", 1), (f"{F(a, b)} = {mixed(a, b)} → 1보다 커요", 1)]
        return q, lines, A, fr(*it["ans"]), f"{F(a, b)} × {b} = {a} 로 거꾸로 확인해요."
    if k == "fd":
        a, b, kk = it["a"], it["b"], it["k"]
        q = f"{F(a, b)} ÷ {kk} = □"
        lines = [(f"{F(1, b)} 조각 {a}개를 {ro(kk)} 나누면 {F(1, b)} 조각 {a // kk}개", 0),
                 (f"{F(a, b)} ÷ {kk} = {F(f'({a} ÷ {kk})', b)} = {A}", 1)]
        return q, lines, A, fr(*it["ans"]), f"분모 {b}는 그대로 — 자연수로 나눴으니 처음보다 작아졌어요."
    if k in ("feq", "fx"):
        a, b, kk = it["a"], it["b"], it["k"]
        ak, bk = a * kk, b * kk
        if k == "fx":
            q = f"{F(a, b)} ÷ {kk} = {F(a, b)} × {F(1, '□')} = □"
            lines = [(f"÷ {kk} → × {F(1, kk)}", 0), (f"{F(a, b)} ÷ {kk} = {F(a, b)} × {F(1, kk)} = {F(a, f'({b} × {kk})')} = {A}", 1)]
            an = {"k": "multi", "parts": [{"l": "곱하는 분수의 분모", "k": "int", "v": kk}, fr(*it["ans"], "답")]}
            return q, lines, f"{F(1, kk)}, {A}", an, f"조각을 {kk}등분해서 더 잘게 — 분모 {b} × {kk} = {bk}"
        q = f"{F(a, b)} ÷ {kk} = □ ÷ {kk} = □"
        lines = [(f"분자 {eun(a)} {ro(kk)} 나누어떨어지지 않아요 → 분자 · 분모에 {eul(kk)} 곱해요", 0),
                 (f"{F(a, b)} = {F(f'({a} × {kk})', f'({b} × {kk})')} = {F(ak, bk)}", 1),
                 (f"{F(ak, bk)} ÷ {kk} = {F(f'({ak} ÷ {kk})', bk)} = {A}", 1)]
        if g:
            return q, lines, A, fr(*it["ans"]), f"{F(a, b)} × {F(1, kk)} = {A} 로도 확인해요."
        an = {"k": "multi", "parts": [{"l": "크기가 같은 분수", "k": "txt", "v": [f"{ak}/{bk}"], "x": 1}, fr(*it["ans"], "답")]}
        return q, lines, f"{F(ak, bk)} ÷ {kk} = {A}", an, f"{F(a, b)} × {F(1, kk)} = {A} 로도 확인해요."
    if k == "mtoi":
        w, n, d = it["w"], it["n"], it["d"]
        t = w * d + n
        q = f"{w}{F(n, d)} = □(가분수)"
        lines = [(f"{w}{F(n, d)} = {F(f'({w} × {d} + {n})', d)} = {F(t, d)}", 1)]
        return q, lines, A, fr(*it["ans"]), f"{F(1, d)} 조각이 자연수 {w}에 {w * d}개, 분수 부분에 {n}개 → 모두 {t}개"
    if k == "md":
        w, n, d, kk = it["w"], it["n"], it["d"], it["k"]
        t = w * d + n
        q = f"{w}{F(n, d)} ÷ {kk} = □ ÷ {kk} = □"
        if t % kk == 0:
            lines = [(f"{w}{F(n, d)} = {F(t, d)}", 1), (f"{F(t, d)} ÷ {kk} = {F(f'({t} ÷ {kk})', d)} = {A}", 1)]
        else:
            lines = [(f"{w}{F(n, d)} = {F(t, d)}", 1), (f"분자 {eun(t)} {ro(kk)} 나누어떨어지지 않아요 → × {F(1, kk)}", 0),
                     (f"{F(t, d)} ÷ {kk} = {F(t, d)} × {F(1, kk)} = {F(t, f'({d} × {kk})')} = {A}", 1)]
        if g:
            return q, lines, A, fr(*it["ans"]), "대분수는 먼저 가분수로!"
        an = {"k": "multi", "parts": [fr(t, d, "가분수"), fr(*it["ans"], "답")]}
        return q, lines, f"{F(t, d)} ÷ {kk} = {A}", an, "대분수는 먼저 가분수로!"
    if k == "msp":
        w, n, d, kk, qq, m = it["w"], it["n"], it["d"], it["k"], it["q"], it["m"]
        t = w * d + n
        q = f"{w}{F(n, d)} ÷ {kk} = □(대분수)"
        lines = [(f"자연수 부분 {w} ÷ {kk} = {qq}, 분수 부분 {F(n, d)} ÷ {kk} = {F(m, d)}", 1),
                 (f"{w}{F(n, d)} ÷ {kk} = {qq}{F(m, d)}", 1),
                 (f"가분수로 확인: {F(t, d)} ÷ {kk} = {F(t // kk, d)} = {qq}{F(m, d)}", 1)]
        an = {"k": "multi", "parts": [{"l": "자연수 부분", "k": "int", "v": qq}, fr(m, d, "분수 부분")]}
        return q, lines, f"{qq}{F(m, d)}", an, "자연수 부분도 꼭 나눠요 — 분수 부분만 나누면 틀려요."
    raise ValueError(k)

LV = {1: "하", 2: "하", 3: "중", 4: "중", 5: "상"}

def solve_ops(c, code, short):
    D = data(code)
    it = D["items"][int(c.no) - 1]
    need(it["no"] == int(c.no), "번호")
    need(it["answer"] == c.ans0, f"답 {it['answer']} · 등록 {c.ans0}")
    txt = " ".join(sp.t for sp in c.x.R.spans)                 # 쌓은 분수는 줄로 읽으면 흐트러져서 — 글 조각을 모두
    want = Counter(v for key in ("a", "b", "k", "w", "n", "d") if key in it for v in [it[key]])
    got = Counter(ints(txt))
    need(all(got[v] >= 1 for v in want), f"프린트 글에 수 {dict(want)} 없음 — {txt[:50]}")
    q, lines, ans, an, check = make(it)
    st = it["st"]
    stage = D["stages"][str(st)].replace("{", "").replace("}", "")
    return dict(st=st, q=q, plan=PLAN[it["kind"]], lines=[L(s, nc=not ok) for s, ok in lines], ans=ans, chk=it["answer"], fig=None,
                cs=dict(lv=LV[st], cat="6-1 분수의 나눗셈", ty=stage, sp=short, a=an, stem=q, check=check))
