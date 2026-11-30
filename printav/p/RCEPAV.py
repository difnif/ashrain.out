# 그릇과 그래프 50 (RCE-PAV · 중1-1 · 권도예) — 일정한 빠르기로 물을 넣을 때 시간에 따른 물의 높이 그래프 고르기
#   그릇 · 보기 그래프 · 정답 번호는 프린트 생성기(프로젝트 SRC-권도예-그릇과그래프50-v1.py, 난수 씨앗 1113)를 그대로 따라 만들고
#   등록 정보의 답 · 그릇 이름과 맞춰 본다. 해설은 그릇을 아래에서부터 구간마다 — 넓은 곳은 천천히(완만) · 좁은 곳은 빨리(가파름).
#   그림: 왼쪽 그릇에 물이 구간마다 차오르고, 오른쪽 네 그래프 중 맞는 그래프의 같은 구간이 함께 칠해진다.
import math, random
from lib.kit import *

FRAME = "mprint"
TITLE = "그릇과 그래프 50 — 물의 높이 그래프 찾기"
SHORT = "그릇과 그래프 50"
ICON = "🫙"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-coord"
DESC = "그릇에 일정한 빠르기로 물을 넣을 때 — 넓은 곳은 완만, 좁은 곳은 가파르게 · 넓어지면 점점 완만, 좁아지면 점점 가파르게(50문항)."
STAGES = {1: "한 구간 그릇", 2: "여러 구간 그릇"}

BASE = [
    ("원기둥 모양의 컵", [("c", 1.0, 1)]),
    ("위로 갈수록 넓어지는 컵", [("l", 0.45, 1.0, 1)]),
    ("위로 갈수록 좁아지는 그릇", [("l", 1.0, 0.45, 1)]),
    ("원뿔 모양의 그릇(꼭짓점이 아래)", [("l", 0.04, 1.0, 1)]),
    ("아래는 넓고 위는 좁은 원기둥 두 개를 붙인 물통", [("c", 1.0, 1), ("c", 0.5, 1)]),
    ("아래는 좁고 위는 넓은 원기둥 두 개를 붙인 물통", [("c", 0.5, 1), ("c", 1.0, 1)]),
    ("병", [("c", 1.0, 1.3), ("l", 1.0, 0.35, 0.6), ("c", 0.35, 0.6)]),
    ("둥근 어항", [("o", 1.0, 1)]),
    ("아래는 원기둥, 위는 넓어지는 컵", [("c", 0.55, 1), ("l", 0.55, 1.0, 1)]),
    ("아래는 넓어지고, 위는 원기둥인 컵", [("l", 0.45, 1.0, 1), ("c", 1.0, 1)]),
    ("아래는 좁아지고, 위는 원기둥인 병", [("l", 1.0, 0.45, 1), ("c", 0.45, 1)]),
    ("모래시계 모양의 그릇", [("l", 1.0, 0.3, 1), ("l", 0.3, 1.0, 1)]),
    ("꽃병", [("l", 0.5, 1.0, 1), ("l", 1.0, 0.4, 1)]),
    ("넓은–좁은–넓은 원기둥을 붙인 물통", [("c", 1.0, 1), ("c", 0.45, 1), ("c", 1.0, 1)]),
    ("좁은–넓은–좁은 원기둥을 붙인 물통", [("c", 0.45, 1), ("c", 1.0, 1), ("c", 0.45, 1)]),
    ("위로 갈수록 넓어지는 그릇 위에 좁은 원기둥을 얹은 병", [("l", 0.5, 1.0, 1), ("c", 0.5, 0.7)]),
]
EASY = list(range(0, 8))
MARK = ["①", "②", "③", "④"]

def rfun(secs):
    tot = sum(s[-1] for s in secs)
    def r(h):
        y = 0
        for s in secs:
            hh = s[-1]
            if h <= y + hh + 1e-9:
                u = (h - y) / hh
                if s[0] == "c":
                    return s[1]
                if s[0] == "l":
                    return s[1] + (s[2] - s[1]) * u
                return s[1] * math.sqrt(max(0.0, 1 - (2 * u - 1) ** 2 * 0.82))
            y += hh
        return 0
    return r, tot

def curve(secs, n=240):
    r, H = rfun(secs)
    ts, hs, t = [0], [0], 0
    for i in range(1, n + 1):
        h0, h1 = H * (i - 1) / n, H * i / n
        rm = r((h0 + h1) / 2)
        t += rm * rm * (h1 - h0)
        ts.append(t); hs.append(h1 / H)
    return [(x / t, y) for x, y in zip(ts, hs)]

def sig(secs):
    toks = []
    for s in secs:
        if s[0] == "c":
            toks.append(("L", s[1]))
        elif s[0] == "l":
            toks.append("W" if s[2] > s[1] else "N")
        else:
            toks += ["W", "N"]
    ls = sorted({t[1] for t in toks if isinstance(t, tuple)})
    out = []
    for t in toks:
        t = f"L{ls.index(t[1])}" if isinstance(t, tuple) else t
        if not out or out[-1] != t:
            out.append(t)
    if out == ["L0"]:
        out = ["L"]
    return tuple(out)

def _items():
    random.seed(1113)
    def jitter(secs):
        out = []
        for s in secs:
            random.uniform(0.9, 1.1)
            if s[0] == "c":
                out.append(("c", s[1], s[2] * random.uniform(0.85, 1.15)))
            elif s[0] == "l":
                out.append(("l", s[1], s[2], s[3] * random.uniform(0.85, 1.15)))
            else:
                out.append(s)
        return out
    order = EASY + EASY
    rest = list(range(len(BASE)))
    while len(order) < 50:
        random.shuffle(rest); order += rest
    order = order[:50]
    items = []
    for n, bi in enumerate(order):
        name, secs = BASE[bi]
        secs = jitter(secs)
        s0 = sig(secs)
        pool = [j for j in range(len(BASE)) if sig(BASE[j][1]) != s0]
        if n < 16:
            pool = [j for j in pool if j in EASY] or pool
        ds, used = [], {s0}
        random.shuffle(pool)
        for j in pool:
            sj = sig(BASE[j][1])
            if sj not in used:
                used.add(sj); ds.append(jitter(BASE[j][1]))
            if len(ds) == 3:
                break
        opts = [("ans", secs)] + [("d", d) for d in ds]
        random.shuffle(opts)
        ai = [k for k, o in enumerate(opts) if o[0] == "ans"][0]
        items.append(dict(name=name, secs=secs, opts=[o[1] for o in opts], ans=ai + 1))
    return items
ITEMS = _items()

def width_word(r, ref):
    return "넓은" if r >= ref * 0.8 else "좁은"

def sec_line(s, rmax):
    if s[0] == "c":
        w = width_word(s[1], rmax)
        return (f"{w} 원기둥 부분 → 일정하게 {'천천히' if w == '넓은' else '빨리'} 올라가요",
                f"폭이 일정 → 직선({'완만' if w == '넓은' else '가파름'})")
    if s[0] == "l":
        if s[2] > s[1]:
            return ("위로 갈수록 넓어지는 부분 → 점점 천천히 올라가요", "점점 완만해지는 곡선")
        return ("위로 갈수록 좁아지는 부분 → 점점 빨리 올라가요", "점점 가팔라지는 곡선")
    return ("둥근 부분 → 가운데로 갈수록 넓어졌다가 다시 좁아져요", "완만해졌다가 다시 가팔라지는 곡선")

def solve(c):
    n = int(c.no) - 1
    it = ITEMS[n]
    need(c.it.get("topic", "").endswith(it["name"]), f"그릇 이름 {c.it.get('topic')} vs {it['name']}")
    secs = it["secs"]
    r, H = rfun(secs)
    rmax = max(s[1] if s[0] != "l" else max(s[1], s[2]) for s in secs)
    lines = [L(*sec_line(s, rmax), nc=True) for s in secs]
    lines.append(L(f"아래 구간부터 차례로 맞는 그래프 → {MARK[it['ans'] - 1]}", "구간마다 기울기가 맞는지", nc=True))
    # ── 그림 ──
    els = []
    # 그릇(왼쪽)
    cx, bot, top, sx = 150, 600, 200, 120
    sy = (bot - top) / H
    m = 120
    Lp, Rp = [], []
    for i in range(m + 1):
        h = H * i / m
        rr = r(min(h, H - 1e-6))
        Lp.append([round(cx - rr * sx, 1), round(bot - h * sy, 1)]); Rp.append([round(cx + rr * sx, 1), round(bot - h * sy, 1)])
    hs = [0]
    for s in secs:
        hs.append(hs[-1] + s[-1])
    tcur = curve(secs)
    for k in range(len(secs)):
        i0, i1 = round(hs[k] / H * m), round(hs[k + 1] / H * m)
        poly = Lp[i0:i1 + 1] + Rp[i0:i1 + 1][::-1]
        els.append({"k": "P", "pts": poly, "z": 1, "c": "none", "f": "blue", "fo": 0.35, "at": k})
    els.append({"k": "P", "pts": Lp[::-1] + Rp, "z": 0, "sw": 4})
    els.append({"k": "T", "x": cx, "y": bot + 50, "s": "그릇", "z": 26, "c": "soft"})
    # 보기 그래프(오른쪽 2 × 2)
    GW, GH = 132, 120
    origin = [(330, 230), (515, 230), (330, 470), (515, 470)]           # 각 그래프 원점(왼쪽 아래)
    for k, sc in enumerate(it["opts"]):
        ox, oy = origin[k]
        els.append({"k": "L", "x": ox, "y": oy, "x2": ox + GW + 8, "y2": oy, "sw": 2.5})
        els.append({"k": "L", "x": ox, "y": oy, "x2": ox, "y2": oy - GH - 8, "sw": 2.5})
        pts = [[round(ox + x * GW, 1), round(oy - y * GH, 1)] for x, y in curve(sc)[::6]] + [[ox + GW, oy - GH]]
        els.append({"k": "P", "pts": pts, "z": 0, "sw": 3.5})
        els.append({"k": "T", "x": ox - 26, "y": oy - GH + 6, "s": MARK[k], "z": 30})
        if k == it["ans"] - 1:
            for j in range(len(secs)):
                seg = [(x, y) for x, y in tcur if hs[j] / H - 1e-9 <= y <= hs[j + 1] / H + 1e-9]
                if len(seg) > 1:
                    els.append({"k": "P", "pts": [[round(ox + x * GW, 1), round(oy - y * GH, 1)] for x, y in seg[::3] + [seg[-1]]], "z": 0,
                                "c": "gold", "sw": 7, "at": j})
            els.append({"k": "R", "x": ox - 44, "y": oy - GH - 30, "w": GW + 64, "h": GH + 50, "rx": 12, "c": "gold", "sw": 4, "at": len(secs)})
    els.append({"k": "T", "x": 490, "y": 560, "s": "가로: 시간 · 세로: 물의 높이", "z": 22, "c": "soft"})
    q = f"다음 {it['name']}에 일정한 빠르기로 물을 넣을 때, 시간에 따른 물의 높이를 나타낸 그래프로 알맞은 것을 고르시오."
    plan = "넓은 곳 → 천천히(완만) · 좁은 곳 → 빨리(가파름) · 폭이 일정하면 직선, 넓어지면 점점 완만, 좁아지면 점점 가파르게"
    return dict(st=1 if n < 16 else 2, q=q, plan=plan, lines=lines, ans=MARK[it["ans"] - 1], chk=str(it["ans"]),
                fig={"kind": "dsl", "els": els, "must": 1})
