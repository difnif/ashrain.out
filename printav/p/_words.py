# 2학년 표와 그래프 — 낱말 분류(XMU-3G4 — 4K7-TE2(11문제판)은 2026-12-06 지움): 낱말 카드를 뜻에 따라 나누고 표의 수 세기
import re
from lib.kit import *
from lib.pdfx import doc, page_data
from lib.core import join_lines

COLS = ["coral", "teal", "sky", "gold", "lilac", "leaf"]

def answer_blocks(code):
    """해설지 → {번호: {title, cats: [(이름, [낱말])], total}}"""
    d = doc(code, "as.pdf")
    t = "\n".join(p.get_text() for p in d)
    t = re.sub(r"코드 [A-Z0-9-]+\n?|2학년 2학기 · 표와 그래프[^\n]*\n|\d+ / \d+\n", "", t)
    out = {}
    for m in re.finditer(r"(?m)^(\d+)\. ([^\n]+)\n(.*?)(?=^\d+\. |\Z)", t, re.S):
        no, title, body = int(m.group(1)), m.group(2).strip(), m.group(3)
        body = re.sub(r",\s*\n", ", ", body)
        cats = []
        for cm in re.finditer(r"(?m)^(.+?) \((\d+)개\): (.+)$", body):
            name = cm.group(1).strip()
            words = [w.strip() for w in cm.group(3).split(",") if w.strip()]
            cats.append((name, words, int(cm.group(2))))
        tm = re.search(r"합계 (\d+)개", body)
        out[no] = {"title": title, "cats": cats, "total": int(tm.group(1)) if tm else None}
    return out

_AB = {}
def solve_words(c):
    code = c.P.code
    if code not in _AB:
        _AB[code] = answer_blocks(code)
    n = int(c.no)
    B = _AB[code][n]
    for name, words, k in B["cats"]:
        need(len(words) == k, f"{name} 낱말 수 {len(words)} ≠ {k}")
    R = c.x.R
    left = [s for s in R.spans if s.x1 < 372]
    L_ = R.text_lines(spans=left, bars=[])
    txt = [l.s for l in L_]
    allw0 = {w for _, ws, _ in B["cats"] for w in ws}
    i0 = next(i for i, s in enumerate(txt) if s.startswith("오른쪽 낱말 뜻을"))
    i1 = next(i for i in range(i0 + 1, len(txt)) if all(t in allw0 for t in txt[i].split())) - 1
    inst = join_lines(txt[i0:i1 + 1])
    q2 = next(s for s in txt if s.startswith("(2)"))
    k2 = txt.index(q2)
    while k2 + 1 < len(txt) and not txt[k2 + 1].startswith("답") and not txt[k2].endswith("?"):
        k2 += 1
        q2 = join_lines([q2, txt[k2]])
    # 낱말 카드(쪽에 놓인 차례 — 줄마다 왼쪽부터)
    allw = [w for _, ws, _ in B["cats"] for w in ws]
    cat_of = {w: i for i, (_, ws, _) in enumerate(B["cats"]) for w in ws}
    yb = L_[i1].y1
    yq = next(l.y0 for l in L_ if l.s.startswith("(1)"))
    cards = sorted([s for s in left if yb < s.cy < yq and s.t in cat_of], key=lambda s: (round(s.cy / 6), s.x0))
    seen, order = set(), []
    for s in cards:
        if s.t not in seen:
            seen.add(s.t); order.append(s.t)
    for w in allw:
        if w not in seen:
            order.append(w)
    # 그림: 낱말 카드 4줄 — 줄마다 분류 색 테두리 · 오른쪽 위 작은 순서 수
    els = []
    ncol = 4
    cw, ch, gx, gy = 150, 62, 12, 14
    pos = {}
    for i, w in enumerate(order):
        r, cc = divmod(i, ncol)
        x, y = 10 + cc * (cw + gx), 20 + r * (ch + gy)
        pos[w] = (x, y)
        els += [{"k": "R", "x": x, "y": y, "w": cw, "h": ch, "rx": 12, "c": "soft", "sw": 2.5},
                {"k": "T", "x": x + cw / 2, "y": y + ch / 2 + 11, "s": w, "z": 30 if len(w) <= 4 else 24}]
    lines = []
    for ci, (name, words, k) in enumerate(B["cats"]):
        col = COLS[ci % len(COLS)]
        for j, w in enumerate(words):
            x, y = pos[w]
            els += [{"k": "R", "x": x - 4, "y": y - 4, "w": cw + 8, "h": ch + 8, "rx": 15, "c": col, "sw": 5, "at": ci, "dl": j * 160},
                    {"k": "C", "x": x + cw - 4, "y": y + 4, "r": 15, "f": col, "c": "none", "at": ci, "dl": j * 160 + 60},
                    {"k": "T", "x": x + cw - 4, "y": y + 13, "s": str(j + 1), "z": 22, "b": 760, "c": "paper", "at": ci, "dl": j * 160 + 60}]
        lines.append(L(f"{name}: {', '.join(words)} → {k}개", "뜻에 나온 말을 근거로 — 센 카드에 ✓" if ci == 0 else None))
    tot = sum(k for _, _, k in B["cats"])
    need(tot == B["total"], "합계")
    lines.append(L(" + ".join(str(k) for _, _, k in B["cats"]) + f" = {tot}", "합계 = 낱말 카드 수"))
    # (2)
    cnt = {name: k for name, _, k in B["cats"]}
    short = lambda nm: nm
    if "모두 몇 개" in q2:
        a2 = f"{tot}개"
        lines.append(L(f"분류한 낱말은 모두 {tot}개", "합계와 같아요", pre="(2)"))
    elif "더 많은가요" in q2 or "더 적은가요" in q2 or "몇 개 더" in q2:
        a_, b_ = re.findall(r"‘([^’]+)’", q2)[:2]
        va, vb = cnt[a_], cnt[b_]
        big, small = max(va, vb), min(va, vb)
        a2 = f"{big - small}개"
        lines.append(L(f"{big} − {small} = {big - small}", f"{a_} {va}개 · {b_} {vb}개", pre="(2)"))
    elif "가장 많은" in q2 or "가장 적은" in q2:
        f_ = max if "가장 많은" in q2 else min
        best = f_(cnt.values())
        names = [nm for nm, v in cnt.items() if v == best]
        nm2 = [re.sub(r"\(.*?\)", "", x).strip() for x in names]
        a2 = ", ".join(nm2) + (f" ({best}개로 같아요)" if len(names) > 1 else "")
        lines.append(L(f"가장 {'많은' if f_ is max else '적은'} 것: " + ", ".join(nm2) + f" ({best}개)", "표의 낱말 수를 견줘요", pre="(2)"))
    else:
        raise Fail(f"(2) 꼴: {q2}")
    q = f"{inst} {q2}"
    st = 1 if n <= 3 else 2 if n <= 6 else 3 if n <= 9 else 4
    return dict(st=st, q=q, plan="낱말 뜻을 읽고 뜻에 나온 말(곤충 · 바다에 사는 …)로 분류 — 센 카드에 표시하며 센다", lines=lines,
                ans=f"합계 {tot}개 · (2) {a2}", fig={"kind": "dsl", "els": els, "must": 1})
