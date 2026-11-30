# 빼빼로데이 수학 · 3학년 (DNJ-RFQ · 초3 · 들이와 무게 · 그림그래프) — 컨셉 문제 초등부 · 공용 p/_ppr.py
from p._ppr import *

FRAME = "concept"
TITLE = "빼빼로데이 수학 · 3학년"
SHORT = "빼빼로데이 3학년"
ICON = "🍪"
GRADE, LEVEL, UNIT = "초3", "초등", "e3-2:들이와 무게"
DESC = "11월 11일 빼빼로데이 이야기로 들이와 무게 · 그림그래프 — 25문항(심화 · 융합 포함), 물음마다 한 줄씩 풀고 지도 포인트로 확인해요."
STAGES = {1: "들이와 무게", 2: "그림그래프", 3: "융합"}
_U = {v: k for k, v in STAGES.items()}
solve = make_solve("DNJRFQ", lambda unit, no: _U.get(unit, 3))
