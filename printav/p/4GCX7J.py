# 두 식 A, B와 계수 비교 5단계 40 + 앞 안내 예 10 (4GC-X7J · 중1 · 중1-1 문자와 식 · 2026-12-11 · 안내 화살표판 12-14)
#   프린트: 안내 4쪽(동류항 → ( )x + ( ) 꼴 · 괄호 앞의 수를 식 위 · 아래 화살표로 곱하기 · 계수 비교) + 문제 10쪽(한 쪽 4문제).
#   해설 차례: 안내 예 10개(번호 「안내 n」 — 프린트 앞 안내를 그대로 움직이는 그림으로) → 문제 40개(프린트 번호 그대로).
#   Park 2026-12-14: 「화살표랑 밑줄이랑 형광펜 표시까지 더해서 영상해설」. 그림은 p/_lincoef.py.
#   문항 자료 p/data/4GCX7J.json — 프린트 생성기에서 옮김(이름 없음). 문항마다 parts(넣은 식) · show · x · c(위 · 아래 화살표가 나오는 판서 줄).
from p._lincoef import data, P_, fig, fin, need, check_pdf, check_lines, expand_line, group_line, expr_of, totals, lin, row_text
from lib.kit import L
from lib.core import AV

FRAME = "mprint"
TITLE = "두 식 A, B와 계수 비교 5단계 40 — 안내 10"
SHORT = "A, B 계수 비교 40"
ICON = "⚖️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = ("아무리 긴 식도 (…)x + (…) 한 줄로 — 안내 예 10개에서 괄호 앞의 수를 두 번 곱하는 화살표, x항 · 상수항 형광펜과 밑줄을 보고, "
        "A, B로 만든 식에서 계수를 비교해 a · b · p · q를 구해요. 덧셈 → 뺄셈 · 음수 → 곱하는 수 p → A, B 속의 미지수 → A, B 먼저 모으기 · 미지수 두 개. 안내 10 + 40문항.")
STAGES = {1: "덧셈 — x의 계수 · 상수항 찾기", 2: "뺄셈 · 음수 — a ± b 구하기", 3: "곱하는 수 p 찾기", 4: "A, B 속의 미지수 찾기",
          5: "종합 — A, B 먼저 모으기 · 미지수 두 개"}
THUMB = "안내 6"
CODE = "4GCX7J"
GUIDE_SUB = "안내 — 계수끼리만 계산하기"

def guide_item(P, n, g):
    parts = P_(g["parts"])
    mono = all(p[0] == "mono" for p in parts)
    X, C = totals(parts) if not any(isinstance(p[1], str) for p in parts) else (None, None)
    e = expr_of(parts)
    plan = g["t"] + " — 괄호 앞의 수를 x의 계수와 상수항에 두 번 곱하고(위 · 아래 화살표), x항은 x항끼리 · 상수항은 상수항끼리 (…)x + (…)에 모아요."
    if mono:
        plan = g["t"] + " — x가 붙은 항(노란 형광펜 · 밑줄)은 왼쪽 괄호에, 수만 있는 항(하늘색 · 점선)은 오른쪽 괄호에 부호째 옮겨요."
        ans = lin(X, C)
        lines = [L(f"= {group_line(parts)}"), L(f"= {ans}")]
        f = fig(parts, show="q", hx=0, hc=0, rx=0, rc=0, ans="= " + ans, ans_at=1)
        q = f"{AV.J(e, '을', '를')} ( )x + ( ) 꼴로 정리하세요."
    elif "head" not in g:
        ans = lin(X, C)
        lines = [L(f"= {expand_line(parts)}", memo="괄호 앞의 수를 두 항에 모두 곱해요"), L(f"= {group_line(parts)}"), L(f"= {ans}")]
        f = fig(parts, show="q", up=0, dn=0, hx=1, hc=1, rx=1, rc=1, ans="= " + ans, ans_at=2)
        q = f"{AV.J(e, '을', '를')} ( )x + ( ) 꼴로 정리하세요."
    else:
        cmp = g.get("cmp")
        lhs = g["head"].split("일 때 ")[1].split(" = ")[0]
        lines = [L(f"{lhs} = {e}", memo="A, B 자리에 식을 괄호째 넣어요"), L(f"= {expand_line(parts)}"), L(f"= {group_line(parts)}")]
        if cmp is None:
            ans = lin(X, C)
            lines.append(L(f"= {ans}"))
            fa = "= " + ans
            q = AV.J(g["head"], "을", "를") + " 계산하세요."
        elif cmp == "a":
            ans = "a = 7"
            lines.append(L(f"( 7 )x + ( −7 ) = ( a )x + ( −7 ) → x의 계수끼리: a = 7"))
            fa = ans
            q = g["head"] + "이다. 상수 a의 값을 구하세요."
        else:
            ans = "p = 3"
            lines.append(L("x의 계수끼리: 3p + 3 = 12 → p = 3"))
            lines.append(L("상수항 확인: 2 × 3 − 3 = 3 ✓"))
            fa = ans
            q = g["head"] + "이다. 상수 p의 값을 구하세요."
        f = fig(parts, show=0, up=1, dn=1, hx=2, hc=2, rx=2, rc=2, ans=fa, ans_at=3)
    item = fin(P, dict(lab=f"안내 {n}", st=1, sub=GUIDE_SUB, q=q, plan=plan, lines=lines, ans=ans, fig=f))
    if X is not None:
        check_lines(P, f"안내 {n}", item["lines"], lin(X, C))
    return item

def items(P):
    D = data(CODE)
    out = [guide_item(P, n + 1, g) for n, g in enumerate(D["guide"])]
    for it in P.items:
        c = P.ctx(it)
        d = D["items"][int(c.no) - 1]
        need(d["no"] == int(c.no), "번호")
        need(d["answer"] == c.ans0, f"답 {d['answer']} · 등록 {c.ans0}")
        check_pdf(c, d["q"])
        n = len(d["lines"])
        f = fig(P_(d["parts"]), show=d["show"], up=d["x"], dn=d["c"], hx=d["x"], hc=d["c"], rx=d["x"], rc=d["c"], ans=d["ans"], ans_at=n - 1)
        r = dict(st=d["st"], q=d["q"], plan=D["tips"][str(d["st"])], lines=[L(l["s"], memo=l.get("memo")) for l in d["lines"]],
                 ans=d["ans"], chk=d["answer"], fig=f)
        out.append(c.finish(r))
    return out
