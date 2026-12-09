# 약분 연습 ① 진분수 약분 (WTE-QPA · 초5 · 5-1 약분과 통분) — 컨셉 문제 초등부
#   5단계 × 20문제(프린트 1 · 2단계는 흐린 글씨 중간 식). 공용 p/_reduce.py · 자료 p/data/WTEQPA.json.
from p._reduce import solve_reduce, data

FRAME = "concept"
TITLE = "약분 연습 ① 진분수 약분"
SHORT = "약분 ① 진분수"
ICON = "✂️"
GRADE, LEVEL, UNIT = "초5", "초등", "e5-1:약분과 통분"
DESC = "분자 · 분모를 최대공약수로 나눠 기약분수로 — ÷ 2 · ÷ 3 · ÷ 5부터 최대공약수 찾기 · 조금 큰 수까지(5단계 × 20문제)."
SUB = "5-1 약분과 통분 · 기약분수로 나타내기 · 5단계 × 20문제"
STAGES = {int(k): v for k, v in data("WTEQPA")["stages"].items()}


def solve(c):
    return solve_reduce(c, "WTEQPA", SHORT)
