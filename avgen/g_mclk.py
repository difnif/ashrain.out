# 시계에서의 각도 — 중1 기본 도형 · 5단계 100문항 (권도예 학습지 생성방 2026-12-07)
# 1 정각 · 30분의 각  2 h시 m분의 각  3 시간이 흐른 뒤의 각  4 각도 → 시각(정수 분)  5 겹침 · 일직선 · 직각(분수 분)
from core import *

CLK = {}   # 발문 → (시, 분) — 프린트에 시계 그림을 그릴 때 씀

def deg(v):
    v = Fr(v)
    return DEC(v) if v.denominator != 1 else str(v.numerator)

def small(gap):
    """시침 각 − 분침 각(시계 방향 차)을 0~360으로 → 작은 쪽 각"""
    g = Fr(gap) % 360
    return g if g <= 180 else 360 - g

def angle_lines(h, m):
    H = Fr(30 * (h % 12)) + Fr(m, 2); Mn = Fr(6 * m)
    hi, lo = (H, Mn) if H >= Mn else (Mn, H)
    d = hi - lo
    ln = [L(f"시침: 30 × {h % 12} + {{1/2}} × {m} = {deg(H)}" if m else f"시침: 30 × {h % 12} = {deg(H)}", memo="12시 방향에서 잰 각(°)"),
          L(f"분침: 6 × {m} = {deg(Mn)}" if m else "분침: 0", memo="1분에 6°"),
          L(f"{deg(hi)} − {deg(lo)} = {deg(d)}")]
    if d > 180:
        ln.append(L(f"360 − {deg(d)} = {deg(360 - d)}", memo="180°보다 크면 반대쪽 각"))
    return ln, small(H - Mn)

def g1(R):
    h = R.randint(1, 12); m = R.choice([0, 30])
    if R.random() < 0.3:
        m = 0
    if h == 12 and m == 0:
        return
    q = f"{h}시 {m}분일 때, 시계의 시침과 분침이 이루는 각 중 작은 쪽의 크기를 구하세요." if m else f"{h}시 정각일 때, 시계의 시침과 분침이 이루는 각 중 작은 쪽의 크기를 구하세요."
    ln, a = angle_lines(h, m)
    CLK[q] = (h, m)
    return q, f"{deg(a)}°", "시침은 한 시간에 30°, 분침은 1분에 6°", ln, deg(a)

def g2(R):
    h = R.randint(1, 12); m = R.choice([x for x in range(1, 60) if x not in (30,)])
    q = f"{h}시 {m}분일 때, 시계의 시침과 분침이 이루는 각 중 작은 쪽의 크기를 구하세요."
    ln, a = angle_lines(h, m)
    CLK[q] = (h, m)
    return q, f"{deg(a)}°", "시침은 1분에 {1/2}°씩 더 움직여요", ln, deg(a)

def g3(R):
    kd = R.randint(0, 3)
    if kd == 0:
        t = R.randint(3, 50)
        q = f"분침이 {t}분 동안 움직인 각의 크기를 구하세요."
        return q, f"{6 * t}°", "분침은 1분에 6°", [L(f"6 × {t} = {6 * t}", memo="분침 1분에 6°")], str(6 * t)
    if kd == 1:
        hh, mm = R.randint(0, 5), R.choice([0, 10, 20, 24, 30, 36, 40, 48, 50])
        if hh == 0 and mm == 0:
            return
        t = 60 * hh + mm
        tt = (f"{hh}시간 " if hh else "") + (f"{mm}분" if mm else "")
        a = Fr(t, 2)
        q = f"시침이 {tt.strip()} 동안 움직인 각의 크기를 구하세요."
        ln = ([L(f"{hh}시간 {mm}분 = {t}분")] if hh and mm else ([L(f"{hh}시간 = {t}분")] if hh else [])) + [L(f"{{1/2}} × {t} = {deg(a)}", memo="시침 1분에 {1/2}°")]
        return q, f"{deg(a)}°", "시침은 1시간에 30°, 1분에 {1/2}°", ln, deg(a)
    if kd == 2:
        h, t = R.randint(1, 11), R.randint(5, 55)
        gap = Fr(30 * h) - Fr(11 * t, 2)
        a = small(gap)
        q = f"{h}시 정각에서 {t}분이 지났을 때, 시침과 분침이 이루는 각 중 작은 쪽의 크기를 구하세요."
        ln, a2 = angle_lines(h, t)
        assert a == a2
        CLK[q] = (h, t)
        return q, f"{deg(a)}°", "흐른 뒤의 시각을 먼저 구해요", [L(f"{h}시 {t}분", memo="흐른 뒤의 시각")] + ln, deg(a)
    # 두 바늘이 움직인 각의 차
    t = R.randint(4, 40)
    a = Fr(11 * t, 2)
    q = f"{t}분 동안 분침은 시침보다 몇 도 더 움직이나요?"
    ln = [L(f"분침: 6 × {t} = {6 * t}"), L(f"시침: {{1/2}} × {t} = {deg(Fr(t, 2))}"), L(f"{6 * t} − {deg(Fr(t, 2))} = {deg(a)}")]
    return q, f"{deg(a)}°", "1분마다 6 − {1/2} = {11/2}°씩 벌어져요", ln, deg(a)

def g4(R):
    """각도 → 시각 (답이 정수 분)"""
    h = R.randint(1, 11)
    if R.random() < 0.55 and h <= 6:
        m = R.choice(range(2, 58, 2))
        th = Fr(30 * h) - Fr(11 * m, 2)
        if not (0 < th <= 180) or th.denominator != 1:
            return
        q = f"{h}시와 {h + 1}시 사이에서 시침과 분침이 처음으로 {deg(th)}°를 이루는 시각을 구하세요."
        ln = [L(f"{h}시 x분", memo="처음에는 분침이 시침 뒤에"), L(f"{30 * h} + {{x/2}} − 6x = {deg(th)}"), L(f"{{11/2}}x = {30 * h - th}"), L(f"x = {m}")]
        sub = {"x": m}
    else:
        m = R.choice(range(2, 60, 2))
        th = Fr(11 * m, 2) - Fr(30 * h)
        if not (0 < th <= 180) or th.denominator != 1:
            return
        q = f"{h}시와 {h + 1}시 사이에서 분침이 시침을 앞지른 뒤 두 바늘이 처음으로 {deg(th)}°를 이루는 시각을 구하세요."
        ln = [L(f"{h}시 x분", memo="분침이 시침 앞에"), L(f"6x − ({30 * h} + {{x/2}}) = {deg(th)}"), L(f"{{11/2}}x = {30 * h + th}"), L(f"x = {m}")]
        sub = {"x": m}
    CLK[q] = (h, m)
    return q, f"{h}시 {m}분", "시침 각과 분침 각을 x로 나타내 식을 세워요", ln, f"{h}시 {m}분", sub

def g5(R):
    kd = R.randint(0, 2); h = R.randint(1, 11)
    if kd == 0:
        if h == 11:
            return
        x = Fr(60 * h, 11); what = "시계의 두 바늘이 겹치는"; eq = f"6x = {30 * h} + {{x/2}}"; mid = f"{{11/2}}x = {30 * h}"
    elif kd == 1:
        if h <= 4:
            x = Fr(60 * h + 360, 11); eq = f"6x − ({30 * h} + {{x/2}}) = 180"; mid = f"{{11/2}}x = {30 * h + 180}"
        elif h >= 7:
            x = Fr(60 * h - 360, 11); eq = f"({30 * h} + {{x/2}}) − 6x = 180"; mid = f"{{11/2}}x = {30 * h - 180}"
        else:
            return
        what = "시계의 두 바늘이 일직선(180°)을 이루는"
    else:
        if R.random() < 0.5 and h >= 3:
            x = Fr(60 * h - 180, 11); eq = f"({30 * h} + {{x/2}}) − 6x = 90"; mid = f"{{11/2}}x = {30 * h - 90}"
            what = "분침이 시침보다 뒤에 있으면서 두 바늘이 직각(90°)을 이루는"
        elif h <= 7:
            x = Fr(60 * h + 180, 11); eq = f"6x − ({30 * h} + {{x/2}}) = 90"; mid = f"{{11/2}}x = {30 * h + 90}"
            what = "분침이 시침을 앞지른 뒤 두 바늘이 처음으로 직각(90°)을 이루는"
        else:
            return
    if not (0 < x < 60):
        return
    q = f"{h}시와 {h + 1}시 사이에서 {what} 시각을 구하세요."
    ln = [L(f"{h}시 x분", memo=f"시침 {30 * h} + {{x/2}}° · 분침 6x°"), L(eq), L(mid), L(f"x = {N(x)}", memo=f"{MX(x)}분")]
    return q, f"{h}시 {MX(x)}분", "분이 분수로 나와요 — 대분수로 써요", ln, f"{h}시 {plain(MX(x))}분", {"x": x}

def clkang():
    S = Set("m-clkang", "시계에서의 각도", "시계의 각도",
            {1: "정각 · 30분의 각", 2: "몇 시 몇 분의 각", 3: "시간이 흐른 뒤의 각", 4: "각도로 시각 구하기", 5: "겹침 · 일직선 · 직각"},
            pp=10,
            tips={1: "시침은 숫자 한 칸(1시간)에 30°", 2: "시침 30 × 시 + {1/2} × 분, 분침 6 × 분", 3: "분침 1분 6°, 시침 1분 {1/2}°",
                  4: "1분마다 두 바늘은 {11/2}°씩 벌어지거나 좁혀져요", 5: "식을 세우면 분이 분수로 나와요"},
            note="12시 방향을 0°로 두고 시침·분침이 시계 방향으로 간 각을 각각 구한 뒤 빼요. 180°보다 크면 360°에서 빼서 작은 쪽 각을 답해요.")
    R = rng(4211)
    G = {1: g1, 2: g2, 3: g3, 4: g4, 5: g5}
    for st in range(1, 6):
        def one(st=st):
            r = G[st](R)
            if not r:
                return
            q, ans, plan, lines, ap = r[:5]
            sub = r[5] if len(r) > 5 else None
            S.add(st, q, ans, plan, lines, ap=ap, omr=("ex" if st >= 4 or "." in str(ap) else "num"), sub=sub, key=q)
        fill(S, st, 20, one, tries=20000)
    return S
