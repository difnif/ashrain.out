# 2학년 달력 없이 지난달 요일 찾기 30문제 (EXB-PH4 · 초2)
from p._cal2 import *

FRAME = "eprint"
TITLE = "달력 없이 지난달 요일 찾기"
SHORT = "지난달 요일"
ICON = "🗓️"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:시각과 시간", "e-time"
DESC = "1일이 무슨 요일인지 알 때 지난달의 날짜는? — 날짜를 메모하고 1주씩 위로, 남은 날만큼 거꾸로(30문항)."
STAGES = {1: "1일의 바로 전날", 2: "1주 안쪽", 3: "몇 주 거슬러", 4: "중간 날짜에서 거슬러", 5: "공휴일 · 2월 · 지난해"}

def st_of(c, k):
    n = int(c.no)
    return 1 if n <= 3 else 2 if n <= 8 else 3 if n <= 16 else 4 if n <= 24 else 5

def solve(c):
    return solve_memo(c, st_of)
