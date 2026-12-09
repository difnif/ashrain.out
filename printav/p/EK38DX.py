# 분수의 나눗셈 연산 ① 자연수 ÷ 자연수 (EK3-8DX · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   연산 5단계 × 20문제(아주 쉽게 · 프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_fdivops.py · 자료 p/data/EK38DX.json.
from p._fdivops import solve_ops, data

FRAME = "concept"
TITLE = "분수의 나눗셈 연산 ① 자연수 ÷ 자연수"
SHORT = "연산 ① 자연수 ÷ 자연수"
ICON = "🍰"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "몫을 분수로 — 1 ÷ (자연수) · 작은 수 ÷ 큰 수 · 큰 수 ÷ 작은 수 → 가분수 · 가분수와 대분수로(5단계 × 20문제, 아주 쉽게)."
SUB = "6-1 · 몫을 분수로 나타내기 · 5단계 × 20문제"
STAGES = {int(k): v.replace("{", "").replace("}", "") for k, v in data("EK38DX")["stages"].items()}


def solve(c):
    return solve_ops(c, "EK38DX", SHORT)
