# 수직선 방향 찾기 120 (SNK-UPU · 중1-1 유리수의 덧셈과 뺄셈) — 처음 수(●)에서 출발, 가운데 연산과 둘째 수의 부호가 방향을 정한다
#   +(양수) · −(음수) → 오른쪽 / +(음수) · −(양수) → 왼쪽. 그림: 수직선 위 처음 수 → 화살표(얼마만큼) → 도착한 수.
import re
from fractions import Fraction as Fr
from lib.kit import *

FRAME = "mprint"
TITLE = "수직선 방향 찾기 120"
SHORT = "수직선 방향 120"
ICON = "↔️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:정수와 유리수", "m-int"
DESC = "수직선에서 처음 수(●)에서 출발해 오른쪽 · 왼쪽 중 어디로 가는지 — 정수 · 소수 · 분수의 덧셈과 뺄셈(120문항)."
STAGES = {1: "두 정수의 덧셈", 2: "두 정수의 뺄셈", 3: "덧셈 · 뺄셈 섞기", 4: "소수가 있는 덧셈 · 뺄셈", 5: "분수가 있는 덧셈 · 뺄셈", 6: "종합(정수 · 소수 · 분수)"}
NUM = r"[+\-−]?\d+(?:\.\d+)?(?:/\d+)?"

def show(tok, paren=True):
    """「+5/6」 → (+{5/6}) · 「-3.4」 → (−3.4) · 「0」 → 0"""
    t = tok.replace("-", "−")
    m = re.fullmatch(r"([+−]?)(\d+)/(\d+)", t)
    if m:
        t = f"{m.group(1)}{{{m.group(2)}/{m.group(3)}}}"
    return f"({t})" if paren and t[0] in "+−" else t

def mag(tok):
    t = tok.lstrip("+-−")
    m = re.fullmatch(r"(\d+)/(\d+)", t)
    return f"{{{m.group(1)}/{m.group(2)}}}" if m else t

def fmt(v, kind):
    s = "+" if v > 0 else "−" if v < 0 else ""
    a = abs(v)
    if a.denominator == 1:
        body = str(a.numerator)
    elif kind == "dec":
        body = f"{float(a):.4f}".rstrip("0").rstrip(".")
    else:
        body = f"{{{a.numerator}/{a.denominator}}}"
    return s + body

def solve(c):
    n = int(c.no)
    st = (n - 1) // 20 + 1
    R = c.x.R
    sp = sorted(R.spans, key=lambda s: (round(s.cy / 4), s.x0))
    t = " ".join(s.t for s in sp)
    m = re.search(r"(\(%s\)|0)\s*([+\-−])\s*\((%s)\)" % (NUM, NUM), t)
    need(m, f"식 읽기: {t!r}")
    a_t = m.group(1).strip("()")
    op, b_t = m.group(2).replace("-", "−"), m.group(3)
    A, B = Fr(a_t.replace("−", "-")), Fr(b_t.replace("−", "-"))
    kind = "frac" if "/" in a_t + b_t else "dec" if "." in a_t + b_t else "int"
    step = B if op == "+" else -B
    E = A + step
    right = step > 0
    pos = B > 0
    verb = "더하면" if op == "+" else "빼면"
    lines = [L(f"처음 수 {show(a_t, False)}에서 출발", "●가 서 있는 곳 — 출발점일 뿐 방향은 아직 몰라요", nc=True),
             L(f"{op} {show(b_t)} → {'양수' if pos else '음수'}를 {verb} {'오른쪽' if right else '왼쪽'}으로 {mag(b_t)}만큼",
               "+(양수) · −(음수)는 오른쪽, +(음수) · −(양수)는 왼쪽", nc=True),
             L(f"{show(a_t)} {op} {show(b_t)} = {fmt(E, kind)}", "도착한 곳")]
    ans = "오른쪽" if right else "왼쪽"
    # 그림 — 수직선
    lo = int(min(A, E, 0)) - 1 - (1 if min(A, E, 0) < 0 and min(A, E, 0) != int(min(A, E, 0)) else 0)
    hi = int(max(A, E, 0)) + 1 + (1 if max(A, E, 0) > 0 and max(A, E, 0) != int(max(A, E, 0)) else 0)
    lo, hi = min(lo, -2), max(hi, 2)
    els, X = numline(lo, hi, y=420, x0=50, x1=610, z=24 if hi - lo > 12 else 28)
    y = 420
    els.append({"k": "D", "x": X(A), "y": y, "r": 11, "f": "red"})
    els.append({"k": "T", "x": X(A), "y": y - 40, "s": fmt(A, kind) if A else "0", "z": 30, "c": "red"})
    col = "blue" if right else "green"
    els.append({"k": "L", "x": X(A), "y": y - 96, "x2": X(E), "y2": y - 96, "c": col, "sw": 6, "ar": 1, "at": 1})
    els.append({"k": "L", "x": X(A), "y": y - 70, "x2": X(A), "y2": y - 112, "c": col, "sw": 3, "at": 1})
    els.append({"k": "T", "x": (X(A) + X(E)) / 2, "y": y - 124, "s": f"{'오른쪽' if right else '왼쪽'} {mag(b_t)}만큼", "z": 30, "c": col, "at": 1})
    els.append({"k": "D", "x": X(E), "y": y, "r": 11, "f": "gold", "at": 2})
    els.append({"k": "T", "x": X(E), "y": y + 96, "s": fmt(E, kind) if E else "0", "z": 30, "c": "gold", "at": 2})
    q = f"{show(a_t) if a_t != '0' else '0'} {op} {show(b_t)}의 계산에서, 수직선 위 처음 수(●)에서 {mag(b_t)}만큼 왼쪽과 오른쪽 중 어느 쪽으로 이동하나요?"
    plan = "가운데 연산 기호와 둘째 수의 부호를 함께 봐요 — +(양수) · −(음수) → 오른쪽 · +(음수) · −(양수) → 왼쪽"
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, fig={"kind": "dsl", "els": els, "must": 1})
