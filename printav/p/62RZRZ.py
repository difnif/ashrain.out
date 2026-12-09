# 약분 연습 ③ 가분수 약분 → 자연수 (62R-ZRZ · 초5 · 5-1 약분과 통분) — 컨셉 문제 초등부
#   5단계 × 20문제(프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_reduce.py · 자료 p/data/62RZRZ.json.
from p._reduce import solve_reduce, data

FRAME = "concept"
TITLE = "약분 연습 ③ 가분수 약분 → 자연수"
SHORT = "약분 ③ 가분수 → 자연수"
ICON = "✂️"
GRADE, LEVEL, UNIT = "초5", "초등", "e5-1:약분과 통분"
DESC = "약분하면 분모가 1 — 자연수가 되는 가분수(5단계 × 20문제)."
SUB = "5-1 약분과 통분 · 약분하면 자연수가 되는 가분수 · 5단계 × 20문제"
STAGES = {int(k): v for k, v in data("62RZRZ")["stages"].items()}


def solve(c):
    return solve_reduce(c, "62RZRZ", SHORT)
