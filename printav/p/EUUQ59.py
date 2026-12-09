# 분수의 나눗셈 연산 ③ 조각 더 잘게 (EUU-Q59 · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   연산 5단계 × 20문제(아주 쉽게 · 프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_fdivops.py · 자료 p/data/EUUQ59.json.
from p._fdivops import solve_ops, data

FRAME = "concept"
TITLE = "분수의 나눗셈 연산 ③ 조각 더 잘게"
SHORT = "연산 ③ 조각 더 잘게"
ICON = "🧁"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "분자 · 분모에 나누는 수를 곱해 조각을 잘게 — 단위분수 · 크기가 같은 분수 · × 1/n · 가분수 ÷ 자연수(5단계 × 20문제, 아주 쉽게)."
SUB = "6-1 · (분수) ÷ (자연수), 나누어떨어지지 않을 때 · 5단계 × 20문제"
STAGES = {int(k): v.replace("{", "").replace("}", "") for k, v in data("EUUQ59")["stages"].items()}


def solve(c):
    return solve_ops(c, "EUUQ59", SHORT)
