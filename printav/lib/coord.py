# printav — 좌표평면 그림(눈금 · 축 · 점 · 점까지 가는 길) — 중1 좌표평면 · 정비례 · 반비례
def plane(lo=-8, hi=8, cx=330, cy=340, size=600, at="q", lab=2, grid=True):
    """정사각 좌표평면 → (els, X, Y) — X(x), Y(y): 수 → 그림 좌표"""
    n = hi - lo
    u = size / n
    X = lambda v: round(cx + (float(v) - (lo + hi) / 2) * u, 1)
    Y = lambda v: round(cy - (float(v) - (lo + hi) / 2) * u, 1)
    A = {} if at == "q" else {"at": at}
    els = []
    if grid:
        for v in range(lo, hi + 1):
            els.append({"k": "L", "x": X(v), "y": Y(lo), "x2": X(v), "y2": Y(hi), "c": "faint", "sw": 1.5, **A})
            els.append({"k": "L", "x": X(lo), "y": Y(v), "x2": X(hi), "y2": Y(v), "c": "faint", "sw": 1.5, **A})
    els.append({"k": "L", "x": X(lo) - 10, "y": Y(0), "x2": X(hi) + 16, "y2": Y(0), "sw": 3, "ar": 1, **A})
    els.append({"k": "L", "x": X(0), "y": Y(lo) + 10, "x2": X(0), "y2": Y(hi) - 16, "sw": 3, "ar": 1, **A})
    els.append({"k": "T", "x": X(hi) + 22, "y": Y(0) + 26, "s": "x", "z": 26, **A})
    els.append({"k": "T", "x": X(0) - 18, "y": Y(hi) - 6, "s": "y", "z": 26, **A})
    els.append({"k": "T", "x": X(0) - 14, "y": Y(0) + 24, "s": "O", "z": 22, **A})
    for v in range(lo, hi + 1):
        if v and v % lab == 0:
            els.append({"k": "T", "x": X(v), "y": Y(0) + 24, "s": str(v).replace("-", "−"), "z": 18, "c": "soft", **A})
            els.append({"k": "T", "x": X(0) - 16, "y": Y(v) + 6, "s": str(v).replace("-", "−"), "z": 18, "c": "soft", **A})
    return els, X, Y

def walk(X, Y, x, y, at, col="red", name=None, dl=0):
    """원점에서 x만큼 가로로 → y만큼 세로로 → 점(이름)"""
    els = []
    if x:
        els.append({"k": "L", "x": X(0), "y": Y(0), "x2": X(x), "y2": Y(0), "c": col, "sw": 4, "d": 1, "ar": 1, "at": at, "dr": 1, "dl": dl})
    if y:
        els.append({"k": "L", "x": X(x), "y": Y(0), "x2": X(x), "y2": Y(y), "c": col, "sw": 4, "d": 1, "ar": 1, "at": at, "dr": 1, "dl": dl + (500 if x else 0)})
    els.append({"k": "D", "x": X(x), "y": Y(y), "r": 9, "f": col, "at": at, "dl": dl + 900})
    if name:
        els.append({"k": "T", "x": X(x) + 14, "y": Y(y) - 12, "s": name, "z": 26, "c": col, "b": 800, "a": "s", "at": at, "dl": dl + 900})
    return els

def fmt(v):
    from fractions import Fraction as Fr
    v = Fr(v)
    if v.denominator == 1:
        return str(v.numerator).replace("-", "−")
    s = f"{{{abs(v.numerator)}/{v.denominator}}}"
    return ("−" if v < 0 else "") + s
