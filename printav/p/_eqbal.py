# 일차방정식 · 활용 · 문자로 식 세우기 해설 그림 공용 (중1 · 문자와 식, 2026-12-21)
#   겨울방학 숙제 7종: 식의 값 · 일차식 48(4YA-WNC) · 크리스마스 식 세우기 24(MRW-44A) · 일차방정식 풀기 48(R6A-EYB) · 활용 1 24(9YF-6A4)
#   · 멈춘 시계탑 24(HYT-SYB) · 분수 꼴 일차식과 A, B 36(ZEA-NMX) · 활용 2 16(J2U-RUJ).
#   문항 자료 p/data/<코드>.json — 프린트 생성기에서 옮김(이름 없음). 판서는 x = 3 · −2(일차식) · 해(방정식)를 넣어 다시 셈한다.
#   그림: balance 저울(판서 줄마다 양쪽 접시의 식이 바뀐다 — 식 세우기 → 정리 → 이항 → 나누기) · subst 문자 자리에 수가 내려앉기 ·
#         일차식은 _lincoef.fig(화살표 · 형광펜) · 프린트에 그림이 있는 문항은 그 그림을 옮기고 아래에 식이 차례로.
import json, os, re
from fractions import Fraction as Fr
from lib.kit import L, need
from lib.core import AV, unit_fix
from p._lincoef import tw, fig as linfig, check_pdf, check_lines, MI

def data(code):
    return json.load(open(os.path.join(os.path.dirname(__file__), "data", f"{code}.json"), encoding="utf-8"))

def fit(s, w, z, lo=16):
    while tw(s, z) > w and z > lo:
        z -= 1
    return z

def T(s, x, y, z, w=628, **k):
    return {"k": "T", "s": unit_fix(s), "x": x, "y": y, "z": fit(s, w, z), "b": 700, **k}

# ── 저울 ─────────────────────────────────────────────────────────────────────
EQ = re.compile(r"^[^가-힣→:]+ = [^가-힣→:=]+$")
def is_eq(s):
    return bool(EQ.match(s)) and s.count(" = ") == 1 and bool(re.search(r"[a-z]", s))

def balance(lines, ans, first=None, head=None):
    """lines 판서 — 방정식 줄마다 양쪽 접시의 식을 갈아 끼운다. first 문제에 이미 있는 방정식 · head 맨 위 글(구하는 것 → x)"""
    seq = ([("q", first, None)] if first else []) + [(i, l["s"], l.get("memo")) for i, l in enumerate(lines) if is_eq(l["s"])]
    if not seq:
        return None
    a0 = seq[0][0]
    f = {} if a0 == "q" else {"at": a0}
    els = [
        {"k": "P", "pts": [[330, 470], [288, 552], [372, 552]], "f": "gold", "fo": 0.35, "sw": 3, **f},
        {"k": "L", "x": 240, "y": 552, "x2": 420, "y2": 552, "sw": 5, **f},
        {"k": "L", "x": 165, "y": 470, "x2": 495, "y2": 470, "sw": 6, **f},
        {"k": "L", "x": 165, "y": 470, "x2": 165, "y2": 424, "sw": 4, **f}, {"k": "L", "x": 495, "y": 470, "x2": 495, "y2": 424, "sw": 4, **f},
        {"k": "L", "x": 20, "y": 422, "x2": 310, "y2": 422, "sw": 6, **f}, {"k": "L", "x": 350, "y": 422, "x2": 640, "y2": 422, "sw": 6, **f},
        {"k": "R", "x": 26, "y": 318, "w": 278, "h": 100, "rx": 12, "c": "gold", "f": "gold", "fo": 0.2, "sw": 3, **f},
        {"k": "R", "x": 356, "y": 318, "w": 278, "h": 100, "rx": 12, "c": "sky", "f": "sky", "fo": 0.2, "sw": 3, **f},
        {"k": "T", "s": "=", "x": 330, "y": 385, "z": 40, "b": 800, "c": "coral", "ho": 0, **f}]
    if head:
        els.append(T(head, 330, 250, 34, c="gold", at=0))
    for j, (at, s, memo) in enumerate(seq):
        l, r = s.split(" = ")
        un = {"un": seq[j + 1][0]} if j + 1 < len(seq) else {}
        z = min(fit(l, 256, 40), fit(r, 256, 40))
        fa = {} if at == "q" else {"at": at}
        for x, t in ((165, l), (495, r)):
            els.append({"k": "T", "s": t, "x": x, "y": 368 + round(z * 0.35), "z": z, "b": 700, "ho": 0, **fa, **un})
        if memo and at != "q":
            els.append(T(memo, 330, 616, 28, c="lilac", at=at, un=(seq[j + 1][0] if j + 1 < len(seq) else "a")))
    els.append(T("답 " + ans, 330, 632, 42, c="coral", at="a", hl=1))
    return {"kind": "dsl", "els": els, "must": 1}

# ── 문자 자리에 수 넣기 ─────────────────────────────────────────────────────────
def subst(ex, vals, lines, ans):
    """ex 식 · vals [(문자, 값 글자)] — 문자 값 카드 → 식 → 넣은 식(값이 위에서 내려앉는다) → 답"""
    els, n = [], len(vals)
    for i, (v, t) in enumerate(vals):
        x = 330 + (i - (n - 1) / 2) * 230
        els += [{"k": "R", "x": x - 98, "y": 60, "w": 196, "h": 88, "rx": 12, "c": "gold", "f": "gold", "fo": 0.22, "sw": 3},
                {"k": "T", "s": f"{v} = {t}", "x": x, "y": 117, "z": 38, "b": 700, "ho": 0}]
        els.append({"k": "L", "x": x, "y": 156, "x2": x, "y2": 214, "c": "coral", "sw": 4, "ar": 1, "dr": 1, "at": "p", "dl": 250 * i})
    els.append(T(ex, 330, 276, 50))
    els.append({"k": "L", "x": 330, "y": 306, "x2": 330, "y2": 352, "c": "coral", "sw": 4, "ar": 1, "dr": 1, "at": 0})
    els.append(T(lines[0]["s"], 330, 414, 42, c="gold", at=0, fr={"dx": 0, "dy": -120, "dl": 0, "ms": 700}))
    for k, l in enumerate(lines[1:-1], 1):
        els.append(T(l["s"], 330, 414 + 78 * k, 38, at=k))
    els.append(T("= " + ans, 330, 632, 48, c="coral", at=len(lines) - 1, hl=1))
    return {"kind": "dsl", "els": els, "must": 1}

# ── 일차식 글자 → 덩어리(parts) ─────────────────────────────────────────────────
NUM = r"(?:\{\d+/\d+\}|\d+)"
def _n(s):
    m = re.fullmatch(r"\{(\d+)/(\d+)\}", s)
    return Fr(int(m[1]), int(m[2])) if m else Fr(int(s))
def parts_of(e):
    """「2(3x + 1) + 3(x − 4)」 · 「{1/2}x − 3」 · 「(12x − 8) ÷ 4」 → parts · 문자. 중괄호가 겹친 식 등 못 읽으면 (None, None)"""
    s, out, vs = e.strip(), [], set()
    pos = 0
    while pos < len(s):
        m = re.match(r"\s*([+−])?\s*", s[pos:]); sg = -1 if m[1] == MI else 1
        if pos and not m[1]:
            return None, None
        pos += m.end(); r = s[pos:]
        g = re.match(rf"({NUM}|p)?\(({MI})?({NUM})?([a-z])(?: ([+−]) ({NUM}))?\)(?: ÷ (\d+))?", r)
        if g:
            k = g[1] or "1"
            if k == "p":
                if sg < 0: return None, None
                kv = "p"
            else:
                kv = sg * _n(k)
            a = (_n(g[3]) if g[3] else Fr(1)) * (-1 if g[2] else 1)
            b = (_n(g[6]) if g[6] else Fr(0)) * (-1 if g[5] == MI else 1)
            vs.add(g[4])
            out.append(["div", kv, a, b, int(g[7])] if g[7] else ["paren", kv, a, b, 1])
        else:
            g = re.match(rf"({NUM})?([a-z])(?![a-z^(])", r)
            if g:
                vs.add(g[2]); out.append(["mono", 1, sg * (_n(g[1]) if g[1] else Fr(1)), 0, 1])
            else:
                g = re.match(NUM, r)
                if not g: return None, None
                out.append(["mono", 1, 0, sg * _n(g[0]), 1])
        pos += g.end()
        if pos < len(s) and s[pos] not in " ": return None, None
    if len(vs) != 1: return None, None
    if any(p[0] == "div" and p[1] not in (1, Fr(1)) for p in out): return None, None
    return out, vs.pop()

def lin_item_fig(d):
    """일차식 계산 그림 — 식 그대로(①) · 분자(⑥ 통분) · A, B 넣은 식(⑥ 4 · 5단계)"""
    ln, ans, show, note = d["lines"], "= " + d["ans"], "q", None
    e = d.get("ex") or ""
    src = d.get("sub")                                  # A, B 에 식을 넣은 글자 · 통분한 분자
    if src:
        e, show = src, d.get("show", 0)
    P_, v = parts_of(e)
    if not P_:
        return None
    n = len(ln)
    if all(p[0] == "mono" for p in P_):
        kw = dict(hx=0, hc=0, rx=0, rc=0)
        if show == 0: kw = dict(hx=1, hc=1, rx=1, rc=1)
        f = linfig(P_, v, show=show, ans=d.get("fans", ans), ans_at=n - 1, **kw)
    else:
        o = 0 if show in ("q", "p") else (0 if d.get("den") else 1)
        g = min(o + 1, n - 1)
        f = linfig(P_, v, show=show, up=o, dn=o, hx=g, hc=g, rx=g, rc=g, ans=d.get("fans", ans), ans_at=n - 1)
    if f and d.get("den"):
        f["els"].append(T(f"분모 {d['den']} 위에서 분자끼리만 — 분모는 그대로", 330, 70, 28, c="lilac", at=0))
    return f

# ── 프린트 그림 + 아래에 식 ──────────────────────────────────────────────────────
def with_rows(f, rows):
    """프린트 그림(생성기의 SVG 를 DSL 로 옮긴 것)을 위로 올리고(세로 440 안) 아래에 글 줄 — rows [(글, at, 색)]"""
    if not f:
        return None
    ys = []
    for e in f["els"]:
        k = e["k"]
        if k in ("L",): ys += [e["y"], e["y2"]]
        elif k in ("R", "I"): ys += [e["y"], e["y"] + e["h"]]
        elif k in ("C", "A"): ys += [e["y"] - e["r"], e["y"] + e["r"]]
        elif k == "P": ys += [q[1] for q in e["pts"]]
        elif k == "M": ys += [v for a in e["pl"] for v in a[1::2]]
        elif k == "T": ys += [e["y"] - e.get("z", 30), e["y"] + 6]
        else: ys += [e["y"]]
    dy = 24 - min(ys)
    if max(ys) + dy > 470:
        need(False, f"그림 세로 {max(ys) - min(ys):.0f}")
    for e in f["els"]:
        k = e["k"]
        if k == "P": e["pts"] = [[a, round(b + dy, 1)] for a, b in e["pts"]]
        elif k == "M": e["pl"] = [[round(v + dy, 1) if i % 2 else v for i, v in enumerate(a)] for a in e["pl"]]
        else:
            e["y"] = round(e["y"] + dy, 1)
            if "y2" in e: e["y2"] = round(e["y2"] + dy, 1)
    bot = max(ys) + dy
    h = min(78, (640 - bot) / len(rows))
    for i, (s, at, c) in enumerate(rows):
        f["els"].append(T(s, 330, round(bot + h * (i + 1) - 8, 1), 42, at=at, c=c))
    f["must"] = 1
    return f

# ── 문항 만들기 ────────────────────────────────────────────────────────────────
def problems(P, code):
    D = data(code)
    out = []
    for it in P.items:
        c = P.ctx(it)
        d = D["items"][int(c.no) - 1]
        need(d["no"] == int(c.no) and d["answer"] == c.ans0, f"{c.no} 자료 · 등록 답 {d['answer']} · {c.ans0}")
        check_pdf(c, d["q"])
        k, ln = d["kind"], d["lines"]
        if k == "subst": f = subst(d["ex"], d["vals"], ln, d["ans"])
        elif k == "lin": f = lin_item_fig(d)
        elif k == "eq": f = balance(ln, d["ans"], first=d.get("first"), head=d.get("head"))
        elif k == "print": f = with_rows(d["fig"], [tuple(r) for r in d["rows"]])
        else: f = None
        item = c.finish(dict(st=d["st"], q=d["q"], plan=d.get("plan") or D["tips"][str(d["st"])],
                             lines=[L(l["s"], memo=l.get("memo")) for l in ln], ans=d["ans"], chk=d["chk"], fig=f))
        if k == "lin" and not re.search(r"일 때", d["q"]):
            check_lines(P, c.no, item["lines"], d["ans"], d.get("v", "x"))
        if d.get("expr"):                                # 세운 식에 수를 넣은 값 = 판서의 식 = 등록 값(π 는 그대로 비교)
            sub = {v: Fr(w) for v, w in d["vals"].items()}
            pi = lambda s: AV.fixminus(s).replace("π × ", "").replace("π", "")
            want = AV.val(pi(d["vd"]), mixed=True)
            for s in (d["expr"], ln[1]["s"][2:]):
                got = AV.val(pi(s) or "1", mixed=True, sub=sub)
                P.checks += 1
                if got != want: P.errors.append(f"{c.no}: {s} 에 {d['vals']} → {got} ≠ {want}")
        if d.get("x0"):                                  # 방정식 줄마다 해를 넣어 양변이 같은지
            for l in item["lines"]:
                if not is_eq(l["s"]): continue
                vs = set(re.findall(r"[a-z]", l["s"]))
                a, b = (AV.val(AV.fixminus(t), mixed=True, sub={v: Fr(d["x0"][v]) for v in vs}) for t in l["s"].split(" = "))
                if a is None or b is None: continue
                P.checks += 1
                if a != b: P.errors.append(f"{c.no}: 해를 넣으면 {l['s']} → {a} ≠ {b}")
        out.append(ital(item))
    return out

def ital(o):
    """붙은 문자(ab · xy · ax · bx · pA · pB)는 *…* 로 감싸 기울인다"""
    if isinstance(o, str):
        return re.sub(r"(?<![A-Za-z*])(ab|xy|ax|bx|pA|pB)(?![A-Za-z*])", r"*\1*", o)
    if isinstance(o, list):
        return [ital(v) for v in o]
    return {k: (ital(v) if k != "sub" else v) for k, v in o.items()} if isinstance(o, dict) else o
