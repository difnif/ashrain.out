# 빼빼로데이 수학 · 2학년 (WRB-CKF · 초2 · 표와 그래프 · 규칙 찾기) — 컨셉 문제 초등부 · 공용 p/_ppr.py
from p._ppr import *

FRAME = "concept"
TITLE = "빼빼로데이 수학 · 2학년"
SHORT = "빼빼로데이 2학년"
ICON = "🍫"
GRADE, LEVEL, UNIT = "초2", "초등", "e2-2:표와 그래프"
DESC = "11월 11일 빼빼로데이 이야기로 표와 그래프 · 규칙 찾기 — 25문항(심화 · 융합 포함), 물음마다 한 줄씩 풀고 지도 포인트로 확인해요."
STAGES = {1: "표와 그래프", 2: "규칙 찾기", 3: "융합"}
_U = {v: k for k, v in STAGES.items()}
solve = make_solve("WRBCKF", lambda unit, no: _U.get(unit, 3))
