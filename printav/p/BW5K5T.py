# 반비례 그래프 위의 점 200 (BW5K5T · 중1 · 권도예) — 풀이는 p/_prop.py
from p._prop import solve as _solve

FRAME = "mprint"
TITLE = "반비례 그래프 위의 점 200"
SHORT = "반비례 위의 점 200"
ICON = "📉"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "상황에서 관계식 세우기 · 관계식에 x나 y를 넣어 순서쌍의 빈칸 채우기 — 그래프 위에 점을 찍으며(200문항)."
STAGES = {1: "상황 → 관계식", 2: "x → y", 3: "y → x", 4: "좌표 여러 개"}
NO_UNIT_FIX = True

def solve(c):
    return _solve(c, bool(1))
