# 분수의 나눗셈 연산 ② 분자만 나누기 (UMB-ND5 · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   연산 5단계 × 20문제(아주 쉽게 · 프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_fdivops.py · 자료 p/data/UMBND5.json.
from p._fdivops import solve_ops, data

FRAME = "concept"
TITLE = "분수의 나눗셈 연산 ② 분자만 나누기"
SHORT = "연산 ② 분자만 나누기"
ICON = "🍪"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "분모는 그대로, 분자만 나눠요 — ÷ 2 · ÷ 3부터 조금 큰 수 · 가분수 ÷ 자연수까지(5단계 × 20문제, 아주 쉽게)."
SUB = "6-1 · (분수) ÷ (자연수), 분자가 나누어떨어질 때 · 5단계 × 20문제"
STAGES = {int(k): v.replace("{", "").replace("}", "") for k, v in data("UMBND5")["stages"].items()}


def solve(c):
    return solve_ops(c, "UMBND5", SHORT)
