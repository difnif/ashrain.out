# 일차식 계산 — 「괄호 앞의 수를 두 번 곱해 (x의 계수)x + (상수항)으로」 해설 그림 공용 (중1 · 문자와 식, 2026-12-14)
#   학생 맞춤 프린트: 일차식의 덧셈과 뺄셈 200(WMS-SH4) · 식 A, B, C를 넣어 계산하기 100(HBK-HXX) · 두 식 A, B와 계수 비교 40(4GC-X7J, 앞 안내 예 10)
#   Park 2026-12-14: 화살표 · 밑줄 · 형광펜으로 — 프린트 앞 안내(식 위 화살표 「4 × 2 = 8」, 식 아래 화살표 「4 × (−3) = −12」, 한 줄 (…)x + (…))를 그대로 움직이게.
#   문항 자료는 프린트를 만든 생성기에서 옮긴 p/data/<코드>.json(문항 글 · 판서 · 답 · 덩어리 parts) — 그림은 여기서 parts 로 그린다.
#   parts: [kind, k, a, b, d] — 값 k · (a x + b) / d. kind mono(항 하나: a 나 b 하나만) · paren(k(…)) · div((…) ÷ d).
#          k · a · b 는 수(정수 · "p/q") 또는 미지수 글자("p" · "a" · "b" — 계수 비교 문제).
#   그림(660 × 680): 식 한 줄(가운데 · 글자 크기는 폭에 맞춰) → 위 화살표(x의 계수에 곱하기) · 아래 화살표(상수항에 곱하기) →
#   x 항 노란 형광펜 + 밑줄 · 상수항 하늘색 형광펜 + 점선 밑줄 → 아래 줄 「(…)x + (…)」 → 답.
import json, os, re
from fractions import Fraction as Fr
from lib.kit import L, need
from lib.core import AV, Fail

MI = "−"
_D = {}
def data(code):
    if code not in _D:
        _D[code] = json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))
    return _D[code]

# ── 수 · 글자 ────────────────────────────────────────────────────────────────
def num(v):
    """자료의 수 → Fraction · 글자(미지수)는 그대로"""
    if isinstance(v, str) and re.fullmatch(r"-?\d+/\d+", v):
        return Fr(v)
    if isinstance(v, (int, float)):
        return Fr(v)
    return v

def is_sym(v):
    return isinstance(v, str)

def fs(v, paren=False):
    if is_sym(v):
        return v
    v = Fr(v); a = abs(v)
    s = str(a.numerator) if a.denominator == 1 else f"{{{a.numerator}/{a.denominator}}}"
    if v < 0:
        s = MI + s
        if paren:
            s = f"({s})"
    return s

def coef(a, v="x"):
    if is_sym(a):
        return f"{a}{v}"
    a = Fr(a)
    return v if a == 1 else MI + v if a == -1 else fs(a) + v

def mul(k, a):
    """k × a 의 값 글자 — 수끼리면 셈, 미지수가 끼면 3p · −4a 꼴"""
    if not is_sym(k) and not is_sym(a):
        return fs(Fr(k) * Fr(a)), Fr(k) * Fr(a)
    s, n = (k, a) if is_sym(k) else (a, k)
    n = Fr(n)
    t = s if n == 1 else MI + s if n == -1 else f"{fs(n)}{s}"
    return t, None

def join_signed(ts):
    out = ""
    for i, t in enumerate(ts):
        neg = t.startswith(MI)
        if i == 0:
            out = t
        else:
            out += f" {MI if neg else '+'} {t[1:] if neg else t}"
    return out

# ── 글자 폭 어림(무대 draw.jsx estimate 와 같은 비율) — 덩어리 자리를 잡는 데만 쓴다(글자는 가운데 맞춤) ──
def _w1(s, z):
    w = 0.0
    for ch in s:
        o = ord(ch)
        if 0xAC00 <= o <= 0xD7A3: w += 0.93
        elif ch == " ": w += 0.25
        elif ch.isdigit(): w += 0.58
        elif "a" <= ch <= "z": w += 0.46
        elif "A" <= ch <= "Z": w += 0.66
        elif ch in "()[],.:": w += 0.32
        elif ch in "×÷+−=<>": w += 0.66
        else: w += 0.7
    return w * z

def tw(s, z):
    """{a/b}(쌓은 분수)는 분자 · 분모 중 넓은 쪽 × 0.75"""
    w, rest = 0.0, s
    for m in re.finditer(r"\{([^{}/]*)/([^{}]*)\}", s):
        w += max(_w1(m.group(1), z * 0.75), _w1(m.group(2), z * 0.75)) + z * 0.32
    rest = re.sub(r"\{([^{}/]*)/([^{}]*)\}", "", s)
    return w + _w1(rest, z)

# ── 그림 ─────────────────────────────────────────────────────────────────────
W_BOX, X0, X1 = 660, 16, 644
def tokens(parts, v):
    """덩어리 → 글자 조각 [(글자, 역할, 덩어리 번호)] · 역할 op 사이 부호 · k 곱하는 수 · (· ) · x x항 · s 안쪽 부호 · c 상수항 · div ÷ · d 나누는 수 · mx · mc 홀로 선 항"""
    T = []
    for i, (kind, k, a, b, d) in enumerate(parts):
        first = i == 0
        if kind == "mono":
            if a not in (0, Fr(0)):
                neg = (not is_sym(a)) and Fr(a) < 0
                body = coef(a if not neg else -Fr(a), v)
                role = "mx"
            else:
                neg = Fr(b) < 0
                body = fs(abs(Fr(b)))
                role = "mc"
            if first:
                T.append(((MI if neg else "") + body, role, i))
            else:
                T.append((MI if neg else "+", "op", i)); T.append((body, role, i))
            continue
        if kind == "div":
            if not first:
                T.append(("+" if (is_sym(k) or Fr(k) > 0) else MI, "op", i))
            T.append(("(", "(", i)); T.append((coef(a, v), "x", i))
            if b not in (0, Fr(0)):
                T.append((MI if Fr(b) < 0 else "+", "s", i)); T.append((fs(abs(Fr(b))), "c", i))
            T.append((")", ")", i)); T.append(("÷", "div", i)); T.append((fs(d), "d", i))
            continue
        # paren
        ks = is_sym(k)
        if first:
            if ks:
                T.append((k, "k", i))
            elif Fr(k) == -1:
                T.append((MI, "k", i))
            elif Fr(k) != 1:
                T.append((fs(k), "k", i))
        else:
            if ks:
                T.append(("+", "op", i)); T.append((k, "k", i))
            else:
                kk = Fr(k)
                if kk == -1:
                    T.append((MI, "k", i))                       # 「− (…)」의 − 가 곱하는 수(−1)
                else:
                    T.append((MI if kk < 0 else "+", "op", i))
                    if abs(kk) != 1:
                        T.append((fs(abs(kk)), "k", i))
        T.append(("(", "(", i)); T.append((coef(a, v), "x", i))
        if not is_sym(b) and Fr(b) == 0:
            pass
        else:
            bneg = (not is_sym(b)) and Fr(b) < 0
            T.append((MI if bneg else "+", "s", i)); T.append((fs(abs(Fr(b))) if not is_sym(b) else b, "c", i))
        T.append((")", ")", i))
    return T

GAP = {"op": 0.34, "s": 0.26, "div": 0.3}
def layout(T, z):
    """조각마다 (가운데 x, 폭) · 전체 폭 — 사이 부호(op · s · div)는 앞뒤로 틈을 둔다"""
    xs, x = [], 0.0
    for j, (s, role, i) in enumerate(T):
        g = GAP.get(role, 0) * z
        if role == "k" and s == MI and j:                # 「− (…)」의 − 도 사이 부호처럼 띄운다
            g = GAP["op"] * z
        if j:
            x += g
        w = tw(s, z)
        xs.append((x + w / 2, w))
        x += w + g
    return xs, x

def kval(k):
    return k if is_sym(k) else Fr(k)

def products(parts):
    """덩어리마다 (x 곱 라벨, x 곱 글자, 상수 곱 라벨, 상수 곱 글자) — 곱이 없는 덩어리(k = 1 · 홀로 선 항)는 라벨 None"""
    out = []
    for kind, k, a, b, d in parts:
        if kind == "mono":
            xa = None if (not is_sym(a) and Fr(a) == 0) else fs(kval(a))
            ct = None if (not is_sym(b) and Fr(b) == 0) else fs(kval(b))
            out.append((None, xa, None, ct)); continue
        if kind == "div":
            px, vx = fs(Fr(a) / d), None
            pc = fs(Fr(b) / d) if Fr(b) else None
            out.append((f"{fs(a, True)} ÷ {d} = {px}", px, (f"{fs(b, True)} ÷ {d} = {pc}" if pc else None), pc)); continue
        tx, _ = mul(k, a)
        lab_x = None if (not is_sym(k) and Fr(k) == 1) else f"{fs(kval(k), True)} × {fs(kval(a), True)} = {tx}"
        if not is_sym(b) and Fr(b) == 0:
            out.append((lab_x, tx, None, None)); continue
        tc, _ = mul(k, b)
        lab_c = None if (not is_sym(k) and Fr(k) == 1) else f"{fs(kval(k), True)} × {fs(kval(b), True)} = {tc}"
        out.append((lab_x, tx, lab_c, tc))
    return out

def row_text(parts, v):
    P = products(parts)
    xs = [p[1] for p in P if p[1] is not None]
    cs = [p[3] for p in P if p[3] is not None]
    xp = f"({join_signed(xs)}){v}"
    cp = f"({join_signed(cs)})" if cs else ""
    return xp, cp

def curve(x0, y0, x1, y1, cy, n=14):
    pts = []
    for i in range(n + 1):
        t = i / n
        mx = (x0 + x1) / 2
        x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1
        y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1
        pts.append([round(x, 1), round(y, 1)])
    return pts

def fig(parts, v="x", show="q", up=None, dn=None, hx=None, hc=None, rx=None, rc=None, ans=None, ans_at=None, z0=46):
    """해설 그림. show 식이 나타나는 때 · up/dn 위 · 아래 화살표 · hx/hc x항 · 상수항 형광펜과 밑줄 · rx/rc 아래 줄의 (…)x 와 + (…) · ans 답 글자(ans_at)"""
    T = tokens(parts, v)
    z = z0
    while True:
        xs, W = layout(T, z)
        if W <= (X1 - X0) or z <= 22:
            break
        z -= 2
    if W > (X1 - X0) + 20:
        return None
    off = (W_BOX - W) / 2
    Y = 300
    els_hl, els_txt, els_ar = [], [], []
    pos = {}
    for (s, role, i), (cx, w) in zip(T, xs):
        x = round(off + cx, 1)
        pos.setdefault(i, {})[role] = (x, w)
        els_txt.append({"k": "T", "s": s, "x": x, "y": Y, "z": z, "b": 600, **({} if show == "q" else {"at": show}), "ho": 0})
    P = products(parts)
    top, bot = Y - z * 0.80, Y + z * 0.22
    lz = max(18, round(z * 0.5))
    h = max(40, z * 1.25)
    n_up = n_dn = 0
    for i, (kind, k, a, b, d) in enumerate(parts):
        lx, tx_, lc, tc = P[i]
        p = pos[i]
        src = p.get("k") or p.get("d")
        if src is None:
            continue
        sx = src[0]
        if lx and "x" in p and up is not None:
            tx = p["x"][0]
            cy = top - h
            ly = (top + cy) / 2 - 10 - (lz + 6) * (n_up % 2)          # 이웃한 라벨이 겹치지 않게 한 칸씩 엇갈려
            els_ar.append({"k": "P", "pts": curve(sx, top + 4, tx, top + 2, cy), "z": 0, "c": "coral", "sw": 3, "ar": 1, "dr": 1, "at": up, "dl": 500 * n_up})
            els_ar.append({"k": "T", "s": lx, "x": round((sx + tx) / 2, 1), "y": round(ly, 1), "z": lz, "c": "coral", "b": 700, "at": up, "dl": 500 * n_up + 250})
            n_up += 1
        if lc and "c" in p and dn is not None:
            tx = p["c"][0]
            cy = bot + h
            ly = (bot + cy) / 2 + lz + 8 + (lz + 6) * (n_dn % 2)
            els_ar.append({"k": "P", "pts": curve(sx, bot - 2, tx, bot, cy), "z": 0, "c": "lilac", "sw": 3, "ar": 1, "dr": 1, "at": dn, "dl": 500 * n_dn})
            els_ar.append({"k": "T", "s": lc, "x": round((sx + tx) / 2, 1), "y": round(ly, 1), "z": lz, "c": "lilac", "b": 700, "at": dn, "dl": 500 * n_dn + 250})
            n_dn += 1
    # 형광펜 · 밑줄 — x항(노랑 · 실선) · 상수항(하늘 · 점선)
    for i in pos:
        for role in ("x", "mx", "c", "mc"):
            if role not in pos[i]:
                continue
            x, w = pos[i][role]
            isx = role in ("x", "mx")
            at = hx if isx else hc
            if at is None:
                continue
            j = sorted(pos).index(i)
            els_hl.append({"k": "R", "x": round(x - w / 2 - 5, 1), "y": round(Y - z * 0.82, 1), "w": round(w + 10, 1), "h": round(z * 1.02, 1),
                           "rx": 6, "c": "none", "f": "gold" if isx else "sky", "fo": 0.38, "at": at, "dl": 160 * j})
            els_hl.append({"k": "L", "x": round(x - w / 2 - 3, 1), "y": round(Y + z * 0.2, 1), "x2": round(x + w / 2 + 3, 1), "y2": round(Y + z * 0.2, 1),
                           "c": "gold" if isx else "sky", "sw": 4, **({} if isx else {"d": 1}), "at": at, "dl": 160 * j})
    # 아래 줄 (…)x + (…) · 답
    rows = []
    xp, cp = row_text(parts, v)
    rz = 38
    full = xp + (f" + {cp}" if cp else "")
    while tw(full, rz) > (X1 - X0) and rz > 20:
        rz -= 2
    wx = tw(xp, rz); wc = tw(" + " + cp, rz) if cp else 0
    left = (W_BOX - (wx + wc)) / 2
    if rx is not None:
        rows.append({"k": "T", "s": xp, "x": round(left, 1), "y": 480, "z": rz, "a": "s", "b": 700, "c": "gold", "at": rx})
    if cp and rc is not None and rx is None:
        rows.append({"k": "T", "s": cp, "x": W_BOX / 2, "y": 480, "z": rz, "b": 700, "c": "sky", "at": rc})
    elif cp and rc is not None:
        rows.append({"k": "T", "s": "+ " + cp, "x": round(left + wx + tw(" ", rz), 1), "y": 480, "z": rz, "a": "s", "b": 700, "c": "sky", "at": rc})
    if ans and ans_at is not None:
        az = 44
        while tw(ans, az) > (X1 - X0) and az > 22:
            az -= 2
        rows.append({"k": "T", "s": ans, "x": W_BOX / 2, "y": 580, "z": az, "b": 800, "c": "coral", "at": ans_at})
    return {"kind": "dsl", "els": els_hl + els_txt + els_ar + rows, "must": 1}

# ── 검산 — 판서 줄을 x = 3, −2 (미지수 문자는 정답 값)에 넣어 답과 같은지 ──────────────
def check_lines(P, lab, lines, ans, v="x", extra=None):
    for xv in (Fr(3), Fr(-2)):
        sub = {v: xv, **(extra or {})}
        try:
            want = AV.val(AV.fixminus(ans), mixed=True, sub=sub)
        except Exception:
            return
        for ln in lines:
            s = ln["s"]
            if re.search(r"[A-Z가-힣:]", s):
                continue
            t = s[2:] if s.startswith("= ") else s
            for side in t.split(" = "):
                try:
                    got = AV.val(AV.fixminus(side), mixed=True, sub=sub)
                except Exception:
                    continue
                if got is None:                  # 중괄호 등 val 이 못 읽는 꼴은 넘긴다(생성기에서 sympy 로 검산함)
                    continue
                P.checks += 1
                if got != want:
                    P.errors.append(f"{lab}: {v} = {xv}일 때 {side} = {got} ≠ 답 {want}")

def check_pdf(c, *texts):
    """자료의 수가 프린트의 그 문항 자리 글자에 다 있는지 — 자료가 그 프린트에서 왔는지"""
    from collections import Counter
    got = Counter(re.findall(r"\d+", " ".join(sp.t for sp in c.x.R.spans)))
    want = Counter(re.findall(r"\d+", " ".join(texts)))
    miss = [k for k, n in want.items() if got[k] < 1]
    if miss:
        raise Fail(f"프린트 글에 수 {miss} 없음")

def plain_ans(s):
    s = re.sub(r"\{(\d+)/(\d+)\}", r"\1/\2", str(s))
    return s.replace(MI, "-").replace(" ", "")

def fin(P, r):
    """등록 정보가 없는 안내 예시용 마무리(문항은 Ctx.finish)"""
    from lib.core import unit_fix
    fx = lambda v: AV.fixminus(v) if isinstance(v, str) else v
    item = {"no": 0, "lab": r["lab"], "st": r["st"], "sub": r.get("sub") or P.mod.STAGES.get(r["st"], ""), "q": fx(r["q"]), "plan": fx(r["plan"]),
            "lines": [{k: fx(v) for k, v in ln.items()} for ln in r["lines"]], "ans": fx(r["ans"])}
    if r.get("fig"):
        item["fig"] = r["fig"]
    return item

# ── 세트마다 해설 문항 만들기 ──────────────────────────────────────────────────
def P_(parts):
    return [[k, num(a), num(b), num(c), d] for k, a, b, c, d in parts]

def expand_line(parts, v="x"):
    ts = []
    for (kind, k, a, b, d), (lx, tx, lc, tc) in zip(parts, products(parts)):
        if tx is not None:
            ts.append(tx + v if tx not in ("1", MI + "1") else (v if tx == "1" else MI + v))
        if tc is not None:
            ts.append(tc)
    return join_signed(ts)

def group_line(parts, v="x"):
    xp, cp = row_text(parts, v)
    return xp + (f" + {cp}" if cp else "")

def item_fig(D_it, kind, v="x"):
    """판서 줄 차례에 맞춘 그림 — kind: mono [모으기, 답] · paren [곱하기, 모으기, 답] · subst [넣기, 곱하기, 모으기, 답] (o 줄 늦게)"""
    parts = P_(D_it["parts"])
    ans = "= " + D_it["ans"]
    n = len(D_it["lines"])
    if kind == "mono":
        return fig(parts, v, show="q", hx=0, hc=0, rx=0, rc=0, ans=ans, ans_at=n - 1)
    o = n - 3                                    # 곱하기 줄의 자리(앞에 넣기 · 모으기 줄이 있으면 늦어진다)
    show = "q" if o == 0 else o - 1
    return fig(parts, v, show=show, up=o, dn=o, hx=o + 1, hc=o + 1, rx=o + 1, rc=o + 1, ans=ans, ans_at=o + 2)

def problems(P, code, figkind):
    D = data(code)
    out = []
    for it in P.items:
        c = P.ctx(it)
        d = D["items"][int(c.no) - 1]
        need(d["no"] == int(c.no), "번호")
        need(d["answer"] == c.ans0, f"답 {d['answer']} · 등록 {c.ans0}")
        check_pdf(c, d["q"])
        fk = figkind(d)
        f = item_fig(d, fk, d.get("v", "x")) if fk else None
        r = dict(st=d["st"], q=d["q"], plan=D["tips"][str(d["st"])], lines=[L(l["s"], memo=l.get("memo")) for l in d["lines"]],
                 ans=d["ans"], chk=d["ans"], fig=f)
        item = c.finish(r)
        check_lines(P, c.no, item["lines"], d["ans"], d.get("v", "x"))
        out.append(item)
    return out

def lin(X, C, v="x"):
    X, C = Fr(X), Fr(C)
    s = coef(X, v) if X else ""
    if C:
        s = (s + f" {'+' if C > 0 else MI} {fs(abs(C))}") if s else fs(C)
    return s or "0"

def expr_of(parts, v="x"):
    """덩어리 → 식 글자(토막을 이어 붙이기 — 사이 부호 앞뒤에만 빈칸)"""
    out = ""
    for s, role, i in tokens(parts, v):
        out += f" {s} " if (role in ("op", "s", "div") or (role == "k" and s == MI and out)) else s
    return re.sub(r"\s+", " ", out).strip()

def totals(parts):
    X = C = Fr(0)
    for kind, k, a, b, d in parts:
        kk = Fr(1) if kind == "mono" else Fr(k)
        dd = Fr(d)
        X += kk * Fr(a) / dd; C += kk * Fr(b) / dd
    return X, C
