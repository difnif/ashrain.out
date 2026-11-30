# 시계로 미리 만나는 각도 (BT7-T6U · 초2) — 1분에 6씩 · 긴바늘 5분에 숫자 한 칸 · 짧은바늘 1시간에 30
import re
from lib.kit import *

FRAME = "eprint"
THUMB = "13"
TITLE = "시계로 미리 만나는 각도"
SHORT = "시계 각도 준비"
ICON = "🕐"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:시각과 시간", "e-time"
DESC = "1분에 6씩 · 숫자 한 칸 30 · 한 바퀴 360 — 물 · 꿀 · 모래로 시계 한 바퀴를 360으로 나누는 감각을 먼저 익혀요(20문항)."
STAGES = {1: "시간 → 양 (곱셈)", 2: "양 → 시간 (나눗셈)", 3: "두 시계 → 걸린 시간 → 양", 4: "양 → 끝나는 시각", 5: "짧은바늘 (1시간에 30)"}
DROP = r"^(□\s*)+$|^식 □$|^답 □|^긴바늘 숫자 □|^걸린 시간 □|^짧은바늘 □|^끝난 시각 □|^(시작 끝|오전 6시 오후 6시)$"

def unit_of(q):
    m = re.search(r"1분에 6 ?`?(L|mL|g|개|장)`?", q) or re.search(r"(kg|L|mL|장|개)", q)
    return m.group(1)

def hm(h, m):
    return f"{h}시" + (f" {m}분" if m else "")

def solve(c):
    n = int(c.no)
    st = (n - 1) // 4 + 1
    q = c.q
    fig = c.fig()
    els = fig["els"] if fig else []
    cl = circles(c.x)
    u = unit_of(q)
    U = f" `{u}`" if u in ("L", "mL", "g") else u
    if st == 1:
        t = 60 if "1시간" in q else ints(re.search(r"(\d+)분 동안", q).group(1))[0]
        v = 6 * t
        lines = []
        if "1시간" in q:
            lines.append(L("1시간 = 60분", "긴바늘이 한 바퀴"))
        lines.append(L(f"6 × {t} = {v}", f"1분에 6{U}씩 {t}분"))
        return dict(st=st, plan="1분에 6씩 → 걸린 시간(분)만큼 곱한다", lines=lines, ans=f"{v}{U}", fig=fig)
    if st == 2:
        tot = ints(re.search(r"(\d+) ?`?(?:L|mL|g)`?(?:를|을|이)|(\d+)개를", q).group(0))[0]
        t = tot // 6
        need(t * 6 == tot)
        k = t // 5
        lines = [L(f"{tot} ÷ 6 = {t}", f"1분에 6{U}씩 — {t}분 걸려요"),
                 L(f"{t} ÷ 5 = {k}", f"긴바늘은 5분에 숫자 한 칸 → 숫자 {k}")]
        if cl:
            els += [sweep_el(c.x, cl[0], 0, t * 6, 0, "gold", 0.3), hand_el(c.x, cl[0], t * 6, 0.82, 1, "red", 4.5)]
        return dict(st=st, plan="양 ÷ 6 = 걸린 시간(분) → 긴바늘은 5분에 숫자 한 칸", lines=lines, ans=f"{t}분, 숫자 {k}", fig=fig)
    if st == 3:
        need(len(cl) >= 2, "시계 둘")
        a, b = read_clock(c.x, cl[0]), read_clock(c.x, cl[1])
        need(a and b, "바늘 읽기")
        d = ((b[0] % 12) * 60 + b[1] - (a[0] % 12) * 60 - a[1]) % 720
        lines = [L(f"{hm(*a)} → {hm(*b)}: {d}분", "긴바늘이 지나간 칸 × 5분")]
        m5 = re.search(r"5분에 30 ?`?mL`?", q)
        if m5:
            lines.append(L(f"{d} ÷ 5 = {d // 5}", "5분이 몇 번?"))
            lines.append(L(f"30 × {d // 5} = {30 * d // 5}", "5분에 30 `mL`씩"))
            v = 30 * d // 5
        else:
            v = 6 * d
            lines.append(L(f"6 × {d} = {v}", f"1분에 6{U}씩"))
        els += [sweep_el(c.x, cl[1], a[1] * 6, a[1] * 6 + d * 6, 0, "gold", 0.28)]
        return dict(st=st, plan="두 시계의 시각 차이(걸린 시간) → 1분에 6씩 곱하기", lines=lines, ans=f"{d}분, {v}{U}", fig=fig)
    if st == 4:
        h0, m0 = re.search(r"(\d+)시 (?:정각|(\d+)분)에", q).groups()
        h0, m0 = int(h0), int(m0 or 0)
        tot = ints(re.search(r"(\d+) ?`?(?:L|mL)`? 나왔|(\d+) ?`?L`? 찼|(\d+)장을|(\d+)개를", q).group(0))[0]
        d = tot // 6
        need(d * 6 == tot)
        mm = m0 + d
        h1, m1 = h0 + mm // 60, mm % 60
        lines = [L(f"{tot} ÷ 6 = {d}", f"걸린 시간 {d}분"),
                 L(f"{hm(h0, m0)} + {d}분 = {hm(h1, m1)}", "시작 시각에 걸린 시간을 더해요")]
        if len(cl) >= 2:
            els += clock_hands(c.x, cl[1], h1, m1, 1)
        ans = f"{hm(h1, m1)} (걸린 시간 {d}분)"
        return dict(st=st, plan="양 ÷ 6 = 걸린 시간 → 시작 시각 + 걸린 시간 = 끝난 시각", lines=lines, ans=ans, fig=fig)
    # 5단계 — 짧은바늘
    if n == 17 or n == 18:
        hh = re.findall(r"(\d+)시(?!간)", q)
        h0, h1 = int(hh[0]), int(hh[1])
        d = (h1 - h0) % 12 if "오후" not in q else (h1 + 12 - h0)
        per = 30
        v = per * d
        lines = [L(f"{h0}시 → {'오후 ' if '오후' in q else ''}{h1}시: {d}시간", "짧은바늘이 숫자 몇 칸?"),
                 L(f"30 × {d} = {v}", "1시간(한 칸)에 30씩")]
        uu = "kg" if "kg" in q else "L"
        return dict(st=st, plan="짧은바늘이 숫자 한 칸 = 1시간 → 30 × 걸린 시간", lines=lines, ans=f"{d}시간, {v} `{uu}`" if uu == "L" else f"{d}시간, {v} kg", fig=fig)
    if n == 19:
        tot = 240
        d = tot // 30
        h0 = int(re.search(r"(\d+)시에 시작", q).group(1))
        h1 = (h0 + d - 1) % 12 + 1
        lines = [L(f"240 ÷ 30 = {d}", f"걸린 시간 {d}시간"), L(f"{h0}시 + {d}시간 = {h1}시", "12를 지나면 1부터 다시")]
        if len(cl) >= 2:
            els += clock_hands(c.x, cl[1], h1, 0, 1)
        return dict(st=st, plan="양 ÷ 30 = 걸린 시간(시간) → 시작 시각 + 걸린 시간", lines=lines, ans=f"{d}시간, {h1}시", fig=fig)
    # 20: 오전 6시 → 오후 6시
    lines = [L("오전 6시 → 오후 6시: 12시간", "짧은바늘이 한 바퀴"), L("30 × 12 = 360", "1시간에 30 kg씩")]
    if cl:
        els += [sweep_el(c.x, cl[-1], 180, 540 - 0.01, 0, "gold", 0.25)]
    return dict(st=st, plan="짧은바늘 한 바퀴 = 12시간 → 30 × 12", lines=lines, ans="1바퀴(12시간), 360 kg", fig=fig)
