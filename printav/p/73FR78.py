# 거리 · 속력 · 시간 공식 익히기 99 (73F-R78) — 수직선 그림: 위 = 거리, 아래 = 속력, 오른쪽 = 시간 · 거리 = 속력 × 시간
#   □ 자리(모르는 값)는 흰 칸의 위치로 읽는다. 함정 문제(단위가 다른 것)는 속력의 단위(시속 · 분속 · 초속, km · m)에 먼저 맞춘다.
#   답은 sympy 로 계산해 등록 정보의 답(문자가 섞인 것 포함)과 맞춰 본다.
import re
import sympy as sp
from lib.kit import *
from lib.core import AV, unit_fix

FRAME = "mprint"
TITLE = "거리 · 속력 · 시간 공식 익히기 99"
SHORT = "거리 · 속력 · 시간 99"
ICON = "🏃"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = "거리 = 속력 × 시간 — 수직선 그림으로 거리 · 속력 · 시간을 구하고, 문자로 나타내고, 단위가 다른 함정 문제는 단위부터 맞추기(99문항)."
STAGES = {1: "거리 구하기", 2: "속력 구하기", 3: "시간 구하기"}
LEN = {"km": 1000, "m": 1}
SEC = {"시간": 3600, "분": 60, "초": 1}
PRE = {"시속": "시간", "분속": "분", "초속": "초"}

def V(s):
    e = AV.val(s.strip())
    need(e is not None, f"수 읽기 {s!r}")
    return sp.nsimplify(e)

def F(e, dec=False):
    """sympy 값 → 판서 글(분수는 {a/b} · 문자는 3x, ax)"""
    e = sp.nsimplify(sp.simplify(e))
    num, den = sp.fraction(sp.together(e))
    def mono(t):
        if t.is_Number:
            return str(t)
        c, rest = t.as_coeff_Mul()
        body = str(rest).replace("*", "")
        return body if c == 1 else f"{c}{body}"
    if den == 1:
        return mono(num)
    if dec and den.is_Number and num.as_coeff_Mul()[0].is_Number:
        c, rest = (num / den).as_coeff_Mul()
        d = f"{float(c):.4f}".rstrip("0").rstrip(".")
        if len(d) <= 5 and sp.nsimplify(d) == c:
            return d if rest == 1 else f"{d}{str(rest).replace('*', '')}"
    return f"{{{mono(num)}/{mono(den)}}}"

def solve(c):
    n = int(c.no)
    st = 1 if n <= 33 else 2 if n <= 66 else 3
    R, bb, X_ = c.x.R, c.it["bbox"], c.x
    ar = [p for p in R.paths if p.tag == "bar" and p.rect[2] - p.rect[0] > 60]
    need(ar, "수직선")
    ay = ar[0].rect[1]
    sp_ = [s for s in R.spans if not (s.x0 - bb[0] < 14)]
    zone = lambda f: " ".join(l.s for l in R.text_lines(spans=[s for s in sp_ if f(s)], bars=X_.bars)).strip()
    top, bot = zone(lambda s: s.cy < ay - 6), zone(lambda s: s.cy > ay + 6)
    rt = zone(lambda s: abs(s.cy - ay) <= 12 and s.t.strip() != "=")
    md = re.fullmatch(r"(.*?)\s*(km|m)", top)
    mt = re.fullmatch(r"(.*?)\s*(시간|분|초)", rt)
    mv = re.search(r"(시속|분속|초속)\s*(\S*?)\s*(km|m)\b", bot)
    need(md and mt and mv, f"읽기 {top!r} {rt!r} {bot!r}")
    d_s, du = md.group(1).strip(), md.group(2)
    t_s, tu = mt.group(1).strip(), mt.group(2)
    pre, v_s, vu = mv.group(1), mv.group(2).strip(), mv.group(3)
    vt = PRE[pre]
    dec = "." in d_s + t_s + v_s
    unk = "d" if not d_s else "v" if not v_s else "t"
    need(sum(1 for z in (d_s, t_s, v_s) if not z) == 1, "모르는 값이 하나")
    lines, at_conv = [], {}
    show_t = lambda s, u: f"{s}{u}" if not s.startswith("{") else f"{s}{u}"
    if unk == "d":
        v, t = V(v_s), V(t_s)
        if tu != vt:
            t2 = t * SEC[tu] / SEC[vt]
            lines.append(L(f"{t_s}{tu} = {F(t2, dec)}{vt}", f"{pre}이니까 시간을 「{vt}」 단위로", nc=True)); at_conv["t"] = len(lines) - 1
            t_use = F(t2, dec)
        else:
            t2, t_use = t, t_s
        dist = v * t2                                   # vu 단위
        lines.append(L(f"거리 = {v_s} × {t_use} = {F(dist, dec)}", "거리 = 속력 × 시간"))
        res = dist
        if vu != du:
            res = dist * LEN[vu] / LEN[du]
            lines.append(L(f"{F(dist, dec)} {vu} = {F(res, dec)} {du}", "1 km = 1000 m", nc=True))
        ans_v, ans = res, f"{F(res, dec)} {du}"
    elif unk == "v":
        d, t = V(d_s), V(t_s)
        d2, t2 = d, t
        if du != vu:
            d2 = d * LEN[du] / LEN[vu]
            lines.append(L(f"{d_s} {du} = {F(d2, dec)} {vu}", f"{pre} □ {vu}이니까 거리를 {vu}로", nc=True)); at_conv["d"] = len(lines) - 1
        if tu != vt:
            t2 = t * SEC[tu] / SEC[vt]
            lines.append(L(f"{t_s}{tu} = {F(t2, dec)}{vt}", f"{pre}이니까 시간을 「{vt}」 단위로", nc=True)); at_conv["t"] = len(lines) - 1
        vel = d2 / t2
        lines.append(L(f"속력 = {F(d2, dec)} ÷ {F(t2, dec)} = {F(vel, dec)}", "속력 = 거리 ÷ 시간"))
        ans_v, ans = vel, f"{pre} {F(vel, dec)} {vu}"
    else:
        d, v = V(d_s), V(v_s)
        d2 = d
        if du != vu:
            d2 = d * LEN[du] / LEN[vu]
            lines.append(L(f"{d_s} {du} = {F(d2, dec)} {vu}", f"속력이 {vu} 단위라 거리도 {vu}로", nc=True)); at_conv["d"] = len(lines) - 1
        tt = d2 / v                                     # vt 단위
        lines.append(L(f"시간 = {F(d2, dec)} ÷ {v_s} = {F(tt, dec)}", f"시간 = 거리 ÷ 속력 ({pre} → 「{vt}」)"))
        res = tt
        if vt != tu:
            res = tt * SEC[vt] / SEC[tu]
            lines.append(L(f"{F(tt, dec)}{vt} = {F(res, dec)}{tu}", "1시간 = 60분 · 1분 = 60초", nc=True))
        ans_v, ans = res, f"{F(res, dec)}{tu}"
    # 등록 정보의 답과 맞춰 보기(문자 포함)
    m0 = re.fullmatch(r"(?:(시속|분속|초속)\s*)?(.*?)\s*(km|m|시간|분|초)", c.ans0.strip())
    need(m0, f"등록 답 {c.ans0!r}")
    need(sp.simplify(V(m0.group(2)) - ans_v) == 0, f"답 다름 {ans} vs {c.ans0}")
    c.P.checks += 1
    trap = bool(at_conv) or (unk == "d" and vu != du) or (unk == "t" and vt != tu)
    # 그림 — 위 거리 · 아래 속력 · 오른쪽 시간
    els = []
    E = lambda **k: els.append(k)
    y0, xa, xb = 320, 130, 450
    cx = (xa + xb) / 2
    E(k="L", x=xa, y=y0, x2=xb, y2=y0, sw=5, ar=1)
    E(k="D", x=xa, y=y0, r=8)
    E(k="L", x=xa, y=y0 - 46, x2=xb, y2=y0 - 46, sw=2.5, c="soft")
    E(k="L", x=xa, y=y0 - 56, x2=xa, y2=y0 - 36, sw=2.5, c="soft")
    E(k="L", x=xb, y=y0 - 56, x2=xb, y2=y0 - 36, sw=2.5, c="soft")
    pos = {"d": (cx, y0 - 78), "v": (cx, y0 + 84), "t": (xb + 95, y0 + 12)}
    E(k="T", x=xa - 18, y=pos["d"][1], s="거리", z=26, c="soft", a="e")
    E(k="T", x=xa - 18, y=pos["v"][1], s="속력", z=26, c="soft", a="e")
    E(k="T", x=pos["t"][0], y=y0 - 44, s="시간", z=26, c="soft")
    txt = {"d": f"{d_s} {du}", "v": f"{pre} {v_s} {vu}", "t": f"{t_s}{tu}"}
    for k, (px, py) in pos.items():
        if k == unk:
            E(k="R", x=px - 64, y=py - 42, w=128, h=60, rx=10, c="gold", sw=4)
            E(k="T", x=px, y=py, s="?", z=40, c="gold")
            E(k="T", x=px, y=py - 66 if k == "d" else py + 70, s=ans, z=34, c="gold", at="a")
        else:
            E(k="T", x=px, y=py, s=txt[k], z=38)
    if "t" in at_conv:
        E(k="T", x=pos["t"][0], y=pos["t"][1] + 62, s=f"= {lines[at_conv['t']]['s'].split(' = ')[-1]}", z=28, c="blue", at=at_conv["t"])
    if "d" in at_conv:
        E(k="T", x=pos["d"][0], y=pos["d"][1] - 62, s=f"= {lines[at_conv['d']]['s'].split(' = ')[-1]}", z=28, c="blue", at=at_conv["d"])
    E(k="T", x=330, y=560, s={"d": "거리 = 속력 × 시간", "v": "속력 = 거리 ÷ 시간", "t": "시간 = 거리 ÷ 속력"}[unk], z=32, c="green", at="p")
    for el in els:
        if el["k"] == "T":
            el["s"] = unit_fix(el["s"])
    dd = jo(f"{d_s} {du}", "을를")
    q = {"d": f"{pre} {v_s} {vu}로 {t_s}{tu} 동안 간 거리는 몇 {du}인지 구하시오.",
         "v": f"{dd} {t_s}{tu} 동안 갈 때의 속력을 구하시오. ({pre} □ {vu})",
         "t": f"{dd} {pre} {v_s} {vu}로 갈 때 걸리는 시간은 몇 {tu}인지 구하시오."}[unk]
    plan = {"d": "거리 = 속력 × 시간", "v": "속력 = 거리 ÷ 시간", "t": "시간 = 거리 ÷ 속력"}[unk] + (" · 단위부터 맞추기(1시간 = 60분 · 1분 = 60초 · 1 km = 1000 m)" if trap else "")
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, chk=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
