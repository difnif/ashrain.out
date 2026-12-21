# 일차방정식의 활용 1 — 유형 익히기 24 (9YF-6A4 · 중1 · 중1-1 문자와 식 · 2026-12-21) — 겨울방학 숙제 7종의 4번째
#   문항 자료 p/data/9YF6A4.json — 프린트 생성기에서 옮김(이름 없음). 그림은 p/_eqbal.py.
from p._eqbal import problems

FRAME = "mprint"
TITLE = "일차방정식의 활용 1 — 유형 익히기 24"
SHORT = "방정식 활용 유형 24"
ICON = "🧩"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-eqx"
DESC = "구하는 것을 x로 놓고 문장을 식으로 — 수 → 개수 · 가격 · 나이 → 나누어 주기 → 도형 → 거리 · 속력 · 시간 → 비율 · 일. 저울에 식을 올려 한 줄씩 풀어요. 24문항."
STAGES = {1: "수에 관한 문제", 2: "개수 · 가격 · 나이", 3: "나누어 주기 · 끈 나누기", 4: "도형", 5: "거리 · 속력 · 시간", 6: "비율 · 일"}
THUMB = "9"

def items(P):
    return problems(P, "9YF6A4")
