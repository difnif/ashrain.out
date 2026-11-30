# 둘레와 넓이 100 — 입체도형의 색칠한 면 (3JP-2ZU · 초5 · 박러비) — 풀이는 p/_perim.py
from p._perim import solve as _solve

FRAME = "eprint"
TITLE = "둘레와 넓이 100 — 입체도형의 색칠한 면"
SHORT = "둘레와 넓이 · 입체 면"
ICON = "🎁"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-1:다각형의 둘레와 넓이", "e-poly5"
DESC = "입체도형에서 색칠한 면(직사각형 · 삼각형 · 대각선으로 나눈 반쪽)의 둘레와 넓이 — 그 면의 길이만 골라 쓰기, 낱말도(100문항)."
STAGES = {1: "직육면체 · 정육면체 면", 2: "삼각형 면", 3: "옆 직사각형 · 대각선 삼각형", 4: "낱말 — 모서리 · 면 · 꼭짓점"}

def st_of(t):
    return 4 if t == "낱말" else 1 if ("직육면체" in t or "정육면체" in t) else 2 if t.startswith("삼각형") else 3

def solve(c):
    return _solve(c, st_of)
