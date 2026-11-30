# 반비례 관계식 · 상황과 그래프 짝짓기 100 (J2D-U5A · 중1-1 · 권도예)
#   1~70 관계식 ㄱ · ㄴ ↔ 그래프 ① · ② (부호 → 사분면, |a| → 원점에서 떨어진 정도) · 71~100 상황 → 관계식 → 그래프(x > 0)
#   문항 · 그래프 번호는 프린트 생성기(프로젝트 SRC-권도예-반비례그래프짝짓기100-v1.py, 난수 씨앗 11232)를 그대로 따라 만들고
#   등록 정보의 답(「ㄱ-①, ㄴ-②」)과 맞춰 본다. 그림: 두 그래프(①은 실선 · ②는 점선)를 그리고 판서 줄마다 ㄱ · ㄴ 의 그래프를 칠한다.
import math, random
from lib.kit import *

FRAME = "mprint"
TITLE = "반비례 관계식 · 상황과 그래프 짝짓기 100"
SHORT = "반비례 그래프 짝짓기 100"
ICON = "🪃"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "y = a/x 의 그래프 짝짓기 — a 의 부호로 사분면, |a| 로 원점에서 떨어진 정도 · 상황에서 관계식을 세워 그래프 찾기(100문항)."
STAGES = {1: "부호 반대", 2: "부호 반대 · 크기 다름", 3: "같은 부호 · 크기 다름", 4: "같은 상황 · 다른 수", 5: "정비례 상황 vs 반비례 상황"}
TAGST = {"부호 반대": 1, "부호 반대·크기 다름": 2, "같은 부호·크기 다름": 3, "같은 상황·다른 수": 4, "정비례 상황 vs 반비례 상황": 5}
MARK = ["①", "②"]

INV_T = [
    ([12, 18, 24, 36], lambda a: f"넓이가 {a} cm²인 직사각형의 가로의 길이 x cm와 세로의 길이 y cm"),
    ([60, 120, 180, 240], lambda a: f"{a} km를 시속 x km로 갈 때 걸리는 시간 y시간"),
    ([20, 30, 40, 60], lambda a: f"들이 {a} L인 물통을 1분에 x L씩 채울 때 걸리는 시간 y분"),
    ([24, 30, 36, 48], lambda a: f"사탕 {a}개를 x명이 똑같이 나눌 때 한 명이 갖는 사탕 y개"),
    ([60, 80, 100, 120], lambda a: f"{a} cm인 끈을 x도막으로 똑같이 자를 때 한 도막의 길이 y cm"),
    ([12, 18, 24, 30], lambda a: f"한 사람이 {a}일 걸리는 일을 x명이 함께 할 때 걸리는 날수 y일"),
    ([20, 30, 40], lambda a: f"톱니 {a}개인 바퀴 A와 맞물린 톱니 x개인 바퀴 B가 A가 1번 돌 때 도는 횟수 y번"),
    ([100, 200, 300], lambda a: f"책 {a}쪽을 하루에 x쪽씩 읽을 때 걸리는 날수 y일"),
    ([400, 600, 800], lambda a: f"둘레 {a} m인 운동장을 1분에 x m씩 걸을 때 한 바퀴에 걸리는 시간 y분"),
    ([16, 20, 32], lambda a: f"넓이가 {a} cm²인 평행사변형의 밑변 x cm와 높이 y cm"),
]
PROP_T = [
    ([2, 3, 4], lambda a: f"1분에 {a} L씩 물을 넣을 때 x분 동안 넣은 물의 양 y L"),
    ([3, 4, 5, 6], lambda a: f"한 변이 x cm인 정{ {3: '삼', 4: '사', 5: '오', 6: '육'}[a]}각형의 둘레 y cm"),
    ([2, 4, 6, 8], lambda a: f"{ {2: '오리', 4: '강아지', 6: '개미', 8: '거미'}[a]} x마리의 다리 수 y개"),
    ([2, 3, 5], lambda a: f"하루에 {a}쪽씩 x일 동안 푼 문제집 쪽수 y쪽"),
]
NICE = [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]

def step_for(amax, ticks):
    target = math.sqrt(amax) / (ticks * 0.5)
    for s in NICE:
        if s >= target:
            return s
    return NICE[-1]

def _probs():
    random.seed(1123_2)
    AS = [6, 8, 10, 12, 16, 18, 20, 24, 30, 36, 40, 48, 60]
    PAIRS = [(p, q) for p in AS for q in AS if q >= 2 * p]
    probs = []
    def add_formula(tag, a1, a2):
        fs = [dict(kind="inv", a=a1), dict(kind="inv", a=a2)]
        order = [0, 1]; random.shuffle(order)
        for gi, fi in enumerate(order):
            fs[fi]["mark"] = MARK[gi]
        probs.append(dict(type="F", tag=tag, f=fs))
    for _ in range(20):
        a = random.choice(AS); add_formula("부호 반대", a, -a)
    for _ in range(15):
        p, q = random.choice(PAIRS); add_formula("부호 반대·크기 다름", *random.choice([(p, -q), (-p, q)]))
    for k in range(35):
        p, q = random.choice(PAIRS); sg = 1 if k % 2 == 0 else -1
        a1, a2 = (sg * p, sg * q) if random.random() < .5 else (sg * q, sg * p)
        add_formula("같은 부호·크기 다름", a1, a2)
    probs[0:20] = random.sample(probs[0:20], 20); probs[35:70] = random.sample(probs[35:70], 35)
    for k in range(20):
        al, fn = INV_T[k % len(INV_T)]
        cand = [(p, q) for p in al for q in al if q >= 2 * p]
        p, q = random.choice(cand)
        a1, a2 = (p, q) if random.random() < .5 else (q, p)
        fs = [dict(kind="inv", a=a1, txt=fn(a1)), dict(kind="inv", a=a2, txt=fn(a2))]
        order = [0, 1]; random.shuffle(order)
        for gi, fi in enumerate(order):
            fs[fi]["mark"] = MARK[gi]
        probs.append(dict(type="S", tag="같은 상황·다른 수", f=fs))
    for k in range(10):
        il, ifn = random.choice([t for t in INV_T if max(t[0]) <= 60])
        pl, pfn = random.choice(PROP_T)
        ai, ap = random.choice(il), random.choice(pl)
        fs = [dict(kind="inv", a=ai, txt=ifn(ai)), dict(kind="prop", a=ap, txt=pfn(ap))]
        random.shuffle(fs)
        order = [0, 1]; random.shuffle(order)
        for gi, fi in enumerate(order):
            fs[fi]["mark"] = MARK[gi]
        probs.append(dict(type="S", tag="정비례 상황 vs 반비례 상황", f=fs))
    probs[70:90] = random.sample(probs[70:90], 20)
    for p in probs:
        amax = max(abs(f["a"]) for f in p["f"] if f["kind"] == "inv")
        p.update(T=8, s=step_for(amax, 8), quad1=p["type"] == "S")
    return probs
PROBS = _probs()

def tn(v):
    v = round(v, 6)
    if v == int(v):
        v = int(v)
    return f"−{-v}" if v < 0 else str(v)

def eqs(f):
    a = f["a"]
    if f["kind"] == "inv":
        return f"y = {'−' if a < 0 else ''}{{{abs(a)}/x}}"
    return "y = x" if a == 1 else f"y = {tn(a)}x"

COL = {"①": "red", "②": "blue"}

def graph(p, ats):
    T, s, q1 = p["T"], p["s"], p["quad1"]
    lo = 0 if q1 else -T
    R = T * s
    cx0, cy0, size = (110, 600, 500) if q1 else (330, 340, 560)
    u = size / (T - lo)
    X = lambda x: round(cx0 + (x / s - lo) * u, 1) if q1 else round(cx0 + x / s * u, 1)
    Y = lambda y: round(cy0 - (y / s - lo) * u, 1) if q1 else round(cy0 - y / s * u, 1)
    els = []
    lab_every = 1 if (T - lo) <= 12 else 2
    for i in range(lo, T + 1):
        els.append({"k": "L", "x": X(i * s), "y": Y(lo * s), "x2": X(i * s), "y2": Y(T * s), "c": "faint", "sw": 1.2})
        els.append({"k": "L", "x": X(lo * s), "y": Y(i * s), "x2": X(T * s), "y2": Y(i * s), "c": "faint", "sw": 1.2})
        if i and i % lab_every == 0:
            els.append({"k": "T", "x": X(i * s), "y": Y(0) + 24, "s": tn(i * s), "z": 17, "c": "soft"})
            els.append({"k": "T", "x": X(0) - 8, "y": Y(i * s) + 6, "s": tn(i * s), "z": 17, "c": "soft", "a": "e"})
    els.append({"k": "L", "x": X(lo * s) - (8 if lo < 0 else 0), "y": Y(0), "x2": X(R) + 16, "y2": Y(0), "sw": 3, "ar": 1})
    els.append({"k": "L", "x": X(0), "y": Y(lo * s) + (8 if lo < 0 else 0), "x2": X(0), "y2": Y(R) - 16, "sw": 3, "ar": 1})
    els.append({"k": "T", "x": X(R) + 24, "y": Y(0) + 8, "s": "x", "z": 24})
    els.append({"k": "T", "x": X(0) + 14, "y": Y(R) - 6, "s": "y", "z": 24})
    els.append({"k": "T", "x": X(0) - 10, "y": Y(0) + 22, "s": "O", "z": 18, "a": "e"})
    def segs(f):
        out = []
        if f["kind"] == "inv":
            for sg in ((1,) if q1 else (1, -1)):
                pts = []
                for i in range(1, 200):
                    x = sg * (R * i / 200)
                    y = f["a"] / x
                    if abs(y) <= R:
                        pts.append([X(x), Y(y)])
                out.append(thin(pts, 5))
        else:
            xm = min(R, R / f["a"])
            out.append([[X(0), Y(0)], [X(xm), Y(f["a"] * xm)]])
        return out
    for k, f in enumerate(sorted(p["f"], key=lambda f: f["mark"])):
        for pts in segs(f):
            if len(pts) > 1:
                els.append({"k": "P", "pts": pts, "z": 0, "sw": 3.5, **({"d": 1} if f["mark"] == "②" else {})})
        # 번호 이름표
        if f["kind"] == "inv":
            if f["mark"] == "①":
                ly = (0.86 if f["a"] > 0 else -0.86) * R; lx = f["a"] / ly
                tx, ty, an = X(lx) + 10, Y(ly) + 10, "s"
            else:
                lx = 0.9 * R; ly = f["a"] / lx
                tx, ty, an = X(lx), Y(ly) + (-12 if ly > 0 else 30), "e"
        else:
            ly = min(0.75 * R, f["a"] * 0.75 * R); lx = ly / f["a"]
            tx, ty, an = X(lx) - 10, Y(ly), "e"
        els.append({"k": "T", "x": tx, "y": ty, "s": f["mark"], "z": 30, "b": 800, **({"a": an} if an != "m" else {})})
    # 판서 줄마다 ㄱ · ㄴ 의 그래프 칠하기
    for lab, f in zip("ㄱㄴ", p["f"]):
        at = ats.get(lab)
        if at is None:
            continue
        for pts in segs(f):
            if len(pts) > 1:
                els.append({"k": "P", "pts": pts, "z": 0, "sw": 8, "c": "gold" if lab == "ㄱ" else "green", "at": at})
        els.append({"k": "T", "x": els[-1]["pts"][len(els[-1]["pts"]) // 3][0] + 16, "y": els[-1]["pts"][len(els[-1]["pts"]) // 3][1] - 14,
                    "s": lab, "z": 30, "b": 800, "c": "gold" if lab == "ㄱ" else "green", "at": at, "a": "s"})
    return els

def solve(c):
    n = int(c.no)
    p = PROBS[n - 1]
    f1, f2 = p["f"]
    want = f"ㄱ-{f1['mark']}, ㄴ-{f2['mark']}"
    need(c.ans0.strip() == want, f"답 {c.ans0} vs {want}")
    st = TAGST[p["tag"]]
    lines, ats = [], {}
    if p["type"] == "F":
        for lab, f in zip("ㄱㄴ", p["f"]):
            ats[lab] = len(lines)
            pos = f["a"] > 0
            lines.append(L(f"{lab}. {eqs(f)}: a {'> 0' if pos else '< 0'} → 제{'1 · 3' if pos else '2 · 4'}사분면", "a 의 부호로 사분면", nc=True))
        if (f1["a"] > 0) == (f2["a"] > 0):
            big = "ㄱ" if abs(f1["a"]) > abs(f2["a"]) else "ㄴ"
            fb, fs_ = (f1, f2) if big == "ㄱ" else (f2, f1)
            lines.append(L(f"|{tn(fb['a'])}| > |{tn(fs_['a'])}| → {big}{'이' if big == 'ㄱ' else '이'} 원점에서 더 먼 곡선", "|a| 가 클수록 원점에서 멀어요", nc=True))
        q = f"관계식 ㄱ. {eqs(f1)}, ㄴ. {eqs(f2)}의 그래프를 ①, ② 중에서 각각 찾으시오."
        plan = "a > 0 → 제1 · 3사분면, a < 0 → 제2 · 4사분면 · 같은 사분면이면 |a| 가 클수록 원점에서 먼 곡선"
    else:
        for lab, f in zip("ㄱㄴ", p["f"]):
            ats[lab] = len(lines)
            if f["kind"] == "inv":
                lines.append(L(f"{lab}. x × y = {f['a']} → {eqs(f)} (반비례 · 곡선)", "곱이 일정", nc=True))
            else:
                lines.append(L(f"{lab}. y는 x의 {f['a']}배 → {eqs(f)} (정비례 · 직선)", "원점을 지나는 직선", nc=True))
        if f1["kind"] == f2["kind"]:
            big = "ㄱ" if f1["a"] > f2["a"] else "ㄴ"
            lines.append(L(f"a 가 큰 {big}의 그래프가 원점에서 더 먼 곡선", "x = 1, 2 … 를 넣어 비교해도 돼요", nc=True))
        q = f"두 상황 ㄱ. {f1['txt']}, ㄴ. {f2['txt']} 사이의 관계를 나타낸 그래프를 ①, ② 중에서 각각 찾으시오. (x > 0)"
        plan = "상황에서 관계식 세우기 — 곱이 일정하면 반비례(곡선), 몇 배이면 정비례(직선) · a 가 클수록 원점에서 먼 곡선"
    lines.append(L(f"ㄱ → {f1['mark']}, ㄴ → {f2['mark']}", None, nc=True))
    return dict(st=st, q=q, plan=plan, lines=lines, ans=f"ㄱ → {f1['mark']}, ㄴ → {f2['mark']}", chk=c.ans0,
                fig={"kind": "dsl", "els": graph(p, ats), "must": 1})
