# 4학년 큰 수 — 물건을 팔아 볼까요? 큰 수의 곱셈 20문제 (JTS-4QX · 초4) — 판 돈 = 한 개의 값 × 개수
#   답지(학부모용)의 세 걸음 그대로: ① 끝의 0 떼고 곱하기 → ② 떼어 낸 0의 개수 → ③ 0 붙여 네 자리씩 끊어 읽기
#   그림: 프린트 답 칸(13칸 · 조 · 억 · 만 표시) — 앞의 수를 먼저 쓰고 0을 하나씩 붙인 뒤 네 자리씩 끊어 읽기
import re
from lib.kit import *
from lib.pdfx import doc
from lib.bignum import parse_kr, short, groups, read_kr, strip0, UNITS

FRAME = "eprint"
TITLE = "큰 수 — 물건 판매(백만 · 조) 20문제"
SHORT = "물건 판매 큰 수 곱셈"
ICON = "🛒"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-1:큰 수", "e-big"
DESC = "판 돈 = 한 개의 값 × 개수 — 끝의 0을 떼고 곱한 뒤 0을 붙여 네 자리씩 끊어 만 · 억 · 조로 읽어요(20문항)."
STAGES = {1: "만 단위로 읽기", 2: "억 단위로 읽기", 3: "조 단위로 읽기"}
CODE = "JTS4QX"
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {}
        for m in re.finditer(r"(?m)^(\d+)\n(.+?)읽기: (.+?)\n(.+?)\n식\n(.+?) = (.+?) \(원\)", t):
            j = t.find("더 알아보기 · ", m.end())
            k = re.search(r"(?m)^\d+\n.+?읽기:|^코드 ", t[j:]) if j > 0 else None
            more = t[j + len("더 알아보기 · "): j + k.start()].strip() if (j > 0 and k) else ""
            more = re.sub(r"\s*\n\s*", " ", more).strip()
            _AS[m.group(1)] = dict(title=m.group(2).strip(), read=m.group(3).strip(), ans=m.group(4).strip(), expr=m.group(5).strip(),
                                   res=m.group(6).strip(), more=more)
    return _AS

def unit_of(s):
    m = re.fullmatch(r"(\d+)(만|억|조)?", s.strip())
    need(m, "수")
    return int(m.group(1)), m.group(2) or ""

UV = {"": 1, "만": 10 ** 4, "억": 10 ** 8, "조": 10 ** 12}
UMUL = {("만", "만"): "억", ("만", "억"): "조", ("억", "만"): "조"}

def other_way(A, B):
    (x, ua), (y, ub) = unit_of(A), unit_of(B)
    if not ua and not ub:
        return None
    v = x * UV[ua] * y * UV[ub]
    if ua and ub:
        u = UMUL[(ua, ub)]
        s = f"{A} × {B} = ({x} × {y}) × ({ua} × {ub}) = {x * y}{u}"
    else:
        u = ua or ub
        s = f"{A} × {B} = ({x} × {y}){u} = {x * y}{u}"
    assert x * y * UV[u] == v
    if x * y >= 10000:
        s += f" = {short(v)}"
    return s

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    A, B = [t.strip() for t in S["expr"].split("×")]
    a, b = parse_kr(A), parse_kr(B)
    v = a * b
    need(short(v) == S["res"] and read_kr(v) + " 원" == S["read"], f"답지 {S['res']} · {S['read']}")
    need(f"{v}원 ({short(v)} 원)" == c.ans0, "등록 답")
    a0, za = strip0(a)
    b0, zb = strip0(b)
    p, z = a0 * b0, za + zb
    assert int(str(p) + "0" * z) == v
    st = 1 if v < 10 ** 8 else 2 if v < 10 ** 12 else 3
    lines = [L(f"판 돈 = 한 개의 값 × 개수 = {A} × {B}", "식 세우기", nc=True),
             L(f"{a} → {a0}, {b} → {b0} ⇒ {a0} × {b0} = {p}", "① 끝의 0 떼고 곱하기"),
             L(f"{a}에서 {za}개, {b}에서 {zb}개 → 모두 {z}개", "② 떼어 낸 0의 개수"),
             L(f"{p} 뒤에 0을 {z}개 → {v}", "③ 0 붙이기"),
             L(f"{groups(v)} → {short(v)}", "오른쪽부터 네 자리씩 끊어 읽기", nc=True)]
    ow = other_way(A, B)
    if ow:
        lines.append(L(f"다른 방법: {ow}", "만 × 만 = 억, 만 × 억 = 조", nc=True))
    lines.append(L(f"읽기: {read_kr(v)} 원", S["more"] or "소리 내어 읽어 보기"))
    # 그림 — 답 칸 13칸
    n, cw, x0, y0, h = 13, 44, 26, 300, 66
    els = [{"k": "T", "x": 330, "y": 170, "s": f"{A} × {B}", "z": 40, "b": 700, "at": 0}]
    for i in range(n):
        els.append({"k": "R", "x": x0 + cw * i, "y": y0, "w": cw, "h": h, "sw": 2, "c": "soft"})
    els.append({"k": "R", "x": x0, "y": y0, "w": cw * n, "h": h, "sw": 3})
    for r, u in ((12, "조"), (8, "억"), (4, "만")):
        i = n - 1 - r
        els.append({"k": "T", "x": x0 + cw * i + cw / 2, "y": y0 - 12, "s": u, "z": 24, "c": "soft", "b": 700})
    els.append({"k": "T", "x": x0 + cw * n + 26, "y": y0 + h / 2 + 12, "s": "원", "z": 32, "b": 700})
    for r in (4, 8, 12):
        xb = x0 + cw * (n - r)
        els.append({"k": "L", "x": xb, "y": y0 - 6, "x2": xb, "y2": y0 + h + 6, "c": "gold", "sw": 5, "at": 4})
    ds = str(v)
    L0 = len(ds)
    need(L0 <= n, "칸 수")
    lp = len(str(p))
    for j, ch in enumerate(ds):
        i = n - L0 + j
        cx, cy = x0 + cw * i + cw / 2, y0 + h / 2 + 14
        if j < lp:
            els.append({"k": "T", "x": cx, "y": cy, "s": ch, "z": 40, "c": "gold", "b": 760, "at": 1, "dl": 300 + 150 * j})
        else:
            els.append({"k": "T", "x": cx, "y": cy, "s": ch, "z": 40, "b": 700, "at": 3, "dl": 160 * (j - lp)})
    # 네 자리씩 — 묶음 값
    for gi, (u, uv) in enumerate(UNITS + [("", 1)]):
        q = (v // uv) % 10000 if u else v % 10000
        if not q:
            continue
        r_lo = {"조": 12, "억": 8, "만": 4, "": 0}[u]
        i0, i1 = max(0, n - (r_lo + 4)), n - 1 - r_lo
        cx = x0 + cw * (i0 + i1 + 1) / 2
        els.append({"k": "T", "x": cx, "y": y0 + h + 50, "s": f"{q}{u}", "z": 32, "c": "red", "b": 760, "at": 4, "dl": 300})
    title = S["title"]
    return dict(st=st, q=c.q, plan="판 돈 = 한 개의 값 × 개수 — 끝의 0을 떼고 곱한 뒤, 뗀 0을 모두 붙여 네 자리씩 끊어 읽기",
                lines=lines, ans=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
