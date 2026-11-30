# 색칠한 부분의 둘레와 넓이 ③ 110 (V2P-FHV · 중1-2 원과 부채꼴 · 김소현) — 유형마다 예제(흐린 글씨) 1 + 혼자 풀기 4, 문항마다 (1) 둘레 (2) 넓이
#   풀이는 세 장이 함께 쓰는 p/_shade.py(유형별 식 · 등록 정보의 답과 맞춰 보기).
from p._shade import solve as _solve

FRAME = "mprint"
TITLE = "색칠한 부분의 둘레와 넓이 ③ 110"
SHORT = "색칠한 부분 ③ 110"
ICON = "🍕"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-2:평면도형", "m-sector"
DESC = "부채꼴과 중심각 — 부채꼴 고리 · 선풍기 날개 · 과녁 · 계단 · 팩맨 · 돌린 반원의 둘레와 넓이(110문항)."
ORDER = ['부채꼴 고리', '중심각이 큰 부채꼴 고리 (빈 곳의 각)', '부채꼴 속 반원', '양 끝이 둥근 부채꼴 고리', '선풍기 날개', '엇갈려 색칠한 과녁', '부채꼴 계단', '팩맨 모양', '구멍 뚫린 물방울', '돌린 반원', '삼각형 세 꼭짓점의 부채꼴']
STAGES = {i + 1: s for i, s in enumerate(ORDER)}

def solve(c):
    return _solve(c, ORDER)
