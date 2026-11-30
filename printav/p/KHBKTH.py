# 빼빼로데이 수학 · 4학년 (KHB-KTH · 초4 · 꺾은선그래프 · 다각형) — 컨셉 문제 초등부 · 공용 p/_ppr.py
from p._ppr import *

FRAME = "concept"
TITLE = "빼빼로데이 수학 · 4학년"
SHORT = "빼빼로데이 4학년"
ICON = "🎁"
GRADE, LEVEL, UNIT = "초4", "초등", "e4-2:꺾은선그래프"
DESC = "11월 11일 빼빼로데이 이야기로 꺾은선그래프 · 다각형 — 25문항(심화 · 융합 포함), 물음마다 한 줄씩 풀고 지도 포인트로 확인해요."
STAGES = {1: "꺾은선그래프", 2: "다각형", 3: "융합"}
_U = {v: k for k, v in STAGES.items()}
solve = make_solve("KHBKTH", lambda unit, no: _U.get(unit, 3))
