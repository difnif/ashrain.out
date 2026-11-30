# 달력 없이 요일 찾기(지난달 · 다음 달) — EXBPH4 · M3AWT3 공용
import re
from lib.kit import *
from lib.calendar import memo_fig, diff, WD, DAYS

DROP = r"^\(\s*\)\s*요일$"

def solve_memo(c, st_of):
    from lib.calendar import doy
    q = c.q
    m = re.search(r"(\d+)월 (\d+)일은 (.)요일입니다\. (같은 해|지난해|다음 해) (\d+)월 (\d+)일", q)
    need(m, "발문")
    m1, d1, w1, rel, m2, d2 = int(m.group(1)), int(m.group(2)), m.group(3), m.group(4), int(m.group(5)), int(m.group(6))
    feb = 29 if "29일까지" in q else 28
    if rel == "지난해":
        k = -(doy(m1, d1, feb) + (365 - doy(m2, d2, 28)))
    else:
        k = diff(m1, d1, m2, d2, feb, wrap=rel == "다음 해")
    els, lines, w2, n = memo_fig(m1, d1, w1, m2, d2, feb=feb, k=k)
    if k < 0:
        plan = "주어진 날을 메모하고 1주씩 위로(이전 날짜) 옮긴 뒤, 남은 날만큼 요일을 거꾸로 넘긴다"
    else:
        plan = "주어진 날을 메모하고 1주씩 아래로(다음 날짜) 옮긴 뒤, 남은 날만큼 요일을 넘긴다"
    return dict(st=st_of(c, k), plan=plan, lines=lines, ans=f"{w2}요일", chk=w2, fig={"kind": "dsl", "els": els, "must": 1})
