# 소수의 곱셈 · 바르게 계산하기 30문제 (FMR-WXA · 초5) — ① 잘못 계산한 식 쓰기 ② 거꾸로 계산해 어떤 수 구하기 ③ 바르게 계산하기(프린트 「이렇게 풀어요」)
#   그림: 세 줄 화살표 — □ →(잘못한 계산)→ 결과 / 어떤 수 ←(거꾸로)← 결과 / 어떤 수 →(바른 계산)→ 바른 값
import re
from decimal import Decimal as D
from lib.kit import *
from lib.pdfx import doc

FRAME = "eprint"
TITLE = "소수의 곱셈 · 바르게 계산하기 30문제"
SHORT = "바르게 계산하기 30"
ICON = "🔁"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:소수의 곱셈", "e-dmul"
DESC = "잘못 계산한 식을 □로 쓰고, 거꾸로 계산해 어떤 수를 구한 뒤 바르게 곱해요 — 화살표 세 줄로(30문항)."
STAGES = {1: "어떤 수가 자연수", 2: "어떤 수가 소수 한 자리", 3: "소수 두 자리까지"}
CODE = "FMRWXA"
OPS = {"+": lambda a, b: a + b, "−": lambda a, b: a - b, "×": lambda a, b: a * b, "÷": lambda a, b: a / b}
INV = {"+": "−", "−": "+", "×": "÷", "÷": "×"}
_AS = None

def sheet():
    global _AS
    if _AS is None:
        t = "\n".join(pg.get_text() for pg in doc(CODE, "as.pdf"))
        _AS = {m.group(1): (m.group(2).strip(), m.group(3).strip(), m.group(4).strip())
               for m in re.finditer(r"(?m)^(\d+)\n(□ .+)\n(.+?)\n(\S+)$", t)}
    return _AS

def fmt(v):
    s = format(v.normalize(), "f")
    return s

def solve(c):
    S = sheet().get(c.no)
    need(S, "답지")
    l1, l2, a = S
    m1 = re.match(r"□ ([+−×÷]) ([\d.]+) = ([\d.]+) → □ = (.+)$", l1)
    m2 = re.match(r"([\d.]+) ([×÷]) ([\d.]+) = ([\d.]+)$", l2)
    need(m1 and m2, "풀이 줄")
    op1, k1, r1 = m1.group(1), D(m1.group(2)), D(m1.group(3))
    x = D(m2.group(1))
    op2, k2, v = m2.group(2), D(m2.group(3)), D(m2.group(4))
    need(OPS[op1](x, k1) == r1, "잘못한 계산")
    need(OPS[INV[op1]](r1, k1) == x, "거꾸로")
    need(OPS[op2](x, k2) == v and fmt(v) == a == c.ans0, f"바른 값 {a} · {c.ans0}")
    tail = m1.group(4)                                   # 「4.5 − 0.5 = 4」 또는 「3.8 (소수점을 오른쪽으로 한 칸)」
    mm = re.match(r"^([\d.]+) \((.+)\)$", tail)
    lines = [L(f"□ {op1} {fmt(k1)} = {fmt(r1)}", "① 잘못 계산한 식 쓰기")]
    if mm:
        lines.append(L(f"□ = {fmt(r1)} {INV[op1]} {fmt(k1)} = {fmt(x)}", "② 거꾸로 — " + mm.group(2)))
    else:
        need(re.match(rf"^{re.escape(fmt(r1))} {re.escape(INV[op1])} {re.escape(fmt(k1))} = {re.escape(fmt(x))}$", tail), "거꾸로 줄")
        lines.append(L(f"□ = {tail}", "② 거꾸로 계산해 어떤 수 구하기"))
    lines.append(L(f"{fmt(x)} {op2} {fmt(k2)} = {fmt(v)}", "③ 바르게 계산하기"))
    # 그림 — 화살표 세 줄
    els = []
    def box(xc, y, s, at, col=None, dl=0):
        e = [{"k": "R", "x": xc - 70, "y": y - 42, "w": 140, "h": 74, "rx": 14, "sw": 3, "at": at, "dl": dl, **({"c": col} if col else {})},
             {"k": "T", "x": xc, "y": y + 9, "s": s, "z": 40, "b": 760, "at": at, "dl": dl, **({"c": col} if col else {})}]
        return e
    def arrow(x1, x2, y, lab, at, col, dl=0):
        return [{"k": "L", "x": x1, "y": y, "x2": x2, "y2": y, "c": col, "sw": 4, "ar": 1, "at": at, "dr": 1, "dl": dl},
                {"k": "T", "x": (x1 + x2) / 2, "y": y - 16, "s": lab, "z": 32, "c": col, "b": 760, "at": at, "dl": dl + 200}]
    XL, XR = 120, 540
    y1, y2, y3 = 150, 340, 530
    els += box(XL, y1, "□", "q") + arrow(XL + 78, XR - 78, y1, f"{op1} {fmt(k1)}", 0, "red") + box(XR, y1, fmt(r1), 0, dl=500)
    els.append({"k": "T", "x": 330, "y": y1 + 66, "s": "잘못한 계산", "z": 24, "c": "red", "at": 0, "dl": 300})
    els += box(XR, y2, fmt(r1), 1) + arrow(XR - 78, XL + 78, y2, f"{INV[op1]} {fmt(k1)}", 1, "gold", dl=300) + box(XL, y2, fmt(x), 1, "gold", dl=900)
    els.append({"k": "T", "x": 330, "y": y2 + 66, "s": "거꾸로", "z": 24, "c": "gold", "at": 1, "dl": 500})
    els += box(XL, y3, fmt(x), 2, "gold") + arrow(XL + 78, XR - 78, y3, f"{op2} {fmt(k2)}", 2, "green", dl=300) + box(XR, y3, fmt(v), 2, "green", dl=900)
    els.append({"k": "T", "x": 330, "y": y3 + 66, "s": "바른 계산", "z": 24, "c": "green", "at": 2, "dl": 500})
    k = int(c.no)
    q = c.q
    q = re.sub(r"\s*어떤 수 \(\s*\)\s*바른 값 \(\s*\)\s*$", "", q).strip()
    return dict(st=(k - 1) // 10 + 1, q=q + " (어떤 수와 바른 값)", plan="① 잘못 계산한 식을 □로 쓰고 ② 거꾸로 계산해 어떤 수를 구한 뒤 ③ 바르게 계산한다",
                lines=lines, ans=f"어떤 수 {fmt(x)}, 바른 값 {fmt(v)}", chk=fmt(v), fig={"kind": "dsl", "els": els})
