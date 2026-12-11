# 수의 대소관계 5단계 100 — 예시 60세트 (FUR-XDS · 중1 · 중1-1 정수와 유리수 · 2026-12-11)
#   프린트: 뜻 1쪽 + 예시 60세트(문장 1 · 수직선 1 · 부등호 1 — 「또는」 포함) + 단계마다 20문제. 자료 p/data/FURXDS.json(이름 없음).
#   해설 차례: 1단계 20문제 → 예시 60세트(2단계 「말을 부등호로」 앞, 번호 「예시 n」) → 2 ~ 5단계. 그림은 컬러 수직선(p/_numline.py).
#   검산: 문장 · 부등호를 다시 읽어 범위 띠를 만들고 → 부등호 글자 · 정수 답을 새로 셈 → 등록 정보의 답과 글자까지 같아야 한다.
#   예시 60세트도 문장을 다시 읽은 범위가 프린트의 수직선 · 부등호와 같아야 한다.
import re
from fractions import Fraction as Fr
from math import floor
from lib.kit import L, need
from lib.core import Fail
from p._numline import (NUM, MI, data, val, neg, form, lst, I, NL, span, zoom, fin, plain_ans, common_line, check_pdf, cmp_line, eun, eul, phrase,
                        ineq_text, ends_text, disp_of, in_seg)

FRAME = "mprint"
TITLE = "수의 대소관계 5단계 100 — 예시 60세트"
SHORT = "대소관계 100"
ICON = "🎚️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:정수와 유리수", "m-int"
DESC = ("수직선에서 오른쪽에 있을수록 큰 수 — 문장 하나 · 컬러 수직선 하나 · 부등호 하나로 읽는 예시 60세트(「또는」 포함)와 "
        "두 수의 대소 → 말을 부등호로 → 부등호를 보고 정수 찾기 → 말을 읽고 정수 찾기 → 대소 종합 100문항.")
STAGES = {1: "두 수의 대소 비교", 2: "말을 부등호로", 3: "부등호를 보고 정수 찾기", 4: "말을 읽고 정수 찾기", 5: "대소 종합"}
CODE = "FURXDS"

PLAN = {1: "수직선에서 오른쪽에 있을수록 큰 수 — 음수끼리는 절댓값이 큰 쪽이 작다",
        2: "경계마다 포함(이상 · 이하 · 크지/작지 않다 → ≤ ≥ ●)인지 빠짐(초과 · 미만 · 크다 · 작다 → < > ○)인지",
        3: "수직선에 범위를 그리고 그 안의 정수를 왼쪽부터 — 경계가 정수면 포함인지 꼭 확인",
        4: "말 → 부등호 → 수직선 → 정수, 차례대로",
        5: "수직선 위의 차례로 — 왼쪽일수록 작고 오른쪽일수록 크다"}
SET_PLAN = {"한쪽 범위": "경계 하나 — 크다 · 초과는 >, 작다 · 미만은 < (그 수는 빠져요 ○)",
            "같음 포함": "이상 · 이하 · 크지 않다 · 작지 않다는 같음 포함 ≥ ≤ (그 수도 들어가요 ●)",
            "두 조건": "작은 수를 왼쪽, 큰 수를 오른쪽에 — 경계마다 포함 ● · 빠짐 ○",
            "또는": "두 범위 중 어느 한쪽이면 돼요 — 「또는」으로 이어 써요",
            "절댓값": "절댓값 = 원점에서의 거리 — 원점 둘레에 범위가 생겨요"}
SYM_KW = {">": "크다", "<": "작다", "≥": "같거나 크다", "≤": "같거나 작다"}

def seg_lines(segs, disp):
    """범위 띠마다 끝 말(포함 ● · 빠짐 ○) 한 줄씩"""
    return [L(ends_text(sg, disp)) for sg in segs]

def draw_segs(nl, segs, at):
    for i, sg in enumerate(segs):
        nl.band(*sg, at if isinstance(at, int) else at[i])

def view(segs, *more, pad=1):
    vs = [v for sg in segs for v in (sg[0], sg[2]) if v is not None] + [v for v in more if v is not None]
    lo, hi = span(*vs, pad=pad)
    return NL(lo, hi)

# ── 예시 60세트 ─────────────────────────────────────────────────────────────
def set_item(s):
    sent, ineq = s["sent"], s["ineq"]
    m = re.fullmatch(r"x(는|의) (.+)", sent)
    need(m, f"예시 {s['no']} 문장")
    body = ("절댓값이 " + m.group(2).split("절댓값이 ", 1)[1]) if m.group(1) == "의" else m.group(2)
    P_ = phrase(body)
    need(P_, f"예시 {s['no']} 문장 읽기 — {sent}")
    segs = [tuple(None if v is None else Fr(v) if i in (0, 2) else v for i, v in enumerate(sg)) for sg in s["segs"]]
    need([tuple(x) for x in P_["segs"]] == segs, f"예시 {s['no']}: 문장의 범위 ≠ 프린트 수직선")
    disp = disp_of(sent, ineq)
    need(ineq_text(segs, disp) == ineq, f"예시 {s['no']}: 부등호 {ineq_text(segs, disp)!r} ≠ {ineq!r}")
    nl = NL(s["lo"], s["hi"])
    lines = seg_lines(segs, disp)
    draw_segs(nl, segs, list(range(len(segs))))
    lines.append(L(ineq, s["tip"] or None))
    return dict(lab=f"예시 {s['no']}", st=2, q=f"「{sent}」를 수직선과 부등호로 나타내시오.", plan=SET_PLAN[s["tag"]], lines=lines, ans=ineq,
                fig=nl.fig(must=True))

# ── 1단계: 두 수 비교 ────────────────────────────────────────────────────────
def s1(it):
    m = re.fullmatch(rf"({NUM}) □ ({NUM})", it["big"])
    need(m, "두 수")
    a, b = m.groups()
    va, vb = val(a), val(b)
    need(va != vb, "같은 수")
    sym = ">" if va > vb else "<"
    lines = []
    if va < 0 and vb < 0:
        fa, fb = form(-va, a), form(-vb, b)
        lines.append(L(f"|{a}| = {fa}, |{b}| = {fb}", "음수끼리는 절댓값부터"))
        ma, mb = MIXED.fullmatch(fa), MIXED.fullmatch(fb)
        if ma and mb and ma.group(1) == mb.group(1):                  # 자연수 부분이 같은 대분수 — 분수 부분만 통분
            pa, pb = Fr(int(ma.group(2)), int(ma.group(3))), Fr(int(mb.group(2)), int(mb.group(3)))
            cl = common_line([("{%s/%s}" % ma.group(2, 3), pa), ("{%s/%s}" % mb.group(2, 3), pb)])
            lines.append(L(cl, f"자연수 부분이 {ma.group(1)}로 같아요 — 분수 부분만 통분"))
        else:
            cl = cmp_line([(fa, -va), (fb, -vb)])
            if cl:
                lines.append(L(cl, "같은 모양으로 바꿔 견주기"))
        lines.append(L(f"{a} {sym} {b}", "음수끼리는 절댓값이 큰 쪽이 작아요"))
    elif va > 0 and vb > 0:
        cl = cmp_line([(a, va), (b, vb)])
        if cl:
            lines.append(L(cl, "같은 모양으로 바꿔 견주기"))
        lines.append(L(f"{a} {sym} {b}", "양수끼리는 큰 쪽이 커요"))
    else:
        lines.append(L(f"{a} {sym} {b}", "음수 < 0 < 양수"))
    z = zoom(va, vb)
    nl = NL(z[0], z[1], step=z[2]) if z else NL(*span(va, vb))
    close = abs(nl.X(va) - nl.X(vb)) < 90
    nl.dot(va, "q", "sky", a)
    nl.dot(vb, "q", "coral", b, high=close)
    nl.right_arrow(len(lines) - 1, "오른쪽으로 갈수록 큰 수" + (" · 눈금 " + form(z[2], ".") if z else ""))
    nl.ring(max(va, vb), len(lines) - 1, "gold")
    return dict(q=f"{a} □ {b} — □ 안에 >, < 중 알맞은 것을 써넣으시오.", lines=lines, ans=sym, fig=nl.fig(), got=sym)

# ── 2단계: 말 → 부등호 ────────────────────────────────────────────────────────
def s2(it):
    m = re.fullmatch(r"x는 (.+)", it["big"])
    need(m, "문장")
    P_ = phrase(m.group(1))
    need(P_, "문장 읽기")
    segs = P_["segs"]
    disp = disp_of(it["big"])
    ans = ineq_text(segs, disp)
    nl = view(segs)
    k = P_["kind"]
    if k == "one":
        s1_ = P_["s1"]
        lines = [L(f"「{P_['kw1']}」 → {s1_}", "그 수도 들어가요 ●" if s1_ in "≥≤" else "그 수는 빠져요 ○"), L(ans)]
        draw_segs(nl, segs, 1)
    elif k == "two":
        a, b = P_["a"], P_["b"]
        lines = [L(f"{a} 쪽: 「{P_['kw1']}」 → {a} {P_['s1']} x", "포함 ●" if P_["s1"] == "≤" else "빠짐 ○"),
                 L(f"{b} 쪽: 「{P_['kw2']}」 → x {P_['s2']} {b}", "포함 ●" if P_["s2"] == "≤" else "빠짐 ○"),
                 L(ans, "작은 수를 왼쪽, 큰 수를 오른쪽에 — 한 줄로")]
        draw_segs(nl, segs, 2)
    elif k == "or":
        a, b = P_["a"], P_["b"]
        lines = [L(f"「{a}{P_['kw1']}」 → x {P_['s1']} {a}"), L(f"「{b}{P_['kw2']}」 → x {P_['s2']} {b}"),
                 L(ans, "어느 한쪽이면 되니까 「또는」")]
        draw_segs(nl, segs, [0, 1])
    else:                                               # a 이상 b 미만이 아니다
        a, b = P_["a"], P_["b"]
        lines = [L(f"{a} ≤ x < {b}의 바깥", "범위가 아닌 쪽 — 두 갈래"),
                 L(f"{a}보다 작은 쪽: x < {a}", f"{eun(a)} 범위 안이라 빠져요 ○"),
                 L(f"{b}보다 크거나 같은 쪽: x ≥ {b}", f"{eun(b)} 범위 밖이라 들어가요 ●"), L(ans)]
        nl.band(Fr(val(a)), True, Fr(val(b)), False, 0, col="lilac", hl=0)
        draw_segs(nl, segs, [1, 2])
    return dict(q=f"「{it['big']}」를 부등호를 사용하여 나타내시오.", lines=lines, ans=ans, fig=nl.fig(), got=ans)

# ── 3단계: 부등호 → 정수 ──────────────────────────────────────────────────────
def ints_of(segs, lo=-60, hi=60):
    return [Fr(k) for k in range(lo, hi + 1) if any(in_seg(Fr(k), sg) for sg in segs)]

def int_lines(zs, count, start_at):
    """정수 목록 → 판서 줄(개수면 끝 − 처음 + 1)"""
    if not count:
        return [L(f"정수: {lst(zs)}")]
    if len(zs) == 1:
        return [L(f"정수: {I(zs[0])} 하나 → 1개")]
    a, b = int(zs[0]), int(zs[-1])
    return [L(f"정수: {I(a)}부터 {I(b)}까지"), L(f"{I(b)} − {'(' + I(a) + ')' if a < 0 else I(a)} + 1 = {len(zs)}", "끝 − 처음 + 1")]

def s3(it):
    q, big = it["q"], it["big"]
    if m := re.fullmatch(rf"({NUM}) ([<≤]) x ([<≤]) ({NUM})", big):
        a, s1_, s2_, b = m.groups()
        segs = [(val(a), s1_ == "≤", val(b), s2_ == "≤")]
    elif m := re.fullmatch(rf"x ([<≤]) ({NUM})", big):
        s_, b = m.groups()
        segs = [(None, False, val(b), s_ == "≤")]
    elif m := re.fullmatch(rf"({NUM}) ([<≤]) x", big):
        a, s_ = m.groups()
        segs = [(val(a), s_ == "≤", None, False)]
    else:
        raise Fail("부등식")
    zs = ints_of(segs)
    disp = disp_of(big)
    head = L(big, ends_text(segs[0], disp))
    count = "몇 개" in q
    if "자연수" in q:
        zs = [k for k in zs if k > 0]
        lines = [head, L(f"자연수 1, 2, 3, … 중에서 → {lst(zs)}", "0 · 음수는 자연수가 아니에요")]
        what = "자연수 x를 모두 구하시오."
    elif "음의 정수" in q:
        zs = [k for k in zs if k < 0]
        lines = [head, L(f"음의 정수 −1, −2, … 중에서 → {lst(zs)}", "0은 빼요")]
        what = "음의 정수 x를 모두 구하시오."
    else:
        lines = [head] + int_lines(zs, count, 1)
        what = "정수 x는 모두 몇 개입니까?" if count else "정수 x를 모두 구하시오."
    need(zs, "답 없음")
    nl = view(segs, *zs)
    draw_segs(nl, segs, 0)
    nl.ints(zs, 1)
    qq = f"{eul(big)} 만족하는 {what}"
    return dict(q=qq, lines=lines, ans=f"{len(zs)}개" if count else lst(zs), fig=nl.fig(), got=len(zs) if count else zs)

# ── 4단계: 말 → 정수 ──────────────────────────────────────────────────────────
def s4(it):
    q = it["q"]
    m = re.match(r"x는 (.+?)\. 이를 만족하는", q)
    need(m, "문장")
    P_ = phrase(m.group(1))
    need(P_, "문장 읽기")
    segs = P_["segs"]
    disp = disp_of(m.group(1))
    ineq = ineq_text(segs, disp)
    count = "몇 개" in q
    if mc := re.search(r"절댓값이 (\d+) 이하인 것", q):        # 「또는」 + 절댓값 조건
        c = int(mc.group(1))
        zs = [k for k in ints_of(segs, -c, c)]
        lines = [L(ineq, "말을 부등호로 — 어느 한쪽이면 돼요"), L(f"|x| ≤ {c} → {MI}{c} ≤ x ≤ {c}", "절댓값 조건"),
                 L(f"둘 다 맞는 정수: {lst(zs)}")]
        if count:
            lines.append(L(f"→ {len(zs)}개"))
        nl = NL(-c - 2, c + 2)
        draw_segs(nl, segs, 0)
        nl.bracket(Fr(-c), Fr(c), 1, lab=f"|x| ≤ {c}")
        nl.ints(zs, 2)
        need(zs, "답 없음")
        return dict(q=q, lines=lines, ans=f"{len(zs)}개" if count else lst(zs), fig=nl.fig(), got=len(zs) if count else zs)
    zs = ints_of(segs)
    need(zs, "답 없음")
    nl = view(segs, *zs)
    draw_segs(nl, segs, 0)
    head = L(ineq, "말을 부등호로 — " + ends_text(segs[0], disp))
    if "가장 큰" in q or "가장 작은" in q:
        big = "가장 큰" in q
        v = zs[-1] if big else zs[0]
        lines = [head, L(f"정수: {I(zs[0])}부터 {I(zs[-1])}까지" if len(zs) > 1 else f"정수: {I(zs[0])} 하나"),
                 L(f"{'가장 큰' if big else '가장 작은'} 수 → {I(v)}", "오른쪽 끝" if big else "왼쪽 끝")]
        nl.ints(zs, 1, col="sky")
        nl.ints([v], 2)
        nl.ring(v, 2)
        return dict(q=q, lines=lines, ans=I(v), fig=nl.fig(), got=[v])
    lines = [head] + int_lines(zs, count, 1)
    nl.ints(zs, 1)
    return dict(q=q, lines=lines, ans=f"{len(zs)}개" if count else lst(zs), fig=nl.fig(), got=len(zs) if count else zs)

# ── 5단계 ────────────────────────────────────────────────────────────────────
def mixed_of(t, v):
    """가분수 → 대분수 줄(1보다 큰 분수일 때만)"""
    if re.fullmatch(r"[−+]?\{\d+/\d+\}", t) and abs(v) > 1:
        return f"{t} = {form(v, '1{')}"
    return None

def s5(it):
    q, big = it["q"], it["big"]
    if big:
        toks = [t.strip() for t in big.split(",")]
        vs = [val(t) for t in toks]
        need(len(vs) == 5 and len(set(vs)) == 5, "다섯 수")
        order = sorted(zip(vs, toks))
        if "가장 큰" in q:
            v, t = order[-1]
            ask = "가장 큰 수"
        elif "가장 작은" in q:
            v, t = order[0]
            ask = "가장 작은 수"
        else:
            m = re.search(r"(작은|큰) 것부터 차례로 나열할 때, (두|세|네) 번째", q)
            need(m, "몇 번째")
            k = {"두": 2, "세": 3, "네": 4}[m.group(2)]
            v, t = order[k - 1] if m.group(1) == "작은" else order[-k]
            ask = f"{m.group(1)} 것부터 {m.group(2)} 번째"
        conv = [x for x in (mixed_of(tt, vv) for vv, tt in zip(vs, toks)) if x]
        lines = ([L(", ".join(conv), "가분수는 대분수로 — 어느 정수 사이인지")] if conv else [])
        for (v1, t1), (v2, t2) in zip(order, order[1:]):            # 같은 정수 사이의 두 수(정수 빼고)는 같은 모양으로 바꿔서
            if len(lines) < 3 and floor(v1) == floor(v2) and v1.denominator != 1 and v2.denominator != 1:
                cl = cmp_line([(t1, v1), (t2, v2)])
                if cl:
                    lines.append(L(cl, "같은 정수 사이 — 같은 모양으로 바꿔 견주기"))
        lines += [L("작은 것부터: " + " < ".join(tt for _, tt in order), "수직선의 왼쪽부터"), L(f"{ask} → {t}")]
        nl = NL(*span(*vs))
        xs = sorted(vs)
        for i, vv in enumerate(xs):
            tt = dict(zip(vs, toks))[vv]
            nl.dot(vv, "q", "sky", tt, high=(i % 2 == 1))
        nl.ring(v, len(lines) - 1)
        nl.right_arrow(len(lines) - 2)
        qq = q.replace("다음 수 중에서", f"{big} 중에서") if q.startswith("다음 수 중에서") else q.replace("다음 수를", eul(big))
        return dict(q=qq, lines=lines, ans=t, fig=nl.fig(), got=[v])
    if m := re.search(rf"수직선에서 ({NUM})[과와] ({NUM}) 사이에 있는 정수", q):
        a, b = m.groups()
        va, vb = val(a), val(b)
        segs = [(va, False, vb, False)]
        zs = ints_of(segs)
        lines = [L(f"{a} < x < {b}", "양 끝은 빠져요 ○")] + int_lines(zs, True, 1)
        nl = view(segs)
        nl.dot(va, "q", "sky", a)
        nl.dot(vb, "q", "sky", b)
        draw_segs(nl, segs, 0)
        nl.ints(zs, 1)
        return dict(q=q, lines=lines, ans=f"{len(zs)}개", fig=nl.fig(), got=len(zs))
    m = re.search(rf"절댓값이 (\d+)(?: 이하이고|보다 작고) ({NUM})(보다 크거나 같은|보다 큰) 정수", q)
    need(m, "5단계 꼴")
    c, lo_t, rel = int(m.group(1)), m.group(2), m.group(3)
    inc_abs = "이하이고" in q
    vlo = val(lo_t)
    A = (Fr(-c), inc_abs, Fr(c), inc_abs)
    B = (vlo, rel == "보다 크거나 같은", None, False)
    zs = [k for k in ints_of([A]) if in_seg(k, B)]
    need(zs, "답 없음")
    s_ = "≤" if inc_abs else "<"
    lines = [L(f"|x| {s_} {c} → {MI}{c} {s_} x {s_} {c}", "절댓값 조건"), L(f"x {'≥' if B[1] else '>'} {lo_t}", ends_text(B, disp_of(lo_t))),
             L(f"둘 다 맞는 정수: {lst(zs)}")]
    nl = NL(min(-c, int(vlo)) - 2, c + 2)
    nl.bracket(Fr(-c), Fr(c), 0, lab=f"|x| {s_} {c}")
    nl.band(*B, 1)
    nl.ints(zs, 2)
    return dict(q=q, lines=lines, ans=lst(zs), fig=nl.fig(), got=zs)

# ── 문항 하나 ────────────────────────────────────────────────────────────────
ROUTE = {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}
MIXED = re.compile(r"(\d+)\{(\d+)/(\d+)\}")

def reg_vals(s):
    s = str(s).strip()
    if s.endswith("개"):
        return int(s[:-1])
    if s in (">", "<") or "x" in s:
        return s
    out = []
    for t in s.split(","):
        t = t.strip()
        m = re.fullmatch(r"([+-]?)(\d+) (\d+)/(\d+)", t)
        out.append((int(m.group(2)) + Fr(int(m.group(3)), int(m.group(4)))) * (-1 if m.group(1) == "-" else 1) if m else Fr(t))
    return sorted(out)

def solve(c, it):
    need(str(it["no"]) == c.no, "번호")
    check_pdf(c, it["q"], it["big"])
    r = ROUTE[it["st"]](it)
    got = r.pop("got")
    want = reg_vals(c.ans0)
    g = sorted(got) if isinstance(got, list) else plain_ans(got) if isinstance(got, str) else got
    need(g == want, f"답 다름 — 셈 {got} · 등록 {c.ans0}")
    need(plain_ans(r["ans"]) == c.ans0, f"답 꼴 다름 — {plain_ans(r['ans'])!r} · 등록 {c.ans0!r}")
    r.setdefault("plan", PLAN[it["st"]])
    r.update(st=it["st"], chk=r["ans"])
    return r

def items(P):
    D = data(CODE)
    man = {str(m["no"]): m for m in P.items}
    need(len(man) == len(D["items"]) == 100, "문항 수")
    out = []
    for st in range(1, 6):
        if st == 2:
            for s in D["sets"]:
                try:
                    out.append(fin(P, set_item(s)))
                except Fail as e:
                    P.errors.append(str(e))
        for it in [x for x in D["items"] if x["st"] == st]:
            c = P.ctx(man[str(it["no"])])
            try:
                out.append(c.finish(solve(c, it)))
            except Fail as e:
                P.errors.append(f"{it['no']}: {e}")
    return out
