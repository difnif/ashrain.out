# printav 공용 — 4-1 큰 수 「읽고 쓰기 200」(만 · 억 · 조) 세 장 (Z9G-ZWX · 27Q-2EU · 8YV-JQ3 · 초4)
#   문항 = 수 → 한글 읽기(읽기) · 한글 읽기 → 수(쓰기). 프린트의 자리 칸 그대로 그림(칸 · 자리 이름 · 덩어리 이름)을 그리고,
#   판서는 「네 자리씩 끊기 → 덩어리마다 읽기(단위 붙이기) → 0000 덩어리는 건너뛰기 → 이어 읽기 · 이어 쓰기」.
#   수는 등록 정보의 답에서 얻는다(읽기 문항은 한글 읽기를 수로 바꾸고, 다시 읽어 같은지 검산 — 다르면 문항을 만들지 않음).
import re
from lib.kit import *

DIG = "영일이삼사오육칠팔구"
BIG = ["", "만", "억", "조"]
SMALL = ["", "십", "백", "천"]


def read4(g):
    s = ""
    for pos in (3, 2, 1, 0):
        d = g // 10 ** pos % 10
        if d:
            s += SMALL[pos] if (pos and d == 1) else DIG[d] + SMALL[pos]
    return s


def groups(n):
    gs = []
    while n:
        gs.append(n % 10000)
        n //= 10000
    return gs or [0]


def gread(g, i, L):
    """덩어리 하나의 읽기(단위 붙여) — 맨 앞 덩어리가 1만이면 「만」"""
    return "만" if (i == 1 and g == 1 and i == L - 1) else read4(g) + BIG[i]


def read(n):
    gs = groups(n)
    return " ".join(gread(g, i, len(gs)) for i, g in reversed(list(enumerate(gs))) if g)


def parse(s):
    D = {c: i for i, c in enumerate(DIG) if i}
    SM = {"십": 10, "백": 100, "천": 1000}
    BG = {"만": 10 ** 4, "억": 10 ** 8, "조": 10 ** 12}
    total = sec = num = 0
    for ch in s.replace(" ", ""):
        if ch in D:
            num = D[ch]
        elif ch in SM:
            sec += (num or 1) * SM[ch]
            num = 0
        elif ch in BG:
            sec += num
            total += (sec or 1) * BG[ch]
            sec = num = 0
        else:
            raise Fail(f"읽기 글자 {ch!r}")
    return total + sec + num


def spaced(n):
    s, out = str(n), []
    while s:
        out.insert(0, s[-4:])
        s = s[:-4]
    return " ".join(out)


def gstrs(n):
    """맨 앞 덩어리는 그대로, 나머지는 네 자리(0 채움) — 앞에서부터"""
    gs = groups(n)
    L = len(gs)
    return [str(gs[L - 1])] + [f"{gs[i]:04d}" for i in range(L - 2, -1, -1)]


def place_name(p):
    return (SMALL[p % 4] + BIG[p // 4]) or "일"


# ── 그림: 프린트의 자리 칸 ─────────────────────────────────────────────────────
def cells_fig(n, T, mode, line_of_group, final_at):
    """T: 1 만 · 2 억 · 3 조 — 칸 4(T+1)개(쓰기) / 수의 자릿수만큼(읽기) · 가운데 맞춤
    line_of_group: {덩어리 번호 i(일 0 · 만 1 …): 판서 줄 번호} — 그 줄에 덩어리를 빛내고(읽기) 숫자를 채운다(쓰기)"""
    Ltot = 4 * (T + 1)
    s = str(n)
    nd = len(s)
    gap = {1: 26, 2: 20, 3: 14}[T]
    cw = min(66, (620 - gap * T) / Ltot)
    ps = list(range(Ltot - 1, -1, -1)) if mode == "w" else list(range(nd - 1, -1, -1))
    nb = len({p // 4 for p in ps}) - 1
    W = cw * len(ps) + gap * nb
    x = (660 - W) / 2
    y0, h = 300, 66
    xs = {}
    for k, p in enumerate(ps):
        if k and ps[k - 1] // 4 != p // 4:
            x += gap
        xs[p] = x
        x += cw
    els = []
    zp = {1: 15, 2: 13, 3: 11}[T]
    for p in ps:
        unit = p % 4 == 0 and p > 0
        els.append({"k": "R", "x": round(xs[p], 1), "y": y0, "w": round(cw, 1), "h": h, "sw": 2, "c": "soft", "at": "q"})
        els.append({"k": "T", "x": round(xs[p] + cw / 2, 1), "y": y0 - 12, "s": place_name(p), "z": zp, "c": "ink" if unit else "soft",
                    "b": 760 if unit else 500, "at": "q", "ho": 0})
    for gi in sorted({p // 4 for p in ps}, reverse=True):
        gp = [p for p in ps if p // 4 == gi]
        xa, xb = xs[max(gp)], xs[min(gp)] + cw
        els.append({"k": "R", "x": round(xa, 1), "y": y0, "w": round(xb - xa, 1), "h": h, "sw": 3, "at": "q"})
        nm = (BIG[gi] or "끝") + " 덩어리"
        els.append({"k": "T", "x": round((xa + xb) / 2, 1), "y": y0 - 46, "s": nm, "z": 18 if T < 3 else 15, "c": "soft", "b": 700, "at": "q", "ho": 0})
        if gi in line_of_group:
            at = line_of_group[gi]
            els.append({"k": "R", "x": round(xa - 4, 1), "y": y0 - 4, "w": round(xb - xa + 8, 1), "h": h + 8, "sw": 5, "c": "gold",
                        "at": at, "un": at + 1})
    zd = {1: 40, 2: 36, 3: 28}[T]
    for p in range(nd):
        d = s[nd - 1 - p]
        el = {"k": "T", "x": round(xs[p] + cw / 2, 1), "y": round(y0 + h / 2 + zd * 0.36, 1), "s": d, "z": zd, "b": 760, "ho": 0}
        if mode == "r":
            el["at"] = "q"
        else:
            el["at"] = line_of_group.get(p // 4, final_at)
            el["dl"] = 140 * (3 - p % 4)
            if d == "0":
                el["c"] = "gold"
        els.append(el)
    return els, y0 + h


def split2(text, limit):
    """긴 읽기 → 두 줄(덩어리 사이에서, 글자 수가 고르게)"""
    if len(text) <= limit or " " not in text:
        return [text]
    ws = text.split(" ")
    best = None
    for k in range(1, len(ws)):
        a, b = " ".join(ws[:k]), " ".join(ws[k:])
        sc = max(len(a), len(b))
        if best is None or sc < best[0]:
            best = (sc, a, b)
    return [best[1], best[2]]


def item(c, T, stages, tips):
    m = re.search(r"(\d+)단계", c.topic)
    need(m, "단계")
    st = int(m.group(1))
    need(st in stages, "단계 번호")
    dr = "r" if c.topic.rstrip().endswith("읽기") else "w" if c.topic.rstrip().endswith("쓰기") else ""
    need(dr, "읽기 · 쓰기")
    a0 = c.ans0.strip()
    if dr == "r":
        main = re.sub(r"\s*\(또는 .*\)$", "", a0)
        n = parse(main)
        need(read(n) == main, f"읽기 검산 {read(n)!r} · {main!r}")
    else:
        need(re.fullmatch(r"\d{1,4}( \d{4})*", a0), "수 꼴")
        n = int(a0.replace(" ", ""))
        need(spaced(n) == a0, "네 자리씩")
    need(10 ** (4 * T) <= n < 10 ** (4 * (T + 1)), "자릿수")
    gs = groups(n)
    ng = len(gs)
    gst = gstrs(n)
    lines, log = [], {}
    if dr == "r":
        q = f"수를 읽어 한글로 써 보세요.  {spaced(n)}"
        lines.append(L(f"오른쪽부터 네 자리씩 끊기 → {' | '.join(gst)}", "덩어리마다 천 · 백 · 십 · 일", nc=True))
        for i in range(ng - 1, -1, -1):
            g = gs[i]
            if not g:
                continue
            log[i] = len(lines)
            memo = f"「{BIG[i]}」 붙이기" if i else "단위 없이"
            if i == 1 and g == 1 and i == ng - 1:
                memo = "1만 → 「만」(일만도 돼요)"
            lines.append(L(f"{gst[ng - 1 - i]} → {gread(g, i, ng)}", memo, nc=True))
        zs = [BIG[i] or "끝" for i in range(ng - 1, -1, -1) if gs[i] == 0]
        if zs:
            lines.append(L(f"{' · '.join(zs)} 덩어리 0000 → 읽지 않아요", "단위까지 건너뛰기", nc=True))
        lines.append(L(f"읽기: {read(n)}", "덩어리 사이는 한 칸 띄어 써요", nc=True))
        ans = c.ans0
    else:
        q = f"읽은 것을 수로 써 보세요.  {read(n)}"
        parts = [gread(gs[i], i, ng) for i in range(ng - 1, -1, -1) if gs[i]]
        units = " · ".join(BIG[i] for i in range(ng - 1, 0, -1))
        lines.append(L(f"「{units}」을 찾아 나누기 → {' | '.join(parts)}", "덩어리마다 네 칸", nc=True))
        for i in range(T, -1, -1):
            g = gs[i] if i < ng else 0
            if i >= ng:
                continue
            log[i] = len(lines)
            if g:
                lines.append(L(f"{gread(g, i, ng)} → {gst[ng - 1 - i]}", "빈자리는 0" if (i < ng - 1 and "0" in gst[ng - 1 - i]) else None, nc=True))
            else:
                lines.append(L(f"{BIG[i] or '끝'} 덩어리 없음 → 0000", "네 칸 모두 0", nc=True))
        lines.append(L(f"네 자리씩 이어 쓰기: {spaced(n)}", "맨 앞 빈칸은 비워 둬요", nc=True))
        ans = c.ans0
    els, yb = cells_fig(n, T, dr, log, "a")
    if dr == "r":
        els.insert(0, {"k": "T", "x": 330, "y": 160, "s": spaced(n), "z": 44 if T < 3 else 38, "b": 760, "at": "q"})
        y = yb + 70
        for k, i in enumerate(sorted(log, reverse=True)):
            els.append({"k": "T", "x": 330, "y": y + 52 * k, "s": f"{gst[ng - 1 - i]} → {gread(gs[i], i, ng)}", "z": 28, "c": "red", "b": 700,
                        "at": log[i]})
    else:
        rl = split2(read(n), 16)
        for k, t in enumerate(rl):
            els.insert(k, {"k": "T", "x": 330, "y": (160 if len(rl) == 1 else 128 + 42 * k), "s": t, "z": 30, "b": 760, "at": "q"})
        els.append({"k": "T", "x": 330, "y": 480, "s": spaced(n), "z": 44 if T < 3 else 38, "b": 760, "c": "red", "at": "a"})
    return dict(st=st, q=q, plan=tips[st], lines=lines, ans=ans, fig={"kind": "dsl", "els": els, "must": 1})
