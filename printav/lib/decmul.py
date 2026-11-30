# printav — 소수의 곱셈 세로셈 그림: 자연수처럼 오른쪽 끝을 맞춰 곱하고, 두 수의 소수점 아래 자리 수를 더해 곱의 소수점을 찍는다
#   (1보다 작은 소수는 프린트처럼 앞의 0까지 쓴다 — 0.9 → 「0 9」) · 곱의 자리가 모자라면 앞에 0을 채우고 · 소수 끝의 0은 지운다
from decimal import Decimal as D

def parts(s):
    """「2.2」 → ("22", 1) · 「0.9」 → ("09", 1) · 「3」 → ("3", 0)"""
    if "." in s:
        i, f = s.split(".")
        return i + f, len(f)
    return s, 0

def place(P, k):
    """자연수 곱 P 에 소수점 아래 k 자리 → (쓰는 숫자열(앞 0 채움), 답 글자, 앞에 채운 0 수, 지운 끝 0 수)"""
    s = str(P)
    pad = max(0, k + 1 - len(s))
    s = "0" * pad + s
    if k == 0:
        return s, s, pad, 0
    t = s[:-k] + "." + s[-k:]
    t2 = t.rstrip("0").rstrip(".")
    return s, t2, pad, len(t) - len(t2) - (1 if t2.count(".") == 0 and "." in t else 0)

def fig(sa, sb, at_mul, at_cnt, at_pt, x_right=400, y0=130):
    da, ka = parts(sa)
    db, kb = parts(sb)
    A, B = int(da), int(db)
    P = A * B
    k = ka + kb
    s, ans, pad, cut = place(P, k)
    assert D(sa) * D(sb) == D(ans)
    rows = []
    for i, ch in enumerate(reversed(db)):
        if ch != "0":
            rows.append((A * int(ch), i))
    two = len(rows) > 1
    n = max(len(da), len(db) + 1, len(s), *(len(str(v)) + i for v, i in rows))
    dx = min(70, 330 / (n + 0.6))
    z = round(min(52, dx * 0.78))
    X = lambda p: x_right - p * dx                     # p: 오른쪽 끝(일의 자리처럼)에서 몇째 칸
    ry = [y0, y0 + dx * 1.2]
    els = []
    for row, digs, kk in ((ry[0], da, ka), (ry[1], db, kb)):
        for p, ch in enumerate(reversed(digs)):
            els.append({"k": "T", "x": round(X(p), 1), "y": round(row, 1), "s": ch, "z": z, "b": 600})
        if kk:
            els.append({"k": "D", "x": round(X(kk) + dx / 2, 1), "y": round(row, 1), "r": 5, "f": "red"})
    els.append({"k": "T", "x": round(X(len(db)) - dx * 0.2, 1), "y": round(ry[1], 1), "s": "×", "z": z})
    ly = ry[1] + dx * 0.42
    els.append({"k": "L", "x": round(X(n - 1) - dx * 0.7, 1), "y": round(ly, 1), "x2": round(X(0) + dx * 0.55, 1), "y2": round(ly, 1), "sw": 4})
    y = ly + dx * 0.95
    dl = 0
    if two:
        for v, i in rows:
            for p, ch in enumerate(reversed(str(v))):
                els.append({"k": "T", "x": round(X(p + i), 1), "y": round(y, 1), "s": ch, "z": z, "c": "soft", "b": 600, "at": at_mul, "dl": dl})
                dl += 110
            y += dx * 1.05
        ly2 = y - dx * 0.62
        els.append({"k": "L", "x": round(X(n - 1) - dx * 0.7, 1), "y": round(ly2, 1), "x2": round(X(0) + dx * 0.55, 1), "y2": round(ly2, 1), "sw": 3, "at": at_mul, "dl": dl})
        y = ly2 + dx * 0.95
        dl += 200
    yr = y
    for p, ch in enumerate(reversed(s)):
        padded = p >= len(s) - pad
        els.append({"k": "T", "x": round(X(p), 1), "y": round(yr, 1), "s": ch, "z": z, "b": 760,
                    "c": "red" if padded else "gold", "at": at_pt if padded else at_mul, "dl": (dl + 110 * p) if not padded else 900})
    # 소수점 아래 자리 세기 — 오른쪽 끝에서 왼쪽으로 한 칸씩 뛰기 → 점
    for j in range(k):
        cx = X(j) + dx / 2
        els.append({"k": "A", "x": round(cx, 1), "y": round(yr - z * 0.78, 1), "r": round(dx * 0.5, 1), "a0": 0, "a1": 180, "c": "red", "sw": 3,
                    "at": at_pt, "dl": 260 * j})
    if k:
        els.append({"k": "D", "x": round(X(k) + dx / 2, 1), "y": round(yr, 1), "r": 6, "f": "red", "at": at_pt, "dl": 260 * k + 100})
    for j in range(cut):                               # 소수 끝의 0 지우기
        els.append({"k": "X", "x": round(X(j), 1), "y": round(yr - z * 0.35, 1), "s": round(z * 0.36), "c": "red", "sw": 3, "at": at_pt, "dl": 260 * k + 500 + 150 * j})
    # 오른쪽 표 — 소수점 아래 자리 수
    tx = x_right + 70
    tz = 26
    els.append({"k": "T", "x": tx, "y": y0 - 50, "s": "소수점 아래 자리 수", "z": 22, "c": "soft", "a": "s"})
    for i, (lab, kk) in enumerate(((sa, ka), (sb, kb))):
        els.append({"k": "T", "x": tx, "y": round(ry[i], 1), "s": f"{lab} → {kk}자리", "z": tz, "a": "s", "at": at_cnt, "dl": 250 * i})
    els.append({"k": "T", "x": tx, "y": round(yr, 1), "s": f"곱 → {k}자리", "z": tz, "c": "red", "b": 760, "a": "s", "at": at_cnt, "dl": 600})
    return els, dict(A=A, B=B, P=P, k=k, ka=ka, kb=kb, s=s, ans=ans, pad=pad, cut=cut, rows=rows)
