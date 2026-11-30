# 연습 테스트 1회 (C67-ZYB · 초2 · 고려대 전국 수학학력평가 대비) — 컨셉 문제 초등부
#   30문항(1 ~ 25 보기 고르기 · 26 ~ 30 단답) · 정답지 풀이 그대로 + 함정 → 확인. 단계 = 단원(네 자리 수 · 곱셈구구 …).
from p._kut import *

FRAME = "concept"
TITLE = "학력평가 대비 연습 테스트 1회"
SHORT = "연습 테스트 1회"
ICON = "🥇"
GRADE, LEVEL, UNIT = "초2", "초등", "e2-2:곱셈구구"
DESC = "고려대 전국 수학학력평가 초2 대비 — 30문항(보기 25 · 단답 5), 정답지 풀이 그대로 한 줄씩, 함정까지 확인해요."
STAGES = TEST_STAGES
_B = None

def solve(c):
    global _B
    if _B is None:
        _B = kut_blocks("C67ZYB", 1)
    return solve_kut(c, _B, mode="test", mask=MASK)

# 그림 파일 속 학생 이름(표의 칸) → 이름 자리 — (행, 열, 글)
MASK = {"5": [(0, 3, "＿＿")], "22": [(1, 0, "＿＿(번)")]}
