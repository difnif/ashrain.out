# 도형 보고 식 세우기와 식의 값 32 (RCB-854 · 중1-1 문자와 식) — ① 공식에 문자를 넣고 × · ÷ 생략 ② 생략한 × 를 살려 수를 넣기
#   발문 · 따라 쓰는 식(흐린 글씨) · 넣을 값은 프린트 글에서 읽는다. 식은 넣을 값으로 양쪽을 맞춰 보고(sympy), 값은 판서 검산.
#   그림: 왼쪽 칸의 도형(길이 이름표 그대로).
import re
from lib.kit import *
from lib.core import AV, join_lines

FRAME = "mprint"
TITLE = "도형 보고 식 세우기와 식의 값 32"
SHORT = "도형 보고 식 세우기 32"
ICON = "✏️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = "도형의 둘레 · 넓이 · 부피를 문자로 — × · ÷ 를 생략해 식을 세우고, 생략한 × 를 살려 수를 넣어 식의 값 구하기(32문항)."
STAGES = {1: "둘레 — × 생략", 2: "넓이 — 문자끼리의 곱 · 거듭제곱", 3: "삼각형 · 마름모 — ÷ 는 분수로", 4: "사다리꼴 · 다각형 — 괄호가 있는 식",
          5: "늘이거나 줄인 변", 6: "복합 도형 · 색칠한 부분", 7: "정육면체 · 직육면체", 8: "종합"}
UNITS = r"(cm²|cm³|m²|cm|m)"

def solve(c):
    n = int(c.no)
    st = (n - 1) // 4 + 1
    R, bb = c.x.R, c.it["bbox"]
    TL = R.text_lines(spans=[s for s in R.spans if s.x0 > 220], bars=c.x.bars)
    dl = []
    for l in TL:
        if re.search(r"1단계|2단계|\((?:둘레|넓이|합|모서리의 합|겉넓이|부피)\)", l.s):
            break
        dl.append(l.s)
    desc0 = re.sub(r"^0?%d\s+" % n, "", join_lines(dl)).strip()
    t = " ".join(l.s for l in TL)
    t = t.replace("1단계: 식 따라 쓰기", " ").replace("2단계: 식의 값", " ")
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"^0?%d\s+" % n, "", t)
    m = re.search(r"(\((?:둘레|넓이|합|모서리의 합|겉넓이|부피)\)\s*=.*?)\s*\(%s\)" % UNITS, t)
    need(m, "따라 쓰는 식")
    F, U = m.group(1).strip(), m.group(2)
    desc = t[:m.start()].strip()
    rest = (t[:m.start()] + " " + t[m.end():])[len(desc):]
    mc = re.search(r"([a-z] = \d+(?:, [a-z] = \d+)*) 일 때", rest)
    need(mc, "넣을 값")
    cond = mc.group(1)
    vals = {k: int(v) for k, v in re.findall(r"([a-z]) = (\d+)", cond)}
    sub = re.sub(r"\s*\b%s\s*$" % UNITS, "", (rest[:mc.start()] + " " + rest[mc.end():]).strip()).strip()
    sub = re.sub(r"\s*=\s*$", "", re.sub(r"\s+%s\s*" % UNITS, " ", sub)).strip()
    need(sub and re.match(r"[\d{(]", sub), f"대입한 식: {sub!r}")
    # 식이 맞는지 — 넣을 값으로 양쪽을 맞춰 본다
    body = F.split("=", 1)[1]
    import sympy as sp
    SB = {sp.Symbol(k_): v_ for k_, v_ in vals.items()}
    sides = [AV.val(x_.strip()) for x_ in body.split("=")]
    need(all(e is not None for e in sides), f"식 읽기 {F}")
    need(all(sp.simplify(sides[0] - e) == 0 for e in sides[1:]), f"식 맞춰 보기(항등식) {F}")
    P_ = getattr(c.P, "checks", 0); c.P.checks = P_ + len(sides) - 1
    expr = body.split("=")[-1].strip()
    import sympy as sp
    v = AV.val(sub)
    ev = AV.val(expr)
    ev = ev.subs({sp.Symbol(k_): v_ for k_, v_ in vals.items()}) if ev is not None else None
    need(v is not None and ev is not None and sp.simplify(v - ev) == 0, f"식의 값 {expr} · {sub} → {v} vs {ev}")
    v = int(v) if v == int(v) else v
    memo1 = {1: "× 생략 · 수는 문자 앞에", 2: "문자끼리의 곱은 붙여 쓰고 같은 문자는 거듭제곱", 3: "÷ 2 는 {1/2} 을 곱한 것",
             4: "괄호 앞의 수는 괄호 앞에 붙여 써요", 5: "늘이거나 줄인 길이는 괄호로 묶어요", 6: "두 도형의 넓이를 더하거나 빼요",
             7: "모서리 12개 · 면 6개", 8: "식을 세운 뒤 × · ÷ 를 생략"}[st]
    lines = [L(F, memo1),
             L(f"{sub} = {v}", f"{jo(cond, '을를')} 넣어요 — 생략한 × 를 다시 살려서")]
    plan = "도형의 공식에 문자를 넣어 식 세우기(× · ÷ 생략) → 문자에 수를 넣어 식의 값"
    f, C, ps = cell_fig(c, 43, 216)
    if f:
        f["must"] = 1
    q = c.text(desc0).replace("색 칠한", "색칠한")
    q = f"{jo(q, '을를')} 문자를 써서 식으로 나타내고, {cond}일 때 식의 값을 구하시오."
    return dict(st=st, q=q, plan=plan, lines=lines, ans=f"{expr} ({U}) · {v} {U}", chk=c.ans0, fig=f)
