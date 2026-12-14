# 일차식의 덧셈과 뺄셈 5단계 200 (WMS-SH4 · 중1 · 중1-1 문자와 식 · 2026-12-11)
#   프린트: 한 쪽 16문제 · 흐린 글씨 없음. 문항 자료 p/data/WMSSH4.json — 프린트 생성기에서 옮김(이름 없음).
#   그림(p/_lincoef.py): 괄호 앞의 수 → 위 화살표(x의 계수) · 아래 화살표(상수항) → 형광펜 · 밑줄 → (…)x + (…) → 답.
#   그림 없는 문항: 4단계 통분(분수꼴 두 식) · 4단계 x/3 꼴 · 5단계 중괄호 · 5단계 분수 세 덩어리 — 판서만.
from p._lincoef import problems

FRAME = "mprint"
TITLE = "일차식의 덧셈과 뺄셈 5단계 200"
SHORT = "일차식 덧셈 · 뺄셈 200"
ICON = "✏️"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:문자와 식", "m-expr"
DESC = ("동류항은 계수끼리만 — 괄호 앞의 수를 x의 계수와 상수항에 두 번 곱하는 화살표, x항 · 상수항 형광펜과 밑줄로 (…)x + (…) 한 줄에 모아요. "
        "동류항 모으기 → 괄호 풀기(−는 부호를 모두 바꾸기) → 분배법칙 · ÷ 수 → 분수가 있는 일차식 → 괄호 여러 개 · 중괄호 · 식 대입. 200문항.")
STAGES = {1: "동류항끼리 모으기", 2: "괄호 풀고 더하기 · 빼기", 3: "수 × 괄호 · 일차식 ÷ 수", 4: "분수가 있는 일차식", 5: "종합 — 괄호 여러 개 · 중괄호 · 식 대입"}
THUMB = "41"

def _kind(d):
    k = d["kind"]
    if k == "mono" and d["st"] == 1:
        return "mono"
    if k in ("paren", "cfrac", "paren3", "AB") and d["parts"]:
        return "paren"
    return None

def items(P):
    return problems(P, "WMSSH4", _kind)
