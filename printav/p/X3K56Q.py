# 자리값으로 몇 배인지 찾기 200제 (X3K-56Q · 초2~초4) — ㉠ · ㉡ 이 나타내는 값과 몇 배인지(자리 차이만큼 10을 곱한다)
import re
from lib.kit import *

FRAME = "eprint"
TITLE = "자리값으로 몇 배인지 찾기 200제"
SHORT = "자리값 몇 배"
ICON = "🔟"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:네 자리 수", "e-big"
DESC = "같은 숫자도 자리에 따라 값이 달라요 — ㉠ · ㉡ 의 값을 읽고, 몇 자리 차이인지 세어 10을 그만큼 곱해요(네 자리 수에서 조까지 200문항)."
STAGES = {1: "네 자리 수 · 자리 이름 있음", 2: "다섯 ~ 여섯 자리", 3: "억까지", 4: "조까지 · 자리 이름 없음", 5: "거꾸로 — ㉡ 찾기"}
THUMB = "61"
PLACES = ["일", "십", "백", "천", "만", "십만", "백만", "천만", "억", "십억", "백억", "천억", "조", "십조", "백조", "천조"]

def kor(v):
    for u, k in (("조", 10 ** 12), ("억", 10 ** 8), ("만", 10 ** 4)):
        if v >= k and v % k == 0:
            return f"{v // k}{u}"
    return None

def val_txt(v):
    k = kor(v)
    return f"{v:,}" + (f"({k})" if k and v >= 10000 else "")

def ans_txt(v):
    k = kor(v)
    return f"{v:,}" + (f"({k})" if k and v >= 10000 else "")

def solve(c):
    x = c.x
    R = x.R
    sp = R.spans
    # 숫자 칸(한 글자씩 — 빈칸으로 이어진 조각은 글자마다 나눈다)
    class D:
        def __init__(s_, t, x0, x1, cy):
            s_.t, s_.x0, s_.x1, s_.cy = t, x0, x1, cy
            s_.cx = (x0 + x1) / 2
    digs = []
    for s in sp:
        if s.size >= 10 and re.fullmatch(r"[\d ]+", s.t) and s.chars:
            for ch, a, b in s.chars:
                if ch.isdigit():
                    digs.append(D(ch, a, b, s.cy))
    rows = {}
    for s in digs:
        rows.setdefault(round(s.cy / 3), []).append(s)
    row = max(rows.values(), key=len)
    row.sort(key=lambda s: s.x0)
    n = len(row)
    ry = sum(s.cy for s in row) / n
    marks = {}
    for s in sp:
        if s.t in ("㉠", "㉡") and 0 < s.cy - ry < 26 and row[0].x0 - 10 < s.cx < row[-1].x1 + 10:
            marks[s.t] = s
    near = lambda m: min(range(n), key=lambda i: abs(row[i].cx - m.cx))
    q0 = " ".join(s.t for s in sorted(sp, key=lambda s: (round(s.cy / 4), s.x0)))
    rev = re.search(r"㉠은 어떤 (\d)의 ([\d,]+)배", q0)
    ia = near(marks["㉠"])
    da = int(row[ia].t)
    pa = n - 1 - ia
    va = da * 10 ** pa
    if rev:
        d, mul = int(rev.group(1)), int(rev.group(2).replace(",", ""))
        k = len(str(mul)) - 1
        ib = ia + k
        need(ib < n and int(row[ib].t) == d, "거꾸로 찾기")
    else:
        ib = near(marks["㉡"])
    db = int(row[ib].t)
    pb = n - 1 - ib
    vb = db * 10 ** pb
    k = pb - pa if pb > pa else pa - pb
    need(pa > pb, "㉠이 왼쪽")
    ratio = 10 ** (pa - pb)
    num = "".join(s.t for s in row)
    numc = f"{int(num):,}"
    # 그림: 숫자 칸 · 자리 이름 · ㉠ ㉡ 표시 · 줄마다 빛나기 · ㉡에서 ㉠으로 ×10 뛰기
    W = min(62, 600 / n)
    x0 = (660 - W * n) / 2
    els = []
    for i, s in enumerate(row):
        cx = x0 + W * i + W / 2
        els += [{"k": "R", "x": round(x0 + W * i, 1), "y": 250, "w": round(W, 1), "h": 70, "c": "soft", "sw": 2},
                {"k": "T", "x": round(cx, 1), "y": 298, "s": s.t, "z": 40 if W > 44 else 32, "b": 700},
                {"k": "T", "x": round(cx, 1), "y": 232, "s": PLACES[n - 1 - i], "z": 22 if len(PLACES[n - 1 - i]) == 1 else 17, "c": "soft"}]
    def cell(i):
        return x0 + W * i + W / 2
    mk = lambda i, t, at, col: [{"k": "T", "x": round(cell(i), 1), "y": 362, "s": t, "z": 34, "c": col, "b": 760},
                                {"k": "R", "x": round(x0 + W * i - 3, 1), "y": 247, "w": round(W + 6, 1), "h": 76, "c": col, "sw": 4.5, "at": at, "rx": 6}]
    els += [{"k": "T", "x": round(cell(ia), 1), "y": 362, "s": "㉠", "z": 34, "c": "coral", "b": 760}]
    if not rev:
        els += [{"k": "T", "x": round(cell(ib), 1), "y": 362, "s": "㉡", "z": 34, "c": "teal", "b": 760}]
    els += [{"k": "R", "x": round(x0 + W * ia - 3, 1), "y": 247, "w": round(W + 6, 1), "h": 76, "c": "coral", "sw": 4.5, "at": 0, "rx": 6},
            {"k": "T", "x": round(cell(ia), 1), "y": 420, "s": f"{va:,}", "z": 26, "c": "coral", "at": 0, "b": 700},
            {"k": "R", "x": round(x0 + W * ib - 3, 1), "y": 247, "w": round(W + 6, 1), "h": 76, "c": "teal", "sw": 4.5, "at": 1, "rx": 6},
            {"k": "T", "x": round(cell(ib), 1), "y": 460, "s": f"{vb:,}", "z": 26, "c": "teal", "at": 1, "b": 700}]
    from lib.calendar import arc_pts
    for j in range(pa - pb):
        a, b = cell(ib - j), cell(ib - j - 1)
        els.append({"k": "M", "pl": [arc_pts(a, 236, b, 236, bend=-26 if W < 50 else -34)], "c": "gold", "sw": 3, "ar": 1, "at": 2, "dl": j * 170})
    els.append({"k": "T", "x": round((cell(ia) + cell(ib)) / 2, 1), "y": 160, "s": f"×10 을 {pa - pb}번", "z": 30, "c": "gold", "at": 2, "b": 760})
    lines = []
    if rev:
        lines.append(L(f"㉠: {PLACES[pa]}의 자리 숫자 {da} → {val_txt(va)}", "㉠이 놓인 자리부터"))
        lines.append(L(f"{rev.group(2)}배 → 0이 {k}개 → ㉠에서 오른쪽으로 {k}자리", f"그 자리의 숫자도 {db}"))
        lines.append(L(f"㉡: {PLACES[pb]}의 자리 숫자 {db} → {val_txt(vb)}", f"{k}자리 차이 → 10을 {k}번 곱해 {ratio:,}배"))
        ans = f"㉡ 자리 {PLACES[pb]} · ㉠ {ans_txt(va)} / ㉡ {ans_txt(vb)} / {ans_txt(ratio)}배"
        q = f"{numc}에서 ㉠은 어떤 {d}의 {rev.group(2)}배입니다. 그 {d}(㉡)는 어느 자리에 있습니까? ㉠과 ㉡의 값도 쓰시오."
        st = 5
    else:
        lines.append(L(f"㉠: {PLACES[pa]}의 자리 숫자 {da} → {val_txt(va)}"))
        lines.append(L(f"㉡: {PLACES[pb]}의 자리 숫자 {db} → {val_txt(vb)}"))
        lines.append(L(f"{pa - pb}자리 차이 → 10을 {pa - pb}번 곱해 {ratio:,}배", "한 자리 왼쪽으로 갈 때마다 10배"))
        ans = f"㉠ {ans_txt(va)} / ㉡ {ans_txt(vb)} / {ans_txt(ratio)}배"
        q = f"{numc}에서 ㉠, ㉡이 나타내는 값을 각각 쓰고, ㉠은 ㉡의 몇 배인지 구하시오."
        st = 1 if n <= 4 else 2 if n <= 6 else 3 if n <= 9 else 4
    return dict(st=st, q=q, plan="자리의 이름으로 값 읽기 → 자리 차이만큼 10을 곱한다", lines=lines, ans=ans,
                fig={"kind": "dsl", "els": els, "must": 1})
