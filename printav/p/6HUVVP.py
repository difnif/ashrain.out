# 긴 문장제 2판 — 식 보고 빈칸 채우기 (6HU-VVP · 초6 · 6-1 분수의 나눗셈) — 컨셉 문제 초등부
#   긴 문장제 2판(NGD-HWV)과 같은 글, 단계 안에서 순서만 섞음. 공용 p/_fdivfill.py · 자료 p/data/6HUVVP.json.
from p._fdivfill import solve_fill, data

FRAME = "concept"
TITLE = "긴 문장제 2판 — 식 보고 빈칸 채우기"
SHORT = "빈칸 채우기 2판"
ICON = "🧩"
GRADE, LEVEL, UNIT = "초6", "초등", "e6-1:분수의 나눗셈"
DESC = "식을 먼저 보고 긴 문장의 나눌 양 · 나누는 수(수 · 말 · 요일) · 답 자리를 채워요 — 긴 문장제 2판보다 먼저(5단계 × 20문제)."
SUB = "6-1 · 긴 문장제의 식을 먼저 보고 문제의 빈칸 채우기 · 5단계 × 20문제"
STAGES = {int(k): v for k, v in data("6HUVVP")["stages"].items()}


def solve(c):
    return solve_fill(c, "6HUVVP", "빈칸 채우기")
