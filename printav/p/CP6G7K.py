# 약분 연습 ② 가분수 약분 → 대분수 (CP6-G7K · 초5 · 5-1 약분과 통분) — 컨셉 문제 초등부
#   5단계 × 20문제(프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_reduce.py · 자료 p/data/CP6G7K.json.
from p._reduce import solve_reduce, data

FRAME = "concept"
TITLE = "약분 연습 ② 가분수 약분 → 대분수"
SHORT = "약분 ② 가분수 → 대분수"
ICON = "✂️"
GRADE, LEVEL, UNIT = "초5", "초등", "e5-1:약분과 통분"
DESC = "가분수를 약분해서 기약분수로, 그다음 대분수로(5단계 × 20문제)."
SUB = "5-1 약분과 통분 · 약분한 다음 대분수로 · 5단계 × 20문제"
STAGES = {int(k): v for k, v in data("CP6G7K")["stages"].items()}


def solve(c):
    return solve_reduce(c, "CP6G7K", SHORT)
