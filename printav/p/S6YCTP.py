# 층층 물탱크와 시계 원판 10 (S6Y-CTP · 초2 · 들이 · 시각과 시간) — 컨셉 문제 초등부
#   탱크의 층(액체마다 L) ↔ 시계 원판의 칸(분): 30 L = 5분 = 원판 숫자 한 칸, 360 L = 60분 = 한 바퀴.
#   판서: 층마다 「L ÷ 30 = 칸 → 칸 × 5 = 분 → 시작 ~ 끝 시각」(lib/elemcheck 로 검산 · 시각은 앞 층이 끝난 시각에서 이어지는지도 확인).
#   답: 층마다 걸린 시간(분)과 마지막 시각을 칸으로 채점, 원판 나누어 칠하기는 해설과 견주어 스스로 확인.
import re
from lib.kit import *
from lib.core import join_lines
from lib.elemcheck import eq_check

FRAME = "concept"
TITLE = "층층 물탱크와 시계 원판 10"
SHORT = "물탱크와 시계 원판"
ICON = "🛢️"
GRADE, LEVEL, UNIT = "초2", "초등", "e2-2:시각과 시간"
DESC = "액체가 층층이 쌓인 물탱크를 시계 원판으로 — 30 L = 5분 = 숫자 한 칸, 360 L = 한 바퀴. 층마다 걸린 시간과 시각을 구하고 원판을 나누어요(10문항)."
STAGES = {1: "탱크 → 원판", 2: "원판 → 탱크", 3: "생각 키우기"}
TOPIC = {"탱크→원판": 1, "원판→탱크": 2, "생각 키우기": 3}

def hm(s):
    m = re.fullmatch(r"(\d+)시(?: (\d+)분)?", s.strip())
    need(m, f"시각 {s}")
    return int(m.group(1)) * 60 + int(m.group(2) or 0)

def solve(c):
    parts = [p.strip() for p in c.ans0.split(" / ")]
    extra = [p for p in parts if not re.search(r"\d+ L · \d+분", p)]
    layers = []
    for p in parts:
        m = re.fullmatch(r"(\S+) (\d+) L · (\d+)분 · (.+?) ~ (.+)", p)
        if m:
            layers.append((m.group(1), int(m.group(2)), int(m.group(3)), m.group(4), m.group(5)))
    need(layers, "층")
    lines, prev = [], None
    for name, l, mi, t0, t1 in layers:
        need(l * 5 == mi * 30, f"{name} {l} L ↔ {mi}분")
        need(hm(t1) - hm(t0) == mi, f"{name} 시각 {t0} ~ {t1}")
        if prev is not None:
            need(hm(t0) == prev, f"{name} 시작 시각")
        prev = hm(t1)
        k = l // 30 if l % 30 == 0 else None
        s = (f"{name} {l} L → {l} ÷ 30 = {k}칸 → {k} × 5 = {mi}분" if k else f"{name} {l} L → {l} ÷ 6 = {mi}분")
        lines.append(L(s, f"{t0} ~ {t1}"))
    for s in extra:
        lines.append(L(c.text(s), nc=True))
    for ln in lines:
        n, bad, _ = eq_check(ln["s"])
        c.P.checks += n
        need(not bad, f"계산 {bad}")
        ln["_nc"] = 1
    tot = sum(x[1] for x in layers)
    stem = [c.text(l.s) for l in c.x.lines() if l.s.strip() and not re.fullmatch(r"[\d\s()L]+", l.s.strip()) and "다음 쪽에 계속" not in l.s]
    need(stem, "발문")
    fig = c.fig()
    if fig:
        fig["must"] = 1
    st = TOPIC.get(c.topic, 3)
    a = {"k": "multi", "parts": [{"l": f"{x[0]}", "k": "int", "v": x[2], "u": "분"} for x in layers] + [{"l": "끝나는 시각", "k": "txt", "v": [layers[-1][4]], "x": 1}]}
    ans = " · ".join(f"{x[0]} {x[2]}분" for x in layers) + f" · {layers[0][3]} ~ {layers[-1][4]}"
    return dict(st=st, q=join_lines(stem), plan="30 L = 5분 = 원판 숫자 한 칸(360 L = 60분 = 한 바퀴) — 층마다 L를 30으로 나눈 칸 수 × 5분, 앞 층이 끝난 시각에서 이어 세요",
                lines=lines, ans=ans, chk=False, fig=fig,
                cs=dict(lv="하" if st == 1 else "중" if st == 2 else "상", cat="2-2 시각과 시간 · 3-2 들이", ty=STAGES[st], sp=f"모두 {tot} L",
                        a=a, check="한 바퀴 확인 — 층의 칸 수를 모두 더하면 " + f"{tot // 30 if tot % 30 == 0 else '?'}칸, 원판을 다 나누면 처음 자리로 돌아와야 해요(360 L = 12칸 = 60분)"))
