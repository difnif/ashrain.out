# 절댓값 5단계 100 — 사례 30가지 (RP6-NMW · 중1 · 중1-1 정수와 유리수 · 2026-12-11)
#   프린트: 뜻 1쪽 + 사례 30가지(단계마다 6) + 단계마다 20문제. 문항 자료 p/data/RP6NMW.json — 프린트 생성기에서 옮김(이름 없음).
#   해설 차례: 단계마다 사례 6개(번호 「사례 n」) → 그 단계 문제 20개(프린트 번호 그대로). 그림은 컬러 수직선(p/_numline.py).
#   검산: 문항 글에서 조건을 다시 읽어 답을 새로 셈 → 등록 정보의 답과 글자까지 같아야 한다(분수 · 소수 · 부호 · 차례).
#   배수 · 약수 · 짝수 · 홀수는 자연수에서 찾는다(프린트의 약속 — 「절댓값이 4보다 작은 3의 배수」 → 3).
import re
from fractions import Fraction as Fr
from lib.kit import L, need
from lib.core import Fail
from p._numline import NUM, data, val, neg, absd, form, lst, I, NL, span, zoom, fin, plain_ans, common_line, cmp_line, check_pdf, eun, iga

FRAME = "mprint"
TITLE = "절댓값 5단계 100 — 사례 30가지"
SHORT = "절댓값 100"
ICON = "📏"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:정수와 유리수", "m-int"
DESC = ("절댓값 = 원점까지의 거리 — 단계마다 사례 6개를 컬러 수직선으로 보고 문제 20개: 절댓값 구하기 → 절댓값이 주어진 수 → "
        "조건이 하나 붙은 절댓값 → 범위와 정수 → 자연수 조건(배수 · 약수 · 짝수 · 홀수는 자연수에서). 사례 30 + 100문항.")
STAGES = {1: "절댓값 구하기", 2: "절댓값이 주어진 수 찾기", 3: "조건이 하나 붙은 절댓값", 4: "절댓값의 범위와 정수", 5: "자연수 조건까지"}
CODE = "RP6NMW"

PLAN = {1: "절댓값 = 원점에서 그 수까지의 거리 — 부호를 떼고 크기만",
        2: "절댓값이 a인 수 = 원점에서 거리가 a인 점 — 원점의 왼쪽 · 오른쪽에 하나씩",
        3: "후보 두 개(절댓값이 같은 양수 · 음수)를 먼저 쓰고, 조건으로 고른다",
        4: "원점에서의 거리로 읽는다 — 범위가 원점 양쪽에 생기고, 정수는 원점에 대해 대칭",
        5: "절댓값 조건으로 정수 범위를 먼저 — 배수 · 약수 · 짝수 · 홀수는 자연수에서 찾는다"}

# ── 사례(프린트 2 ~ 6쪽) ─────────────────────────────────────────────────────
def case_item(g, c):
    """사례 하나 → 해설 문항. 그림: 주어진 수 sky(문제와 함께) · 거리 gold · 범위 teal · 답 coral(마지막 줄) · 지우는 후보 ×"""
    steps = c["steps"]
    last = len(steps) - 1
    f = c["nl"]
    nl = NL(f["lo"], f["hi"], f["every"])
    lab = lambda d: d[2]
    for i, (a, b, s) in enumerate(f["arcs"]):
        nl.arc(Fr(a), Fr(b), min(i, last), "gold", s)
    for a, ac, b, bc in f["segs"]:
        nl.band(None if a is None else Fr(a), ac, None if b is None else Fr(b), bc, last if g["g"] == 3 else 0)
    rs = [d for d in f["dots"] if d[1] == "r"]
    for d in f["dots"]:
        v = Fr(d[0])
        if d[1] == "f" or (d[1] == "r" and g["g"] == 1):
            nl.dot(v, "q", "sky", lab(d))                                # 주어진 수
        elif d[1] == "o":
            nl.dot(v, 0, "sky", lab(d))                                  # 후보 → 마지막 줄에서 지운다
            nl.cross(v, last)
        else:
            if g["g"] == 3:
                nl.dot(v, 0, "sky", lab(d))                              # 후보로 먼저 → 고른 뒤 답 색
            nl.dot(v, last, "coral", lab(d))
            if len(rs) <= 2:
                nl.ring(v, last)
    lines = [L(s) for s in steps]
    memo = c["warn"] or c["note"]
    if memo:
        lines[-1]["memo"] = memo
    plan = g["title"].split("—")[-1].strip()
    return dict(lab=f"사례 {c['no']}", st=g["g"], q=c["q"], plan=plan, lines=lines, ans=c["ans"], fig=nl.fig(must=True))

# ── 1단계 ───────────────────────────────────────────────────────────────────
def s1_abs(it):
    x = it["big"]
    v = val(x)
    a = abs(v)
    A = form(a, x)
    nl = NL(*span(v, sym=True))
    nl.dot(v, "q", "sky", x)
    red = re.fullmatch(r"[−+]?\{(\d+)/(\d+)\}", x) and v.denominator == 1
    if v == 0:
        lines = [L("|0| = 0", "0은 원점 그 자리 — 거리 0")]
        nl.ring(0, 0, "gold")
    elif red:
        lines = [L(f"{x} = {I(v)}", "약분하면 정수"), L(f"|{I(v)}| = {A}", "원점까지의 거리 — 정수 모양으로 써요")]
        nl.arc(0, v, 1, "gold", A)
    else:
        lines = [L(f"|{x}| = {A}", f"원점에서 {x}까지의 거리")]
        nl.arc(0, v, 0, "gold", A)
    return dict(q=f"{x}의 절댓값을 구하시오.", lines=lines, ans=A, fig=nl.fig(), got=[a])

def s1_calc(it):
    m = re.fullmatch(rf"\|({NUM})\| ([+−]) \|({NUM})\|", it["big"])
    need(m, "계산 식")
    a, op, b = m.groups()
    va, vb = val(a), val(b)
    A, B = abs(va), abs(vb)
    res = A + B if op == "+" else A - B
    fa, fb, fr_ = form(A, a), form(B, b), form(res, a + b)
    nl = NL(*span(va, vb, sym=True))
    close = abs(nl.X(va) - nl.X(vb)) < 90
    nl.dot(va, "q", "sky", a)
    nl.dot(vb, "q", "coral", b, high=close)
    same = (va > 0) == (vb > 0)
    nl.arc(0, va, 0, "gold", fa)
    nl.arc(0, vb, 1, "teal", fb, depth=(min(118, 46 + abs(nl.X(vb) - nl.X(0)) * 0.22) + 70) if same else None)
    lines = [L(f"|{a}| = {fa}", "원점까지의 거리"), L(f"|{b}| = {fb}"), L(f"{fa} {op} {fb} = {fr_}")]
    return dict(q=f"{it['big']}의 값을 구하시오.", lines=lines, ans=fr_, fig=nl.fig(), got=[res])

def s1_bigger(it):
    m = re.search(rf"두 수 ({NUM}), ({NUM}) 중", it["q"])
    need(m, "두 수")
    a, b = m.groups()
    va, vb = val(a), val(b)
    fa, fb = form(abs(va), a), form(abs(vb), b)
    win, vw = (a, va) if abs(va) > abs(vb) else (b, vb)
    big_, small_ = (fa, fb) if abs(va) > abs(vb) else (fb, fa)
    lines = [L(f"|{a}| = {fa}, |{b}| = {fb}", "원점까지의 거리")]
    cl = cmp_line([(fa, abs(va)), (fb, abs(vb))])
    if cl:
        lines.append(L(cl, "같은 모양으로 바꿔 크기 견주기"))
    lines.append(L(f"{big_} > {small_} → 원점에서 더 먼 수 {win}"))
    z = zoom(va, vb) if (va > 0) == (vb > 0) else None
    nl = NL(z[0], z[1], step=z[2]) if z else NL(*span(va, vb, sym=True))
    close = abs(nl.X(va) - nl.X(vb)) < 90
    nl.dot(va, "q", "sky", a)
    nl.dot(vb, "q", "coral", b, high=close)
    if z:                                                          # 두 수가 붙어 있어 확대 — 원점은 화면 밖
        left = va < 0
        nl.note(("원점(0) →" if left else "← 원점(0)") + f" · 눈금 {form(z[2], '.')}", nl.x1 - 30 if left else nl.x0 + 30, nl.y - 70, 0,
                col="gold", a="e" if left else "s")
    else:
        nl.arc(0, va, 0, "gold", fa)
        nl.arc(0, vb, 0, "gold", fb, depth=(min(118, 46 + abs(nl.X(vb) - nl.X(0)) * 0.22) + 70) if (va > 0) == (vb > 0) else None)
    nl.ring(vw, len(lines) - 1)
    return dict(q=it["q"], lines=lines, ans=win, fig=nl.fig(), got=[vw])

# ── 2단계 ───────────────────────────────────────────────────────────────────
def two_sides(nl, a, va, at0, at1):
    nl.arc(0, -va, at0, "gold", absd(a))
    nl.arc(0, va, at1, "gold", absd(a))
    nl.dot(-va, at0, "coral", neg(a))
    nl.dot(va, at1, "coral", a)

def s2_value(it):
    q = it["q"]
    m = re.search(rf"(?:절댓값이|거리가) ({NUM})인", q)
    need(m, "절댓값")
    a = m.group(1)
    va = val(a)
    nl = NL(*span(va, sym=True))
    count = "몇 개" in q
    if va == 0:
        lines = [L("원점에서 거리가 0인 점 → 0 하나", "절댓값이 0인 수는 0뿐")]
        nl.dot(0, 0, "coral", "0")
        nl.ring(0, 0)
        got, ans = [Fr(0)], "0"
        if count:
            got, ans = 1, "1개"
            lines = [L("절댓값이 0인 수: 0 하나", "원점 그 자리 — 1개")]
    else:
        memo = "원점으로부터의 거리 = 절댓값" if "원점으로부터" in q else None
        lines = [L(f"원점에서 왼쪽으로 {a} → {neg(a)}", memo), L(f"원점에서 오른쪽으로 {a} → {a}")]
        two_sides(nl, a, va, 0, 1)
        got, ans = [-va, va], f"{neg(a)}, {a}"
        if count:
            lines = [L(f"절댓값이 {a}인 수: {neg(a)}, {a}", "원점의 왼쪽 · 오른쪽에 하나씩"), L("→ 2개")]
            nl = NL(*span(va, sym=True))
            two_sides(nl, a, va, 0, 0)
            got, ans = 2, "2개"
    return dict(q=q, lines=lines, ans=ans, fig=nl.fig(), got=got)

def half_of(d, dec):
    h = val(d) / 2
    return h, form(h, "." if dec else d)

def s2_dist(it):
    q = it["q"]
    m = re.search(rf"거리가 ({NUM})", q)
    need(m, "거리")
    d = m.group(1)
    h, hs = half_of(d, False)
    nl = NL(*span(h, sym=True))
    nl.arc(-h, h, 0, "gold", d, depth=110)
    nl.dot(-h, 1, "coral", neg(hs))
    nl.dot(h, 1, "coral", hs)
    lines = [L(f"{d} ÷ 2 = {hs}", "두 점의 한가운데가 원점"), L(f"원점에서 양쪽으로 {hs} → {neg(hs)}, {hs}")]
    return dict(q=q, lines=lines, ans=f"{neg(hs)}, {hs}", fig=nl.fig(), got=[-h, h], plan="절댓값이 같고 부호가 반대 → 두 점의 한가운데가 원점, 거리를 반으로")

# ── 3단계 ───────────────────────────────────────────────────────────────────
def cands(nl, a, va, at=0):
    nl.dot(-va, at, "sky", neg(a))
    nl.dot(va, at, "sky", a)

def pick(nl, keep, drop, at):
    for v, t in keep:
        nl.dot(v, at, "coral", t)
        nl.ring(v, at)
    for v, _ in drop:
        nl.cross(v, at)

def s3_cond(it):
    q = it["q"]
    m = re.search(rf"절댓값이 ({NUM})이면서 ({NUM})보다 (큰|작은) 수", q)
    need(m, "조건")
    a, b, w = m.groups()
    va, vb = val(a), val(b)
    big = w == "큰"
    cs = [(-va, neg(a)), (va, a)]
    keep = [(v, t) for v, t in cs if (v > vb if big else v < vb)]
    drop = [(v, t) for v, t in cs if not (v > vb if big else v < vb)]
    need(keep, "답 없음")
    nl = NL(*span(va, vb, sym=True))
    cands(nl, a, va)
    nl.band(vb, False, None, False, 1) if big else nl.band(None, False, vb, False, 1)
    pick(nl, keep, drop, 1)
    memo = "둘 다 조건에 맞아요 — 둘 다 답" if not drop else f"{drop[0][1]} ✗ — {b}보다 {'작아요' if big else '커요'}"
    lines = [L(f"절댓값이 {a}인 수: {neg(a)}, {a}", "후보 두 개"), L(f"{b}보다 {w} 수 → {', '.join(t for _, t in keep)}", memo)]
    return dict(q=q, lines=lines, ans=", ".join(t for _, t in keep), fig=nl.fig(), got=[v for v, _ in keep])

def s3_sign(it):
    q = it["q"]
    m = re.search(rf"절댓값이 ({NUM})인 (음수|양수)", q)
    need(m, "부호")
    a, w = m.groups()
    va = val(a)
    ng = w == "음수"
    nl = NL(*span(va, sym=True))
    cands(nl, a, va)
    nl.band(None, False, Fr(0), False, 1, col="lilac") if ng else nl.band(Fr(0), False, None, False, 1, col="lilac")
    keep, drop = ([(-va, neg(a))], [(va, a)]) if ng else ([(va, a)], [(-va, neg(a))])
    pick(nl, keep, drop, 1)
    lines = [L(f"절댓값이 {a}인 수: {neg(a)}, {a}", "후보 두 개"), L(f"{w} → {keep[0][1]}")]
    return dict(q=q, lines=lines, ans=keep[0][1], fig=nl.fig(), got=[keep[0][0]])

def s3_letter(it):
    q = it["q"]
    m = re.search(rf"\|a\| = ({NUM})이고 a ([<>]) 0", q)
    need(m, "|a|")
    n, s = m.groups()
    vn = val(n)
    nl = NL(*span(vn, sym=True))
    cands(nl, n, vn)
    ng = s == "<"
    nl.band(None, False, Fr(0), False, 1, col="lilac") if ng else nl.band(Fr(0), False, None, False, 1, col="lilac")
    keep, drop = ([(-vn, neg(n))], [(vn, n)]) if ng else ([(vn, n)], [(-vn, neg(n))])
    pick(nl, keep, drop, 1)
    lines = [L(f"a = {neg(n)} 또는 a = {n}", "절댓값이 같은 두 수"), L(f"a {s} 0 → a = {keep[0][1]}", "음수" if ng else "양수")]
    return dict(q=q, lines=lines, ans=keep[0][1], fig=nl.fig(), got=[keep[0][0]])

def s3_mirror(it):
    q = it["q"]
    m = re.search(rf"큰 수가 ({NUM})", q)
    need(m, "큰 수")
    a = m.group(1)
    va = val(a)
    nl = NL(*span(va, sym=True))
    nl.dot(va, "q", "sky", a)
    nl.arc(0, va, 0, "gold", a)
    nl.arc(0, -va, 1, "gold", a)
    nl.dot(-va, 1, "coral", neg(a))
    nl.ring(-va, 1)
    lines = [L(f"큰 수 {a}: 원점에서 오른쪽으로 {a}", "절댓값이 같고 부호가 반대"), L(f"반대쪽으로 {a} → {neg(a)}")]
    return dict(q=q, lines=lines, ans=neg(a), fig=nl.fig(), got=[-va], plan="절댓값이 같고 부호가 반대 → 원점에서 같은 거리, 반대쪽")

def s3_dist(it):
    q = it["q"]
    m = re.search(rf"거리가 ({NUM})일 때", q)
    need(m, "거리")
    d = m.group(1)
    h, hs = half_of(d, True)
    nl = NL(*span(h, sym=True))
    nl.arc(-h, h, 0, "gold", d, depth=110)
    nl.dot(-h, 1, "coral", neg(hs))
    nl.dot(h, 1, "sky", hs)
    nl.ring(-h, 1)
    lines = [L(f"{d} ÷ 2 = {hs}", "두 점의 한가운데가 원점"), L(f"두 수: {neg(hs)}, {hs} → 작은 수 {neg(hs)}")]
    return dict(q=q, lines=lines, ans=neg(hs), fig=nl.fig(), got=[-h], plan="절댓값이 같고 부호가 반대 → 두 점의 한가운데가 원점, 거리를 반으로")

# ── 4 · 5단계: 절댓값의 범위 ─────────────────────────────────────────────────
REL = {"이상": ("≤", True), "이하": ("≤", True), "초과": ("<", False), "미만": ("<", False)}

def abs_range(q):
    """절댓값 조건 → (말 · 식 글자, 판정, 범위 띠들)"""
    m = re.search(rf"절댓값이 ({NUM}) (이상|초과) ({NUM}) (이하|미만)인", q)
    if m:
        A, r1, B, r2 = m.groups()
        a, b = val(A), val(B)
        (s1, c1), (s2, c2) = REL[r1], REL[r2]
        ok = lambda t: (t >= a if c1 else t > a) and (t <= b if c2 else t < b)
        return dict(txt=f"{A} {s1} |x| {s2} {B}", say=f"원점에서 거리가 {A} {r1} {B} {r2}", ok=ok, two=True,
                    segs=[(-b, c2, -a, c1), (a, c1, b, c2)], hi=b)
    m = re.search(rf"절댓값이 ({NUM})(보다 작은| 이하인| 미만인)", q)
    need(m, "절댓값 조건")
    C, r = m.group(1), m.group(2).strip()
    c = val(C)
    inc = r == "이하인"
    s = "≤" if inc else "<"
    ok = (lambda t: t <= c) if inc else (lambda t: t < c)
    say = f"원점에서 거리 {C} 이내 ({C} 포함)" if inc else f"원점에서 거리 {C} 안쪽 ({eun(C)} 빠짐)"
    return dict(txt=f"|x| {s} {C}", say=say, ok=ok, two=False, segs=[(-c, inc, c, inc)], hi=c, C=C, s=s)

def ints_in(R):
    return [Fr(k) for k in range(-60, 61) if R["ok"](abs(Fr(k)))]

def s4(it):
    q = it["q"]
    R = abs_range(q)
    zs = ints_in(R)
    need(zs, "정수 없음")
    pos = [k for k in zs if k > 0]
    ngs = [k for k in zs if k < 0]
    zero = Fr(0) in zs
    nl = NL(*span(R["hi"], sym=True))
    for sg in R["segs"]:
        nl.band(*sg, 0)
    count = "몇 개" in q
    if R["two"]:
        lines = [L(R["txt"], R["say"]), L(f"양수 쪽: {lst(pos)}"), L(f"음수 쪽: {lst(ngs)}", "원점에 대해 대칭")]
        nl.ints(pos, 1)
        nl.ints(ngs, 2)
    else:
        lines = [L(f"{R['txt']} → {neg(R['C'])} {R['s']} x {R['s']} {R['C']}", R["say"]),
                 L(f"양수 쪽: {lst(pos)}"), L(f"음수 쪽: {lst(ngs)}", "원점에 대해 대칭")]
        nl.ints(pos, 1)
        nl.ints(ngs, 2)
        if zero:
            lines.append(L("0도 들어가요: |0| = 0", "원점 그 자리"))
            nl.ints([Fr(0)], 3)
    if count:
        n = len(pos)
        lines.append(L(f"{n} + {n}{' + 1' if zero else ''} = {len(zs)}", "양수 · 음수" + (" · 0" if zero else "")))
        return dict(q=q, lines=lines, ans=f"{len(zs)}개", fig=nl.fig(), got=len(zs))
    return dict(q=q, lines=lines, ans=lst(zs), fig=nl.fig(), got=zs)

def divisors(m):
    return [d for d in range(1, m + 1) if m % d == 0]

def s5(it):
    q = it["q"]
    R = abs_range(q)
    zs = ints_in(R)
    lo, hi = min(zs), max(zs)
    nats = [k for k in zs if k > 0]
    nl = NL(*span(R["hi"], sym=True))
    for sg in R["segs"]:
        nl.band(*sg, 0)
    L0 = L(f"{R['txt']} → 정수는 {I(lo)}부터 {I(hi)}까지", "절댓값 조건부터")
    cnt = None
    if m := re.search(r"(\d+)의 배수를 모두", q):
        k = int(m.group(1))
        ans = [n for n in nats if n % k == 0]
        lines = [L0, L(f"{k}의 배수는 자연수에서: {k}, {2 * k}, {3 * k}, …", "배수 · 약수 · 짝수 · 홀수는 자연수에서"), L(f"{I(hi)} 이하인 것 → {lst(ans)}")]
    elif m := re.search(r"(짝수|홀수)를 모두", q):
        w = m.group(1)
        ans = [n for n in nats if n % 2 == (0 if w == "짝수" else 1)]
        lines = [L0, L(f"{w}는 자연수에서: {'2, 4, 6' if w == '짝수' else '1, 3, 5'}, …", "음수 · 0은 세지 않아요"), L(f"{I(hi)} 이하인 것 → {lst(ans)}")]
    elif "음의 정수를 모두" in q:
        ans = [k for k in zs if k < 0]
        lines = [L0, L(f"음의 정수만 → {lst(ans)}", "0은 음수가 아니에요")]
    elif m := re.search(r"(\d+)의 약수를 모두", q):
        mm = int(m.group(1))
        dv = divisors(mm)
        ans = [Fr(d) for d in dv if Fr(d) in nats]
        lines = [L0, L(f"{mm}의 약수: {', '.join(map(str, dv))}", "약수는 자연수"), L(f"{I(hi)} 이하인 것 → {lst(ans)}")]
    elif "가장 작은 수" in q:
        ans = [lo]
        lines = [L0, L(f"가장 작은 수 → {I(lo)}", "수직선에서 가장 왼쪽")]
    elif "음수는 모두 몇 개" in q:
        ans = [k for k in zs if k < 0]
        cnt = len(ans)
        lines = [L0, L(f"음수: {lst(ans)} → {cnt}개", "0은 빼요")]
    elif "자연수는 모두 몇 개" in q:
        ans = list(nats)
        cnt = len(ans)
        lines = [L0, L(f"자연수: {lst(ans)} → {cnt}개", "0 · 음수는 빼요")]
    else:
        raise Fail("5단계 꼴")
    need(ans, "답 없음")
    nl.ints(ans, len(lines) - 1)
    if len(ans) == 1:
        nl.ring(ans[0], len(lines) - 1)
    if cnt is not None:
        return dict(q=q, lines=lines, ans=f"{cnt}개", fig=nl.fig(), got=cnt)
    return dict(q=q, lines=lines, ans=lst(ans), fig=nl.fig(), got=ans)

# ── 문항 하나 ────────────────────────────────────────────────────────────────
def route(it):
    q, st = it["q"], it["st"]
    if st == 1:
        if q.startswith("다음 수의 절댓값"):
            return s1_abs(it)
        if q.startswith("다음을 계산"):
            return s1_calc(it)
        return s1_bigger(it)
    if st == 2:
        if "두 점 사이의 거리가" in q and "두 수를" in q:
            return s2_dist(it)
        return s2_value(it)
    if st == 3:
        if "이면서" in q:
            return s3_cond(it)
        if "|a|" in q:
            return s3_letter(it)
        if "큰 수가" in q:
            return s3_mirror(it)
        if "두 점 사이의 거리가" in q:
            return s3_dist(it)
        return s3_sign(it)
    return s4(it) if st == 4 else s5(it)

def reg_vals(s):
    """등록 정보의 답(ASCII) → 값 목록 · 「n개」 → n"""
    s = str(s).strip()
    if s.endswith("개"):
        return int(s[:-1])
    out = []
    for t in s.split(","):
        t = t.strip()
        m = re.fullmatch(r"([+-]?)(\d+) (\d+)/(\d+)", t)
        v = (int(m.group(2)) + Fr(int(m.group(3)), int(m.group(4)))) * (-1 if m.group(1) == "-" else 1) if m else Fr(t)
        out.append(v)
    return sorted(out)

def solve(c, it):
    need(str(it["no"]) == c.no, "번호")
    check_pdf(c, it["q"], it["big"])
    r = route(it)
    got = r.pop("got")
    want = reg_vals(c.ans0)
    need((sorted(got) if isinstance(got, list) else got) == want, f"답 값 다름 — 셈 {got} · 등록 {c.ans0}")
    need(plain_ans(r["ans"]) == c.ans0, f"답 꼴 다름 — {plain_ans(r['ans'])!r} · 등록 {c.ans0!r}")
    r.setdefault("plan", PLAN[it["st"]])
    r.update(st=it["st"], chk=r["ans"])
    return r

def items(P):
    D = data(CODE)
    man = {str(m["no"]): m for m in P.items}
    need(len(man) == len(D["items"]) == 100, "문항 수")
    out = []
    for g in D["groups"]:
        for cs in g["cases"]:
            out.append(fin(P, case_item(g, cs)))
        for it in [x for x in D["items"] if x["st"] == g["g"]]:
            c = P.ctx(man[str(it["no"])])
            try:
                out.append(c.finish(solve(c, it)))
            except Fail as e:
                P.errors.append(f"{it['no']}: {e}")
    return out
