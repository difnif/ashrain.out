# 일차방정식의 활용 2 — 도전 16 (J2U-RUJ · 중1 · 중1-1 문자와 식 · 2026-12-21) — 겨울방학 숙제 7종의 7번째
#   문항 자료 p/data/J2URUJ.json — 프린트 생성기에서 옮김(이름 없음). 그림은 p/_eqbal.py.
from p._eqbal import problems

FRAME = "mprint"
TITLE = "일차방정식의 활용 2 — 도전 16"
SHORT = "방정식 활용 도전 16"
ICON = "🏔️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-eqx"
DESC = "한 걸음 더 들어간 활용 — 자리 숫자 · 과부족 → 도형 · 열차 → 따라잡기 · 농도 → 정가 · 증감 · 일 · 시계. 16문항."
STAGES = {1: "수 · 나이 · 나누기", 2: "도형 · 거리", 3: "따라잡기 · 농도", 4: "가격 · 증감 · 일 · 시계"}
THUMB = "8"

def items(P):
    return problems(P, "J2URUJ")
