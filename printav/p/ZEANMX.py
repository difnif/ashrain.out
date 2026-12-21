# 분수 꼴 일차식과 두 식 A, B 36 (ZEA-NMX · 중1 · 중1-1 문자와 식 · 2026-12-21) — 겨울방학 숙제 7종의 6번째
#   문항 자료 p/data/ZEANMX.json — 프린트 생성기에서 옮김(이름 없음). 그림은 p/_eqbal.py.
from p._eqbal import problems

FRAME = "mprint"
TITLE = "분수 꼴 일차식과 두 식 A, B 36"
SHORT = "분수 꼴 · A, B 36"
ICON = "➗"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = "식을 계산할 때는 분모를 끝까지, 방정식은 양변에 곱해 없애기 — 분수 계수 → 통분해서 더하기 → 분수 꼴 빼기 → A, B 자리에 식 넣기 → 계수 비교 → 분수 방정식. 36문항."
STAGES = {1: "분수 계수 모으기", 2: "통분해서 더하기 — 분모는 끝까지", 3: "분수 꼴 빼기 — 분자 전체에 −", 4: "A, B 자리에 식을 괄호째", 5: "계수 비교 — 빼기를 조심", 6: "이번엔 방정식 — 분모를 없애도 돼요"}
THUMB = "7"

def items(P):
    return problems(P, "ZEANMX")
