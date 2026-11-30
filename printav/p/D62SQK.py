# 그릇에 물 채우기 — 정비례 그래프 50 (D62-SQK · 중1-1 · 권도예) — 1~40 알맞은 그래프 고르기 · 41~50 심화(관계식 · x의 범위 · 그래프)
#   문항 수치 · 보기 · 정답은 프린트 생성기(프로젝트 SRC-권도예-그릇물채우기-정비례그래프50-v1.py, 난수 씨앗 11233)를 그대로 따라 만들고
#   등록 정보의 답과 맞춰 본다. 그림: 왼쪽에 프린트의 그릇(옮김), 오른쪽에 보기 그래프 넷(2 × 2) — 틀린 보기는 이유와 함께 ✗,
#   맞는 보기는 노란 테두리. 심화는 모눈 위에 원점에서 가득 찰 때까지의 선분을 긋는다.
import random
from fractions import Fraction as F
from lib.kit import *

FRAME = "mprint"
TITLE = "그릇에 물 채우기 — 정비례 그래프 50"
SHORT = "그릇 물 채우기 50"
ICON = "🚰"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-1:좌표평면과 그래프", "m-prop"
DESC = "그릇에 물을 넣을 때 시간 · 높이 · 물의 양 사이의 정비례 그래프 고르기(축 이름 · 단위 · 숫자까지)와 관계식 · x의 범위 · 그래프 그리기(50문항)."
STAGES = {1: "시간 – 높이 그래프 고르기", 2: "시간 – 물의 양 그래프 고르기", 3: "물의 양 – 높이 그래프 고르기", 4: "심화 · 관계식 · x의 범위 · 그래프"}
MK = ["①", "②", "③", "④"]

def tn(v):
    v = F(v)
    return str(v.numerator) if v.denominator == 1 else f"{v.numerator}/{v.denominator}"

def dec(v):
    v = F(v)
    return str(v.numerator) if v.denominator == 1 else f"{float(v):g}"

def _gen():
    random.seed(1123_3)
    def make_shape(need_prism):
        kind = random.choice(["box", "box", "cube", "cyl", "tri", "hex"] if need_prism else ["box", "cyl", "cone", "bowl", "bottle", "hex", "cone"])
        if kind == "box":
            w, d = random.choice([(10, 10), (10, 20), (20, 10), (20, 15), (25, 20), (30, 20), (20, 20), (40, 25)])
            h = random.choice([20, 25, 30, 40])
            return dict(kind=kind, B=w * d, H=h, name="직육면체 모양의 그릇")
        if kind == "cube":
            a = random.choice([10, 20, 30])
            return dict(kind=kind, B=a * a, H=a, name="정육면체 모양의 그릇")
        if kind in ("cyl", "tri", "hex"):
            B = random.choice([50, 60, 80, 100, 120, 150, 200, 250, 300])
            h = random.choice([20, 25, 30, 40])
            nm = {"cyl": "원기둥", "tri": "삼각기둥", "hex": "육각기둥"}[kind] + " 모양의 그릇"
            return dict(kind=kind, B=B, H=h, name=nm)
        return dict(kind=kind, B=None, H=None, name={"cone": "원뿔 모양의 그릇", "bowl": "반구 모양의 그릇"}.get(kind, "병"))
    items = []
    qtypes = ["ht"] * 20 + ["vt"] * 10 + ["hv"] * 10
    random.shuffle(qtypes)
    for qt in qtypes:
        sh = make_shape(qt != "vt")
        if qt == "ht":
            B = sh["B"]
            ks = [k for k in (1, 2, 3, 4, 5) if k * 3 <= sh["H"]]
            k = random.choice(ks); r = k * B
            t0 = random.choice([t for t in (2, 3, 4, 5, 6) if k * t <= sh["H"]])
            good = dict(xl="x 시간(분)", yl="y 높이(cm)", x0=t0, y0=k * t0, kind="line")
            pool = [("swap", dict(xl="x 높이(cm)", yl="y 시간(분)", x0=k * t0, y0=t0, kind="line"), "x축과 y축이 바뀌었어요"),
                    ("val", dict(good, y0=k * t0 * 2), f"{t0}분 후 높이는 {k * t0} cm인데 {k * t0 * 2} cm로 적혔어요"),
                    ("qty", dict(good, yl="y 물의 양(cm³)", y0=r * t0), "y축이 높이가 아니라 물의 양이에요"),
                    ("unit", dict(good, xl="x 시간(초)"), "x축 단위가 초예요(분이어야 해요)"),
                    ("unit2", dict(good, yl="y 높이(m)"), "y축 단위가 m예요(cm여야 해요)"),
                    ("shape", dict(good, kind="curve"), "기둥 모양이면 높이가 일정하게 올라가 직선이에요"),
                    ("off", dict(good, kind="offset", b=k), "빈 그릇에서 시작하니 원점을 지나야 해요")]
            dat = dict(B=B, r=r, k=k, t0=t0)
        elif qt == "vt":
            rl = random.choice([2, 3, 4, 5]); t0 = random.choice([2, 3, 4, 5, 6])
            good = dict(xl="x 시간(분)", yl="y 물의 양(L)", x0=t0, y0=rl * t0, kind="line")
            pool = [("swap", dict(xl="x 물의 양(L)", yl="y 시간(분)", x0=rl * t0, y0=t0, kind="line"), "x축과 y축이 바뀌었어요"),
                    ("val", dict(good, y0=rl + t0), f"{t0}분 후 물의 양은 {rl} × {t0} = {rl * t0} L예요"),
                    ("unit", dict(good, yl="y 물의 양(mL)"), "y축 단위가 mL예요(L여야 해요)"),
                    ("qty", dict(good, yl="y 높이(cm)"), "y축이 물의 양이 아니라 높이예요"),
                    ("shape", dict(good, kind="curve"), "그릇 모양과 상관없이 물의 양은 일정하게 늘어 직선이에요"),
                    ("off", dict(good, kind="offset", b=rl), "처음 물의 양은 0이니 원점을 지나야 해요")]
            if sh["kind"] in ("cone", "bowl", "bottle"):
                pool.insert(0, pool.pop([p[0] for p in pool].index("shape")))
            dat = dict(rl=rl, t0=t0)
        else:
            B = sh["B"]; h0 = random.choice([h for h in (2, 3, 4, 5) if h <= sh["H"]]); v0 = B * h0
            good = dict(xl="x 물의 양(cm³)", yl="y 높이(cm)", x0=v0, y0=h0, kind="line")
            pool = [("swap", dict(xl="x 높이(cm)", yl="y 물의 양(cm³)", x0=h0, y0=v0, kind="line"), "x축과 y축이 바뀌었어요"),
                    ("val", dict(good, y0=h0 * 2), f"{v0} cm³를 넣으면 높이는 {v0} ÷ {B} = {h0} cm예요"),
                    ("qty", dict(good, xl="x 시간(분)"), "x축이 물의 양이 아니라 시간이에요"),
                    ("unit", dict(good, xl="x 물의 양(L)"), "x축 단위가 L예요(cm³여야 해요)"),
                    ("shape", dict(good, kind="curve"), "기둥 모양이면 넣은 양에 정비례해 직선이에요"),
                    ("off", dict(good, kind="offset", b=1), "물을 넣지 않으면 높이가 0 — 원점을 지나야 해요")]
            dat = dict(B=B, h0=h0, v0=v0)
        first = [pool[0]] if pool[0][0] == "shape" and qt == "vt" and sh["kind"] in ("cone", "bowl", "bottle") else []
        rest = [p for p in pool if p not in first]
        ds = first + random.sample(rest, 3 - len(first))
        opts = [("ok", good, "정답")] + ds
        random.shuffle(opts)
        ai = [i for i, o in enumerate(opts) if o[0] == "ok"][0]
        items.append(dict(qt=qt, sh=sh, opts=opts, ans=ai, **dat))
    adv = []
    seen_adv = set()
    def t_ok(T):
        return any(T % st == 0 and T / st <= 10 for st in (F(1, 2), F(1), F(2), F(5), F(10)))
    for k in range(10):
        kind = ["box", "box", "cyl", "box", "hex", "box", "cyl", "box", "tri", "box"][k]
        while True:
            if kind == "box":
                w, d = random.choice([(20, 10), (25, 20), (30, 20), (40, 25), (20, 15), (50, 20)]); B = w * d
                H = random.choice([20, 24, 30, 36, 40])
                nm = "직육면체 모양의 빈 물통"
            else:
                B = random.choice([100, 150, 200, 250, 300, 400, 500]); H = random.choice([20, 24, 30, 36, 40])
                nm = {"cyl": "원기둥", "hex": "육각기둥", "tri": "삼각기둥"}[kind] + " 모양의 빈 물통"
            mode = "hv" if k in (3, 7) else "ht"
            if mode == "ht":
                unit = random.choice(["L/분", "mL/초", "L/분"])
                if unit == "L/분":
                    rl = random.choice([F(1, 2), F(1), F(3, 2), F(2), F(3), F(4), F(6)]); r = rl * 1000
                    rtxt = f"1분에 {tn(rl).replace('1/2', '0.5').replace('3/2', '1.5')} L씩"; xu = "분"
                else:
                    rm = random.choice([10, 20, 25, 50]); r = F(rm); rtxt = f"1초에 {rm} mL씩"; xu = "초"
                kk = r / B
                T = F(H) / kk
                if T.denominator == 1 and 4 <= T <= 60 and kk.denominator <= 4 and t_ok(T) and (B, H, kk) not in seen_adv:
                    break
            else:
                kk = F(1000, B)
                T = F(H) / kk
                if T.denominator in (1, 2) and T <= 30 and t_ok(T) and (B, H, kk) not in seen_adv:
                    rtxt = ""; xu = "L"; r = None; break
        seen_adv.add((B, H, kk))
        adv.append(dict(B=B, H=H, kk=kk, T=T, mode=mode, rtxt=rtxt, xu=xu, r=r, nm=nm))
    return items, adv
ITEMS, ADV = _gen()

def kx(k):
    k = F(k)
    if k == 1:
        return "x"
    return f"{k.numerator}x" if k.denominator == 1 else f"{{{k.numerator}/{k.denominator}}}x"

# ── 보기 그래프(DSL) ──
def opt_graph(spec, ox, oy, W=150, H=118, mk="", at_x=None, at_box=None):
    els = []
    X = lambda t: ox + t * W
    Y = lambda t: oy - t * H
    els.append({"k": "L", "x": X(0), "y": Y(0), "x2": X(1) + 10, "y2": Y(0), "sw": 2.5, "ar": 1})
    els.append({"k": "L", "x": X(0), "y": Y(0), "x2": X(0), "y2": Y(1) - 10, "sw": 2.5, "ar": 1})
    els.append({"k": "T", "x": X(0) + 8, "y": Y(1) - 14, "s": spec["yl"], "z": 19, "a": "s"})
    els.append({"k": "T", "x": X(1) + 12, "y": Y(0) + 50, "s": spec["xl"], "z": 19, "a": "e"})
    els.append({"k": "T", "x": X(0) - 8, "y": Y(0) + 20, "s": "O", "z": 18, "a": "e"})
    px = py = 0.62
    if spec["kind"] == "line":
        els.append({"k": "L", "x": X(0), "y": Y(0), "x2": X(0.95), "y2": Y(0.95), "sw": 3.5})
    elif spec["kind"] == "curve":
        els.append({"k": "P", "pts": [[round(X(t), 1), round(Y(py * (t / px) ** 0.5), 1)] for t in [i / 30 * 0.95 for i in range(31)]], "z": 0, "sw": 3.5})
    else:
        els.append({"k": "L", "x": X(0), "y": Y(0.25), "x2": X(0.95), "y2": Y(0.25 + 0.95 * (py - 0.25) / px), "sw": 3.5})
        els.append({"k": "T", "x": X(0) - 8, "y": Y(0.25) + 7, "s": str(spec.get("b", "")), "z": 20, "a": "e"})
    els.append({"k": "L", "x": X(px), "y": Y(py), "x2": X(px), "y2": Y(0), "sw": 1.5, "d": 1, "c": "soft"})
    els.append({"k": "L", "x": X(px), "y": Y(py), "x2": X(0), "y2": Y(py), "sw": 1.5, "d": 1, "c": "soft"})
    els.append({"k": "D", "x": X(px), "y": Y(py), "r": 5})
    els.append({"k": "T", "x": X(px), "y": Y(0) + 24, "s": str(spec["x0"]), "z": 20})
    els.append({"k": "T", "x": X(0) - 8, "y": Y(py) + 7, "s": str(spec["y0"]), "z": 20, "a": "e"})
    els.append({"k": "T", "x": ox - 34, "y": Y(1) + 4, "s": mk, "z": 28})
    if at_x is not None:
        els.append({"k": "X", "x": X(0.5), "y": Y(0.5), "s": 40, "sw": 6, "at": at_x})
    if at_box is not None:
        els.append({"k": "R", "x": ox - 54, "y": Y(1) - 34, "w": W + 76, "h": H + 82, "rx": 12, "c": "gold", "sw": 5, "at": at_box})
    return els

def solve(c):
    n = int(c.no)
    bb = c.it["bbox"]
    if n <= 40:
        it = ITEMS[n - 1]
        need(c.ans0.strip() == str(it["ans"] + 1), f"정답 번호 {c.ans0} vs {it['ans'] + 1}")
        qt = it["qt"]
        st = {"ht": 1, "vt": 2, "hv": 3}[qt]
        lines = []
        if qt == "ht":
            B, r, k, t0 = it["B"], it["r"], it["k"], it["t0"]
            lines.append(L(f"1분에 높아지는 높이 = {r} ÷ {B} = {k}", "넣은 물의 양 ÷ 밑넓이 (cm)"))
            lines.append(L(f"y = {kx(k)}", "x분 후 높이 — 원점을 지나는 직선", nc=True))
            lines.append(L(f"x = {t0}일 때 y = {k} × {t0} = {k * t0}", f"점 ({t0}, {k * t0})"))
            stem = f"이 그릇에 1분에 {r} cm³씩 물을 넣는다. 물을 넣기 시작한 지 x분 후 물의 높이를 y cm라 할 때"
            plan = "1분에 높아지는 높이 = 넣는 물의 양 ÷ 밑넓이 → y = ax · 축 · 단위 · 점까지 확인"
        elif qt == "vt":
            rl, t0 = it["rl"], it["t0"]
            lines.append(L(f"1분에 {rl} L씩 늘어요 → y = {rl}x", "그릇 모양과 상관없이 물의 양은 일정하게 늘어요", nc=True))
            lines.append(L(f"x = {t0}일 때 y = {rl} × {t0} = {rl * t0}", f"점 ({t0}, {rl * t0})"))
            stem = f"이 그릇에 1분에 {rl} L씩 물을 넣는다. 물을 넣기 시작한 지 x분 후 그릇에 들어간 물의 양을 y L라 할 때"
            plan = "물의 양은 시간에 정비례(그릇 모양과 상관없이) → y = ax · 축 · 단위 · 점까지 확인"
        else:
            B, h0, v0 = it["B"], it["h0"], it["v0"]
            lines.append(L(f"높이 = 물의 양 ÷ {B} → y = {{x/{B}}}", "밑넓이로 나눠요", nc=True))
            lines.append(L(f"x = {v0}일 때 y = {v0} ÷ {B} = {h0}", f"점 ({v0}, {h0})"))
            stem = "이 그릇에 물을 x cm³ 넣었을 때 물의 높이를 y cm라 할 때"
            plan = "높이 = 물의 양 ÷ 밑넓이 → y = ax · 축 · 단위 · 점까지 확인"
        nl = len(lines)
        wrong = [i for i in range(4) if i != it["ans"]]
        for j, i in enumerate(wrong):
            lines.append(L(f"{MK[i]} 아니에요 — {it['opts'][i][2]}", None, nc=True))
        lines.append(L(f"축 · 단위 · 점이 모두 맞는 그래프 → {MK[it['ans']]}", None, nc=True))
        f, C, ps = cell_fig(c, bb[0], bb[0] + 118, box=(220, 300), off=(0, 200), y1=bb[1] + 80)
        els = f["els"] if f else []
        origin = [(285, 230), (485, 230), (285, 520), (485, 520)]
        for i, o in enumerate(it["opts"]):
            ox, oy = origin[i]
            els += opt_graph(o[1], ox, oy, W=140, H=140, mk=MK[i], at_x=(nl + wrong.index(i)) if i in wrong else None,
                             at_box=(len(lines) - 1) if i == it["ans"] else None)
        q = f"다음 {it['sh']['name']}에서, {stem}, x와 y 사이의 관계를 바르게 나타낸 그래프를 고르시오."
        return dict(st=st, q=q, plan=plan, lines=lines, ans=MK[it["ans"]], chk=str(it["ans"] + 1), fig={"kind": "dsl", "els": els, "must": 1})
    a = ADV[n - 41]
    want = f"y={tn(a['kk'])}x, 0≤x≤{dec(a['T'])}"
    need(c.ans0.strip() == want, f"심화 답 {c.ans0} vs {want}")
    kk, T, H, B = a["kk"], a["T"], a["H"], a["B"]
    lines = []
    if a["mode"] == "ht":
        r = a["r"]
        rt = a["rtxt"].replace("씩", "")
        lines.append(L(f"{rt} = {tn(r)} cm³", "1 L = 1000 cm³ · 1 mL = 1 cm³", nc=True))
        lines.append(L(f"1{a['xu']}에 높아지는 높이 = {r} ÷ {B} = {dec(kk) if kk.denominator in (1, 2, 4) else tn(kk)}", "넣은 물의 양 ÷ 밑넓이 (cm)"))
        stem = f"{a['nm']}에 {a['rtxt']} 물을 넣는다. 물을 넣기 시작한 지 x{a['xu']} 후 물의 높이를 y cm라 할 때, 물이 가득 찰 때까지의 그래프를 그리고 관계식과 x의 범위를 구하시오."
        xl = f"x 시간({a['xu']})"
    else:
        lines.append(L("1 L = 1000 cm³", "부피의 단위 바꾸기", nc=True))
        lines.append(L(f"1 L 넣을 때 높이 = 1000 ÷ {B} = {dec(kk) if kk.denominator in (1, 2, 4) else tn(kk)}", "넣은 물의 양 ÷ 밑넓이 (cm)"))
        stem = f"{a['nm']}에 물을 x L 넣었을 때 물의 높이를 y cm라 할 때, 물이 가득 찰 때까지의 그래프를 그리고 관계식과 x의 범위를 구하시오. (1 L = 1000 cm³)"
        xl = "x 물의 양(L)"
    lines.append(L(f"관계식: y = {kx(kk)}", "원점을 지나는 직선", nc=True))
    kt = str(kk) if kk.denominator == 1 else f"{{{kk.numerator}/{kk.denominator}}}"
    lines.append(L(f"가득 차는 때 → {H} ÷ {kt} = {dec(T)}", "높이가 그릇 높이에 닿을 때"))
    lines.append(L(f"x의 범위: 0 ≤ x ≤ {dec(T)}", "빈 물통 ~ 가득 찰 때", nc=True))
    lines.append(L(f"그래프: 원점에서 ({dec(T)}, {H})까지 이은 선분", None, nc=True))
    ycut = min([s_.y0 - 2 for s_ in c.x.R.spans if s_.t.strip().startswith("관계식") and s_.x0 < bb[0] + 190] or [bb[3]])
    f, C, ps = cell_fig(c, bb[0], bb[0] + 190, box=(230, 330), off=(0, 170), y0=bb[1] + 22, y1=ycut)
    els = f["els"] if f else []
    # 모눈
    N, gx0, gy0, cw = 10, 290, 560, 32
    sx = next(s for s in (F(1), F(2), F(5), F(10), F(20), F(1, 2)) if T / s <= N and T % s == 0)
    sy = next(s for s in (F(2), F(4), F(5), F(6), F(10)) if F(H) / s <= N and F(H) % s == 0)
    els.append({"k": "G", "x": gx0, "y": gy0 - N * cw, "cw": cw, "ch": cw, "nx": N, "ny": N, "c": "grid", "sw": 1.5})
    els.append({"k": "L", "x": gx0, "y": gy0, "x2": gx0 + N * cw + 16, "y2": gy0, "sw": 3, "ar": 1})
    els.append({"k": "L", "x": gx0, "y": gy0, "x2": gx0, "y2": gy0 - N * cw - 16, "sw": 3, "ar": 1})
    for i in range(1, N + 1):
        if i % 2 == 0:
            els.append({"k": "T", "x": gx0 + i * cw, "y": gy0 + 24, "s": dec(i * sx), "z": 18})
            els.append({"k": "T", "x": gx0 - 6, "y": gy0 - i * cw + 6, "s": tn(i * sy), "z": 18, "a": "e"})
    els.append({"k": "T", "x": gx0 - 8, "y": gy0 + 22, "s": "O", "z": 18, "a": "e"})
    els.append({"k": "T", "x": gx0 + 4, "y": gy0 - N * cw - 22, "s": "y 높이(cm)", "z": 20, "a": "s"})
    els.append({"k": "T", "x": gx0 + N * cw + 16, "y": gy0 + 50, "s": xl, "z": 20, "a": "e"})
    ex, ey = gx0 + float(T / sx) * cw, gy0 - float(F(H) / sy) * cw
    k_end = len(lines) - 1
    els.append({"k": "L", "x": gx0, "y": gy0, "x2": round(ex, 1), "y2": round(ey, 1), "c": "gold", "sw": 6, "at": k_end})
    els.append({"k": "D", "x": round(ex, 1), "y": round(ey, 1), "r": 9, "f": "gold", "at": k_end - 2})
    els.append({"k": "T", "x": round(ex, 1) - 10, "y": round(ey, 1) - 16, "s": f"({dec(T)}, {H})", "z": 24, "c": "gold", "a": "e", "at": k_end - 2})
    plan = "1분(1 L)에 높아지는 높이 = 넣는 물의 양 ÷ 밑넓이 → y = ax · 가득 찰 때 = 그릇 높이 ÷ a"
    ans = f"y = {kx(kk)}, 0 ≤ x ≤ {dec(T)}"
    return dict(st=4, q=stem, plan=plan, lines=lines, ans=ans, chk=c.ans0, fig={"kind": "dsl", "els": els, "must": 1})
