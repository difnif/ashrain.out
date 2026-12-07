# 입체도형 모서리의 위치 관계 — 총 모서리 = 자기 1 + 평행 + 만남 + 꼬인 위치 (중1 기본 도형 · 권도예 학습지 생성방 2026-12-07)
# 1~3단계(60): 네 가지 개수를 각각 구하기 · 4~5단계(40): 한 가지를 숨기고 원리로 구하기
from core import *

FIG = {}   # 발문 → (입체 종류, n) — 프린트에 겨냥도를 그릴 때 씀
AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
NOTE = "(모서리를 늘인 직선으로 생각해요)"

def solid(kind, n, cube=False):
    """kind 'P' 각기둥 · 'Y' 각뿔 → 이름, 꼭짓점 표기, 모서리 목록[(이름, 종류)]"""
    if kind == "P":
        top, bot = AL[:n], AL[n:2 * n]
        nm = {3: "삼각기둥", 4: {False: "직육면체", True: "정육면체", 2: "정사각기둥"}[cube], 5: "정오각기둥", 6: "정육각기둥"}[n]
        lab = f"{nm} {top}−{bot}"
        so = lambda a, b: "".join(sorted(a + b))
        edges = [(so(top[i], top[(i + 1) % n]), "윗면") for i in range(n)] + [(so(bot[i], bot[(i + 1) % n]), "밑면") for i in range(n)] + [(top[i] + bot[i], "옆") for i in range(n)]
    else:
        base = AL[:n]
        nm = {3: "삼각뿔", 4: "정사각뿔", 5: "정오각뿔", 6: "정육각뿔"}[n]
        lab = f"{nm} O−{base}"
        edges = [("O" + base[i], "옆") for i in range(n)] + [("".join(sorted(base[i] + base[(i + 1) % n])), "밑면") for i in range(n)]
    return nm, lab, edges

def counts(kind, n, ek):
    """(총, 평행, 만남, 꼬인)과 판서 메모"""
    p = 1 if n % 2 == 0 else 0
    if kind == "P":
        T = 3 * n
        if ek == "옆":
            par, meet = n - 1, 4
            mp, mm = f"다른 옆모서리 {n - 1}개", "두 끝점에서 2개씩"
        else:
            par, meet = 1 + 2 * p, (n - 1 - p) + 2
            mp = "마주 보는 면의 모서리 1개" + (" + 같은 면·마주 보는 면의 맞은편 모서리 2개" if p else "")
            mm = f"같은 면의 모서리 {n - 1 - p}개 + 옆모서리 2개"
    else:
        T = 2 * n
        if ek == "옆":
            par, meet = 0, n + 1
            mp, mm = "평행한 모서리는 없어요", f"꼭짓점 O에서 {n - 1}개 + 밑면 2개"
        else:
            par, meet = p, (n - 1 - p) + 2
            mp = "밑면의 맞은편 모서리 1개" if p else "평행한 모서리는 없어요"
            mm = f"밑면의 모서리 {n - 1 - p}개 + 옆모서리 2개"
    sk = T - 1 - par - meet
    assert sk >= 0
    return T, par, meet, sk, mp, mm

def pick(R, kinds):
    kind, n, cube = R.choice(kinds)
    nm, lab, edges = solid(kind, n, cube)
    e, ek = R.choice(edges)
    T, par, meet, sk, mp, mm = counts(kind, n, ek)
    return kind, n, cube, nm, lab, e, ek, T, par, meet, sk, mp, mm

def full(R, kinds, note=False):
    kind, n, cube, nm, lab, e, ek, T, par, meet, sk, mp, mm = pick(R, kinds)
    q = (f"{lab}에서 모서리 {e}에 대하여 ① 모서리 전체의 개수 ② {e}와 평행한 모서리 ③ {e}와 한 점에서 만나는 모서리 ④ {e}와 꼬인 위치에 있는 모서리의 개수를 각각 구하세요."
         + (f" {NOTE}" if note else ""))
    tot = f"{'3' if kind == 'P' else '2'} × {n} = {T}"
    lines = [L(f"① 모서리: {tot}", memo="각기둥 3 × n · 각뿔 2 × n"), L(f"② 평행: {par}", memo=mp), L(f"③ 만남: {meet}", memo=mm),
             L(f"④ 꼬인 위치: {T} − 1 − {par} − {meet} = {sk}", memo="전체 − 자기 − 평행 − 만남")]
    ans = f"① {T}개 ② {par}개 ③ {meet}개 ④ {sk}개"
    FIG[q] = (kind, n, cube, e)
    return q, ans, "꼬인 위치는 전체에서 자기 · 평행 · 만남을 빼요", lines, f"{T}, {par}, {meet}, {sk}"

BOX = [("P", 4, False), ("P", 4, True), ("P", 3, False)]
MID = [("Y", 3, False), ("Y", 4, False), ("P", 3, False), ("P", 4, 2)]
BIG = [("P", 5, False), ("P", 6, False), ("Y", 5, False), ("Y", 6, False)]
ALL = BOX + MID + BIG

def g4(R):
    kind, n, cube, nm, lab, e, ek, T, par, meet, sk, mp, mm = pick(R, ALL)
    note = f" {NOTE}" if n >= 5 else ""
    if R.random() < 0.5:
        q = f"{lab}의 모서리는 모두 {T}개입니다. 모서리 {e}와 평행한 모서리가 {par}개, 한 점에서 만나는 모서리가 {meet}개일 때, {e}와 꼬인 위치에 있는 모서리는 몇 개인가요?{note}"
        lines = [L(f"{T} = 1 + {par} + {meet} + (꼬인 위치)", memo="전체 = 자기 + 평행 + 만남 + 꼬인 위치"), L(f"꼬인 위치: {T} − 1 − {par} − {meet} = {sk}")]
        a = sk
    else:
        q = f"{lab}의 모서리는 모두 {T}개입니다. 모서리 {e}와 평행한 모서리가 {par}개, 꼬인 위치에 있는 모서리가 {sk}개일 때, {e}와 한 점에서 만나는 모서리는 몇 개인가요?{note}"
        lines = [L(f"{T} = 1 + {par} + (만남) + {sk}", memo="전체 = 자기 + 평행 + 만남 + 꼬인 위치"), L(f"만남: {T} − 1 − {par} − {sk} = {meet}")]
        a = meet
    FIG[q] = (kind, n, cube, e)
    return q, f"{a}개", "전체 = 자기 1 + 평행 + 만남 + 꼬인 위치", lines, str(a)

def g5(R):
    kind, n, cube, nm, lab, e, ek, T, par, meet, sk, mp, mm = pick(R, ALL)
    what = "각기둥" if kind == "P" else "각뿔"
    k = R.randint(0, 2)
    if k == 0:
        q = f"어떤 {what}에서 한 모서리와 평행한 모서리가 {par}개, 한 점에서 만나는 모서리가 {meet}개, 꼬인 위치에 있는 모서리가 {sk}개입니다. 이 {what}의 모서리는 모두 몇 개인가요?"
        lines = [L(f"전체: 1 + {par} + {meet} + {sk} = {T}", memo="자기 자신 1개를 빠뜨리지 않기")]
        a, ap = f"{T}개", str(T)
    elif k == 1:
        q = f"모서리가 모두 {T}개인 {what}에서 한 모서리와 한 점에서 만나는 모서리가 {meet}개, 꼬인 위치에 있는 모서리가 {sk}개입니다. 이 모서리와 평행한 모서리는 몇 개인가요?"
        lines = [L(f"{T} = 1 + (평행) + {meet} + {sk}"), L(f"평행: {T} − 1 − {meet} − {sk} = {par}")]
        a, ap = f"{par}개", str(par)
    else:
        q = f"어떤 {what}에서 한 모서리와 평행한 모서리가 {par}개, 한 점에서 만나는 모서리가 {meet}개, 꼬인 위치에 있는 모서리가 {sk}개입니다. 이 {what}의 밑면은 몇각형인가요?"
        lines = [L(f"전체: 1 + {par} + {meet} + {sk} = {T}"), L(f"{'3' if kind == 'P' else '2'} × n = {T}", memo=f"{what}의 모서리 = {'3' if kind == 'P' else '2'} × n"), L(f"n = {n}")]
        a, ap = f"{['', '', '', '삼', '사', '오', '육'][n]}각형", str(n)
        if R.random() < 0.0:
            return
        return q, a, "전체를 먼저 구하고 → 밑면의 변의 수", lines, ap, {"n": n}
    return q, a, "전체 = 자기 1 + 평행 + 만남 + 꼬인 위치", lines, ap

def edgepos():
    S = Set("m-edgepos", "입체도형 모서리의 위치 관계", "모서리의 위치 관계",
            {1: "직육면체 · 정육면체 · 삼각기둥", 2: "삼각뿔 · 사각뿔 · 각기둥", 3: "오각 · 육각 기둥과 뿔", 4: "하나를 숨기면? (입체 이름 있음)", 5: "하나를 숨기면? (입체 이름 없음)"},
            pp=10,
            tips={1: "평행 → 만남 → 꼬인 위치는 전체에서 빼기", 2: "각뿔의 옆모서리는 평행한 것이 없어요", 3: "같은 면에 있는 모서리는 꼬인 위치가 될 수 없어요",
                  4: "전체 = 자기 1 + 평행 + 만남 + 꼬인 위치", 5: "자기 자신 1개를 꼭 더해요"},
            note="한 모서리를 기준으로 나머지 모서리는 평행 · 한 점에서 만남 · 꼬인 위치 중 하나예요. 그래서 전체 모서리 = 기준 1 + 평행 + 만남 + 꼬인 위치. 꼬인 위치는 직접 세기보다 전체에서 빼는 것이 빠르고 정확해요.")
    R = rng(5311)
    G = {1: lambda R: full(R, BOX), 2: lambda R: full(R, MID), 3: lambda R: full(R, BIG, True), 4: g4, 5: g5}
    for st in range(1, 6):
        def one(st=st):
            r = G[st](R)
            if not r:
                return
            q, ans, plan, lines, ap = r[:5]
            sub = r[5] if len(r) > 5 else None
            S.add(st, q, ans, plan, lines, ap=ap, omr=("ex" if st <= 3 else "num"), sub=sub, key=q)
        fill(S, st, 20, one, tries=20000)
    return S
