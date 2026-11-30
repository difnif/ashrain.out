# 저울의 눈금 읽기 30 (4DY-FMQ · 초3) — 큰 눈금 사이를 작은 눈금 몇 칸으로 나눴는지 → 한 칸 → 바늘까지 세기
import re, math
from lib.kit import *

FRAME = "eprint"
TITLE = "저울의 눈금 읽기 30"
SHORT = "저울 눈금 읽기"
ICON = "⚖️"
GRADE, LEVEL, UNIT, AFTER = "초3", "초등", "e3-2:들이와 무게", "e-unit"
DESC = "큰 눈금 사이를 작은 눈금이 몇 칸으로 나누는지 보고 한 칸의 무게를 정한 뒤, 바늘까지 세어 kg · g으로(30문항)."
STAGES = {1: "한 칸 100 g", 2: "한 칸 50 g", 3: "한 칸 20 g · 25 g", 4: "kg과 g으로 · g으로 바꾸기"}
DROP = r"^(한 칸 □|무게 □|= □)"
THUMB = "2"

def val_of(s):
    m = re.fullmatch(r"(\d+) ?(kg|g)", s.replace("`", ""))
    return int(m.group(1)) * (1000 if m.group(2) == "kg" else 1) if m else None

def kgg(v):
    a, b = divmod(v, 1000)
    return f"{a} kg {b} `g`" if a and b else (f"{a} kg" if a else f"{b} `g`")

def solve(c):
    x = c.x
    cl = circles(x, rmin=20)
    need(cl, "눈금판")
    dial = max(cl, key=lambda q: q[2])
    cx, cy, r, _ = dial
    nd = needle(x, dial)
    need(nd, "바늘")
    fig = c.fig(drop_labels=r"^(한 칸|무게|g|kg|=)$")
    ang, ln, tip = nd
    labs = []
    for l in x.label_lines():
        v = val_of(l.s)
        if v is not None:
            a = math.degrees(math.atan2((l.x0 + l.x1) / 2 - cx, -(l.cy - cy))) % 360
            labs.append((a if a < 359 else 0.0, v, l))
    labs.sort()
    need(len(labs) >= 2 and labs[0][1] == 0, "큰 눈금 이름")
    a1, v1 = labs[1][0], labs[1][1]
    per_deg = v1 / a1
    ticks = dial_ticks(x, dial)
    angs = sorted({round(t[0], 1) for t in ticks})
    step = min(b - a for a, b in zip(angs, angs[1:]) if b - a > 0.5)
    k = round(a1 / step)
    unit = round(v1 / k)
    nt = round(ang / step)
    v = nt * unit
    # 바늘 앞의 큰 눈금
    major = max([L_ for L_ in labs if L_[0] <= ang + 0.5], key=lambda q: q[0])
    j = round((ang - major[0]) / step)
    need(major[1] + j * unit == v, "바늘 읽기")
    big = labs[1][1] - labs[0][1]
    lines = [L(f"{kgg(big) if big >= 1000 else str(big) + ' `g`'} 사이를 작은 눈금 {k}칸으로 나눔 → 한 칸 {unit} `g`", f"{big} ÷ {k} = {unit}"),
             L(f"바늘: {kgg(major[1]) if major[1] else '0'}에서 작은 눈금 {j}칸 더 → {major[1]} + {j * unit} = {v}" if j else f"바늘이 큰 눈금 {kgg(major[1])}에 딱", "바늘까지 한 칸씩 세요")]
    # 답 꼴: 등록 정보의 꼴(kg g · = g · g)을 따른다 — 값은 위에서 읽은 것
    a0 = c.ans0
    if "=" in a0:
        lines.append(L(f"{kgg(v)} = {v} `g`", "1 kg = 1000 g", nc=True))
        ans = f"{kgg(v)} = {v} `g`"
    elif "kg" in a0:
        ans = kgg(v)
    else:
        ans = f"{v} `g`"
    # 그림: 큰 눈금에서 바늘까지 쓸기 · 바늘 끝 동그라미
    X0, Y0 = c.x.conv.X(cx), c.x.conv.Y(cy)
    R = c.x.conv.L(r) * 0.78
    if j:
        fig["els"].append({"k": "A", "x": X0, "y": Y0, "r": round(R, 1), "a0": round(90 - ang, 2), "a1": round(90 - major[0], 2),
                           "f": "gold", "fo": 0.35, "c": "gold", "sw": 3, "at": 1, "rv": 1})
    fig["els"].append(ring_el(c.x, tip, 16, 1, "red"))
    st = 1 if unit == 100 else 2 if unit == 50 else 3
    if "=" in a0:
        st = 4
    return dict(st=st, plan="큰 눈금 사이를 작은 눈금 몇 칸으로 나눴는지 → 한 칸의 무게 → 바늘까지 센다", lines=lines, ans=ans, fig=fig)
