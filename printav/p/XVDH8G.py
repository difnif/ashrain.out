# 4학년 큰 수 — 들이 · 무게 단위로 익히는 큰 수(억) 100문제 (XVD-H8G · 초4)
#   1 L = 1000 mL · 1 kg = 1000 g · 1 t = 1000 kg — 큰 단위 → 작은 단위는 0을 3개 붙이기, 작은 → 큰은 0을 3개 지우기
#   그림: 답 칸(13칸) 두 줄 — 위는 처음 수(숫자로), 아래는 바꾼 수. 붙이는 0은 금색으로 하나씩 · 지우는 0은 ×
import re
from lib.kit import *
from lib.core import unit_fix
from lib.pdfx import doc
from lib.bignum import parse_kr, short, groups, grid13, digits_els, group_els

FRAME = "eprint"
TITLE = "큰 수 — 들이 · 무게 단위 환산(억) 100문제"
SHORT = "들이 · 무게 큰 수 환산"
ICON = "⚖️"
GRADE, LEVEL, UNIT, AFTER = "초4", "초등", "e4-1:큰 수", "e-big"
DESC = "1 L = 1000 mL · 1 kg = 1000 g · 1 t = 1000 kg — 억 · 만으로 쓴 수를 숫자로 바꾸고, 0을 3개 붙이거나 지워 13칸에 오른쪽부터 써요(100문항)."
STAGES = {1: "큰 단위 → 작은 단위(억이 깔끔한 수)", 2: "작은 단위 → 큰 단위(억이 깔끔한 수)", 3: "큰 단위 → 작은 단위(만의 자리까지)",
          4: "작은 단위 → 큰 단위(만의 자리까지)", 5: "섞어서 복습"}
CODE = "XVDH8G"
BIG = {"mL": "L", "g": "kg", "kg": "t"}
U = r"(mL|L|kg|g|t)"
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {m.group(1): m.groups()[1:] for m in re.finditer(rf"(?m)^(\d+) (.+?) {U} →(\d+) {U}\n\((.+?)\)", t)}
    return _AS

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    src, u1, res, u2, sh = S
    n0 = parse_kr(src)
    n1 = int(res)
    up = BIG.get(u1) == u2                  # 작은 단위 → 큰 단위(÷ 1000)
    need(up or BIG.get(u2) == u1, "단위 짝")
    if up:
        need(n0 % 1000 == 0 and n0 // 1000 == n1, "÷ 1000")
    else:
        need(n0 * 1000 == n1, "× 1000")
    need(short(n1) == sh and f"{n1} {u2} ({sh})" == c.ans0, f"답 {c.ans0}")
    k = int(c.no)
    st = (k - 1) // 20 + 1
    big, small = (u2, u1) if up else (u1, u2)
    lines = []
    has_kr = bool(re.search(r"[억만]", src))
    if has_kr:
        lines.append(L(f"{src} {u1} = {n0} {u1}", "억 · 만으로 쓴 수는 먼저 숫자로", nc=True))
    lines.append(L(f"1 {big} = 1000 {small}", ("작은 단위 → 큰 단위: ÷ 1000" if up else "큰 단위 → 작은 단위: × 1000"), nc=True))
    k_conv = len(lines)
    lines.append(L(f"{n0} {u1} → 0을 3개 {'지워' if up else '붙여'} → {n1} {u2}", "÷ 1000" if up else "× 1000", nc=True))
    k_read = len(lines)
    lines.append(L(f"{groups(n1)} → {short(n1)}", "오른쪽부터 네 자리씩 끊어 읽기", nc=True))
    # 그림 — 두 줄 답 칸
    e1, cx1, cy1 = grid13(150, unit=unit_fix(u1))
    e2, cx2, cy2 = grid13(420, unit=unit_fix(u2), at=k_conv)
    els = e1 + e2
    at0 = 0 if has_kr else "q"
    els += digits_els(n0, cx1, cy1, at0)
    els.append({"k": "T", "x": 250, "y": 328, "s": "÷ 1000" if up else "× 1000", "z": 36, "c": "gold", "b": 800, "at": k_conv})
    els.append({"k": "L", "x": 150, "y": 236, "x2": 150, "y2": 392, "c": "gold", "sw": 4, "ar": 1, "at": k_conv, "dr": 1})
    if up:
        for r in range(3):
            els.append({"k": "X", "x": round(cx1(r), 1), "y": round(cy1 - 14, 1), "s": 18, "c": "red", "at": k_conv, "dl": 200 + 200 * r})
        els += digits_els(n1, cx2, cy2, k_conv, dl0=900)
    else:
        els += digits_els(n0, cx2, cy2, k_conv, dl0=300, skip=3)
        for r in range(3):
            els.append({"k": "T", "x": round(cx2(r), 1), "y": round(cy2, 1), "s": "0", "z": 38, "c": "gold", "b": 800, "at": k_conv,
                        "dl": 300 + 120 * len(str(n0)) + 250 * (2 - r)})
    for r in (4, 8, 12):
        xb = 36 + 42 * (13 - r)
        els.append({"k": "L", "x": xb, "y": 412, "x2": xb, "y2": 486, "c": "gold", "sw": 5, "at": k_read})
    els += group_els(n1, cx2, 540, k_read)
    q = f"□ 안에 알맞은 수를 쓰시오. {src} {u1} = □ {u2}"
    return dict(st=st, q=q, plan=("÷ 1000 — 수로 쓴 다음 뒤의 0을 3개 지우기" if up else "× 1000 — 수로 쓴 다음 뒤에 0을 3개 붙이기"),
                lines=lines, ans=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
