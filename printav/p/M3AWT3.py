# 2학년 달력 없이 다음 달 요일 찾기 30문제 (M3A-WT3 · 초2)
from p._cal2 import *

FRAME = "eprint"
TITLE = "달력 없이 다음 달 요일 찾기"
SHORT = "다음 달 요일"
ICON = "🗓️"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:시각과 시간", "e-time"
DESC = "마지막 날의 요일을 알 때 다음 달의 날짜는? — 날짜를 메모하고 1주씩 아래로, 남은 날만큼 넘겨요(30문항)."
STAGES = {1: "며칠 뒤", 2: "1주 뒤 · 2주 뒤", 3: "몇 주 뒤", 4: "공휴일 · 기념일", 5: "두 달 뒤 · 다음 해"}

def st_of(c, k):
    n = int(c.no)
    return 1 if n <= 5 else 2 if n <= 11 else 3 if n <= 17 else 4 if n <= 23 else 5

def solve(c):
    return solve_memo(c, st_of)
