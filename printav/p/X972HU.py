# 2학년 달력 알아보기 — 변형 50문제 (X97-2HU · 초2)
# ① 달력 보고 세기(1~10) · ② 찢어진 달력(11~26) · ③ 기간 세기(27~38) · ④ 요일 띠로 세기(39~50)
import re
from lib.kit import *
from lib.calendar import WD, DAYS, CalFig, add, diff, doy, memo_fig, arc_pts

FRAME = "eprint"
TITLE = "달력 알아보기 — 변형 50문제"
SHORT = "달력 알아보기"
ICON = "📅"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:시각과 시간", "e-time"
DESC = "같은 요일은 세로줄 · 7일마다, 찢어진 달력은 이어 그리기, 기간은 「끝 − 처음 + 1」, 요일 띠로 7씩 묶어 세기(50문항)."
STAGES = {1: "달력 보고 세기", 2: "빈 달력에 써서 세기", 3: "찢어진 달력 이어 그리기", 4: "기간 세기", 5: "요일 띠로 세기"}
DROP = r"^\)\s*(번|일|요일)$|^\)월 \( \)일$|^요일 띠를"
THUMB = "13"
HOL = {"광복절", "현충일", "개천절", "한글날", "어린이날", "성탄절", "삼일절", "제헌절"}
ORD = {"첫째": 1, "둘째": 2, "셋째": 3, "넷째": 4, "다섯째": 5}

def holidays(cf):
    out = {}
    for e in cf.els:
        if e["k"] == "T" and e["s"] in HOL:
            best = None
            for d, t in cf.dates.items():
                if abs(t["x"] - e["x"]) < cf.cw * 0.6 and 0 < e["y"] - t["y"] < cf.ch * 1.2:
                    if best is None or e["y"] - t["y"] < e["y"] - cf.dates[best]["y"]:
                        best = d
            if best:
                out[best] = e["s"]
    return out

def month_of(q):
    return int(re.search(r"(\d+)월", q).group(1))

def solve(c):
    n = int(c.no)
    q = c.q
    fig = c.fig()
    els = fig["els"] if fig else []
    if n <= 7:
        r = count_cal(c, q, fig, els)
    elif n <= 10:
        r = blank_cal(c, q, fig, els)
    elif n <= 26:
        r = torn_cal(c, q, fig, els)
    elif n <= 38:
        r = period(c, q, n)
    else:
        r = strip(c, q, fig, els)
    r.setdefault("fig", fig)
    return r

# ── ① 달력 보고 세기 ──
def count_cal(c, q, fig, els):
    cf = CalFig(els)
    m = month_of(q)
    hol = holidays(cf)
    off = "공휴일" in q
    if "째" in q and "번" not in q:
        o, w = re.search(r"(첫째|둘째|셋째|넷째|다섯째) (.)요일", q).groups()
        k = ORD[o]
        ds = sorted(d for d in cf.dates if cf.wd_of_date(d) == w)
        lines = [L(f"{w}요일 세로줄: " + " → ".join(str(d) for d in ds[:k]), f"위에서부터 {o}"), ]
        for i, d in enumerate(ds[:k]):
            els.append(cf.ring(d, 0, "gold" if i == k - 1 else "coral", dl=i * 260))
        return dict(st=1, plan="같은 요일은 같은 세로줄 — 위에서부터 차례로 센다", lines=lines, ans=f"{ds[k - 1]}일")
    ws = re.findall(r"(.)요일", q.split("달력입니다.")[1])
    ws = [w for w in ws if w in WD]
    seen, lines, total, at = [], [], 0, 0
    for w in ws:
        if w in seen:
            continue
        seen.append(w)
        ds = sorted(d for d in cf.dates if cf.wd_of_date(d) == w)
        for i, d in enumerate(ds):
            els.append(cf.ring(d, at, "coral", dl=i * 220))
        lines.append(L(f"{w}요일 줄: " + ", ".join(str(d) for d in ds) + f" → {len(ds)}번", "같은 세로줄은 7씩 커져요"))
        total += len(ds)
        at += 1
    ans_n = total
    if off:
        hs = [d for d in hol if cf.wd_of_date(d) in seen]
        if hs:
            for d in hs:
                e = cf.dates[d]
                els.append({"k": "X", "x": e["x"], "y": round(e["y"] - 10, 1), "s": 22, "at": at})
            lines.append(L(f"공휴일 " + ", ".join(f"{d}일({hol[d]})" for d in hs) + " 빼기", "공휴일에는 학원이 쉬어요"))
            ans_n -= len(hs)
        else:
            lines.append(L("공휴일이 " + " · ".join(f"{w}요일" for w in seen) + " 줄에는 없어요", "빼는 날 없음"))
    if len(seen) > 1 or off:
        parts = [str(len([d for d in cf.dates if cf.wd_of_date(d) == w])) for w in seen]
        expr = " + ".join(parts)
        if off and ans_n != total:
            lines.append(L(f"{expr} − {total - ans_n} = {ans_n}" if len(parts) > 1 else f"{total} − {total - ans_n} = {ans_n}"))
        elif len(parts) > 1:
            lines.append(L(f"{expr} = {ans_n}"))
    unit = "번" if "몇 번" in q else "일"
    plan = "요일마다 세로줄을 따라 날짜를 세고" + (", 공휴일은 뺀다" if off else (" 더한다" if len(seen) > 1 else ""))
    return dict(st=1, plan=plan, lines=lines, ans=f"{ans_n}{unit}")

# ── ① 빈 달력에 직접 써서 ──
def blank_cal(c, q, fig, els):
    cf = CalFig(els)
    m = int(re.search(r"(\d+)월 1일은 (.)요일", q).group(1))
    w1 = re.search(r"(\d+)월 1일은 (.)요일", q).group(2)
    N = DAYS[m]
    c0 = WD.index(w1)
    pos = lambda d: ((c0 + d - 1) // 7, (c0 + d - 1) % 7)
    lines, at = [], 0
    els.append(cf.write(0, c0, 1, 0, col_ink="gold"))
    lines.append(L(f"{w1}요일 칸에 1을 써요", f"{m}월 1일은 {w1}요일"))
    at = 1
    if "마지막" in q:
        w = re.search(r"마지막 (.)요일", q).group(1)
        first = 1 + (WD.index(w) - c0) % 7
        ds = list(range(first, N + 1, 7))
        for i, d in enumerate(ds):
            r, cc = pos(d)
            els.append(cf.write(r, cc, d, at, dl=i * 240, col_ink="gold" if d == ds[-1] else None))
        lines.append(L(f"첫 {w}요일은 {first}일 → " + " → ".join(str(d) for d in ds), "아래로 7씩"))
        lines.append(L(f"{ds[-1]} + 7 = {ds[-1] + 7}", f"{m}월은 {N}일까지 — {ds[-1] + 7}일은 없어요"))
        return dict(st=2, plan="빈 달력의 1일 칸부터 쓰고, 그 요일 세로줄을 7씩 내려간다", lines=lines, ans=f"{ds[-1]}일")
    ws = [w for w in re.findall(r"(.)요일", q.split("입니다.")[1]) if w in WD]
    tot = 0
    seen = []
    for w in ws:
        if w in seen:
            continue
        seen.append(w)
        first = 1 + (WD.index(w) - c0) % 7
        ds = list(range(first, N + 1, 7))
        for i, d in enumerate(ds):
            r, cc = pos(d)
            els.append(cf.write(r, cc, d, at, dl=i * 220))
        lines.append(L(f"{w}요일: " + ", ".join(str(d) for d in ds) + f" → {len(ds)}" + ("번" if "몇 번" in q else "일"),
                       f"{m}월은 {N}일까지"))
        tot += len(ds)
        at += 1
    if len(seen) > 1:
        lines.append(L(" + ".join(str(len(range(1 + (WD.index(w) - c0) % 7, N + 1, 7))) for w in seen) + f" = {tot}"))
    unit = "번" if "몇 번" in q else "일"
    return dict(st=2, plan="빈 달력의 1일 칸부터 쓰고, 묻는 요일 세로줄을 7씩 내려가며 센다", lines=lines, ans=f"{tot}{unit}")

# ── ② 찢어진 달력 ──
def torn_cal(c, q, fig, els):
    cf = CalFig(els)
    m0 = int(re.search(r"어느 해 (\d+)월 달력", q).group(1))
    d0, w0 = cf.anchor()
    r0 = cf.row_of_y(cf.dates[d0]["y"])
    c0 = WD.index(w0)
    # 달력의 (행, 열): 1일의 자리를 보이는 날짜에서 거꾸로
    first_col = (c0 - (d0 - 1)) % 7
    first_row = r0 - ((first_col + d0 - 1) // 7)
    def rc(d):          # 같은 달 날짜 d 의 (행, 열)
        k = first_col + d - 1
        return first_row + k // 7, k % 7
    wd = lambda d: WD[(first_col + d - 1) % 7]
    lines, at = [], 0
    if "마지막 날" in q:
        m2, d2 = m0, DAYS[m0]
    else:
        mm = re.search(r"(\d+)월 (\d+)일", q.split("않습니다.")[-1] if "않습니다." in q else q.split("남았습니다.")[-1])
        m2, d2 = int(mm.group(1)), int(mm.group(2))
    k = diff(m0, 1, m2, d2)                    # 1일부터 며칠 뒤
    ans_w = WD[(first_col + k) % 7]
    plan = "같은 세로줄은 7씩 — 찢어진 곳을 이어 그려 그 날짜까지 간다"
    vis = sorted(cf.dates)
    if m2 == m0:
        # 같은 세로줄에서 보이는 날짜 → 7씩 내려가기
        start = max(d for d in vis if (d2 - d) % 7 == 0 and d <= d2) if any((d2 - d) % 7 == 0 and d <= d2 for d in vis) else None
        if start is None:
            start = vis[-1]
        els.append(cf.ring(start, 0, "coral"))
        chain = list(range(start, d2 + 1, 7))
        if chain[-1] != d2:
            chain.append(d2)
        for i, d in enumerate(chain[1:]):
            r, cc = rc(d)
            if d in cf.dates:
                els.append(cf.ring(d, 1, "gold" if d == d2 else "coral", dl=i * 240))
            else:
                els += cf.ghost(r, cc, d, 1, dl=i * 240, gold=d == d2)
        lines.append(L(f"{start}일은 {wd(start)}요일 — 그 세로줄을 아래로 7씩", "찢어진 아래쪽을 이어 그려요"))
        if "마지막 날" in q:
            lines.append(L(" → ".join(str(d) for d in chain), f"{m0}월은 {DAYS[m0]}일까지"))
        else:
            lines.append(L(" → ".join(str(d) for d in chain)))
        return dict(st=3, plan=plan, lines=lines, ans=f"{ans_w}요일", chk=ans_w)
    # 다른 달 — 앞의 달은 1일에서 거꾸로, 뒤의 달은 마지막 날에서 이어서
    if k > 0:
        N = DAYS[m0]
        last_w = wd(N)
        st_d = max(d for d in vis if (N - d) % 7 == 0)
        chain = list(range(st_d, N + 1, 7))
        els.append(cf.ring(st_d, 0, "coral"))
        for i, d in enumerate(chain[1:]):
            r, cc = rc(d)
            els += cf.ghost(r, cc, d, 0, dl=(i + 1) * 240)
        lines.append(L(f"{m0}월 {st_d}일({wd(st_d)}) → " + " → ".join(str(d) for d in chain[1:]) + f" → {m0}월 {N}일({last_w})",
                       f"{m0}월은 {N}일까지"))
        rest = diff(m0, N, m2, d2)
        if rest <= 7:
            r, cc = rc(N)
            for j in range(1, rest + 1):
                kk = first_col + N - 1 + j
                rr, c2 = first_row + kk // 7, kk % 7
                last = j == rest
                els += cf.ghost(rr, c2, f"{m2}/{j}" if j == 1 or last else j, 1, dl=j * 180, gold=last)
            lines.append(L(f"{m0}월 {N}일({last_w})의 " + ("다음 날" if rest == 1 else f"{rest}일 뒤") + f" → {m2}월 {d2}일({ans_w})",
                           "요일을 하나씩 넘겨요"))
        else:
            e2, l2, w2, _ = memo_fig(m0, N, last_w, m2, d2)
            lines += [L(x["s"], x.get("memo")) for x in l2]
        return dict(st=3, plan="이 달의 마지막 날 요일을 이어 그려 찾고, 그다음 날부터 이어 센다", lines=lines, ans=f"{ans_w}요일", chk=ans_w)
    # 앞의 달
    pm = m2
    k1 = -diff(m2, d2, m0, 1)                  # 1일에서 몇 날 앞
    w1 = wd(1)
    lines.append(L(f"{m0}월 1일은 {w1}요일", "보이는 달력의 첫 칸"))
    if 1 in cf.dates:
        els.append(cf.ring(1, 0, "coral"))
    if -k1 <= 7:
        # 바로 위 줄(앞의 달 마지막 주)에 이어 그리기
        N = DAYS[pm]
        for j in range(1, -k1 + 1):
            kk = first_col - j
            rr, c2 = first_row + (kk // 7), kk % 7
            d = N - j + 1
            els += cf.ghost(rr, c2, d, 1, dl=j * 180, gold=(d == d2))
        lines.append(L(f"하루 전은 {pm}월 {DAYS[pm]}일({WD[(first_col - 1) % 7]})" + (f" → {d2}일({ans_w})" if d2 != DAYS[pm] else ""),
                       f"{pm}월은 {DAYS[pm]}일까지 — 위 줄에 거꾸로 이어 그려요"))
    else:
        e2, l2, w2, _ = memo_fig(m0, 1, w1, m2, d2, k=k)
        lines += [L(x["s"], x.get("memo")) for x in l2]
    return dict(st=3, plan="앞의 달은 이 달 1일에서 거꾸로 — 마지막 날부터 위로 이어 그린다", lines=lines, ans=f"{ans_w}요일", chk=ans_w)

# ── ③ 기간 세기 ──
def period(c, q, n):
    if n == 37:
        mm, d, k = map(int, re.search(r"(\d+)월 (\d+)일부터 (\d+)일 동안", q).groups())
        N = DAYS[mm]
        a = N - d + 1
        b = k - a
        lines = [L(f"{mm}월: {N} − {d} + 1 = {a}", f"{mm}월 {d}일 ~ {N}일 · 첫날도 세요"),
                 L(f"{k} − {a} = {b}", f"남은 날은 {mm + 1}월 1일부터"),
                 L(f"{mm + 1}월 1일부터 {b}일째 → {mm + 1}월 {b}일")]
        return dict(st=4, plan="이 달에 며칠 하는지 세고, 남은 날만큼 다음 달로 이어 센다", lines=lines, ans=f"{mm + 1}월 {b}일")
    feb = 28
    if "28일까지" in q:
        feb = 28
    ms = re.findall(r"(\d+)월 (\d+|마지막) ?(?:일|날)", q)
    (m1, d1), (m2, d2) = ms[0], ms[1]
    m1, m2 = int(m1), int(m2)
    d1 = int(d1)
    d2 = (DAYS[m2] if m2 != 2 else feb) if d2 == "마지막" else int(d2)
    plan = "「부터 ~ 까지」는 끝 − 처음 + 1 — 달이 바뀌면 달마다 나누어 세고 더한다"
    if m1 == m2:
        v = d2 - d1 + 1
        lines = [L(f"{d2} − {d1} + 1 = {v}", "첫날도 세요(+1)")]
        if "마지막" in q:
            lines.insert(0, L(f"{m2}월은 {d2}일까지", "마지막 날"))
        return dict(st=4, plan=plan, lines=lines, ans=f"{v}일")
    parts, lines = [], []
    mm = m1
    seq = []
    while True:
        last = DAYS[mm] if mm != 2 else feb
        a = d1 if mm == m1 else 1
        b = d2 if mm == m2 else last
        seq.append((mm, a, b))
        if mm == m2:
            break
        mm = mm % 12 + 1
    for mm, a, b in seq:
        v = b - a + 1
        parts.append(v)
        if a == 1 and b == (DAYS[mm] if mm != 2 else feb):
            lines.append(L(f"{mm}월: 1일 ~ {b}일 → {v}일", f"{mm}월은 {b}일까지"))
        elif a == 1:
            lines.append(L(f"{mm}월: 1일 ~ {b}일 → {v}일"))
        else:
            lines.append(L(f"{mm}월: {b} − {a} + 1 = {v}", f"{mm}월 {a}일 ~ {b}일" + (f" · {mm}월은 {b}일까지" if b == (DAYS[mm] if mm != 2 else feb) else "")))
    tot = sum(parts)
    lines.append(L(" + ".join(map(str, parts)) + f" = {tot}"))
    return dict(st=4, plan=plan, lines=lines, ans=f"{tot}일")

# ── ④ 요일 띠 ──
def strip(c, q, fig, els):
    cf = CalFig(els)
    hs = cf.heads
    def cell(w, nth=0):
        xs = [e for e in hs if e["s"] == w]
        return xs[min(nth, len(xs) - 1)]
    def hop(a_el, b_el, at, lab):
        pts = arc_pts(a_el["x"], a_el["y"] - 40, b_el["x"], b_el["y"] - 40, bend=-60 if b_el["x"] > a_el["x"] else 60)
        return [{"k": "M", "pl": [pts], "c": "coral", "sw": 4, "ar": 1, "at": at, "dr": 1},
                {"k": "T", "x": (a_el["x"] + b_el["x"]) / 2, "y": a_el["y"] - 96, "s": lab, "z": 30, "c": "coral", "at": at, "b": 760}]
    def ring_el(e, at, col="coral"):
        return {"k": "C", "x": e["x"], "y": round(e["y"] - 11, 1), "r": 24, "c": col, "sw": 4, "at": at, "dr": 1}
    n = int(c.no)
    lines = []
    if n == 49:
        k = 2
        lines = [L("둘째 화요일 9일 → 넷째 화요일은 9 + 7 + 7 = 23", "같은 요일은 7일마다"),
                 L("화요일에서 금요일은 3일 뒤 → 23 + 3 = 26", "화 → 수 → 목 → 금")]
        a, b = cell("화"), cell("금")
        els += [ring_el(a, 0)] + hop(a, b, 1, "+3") + [ring_el(b, 1, "gold")]
        return dict(st=5, plan="같은 요일은 7일마다 — 화요일에서 금요일까지는 3일", lines=lines, ans="26일")
    if n == 50:
        lines = [L("7월은 31일까지 → 7월 30일에서 1일 뒤가 7월 31일", "남은 날: 25 − 1 = 24"),
                 L("25 − 1 = 24 → 8월 24일", "8월 1일은 7월 30일의 2일 뒤")]
        return dict(st=5, plan="이 달의 마지막 날까지 며칠인지 먼저 세고, 남은 날을 다음 달로", lines=[
            L("7월 30일 → 7월 31일 → 8월 1일", "2일 뒤가 8월 1일"),
            L("25 − 2 = 23 → 8월 1일에서 23일 뒤", "남은 날"),
            L("1 + 23 = 24 → 8월 24일")], ans="8월 24일")
    m = re.search(r"오늘은 (.)요일입니다\. 오늘부터 (\d+)일 후", q)
    if m:
        w0, k = m.group(1), int(m.group(2))
    else:
        mm = re.search(r"(\d+)월 (\d+)일(?: 개천절)?(?:은|이) (.)요일", q)
        if not mm:
            mm = re.search(r"(\d+)월 (\d+)일이 (.)요일이라면", q)
        mo, d0, w0 = int(mm.group(1)), int(mm.group(2)), mm.group(3)
        if (m2 := re.search(r"(\d+)일에서 (\d+)일 후", q)):
            k = int(m2.group(2))
        elif (m2 := re.search(r"(\d+)일의 (\d+)일 전", q)):
            k = -int(m2.group(2))
        elif "마지막 날" in q:
            k = DAYS[mo] - d0
        else:
            t = re.findall(r"(\d+)월 (\d+)일", q)[-1]
            k = diff(mo, d0, int(t[0]), int(t[1]))
    sgn = 1 if k >= 0 else -1
    wk, r = divmod(abs(k), 7)
    ans_w = WD[(WD.index(w0) + k) % 7]
    if not m:
        t = re.findall(r"(\d+)월 (\d+)일", q)
        if "마지막 날" in q:
            lines.append(L(f"{mo}월은 {DAYS[mo]}일까지 → {DAYS[mo]} − {d0} = {k}", "며칠 뒤인지 먼저"))
        elif "후" not in q and "전" not in q:
            t2 = t[-1]
            if int(t2[0]) == mo:
                lines.append(L(f"{t2[1]} − {d0} = {abs(k)}" if k > 0 else f"{d0} − {t2[1]} = {abs(k)}", "며칠 차이인지 먼저"))
            elif k > 0:
                lines.append(L(f"{DAYS[mo]} − {d0} + {t2[1]} = {k}", f"{mo}월은 {DAYS[mo]}일까지"))
            else:
                lines.append(L(f"{DAYS[int(t2[0])]} − {t2[1]} + {d0} = {abs(k)}", f"{t2[0]}월은 {DAYS[int(t2[0])]}일까지"))
    a = cell(w0)
    els.append(ring_el(a, 0))
    if wk:
        lines.append(L(f"{abs(k)} = " + " + ".join(["7"] * wk + ([str(r)] if r else [])), "7일씩 묶으면 같은 요일"))
    if r:
        b = None
        i0 = [i for i, e in enumerate(hs) if e is a][0]
        j = i0 + r * sgn
        if 0 <= j < len(hs):
            b = hs[j]
        steps = [WD[(WD.index(w0) + sgn * i) % 7] for i in range(1, r + 1)]
        lines.append(L(f"{w0}요일에서 {r}일 {'뒤' if sgn > 0 else '전'}: " + " → ".join(steps), "남은 날만큼 요일 띠를 짚어요"))
        if b is not None:
            els += hop(a, b, len(lines) - 1, ("+" if sgn > 0 else "−") + str(r)) + [ring_el(b, len(lines) - 1, "gold")]
    else:
        lines.append(L(f"7일씩 묶여서 딱 맞아요 → {w0}요일 그대로", "같은 요일"))
        els.append(ring_el(a, len(lines) - 1, "gold"))
    return dict(st=5, plan="요일 띠에서 7일씩 묶으면 같은 요일 — 남은 날만큼만 짚어 넘긴다", lines=lines, ans=f"{ans_w}요일", chk=ans_w)
