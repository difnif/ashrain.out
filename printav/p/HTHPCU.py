# 분수의 나눗셈 연산 ④ 대분수 ÷ 자연수 (HTH-PCU · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   연산 5단계 × 20문제(아주 쉽게 · 프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_fdivops.py · 자료 p/data/HTHPCU.json.
from p._fdivops import solve_ops, data

FRAME = "concept"
TITLE = "분수의 나눗셈 연산 ④ 대분수 ÷ 자연수"
SHORT = "연산 ④ 대분수 ÷ 자연수"
ICON = "🎂"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "대분수는 먼저 가분수로 — 바꾸기 · 나누어떨어질 때 · 안 떨어질 때 · 자연수 · 분수 부분 따로(5단계 × 20문제, 아주 쉽게)."
SUB = "6-1 · 대분수를 가분수로 바꿔 나누기 · 5단계 × 20문제"
STAGES = {int(k): v.replace("{", "").replace("}", "") for k, v in data("HTHPCU")["stages"].items()}


def solve(c):
    return solve_ops(c, "HTHPCU", SHORT)
