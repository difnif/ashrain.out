# 식 A, B, C를 넣어 계산하기 5단계 100 (HBK-HXX · 중1 · 중1-1 문자와 식 · 2026-12-14)
#   주어진 A, B(, C)로 2A + 3B · 5A − 2B + 3C 를 계산. 문항 자료 p/data/HBKHXX.json — 프린트 생성기에서 옮김(이름 없음).
#   판서: (5단계는 A, B, C 먼저 모으기) → 괄호째 넣기 → 두 항에 곱하기 → (…)x + (…) → 답. 그림은 p/_lincoef.py.
from p._lincoef import problems

FRAME = "mprint"
TITLE = "식 A, B, C를 넣어 계산하기 5단계 100"
SHORT = "식 A, B, C 넣어 계산 100"
ICON = "🔤"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = ("A = 2x + 3처럼 주어진 식을 괄호째 넣고, 괄호 앞의 수를 두 항에 곱하는 화살표와 형광펜으로 (…)x + (…)에 모아요. "
        "kA + mB → kA − mB → A, B, C 세 식 → 분수배 → 괄호로 묶인 식(A, B, C 먼저 모으기). 100문항.")
STAGES = {1: "kA + mB — 더하기", 2: "kA − mB — 빼기", 3: "A, B, C 세 식", 4: "분수배 — {1/2}A + {1/3}B", 5: "괄호로 묶인 식 — 먼저 모으기"}
THUMB = "41"

def items(P):
    return problems(P, "HBKHXX", lambda d: "paren")
