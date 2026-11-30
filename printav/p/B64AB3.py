# 5학년 소수의 곱셈 — 세로셈 따라 쓰기 200문제 (B64-AB3 · 초5) — 자연수처럼 곱하고, 소수점 아래 자리 수를 더해 소수점 찍기
import re
from lib.kit import *
from lib import decmul

FRAME = "eprint"
TITLE = "소수의 곱셈 — 세로셈 따라 쓰기 200문제"
SHORT = "소수의 곱셈 세로셈 200"
ICON = "✖️"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-2:소수의 곱셈", "e-dmul"
DESC = "오른쪽 끝을 맞춰 자연수처럼 곱한 뒤, 두 수의 소수점 아래 자리 수를 더한 만큼 오른쪽부터 세어 소수점을 찍어요(200문항)."
STAGES = {1: "(1보다 큰 소수) × (자연수)", 2: "(소수) × (자연수) — 받아올림", 3: "(소수 두 자리 수) × (자연수)", 4: "(자연수) × (1보다 작은 소수)",
          5: "(1보다 작은 소수) × (1보다 작은 소수)", 6: "(1보다 큰 소수) × (1보다 작은 소수)", 7: "(소수 두 자리 수) × (1보다 작은 소수)",
          8: "(1보다 큰 소수) × (1보다 큰 소수) — 두 줄 곱"}
PAGE_ST = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 8, 8]
THUMB = "37-1"

def solve(c):
    m = re.search(r"([\d.]+) × ([\d.]+)", c.q)
    need(m, "식")
    sa, sb = m.group(1), m.group(2)
    blk = int(c.no.split("-")[0])
    st = PAGE_ST[(blk - 1) // 2]
    els, R = decmul.fig(sa, sb, at_mul=1, at_cnt=2, at_pt=3)
    need(R["ans"] == c.ans0, f"답 {R['ans']} · {c.ans0}")
    da, db = decmul.parts(sa)[0], decmul.parts(sb)[0]
    A, B, P, k = R["A"], R["B"], R["P"], R["k"]
    lines = [L(f"{sa} → {A}, {sb} → {B}", "소수점을 떼고 자연수처럼", nc=True)]
    if len(R["rows"]) > 1:
        parts_ = " + ".join(f"{v * 10 ** i}" for v, i in R["rows"])
        lines.append(L(f"{A} × {B} = {parts_} = {P}", "두 줄로 곱해 더하기"))
    else:
        lines.append(L(f"{A} × {B} = {P}", "자연수의 곱셈"))
    lines.append(L(f"소수점 아래 자리 수: {R['ka']} + {R['kb']} = {k}자리", "두 수의 소수점 아래 자리 수를 더해요"))
    memo = "곱의 오른쪽 끝부터 세어 소수점 찍기"
    if R["pad"]:
        memo = f"자리가 모자라 앞에 0을 {R['pad']}개 채워요"
    elif R["cut"]:
        memo = "소수점 아래 끝자리 0은 지워요"
    lines.append(L(f"{P} → 오른쪽부터 {k}자리 → {R['ans']}", memo, nc=True))
    return dict(st=st, q=f"{sa} × {sb}를 세로셈으로 계산하시오." if False else jo(f"{sa} × {sb}", "을를") + " 세로셈으로 계산하시오.",
                plan="자연수처럼 곱하고, 두 수의 소수점 아래 자리 수를 더한 만큼 곱의 오른쪽부터 세어 소수점을 찍는다",
                lines=lines, ans=R["ans"], fig={"kind": "dsl", "els": els})
