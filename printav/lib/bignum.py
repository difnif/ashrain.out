# printav — 큰 수: 만 · 억 · 조 단위 글자 ↔ 수, 네 자리씩 끊기, 우리말 읽기(삼백만), 끝의 0 떼기
import re
UNITS = [("조", 10 ** 12), ("억", 10 ** 8), ("만", 10 ** 4)]
DIG = "영일이삼사오육칠팔구"

def parse_kr(s):
    """「3000만」 · 「35억」 · 「5000」 · 「2조 4000억」 → 수"""
    s = s.replace(",", "").replace(" ", "")
    tot, rest = 0, s
    for u, v in UNITS:
        m = re.match(rf"^(\d+){u}(.*)$", rest)
        if m:
            tot += int(m.group(1)) * v
            rest = m.group(2)
    if rest:
        tot += int(rest)
    return tot

def short(n):
    """3000000 → 300만 · 3500000000000 → 3조 5000억"""
    if n == 0:
        return "0"
    out = []
    for u, v in UNITS:
        q, n = divmod(n, v)
        if q:
            out.append(f"{q}{u}")
    if n:
        out.append(str(n))
    return " ".join(out)

def groups(n):
    """3000000 → 300|0000"""
    s = str(n)
    g = []
    while s:
        g.insert(0, s[-4:])
        s = s[:-4]
    return "|".join(g)

def _read4(n):
    out = ""
    for k, u in ((1000, "천"), (100, "백"), (10, "십")):
        d, n = divmod(n, k)
        if d:
            out += ("" if d == 1 else DIG[d]) + u
    if n:
        out += DIG[n]
    return out

def read_kr(n):
    """3000000 → 삼백만 · 10000 → 만(일만 아님) · 3500000000000 → 삼조 오천억"""
    if n == 0:
        return "영"
    parts = []
    for u, v in UNITS:
        q, n = divmod(n, v)
        if q:
            parts.append(("" if (q == 1 and u == "만") else _read4(q)) + u)
    if n:
        parts.append(_read4(n))
    return " ".join(parts)

def strip0(n):
    """끝의 0 떼기 → (앞의 수, 0의 개수)"""
    z = 0
    while n and n % 10 == 0:
        n //= 10; z += 1
    return n, z

# ── 답 칸(13칸 · 조 · 억 · 만 표시) 그림 ─────────────────────────────────────
def grid13(y0, x0=36, cw=42, h=58, n=13, unit=None, at=None, lab=True, uz=30):
    """칸 n 개(오른쪽 끝이 일의 자리) → (els, cx(r), cy) — r: 일의 자리부터 0, 1, 2 …"""
    A = {} if at is None else {"at": at}
    els = []
    for i in range(n):
        els.append({"k": "R", "x": x0 + cw * i, "y": y0, "w": cw, "h": h, "sw": 2, "c": "soft", **A})
    els.append({"k": "R", "x": x0, "y": y0, "w": cw * n, "h": h, "sw": 3, **A})
    if lab:
        for r, u in ((12, "조"), (8, "억"), (4, "만")):
            if r < n:
                els.append({"k": "T", "x": x0 + cw * (n - 1 - r) + cw / 2, "y": y0 - 10, "s": u, "z": 22, "c": "soft", "b": 700, **A})
    for r in (4, 8, 12):
        if r < n:
            xb = x0 + cw * (n - r)
            els.append({"k": "L", "x": xb, "y": y0 + 4, "x2": xb, "y2": y0 + h - 4, "c": "soft", "sw": 2, "d": 1, **A})
    if unit:
        els.append({"k": "T", "x": x0 + cw * n + 10, "y": y0 + h / 2 + 11, "s": unit, "z": uz, "b": 700, "a": "s", **A})
    cx = lambda r: x0 + cw * (n - 1 - r) + cw / 2
    return els, cx, y0 + h / 2 + 14

def digits_els(v, cx, cy, at, col=None, dl0=0, step=120, from_right=True, z=38, skip=0):
    """수 v 를 오른쪽 끝에 맞춰 한 칸에 한 숫자씩 — 오른쪽부터 채운다(skip: 오른쪽 몇 칸 비우기)"""
    s = str(v)
    out = []
    for j, ch in enumerate(reversed(s)):
        r = j + skip
        el = {"k": "T", "x": round(cx(r), 1), "y": round(cy, 1), "s": ch, "z": z, "b": 700, "at": at, "dl": dl0 + step * (j if from_right else len(s) - 1 - j)}
        if col:
            el["c"] = col
        out.append(el)
    return out

def group_els(v, cx, y, at, col="red", z=28, dl=300):
    """네 자리씩 끊은 묶음 값(300만 · 5조) — 묶음 가운데 아래에"""
    out = []
    for u, uv, r0 in (("조", 10 ** 12, 12), ("억", 10 ** 8, 8), ("만", 10 ** 4, 4), ("", 1, 0)):
        q = (v // uv) % 10000 if u != "조" else v // uv
        if not q:
            continue
        nd = len(str(q)) if u == "조" else 4
        x = (cx(r0) + cx(min(r0 + nd - 1, 12))) / 2
        out.append({"k": "T", "x": round(x, 1), "y": y, "s": f"{q}{u}", "z": z, "c": col, "b": 760, "at": at, "dl": dl})
    return out
