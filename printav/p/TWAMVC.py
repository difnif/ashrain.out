# 분모가 같은 분수의 덧셈 6유형 240문제 (TWA-MVC · 초4) — 자연수끼리 · 분수끼리, 또는 가분수로 바꿔 분자끼리
import re
from lib.kit import *
from p._mixed import bars

FRAME = "eprint"
TITLE = "분모가 같은 분수의 덧셈 6유형 240문제"
SHORT = "분수의 덧셈 240"
ICON = "➕"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-2:분수의 덧셈과 뺄셈", "e-frac4"
DESC = "분모가 같으면 분모는 그대로 분자끼리 — 자연수 + 대분수 · 자연수 + 가분수 · 대분수끼리 · 가분수끼리 · 섞어서(240문항, 답은 대분수와 가분수 둘 다)."
STAGES = {1: "자연수 + 대분수", 2: "자연수 + 가분수", 3: "대분수 + 대분수", 4: "가분수 + 가분수", 5: "대분수 + 가분수", 6: "가분수 + 대분수"}

TERM = re.compile(r"(\d+)?\{(\d+)/(\d+)\}|(\d+)")
def terms(expr):
    out = []
    for m in TERM.finditer(expr):
        if m.group(4):
            out.append((int(m.group(4)), 0, None))
        else:
            out.append((int(m.group(1) or 0), int(m.group(2)), int(m.group(3))))
    return out

def ftxt(w, n, d):
    if d is None or n == 0:
        return str(w)
    return f"{w}{{{n}/{d}}}" if w else f"{{{n}/{d}}}"

def solve(c):
    st = int(c.no.split("-")[0])
    q = c.q
    m = re.search(r"(?:^|\s)\d+\s+((?:\d+)?(?:\{\d+/\d+\})?\s*\+\s*(?:\d+)?(?:\{\d+/\d+\})?)\s*=", q)
    need(m, "식")
    expr = m.group(1)
    T = terms(expr)
    need(len(T) == 2, "두 항")
    d = next(t[2] for t in T if t[2])
    N = sum(w * d + n for w, n, _ in T)
    W, R = divmod(N, d)
    lines = []
    (w1, n1, _), (w2, n2, _) = T
    if st in (1, 3):
        lines.append(L(f"자연수끼리 {w1} + {w2} = {w1 + w2}" + (f", 분수끼리 {{{n1}/{d}}} + {{{n2}/{d}}} = {{{n1 + n2}/{d}}}" if n1 and n2 else ""), "분모가 같으면 분자끼리"))
        fs = n1 + n2
        if fs >= d:
            lines.append(L(f"{{{fs}/{d}}} = 1{{{fs - d}/{d}}} → {w1 + w2} + 1{{{fs - d}/{d}}} = {ftxt(W, R, d)}", "분수 부분이 1을 넘으면 자연수로 올려요"))
        else:
            lines.append(L(f"{w1 + w2} + {{{fs}/{d}}} = {ftxt(W, R, d)}"))
        lines.append(L(f"{ftxt(W, R, d)} = {{{N}/{d}}}", "가분수로: 자연수 × 분모 + 분자"))
    else:
        parts = []
        for w, n, _ in T:
            if w and n:
                parts.append(f"{w}{{{n}/{d}}} = {{{w * d + n}/{d}}}")
            elif w and not n:
                parts.append(f"{w} = {{{w * d}/{d}}}")
        if parts:
            lines.append(L(", ".join(parts), "가분수로 바꾸면 분자끼리 더하기 쉬워요"))
        a1, a2 = w1 * d + n1, w2 * d + n2
        lines.append(L(f"{{{a1}/{d}}} + {{{a2}/{d}}} = {{{N}/{d}}}", "분모는 그대로, 분자끼리"))
        lines.append(L(f"{{{N}/{d}}} = {ftxt(W, R, d)}", f"{N} ÷ {d} = {W} … {R}" if R else f"{N} ÷ {d} = {W}"))
    ans = f"{ftxt(W, R, d)} ({{{N}/{d}}})"
    els = bars(N, d)
    return dict(st=st, q=jo(expr.strip(), "을를") + " 계산하시오.", plan="분모가 같으면 분모는 그대로 — " + ("자연수끼리, 분수끼리 더한다" if st in (1, 3) else "가분수로 바꿔 분자끼리 더한다"),
                lines=lines, ans=ans, fig={"kind": "dsl", "els": els} if els else None)
