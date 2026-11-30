# 2학년 표와 그래프 — 낱말 분류 (4K7TE2 · 초2)
from p._words import *

FRAME = "eprint"
TITLE = "표와 그래프 — 낱말 분류 11"
SHORT = "낱말 분류 11"
ICON = "🗂️"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:표와 그래프", "e-avg"
DESC = "국어사전의 낱말 뜻을 읽고 낱말 카드를 분류해 표로 — 센 카드마다 표시하며 세고, 합계와 차이까지."
STAGES = {1: "동물 · 식물 · 먹을거리", 2: "흉내 내는 말 · 옛 물건 · 사람", 3: "몸 · 탈것 · 악기와 날씨", 4: "세는 말 · 길 · 관계와 절기"}
NO_UNIT_FIX = True

def solve(c):
    return solve_words(c)
