# 6학년 원의 넓이 — 그림으로 식 세우기 30문제 (R7D-DPS · 초6) — 해설지의 그림 식 · 조각마다 넓이 · 생각 포인트 그대로
import re
from lib.kit import *
from lib.pdfx import doc

FRAME = "eprint"
TITLE = "원의 넓이 — 그림으로 식 세우기 30문제"
SHORT = "원의 넓이 그림 식 30"
ICON = "⭕"
GRADE, LEVEL, UNIT, AFTER = "초6", "초등", "e6-2:원의 넓이", "e-circle"
DESC = "색칠한 부분을 옮겨 붙이거나 나누어 더하고 빼서 그림으로 식을 세우고, 조각마다 넓이를 구해 계산해요(30문항)."
STAGES = {1: "옮겨 붙이기", 2: "은행잎 · 꽃잎", 3: "원 겹치기", 4: "정삼각형과 원"}
CODE = "R7DDPS"
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        t = re.sub(r"(?m)^코드 R7D-DPS\n+.*?\n해설 \d+ / \d+\n", "", t)
        _AS = {}
        for m in re.finditer(r"(?ms)^(\d+)\n([^\n]+)\n([①-④] [^\n]+)\n(.*?)(?=^\d+\n[^\n]+\n[①-④] |\Z)", t):
            body = m.group(4)
            calc = re.findall(r"(?m)^([①-④] [^\n]+ : [^\n]+)$", body)
            total = re.search(r"(?m)^색칠한 부분 = ([^\n]+)$", body)
            ans = re.search(r"(?m)^답: ([^\n]+)$", body)
            tip = re.search(r"생각 포인트 (.+)$", body, re.S)
            pic = re.search(r"(?ms)^색칠한 부분\n=\n(.*?)\n[①-④] [^\n]+ : ", body)
            _AS[m.group(1)] = dict(name=m.group(2), kind=m.group(3), calc=calc, total=total.group(1) if total else "",
                                   ans=ans.group(1).strip() if ans else "", tip=re.sub(r"\s*\n\s*", " ", tip.group(1)).strip() if tip else "",
                                   pic=pic.group(1) if pic else "", pi="원주율: 3.14" in body)
    return _AS

def picture(raw):
    """그림 식 칸들(「① 직사각형 / 가로 12, 세로 8 / + / ② 반원 …」) → 「① + ② × 2」"""
    toks = [l.strip() for l in raw.split("\n") if l.strip()]
    out = []
    for t in toks:
        if re.match(r"^[①-④] ", t):
            out.append(t[0])
        elif re.fullmatch(r"[+−×÷]\s?\d*\s*[+−]?", t) or re.fullmatch(r"× \d+( [+−])?", t):
            out.append(t)
    s = " ".join(out)
    return re.sub(r"\s+", " ", s).strip()

def kinds():
    out = []
    for k in sorted(sheet(), key=int):
        kd = sheet()[k]["kind"]
        if kd not in out:
            out.append(kd)
    return out

def solve(c):
    S = sheet().get(c.no)
    need(S, "해설")
    need(S["ans"] == c.ans0, f"답 {S['ans']} · {c.ans0}")
    st = kinds().index(S["kind"]) + 1
    lines = []
    parts = [p_.strip() for p_ in S["total"].split(" = ")]
    pic = parts[0] if parts and re.search(r"[①-④]", parts[0]) else ""
    chain = " = ".join(parts[1:]) if pic else S["total"]
    if pic:
        lines.append(L(f"색칠한 부분 = {pic}", "그림으로 세운 식", nc=True))
    for cl in S["calc"]:
        lab, expr = cl.split(" : ", 1)
        lines.append(L(f"{lab}: {expr}", None))
    if chain and " = " in chain:
        lines.append(L(f"색칠한 부분 = {chain}", "식대로 계산"))
    lines.append(L(S["ans"], "단위까지", nc=True))
    # 그림 자리: 오른쪽 「생각 포인트」 상자 왼쪽 · 아래 「그림으로 세운 식」 칸 위
    x = c.x
    bb = x.R.bbox
    from lib.item import shape_kind
    from lib.pdfx import lum
    from lib.core import join_lines
    wide = [p_ for p_ in x.R.paths if p_.tag != "bg" and (p_.rect[2] - p_.rect[0]) > 0.8 * (bb[2] - bb[0])]
    eq_top = min((p_.rect[1] for p_ in wide), default=bb[3])
    note = [p_ for p_ in x.R.paths if shape_kind(p_) == "rrect" and p_.fill is not None and lum(p_.fill) > 0.9 and p_.rect[0] > (bb[0] + bb[2]) / 2 - 12 and p_.rect[3] < eq_top]
    nx = min((p_.rect[0] for p_ in note), default=bb[2])
    draw = [p_ for p_ in x.R.paths if p_.tag != "bg" and p_.rect[3] < eq_top - 2 and p_.rect[0] < nx - 2 and p_.rect[1] > bb[1] + 4 and (p_.rect[2] - p_.rect[0]) < 0.8 * (bb[2] - bb[0])]
    need(draw, "그림")
    big_ = [p_ for p_ in draw if (p_.rect[3] - p_.rect[1]) > 18 or (p_.rect[2] - p_.rect[0]) > 40]
    top = min(p_.rect[1] for p_ in (big_ or draw))
    lab_top = [s_.y0 for s_ in x.R.spans if s_.y0 > top - 30 and s_.y1 < top + 2 and re.fullmatch(r"\d+(\.\d+)? cm", s_.t.strip())]
    qtop = min([top] + lab_top)                               # 그림 위 길이 이름표(「12 cm」)는 발문이 아님
    tagr = [p_.rect for p_ in x.R.paths if p_.tag in ("badge", "pill")]
    inn = lambda s_: any(r[0] - 1 <= s_.cx <= r[2] + 1 and r[1] - 1 <= s_.cy <= r[3] + 1 for r in tagr)
    cand = [s_ for s_ in x.R.spans if s_.y0 >= bb[1] - 2 and not inn(s_) and not re.fullmatch(r"\d+|[①-④] .+|\d+(\.\d+)? cm|→|생각 포인트", s_.t.strip())]
    y_first = min((s_.cy for s_ in cand), default=0)
    qs = sorted([s_ for s_ in cand if s_.cy - y_first <= 30 and s_.x0 < (nx if note else bb[2])], key=lambda s_: (round(s_.cy), s_.x0))
    rows = []
    for s_ in qs:
        if rows and abs(rows[-1][0] - s_.cy) < 3:
            rows[-1][1].append(s_)
        else:
            rows.append([s_.cy, [s_]])
    q = join_lines([" ".join(t.t for t in r[1]) for r in rows])
    q = c.text(re.sub(r"\s+", " ", q)).strip()
    need(q, "발문")
    # 그림은 문제지 그 자리를 그대로(원 조각을 잘라 그린 그림이라 길로 옮기면 잘린 곳이 다 보인다)
    qb = max(s_.y1 for s_ in qs) if qs else bb[1]
    fig, _cv, _s = raster_fig(CODE, c.it["page"], (bb[0] + 2, qb + 2, nx - 4, eq_top - 4), dpi=150, maxw=800)
    fig["must"] = 1
    plan = f"{S['kind'][2:]} — {S['tip']}" if S["tip"] else S["kind"][2:]
    return dict(st=st, q=q + (" (원주율: 3.14)" if S["pi"] and "원주율" not in q else ""), plan=plan, lines=lines, ans=S["ans"], fig=fig)
