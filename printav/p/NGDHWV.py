# 분수의 나눗셈 긴 문장제 2판 (NGD-HWV · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   연산 ① ~ ④ 유형 25문제씩, 문장 길이 5단계 × 20. 공용 p/_fdivlong.py · 자료 p/data/NGDHWV.json.
from p._fdivlong import solve_long, data

FRAME = "concept"
TITLE = "분수의 나눗셈 긴 문장제 2판"
SHORT = "긴 문장제 2판"
ICON = "📜"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "계산은 연산 프린트처럼 쉽게, 문장은 점점 길게 — 두 줄 · 세 줄 · 필요 없는 수 · 수를 말로 · 긴 이야기(5단계 × 20문제, 연산 ① ~ ④ 25문제씩)."
SUB = "6-1 · 연산 ① ~ ④를 긴 문장으로 · 문장 길이 5단계 × 20문제"
STAGES = {int(k): v for k, v in data("NGDHWV")["stages"].items()}


def solve(c):
    return solve_long(c, "NGDHWV", "긴 문장제")
