# printav — 정답지의 「문항별 풀이」를 해설 판서로 — 긴 줄은 「→」에서 나누고, 단위 바꾸기 줄은 수 검산에서 뺀다
import re
from .kit import L, need
from .sols import sol_blocks

CONV = re.compile(r"\d[\d,]*\s*(L|kg|km|t|시간|m|cm|조|억|만|원)\b[^=]*=\s*[\d,]+\s*(mL|g|m|kg|분|cm|mm|초)?")
def conv_like(s):
    """단위를 바꾸는 줄(3 L = 3000 mL · 2시간 = 120분)이나 단위가 다른 양을 「=」로 이은 줄"""
    t = s.replace("`", "")
    units = re.findall(r"\d\s*(mL|L|kg|g|km|cm|mm|m|t|시간|분|초|원|개|명|번|배)\b", t)
    if len(set(units)) >= 2 and "=" in t:
        return True
    return bool(re.search(r"\d\s*(L|kg|km|t|시간)\s*=\s*\d", t))

_CACHE = {}
def blocks(code, key="as.pdf", **kw):
    k = (code, key, tuple(sorted(kw.items())))
    if k not in _CACHE:
        _CACHE[k] = sol_blocks(code, key, **kw)
    return _CACHE[k]

def split_line(s, maxlen=34):
    if len(s) <= maxlen or " → " not in s:
        return [s]
    parts = s.split(" → ")
    out = [parts[0]]
    for p in parts[1:]:
        if len(out[-1]) + len(p) + 3 <= maxlen and not out[-1].startswith("→"):
            out[-1] += " → " + p
        else:
            out.append("→ " + p)
    return out

def doc_lines(raw, maxlen=34):
    out = []
    for s in raw:
        for part in split_line(s, maxlen):
            memo = None
            m = re.search(r"\s*\(([^()]{6,})\)\s*$", part)
            if m and not re.search(r"\d\s*[+−×÷=]", m.group(1)):
                memo, part = m.group(1), part[:m.start()]
            out.append(L(part, memo, nc=conv_like(part)))
    return out

def from_doc(c, B, plan, st=None, maxlen=34, ans=None, fig=None, q=None, key=None):
    """문항 c 의 정답지 풀이 → solve 결과"""
    b = B.get(key or c.no)
    need(b, "정답지 풀이")
    lines = doc_lines(b["lines"], maxlen)
    need(lines, "풀이 줄")
    r = dict(st=st or b["st"] or 1, plan=plan(b, c) if callable(plan) else plan, lines=lines, ans=ans or b["ans"])
    if fig is not None:
        r["fig"] = fig
    if q is not None:
        r["q"] = q
    return r
