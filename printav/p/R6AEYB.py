# 일차방정식 풀기 48 (R6A-EYB · 중1 · 중1-1 문자와 식 · 2026-12-21) — 겨울방학 숙제 7종의 3번째
#   문항 자료 p/data/R6AEYB.json — 프린트 생성기에서 옮김(이름 없음). 그림은 p/_eqbal.py.
from p._eqbal import problems

FRAME = "mprint"
TITLE = "일차방정식 풀기 48"
SHORT = "일차방정식 풀기 48"
ICON = "⚖️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-eq1"
DESC = "저울 양쪽의 식이 한 줄마다 바뀌어요 — 등식의 성질 → 이항 → 양변의 x → 괄호 → 소수 · 분수 계수 → 종합. 48문항."
STAGES = {1: "등식의 성질", 2: "이항 — 부호 바꿔 옮기기", 3: "x는 왼쪽, 수는 오른쪽", 4: "괄호가 있는 방정식", 5: "소수 · 분수 계수", 6: "종합 — 활용으로 가는 다리"}
THUMB = "18"

def items(P):
    return problems(P, "R6AEYB")
