# 원뿔대의 겉넓이 26 (GWP-CNX · 중1-2 · 김소현) — 겉넓이 = 윗면 + 아랫면 + 옆넓이 · 옆넓이 = 큰 부채꼴 − 작은 부채꼴
#   원뿔의 옆넓이(부채꼴) = π × (밑면 반지름) × (모선). 문항 수치는 프린트 생성기(프로젝트 SRC-원뿔대겉넓이-예제4연습26-김소현-v1.py)와 같다.
#   그림: 원뿔대를 다시 그리고 — 윗면 · 아랫면 · 큰 원뿔 옆면 · 작은 원뿔 옆면 · 원뿔대 옆면을 차례로 칠한다.
import math, re
from lib.kit import *

FRAME = "mprint"
TITLE = "원뿔대의 겉넓이 26"
SHORT = "원뿔대 겉넓이 26"
ICON = "🪣"
GRADE, LEVEL, UNIT, AFTER = "중1", "중등", "m1-2:입체도형", "m-solid"
DESC = "원뿔대의 겉넓이 = 윗면 + 아랫면 + (큰 부채꼴 − 작은 부채꼴) — 지름 · 옆넓이만 · 필요 없는 길이에 속지 않기(26문항)."
STAGES = {1: "쉬운 수로", 2: "헷갈리는 문제"}

cm = lambda v: f"{v}cm"
dia = lambda v: f"지름 {v}cm"
EASY = [(1, 2, 3, 6), (2, 4, 3, 6), (1, 3, 2, 6), (2, 3, 4, 6), (1, 2, 5, 10), (3, 6, 4, 8), (2, 4, 5, 10), (1, 4, 2, 8), (3, 5, 3, 5), (2, 6, 2, 6)]
P = [dict(t="다음 원뿔대의 겉넓이를 구하시오.", p=p, ask="total", f=dict(top=cm(p[0]), bot=cm(p[1]), sl=cm(p[2]), fd=cm(p[3] - p[2]))) for p in EASY]
def add(t, p, ask="total", **f):
    P.append(dict(t=t, p=p, ask=ask, f=f))
add("다음 원뿔대의 겉넓이를 구하시오. (그림의 길이는 지름입니다.)", (2, 4, 3, 6), top=dia(4), bot=dia(8), sl=cm(3), fd=cm(3))
add("다음 원뿔대의 겉넓이를 구하시오. (두 밑면에 적힌 길이는 지름입니다.)", (1, 3, 2, 6), top=dia(2), bot=dia(6), sl=cm(2), fd=cm(4))
add("다음 원뿔대의 옆넓이만 구하시오.", (2, 4, 4, 8), ask="side", top=cm(2), bot=cm(4), sl=cm(4), fd=cm(4))
add("다음 그림에서 작은 원뿔의 모선은 4cm, 큰 원뿔 전체의 모선은 12cm입니다. 원뿔대의 겉넓이를 구하시오.", (1, 3, 4, 12), top=cm(1), bot=cm(3), sl=cm(4), bigL="전체 12cm")
add("다음 원뿔대의 겉넓이를 구하시오. (두 밑면에 적힌 길이는 지름입니다.)", (3, 5, 6, 10), top=dia(6), bot=dia(10), sl=cm(6), fd=cm(4))
add("원뿔대의 모선은 6cm, 큰 원뿔 전체의 모선은 9cm입니다. 잘라 낸 작은 원뿔의 모선부터 구하고, 원뿔대의 겉넓이를 구하시오.", (2, 6, 3, 9), top=cm(2), bot=cm(6), fd=cm(6), bigL="전체 9cm")
add("원뿔대의 높이는 4cm입니다. 이 원뿔대의 겉넓이를 구하시오. (필요 없는 길이도 있습니다.)", (3, 6, 5, 10), top=cm(3), bot=cm(6), sl=cm(5), fd=cm(5), h=cm(4))
add("원뿔대의 전개도에서 옆면은 반지름 10cm인 부채꼴에서 반지름 5cm인 부채꼴을 잘라 낸 모양입니다. 두 밑면의 반지름이 2cm, 4cm일 때 겉넓이를 구하시오.", (2, 4, 5, 10), top=cm(2), bot=cm(4))
add("다음 원뿔대의 옆넓이만 구하시오.", (3, 6, 3, 6), ask="side", top=cm(3), bot=cm(6), sl=cm(3), fd=cm(3))
add("다음 원뿔대의 겉넓이를 구하시오. (두 밑면에 적힌 길이는 지름입니다.)", (2, 5, 2, 5), top=dia(4), bot=dia(10), sl=cm(2), fd=cm(3))
add("다음 그림에서 작은 원뿔의 모선은 4cm, 큰 원뿔 전체의 모선은 10cm입니다. 원뿔대의 겉넓이를 구하시오.", (2, 5, 4, 10), top=cm(2), bot=cm(5), sl=cm(4), bigL="전체 10cm")
add("원뿔대의 모선은 2cm, 큰 원뿔 전체의 모선은 8cm입니다. 원뿔대의 겉넓이를 구하시오.", (3, 4, 6, 8), top=cm(3), bot=cm(4), fd=cm(2), bigL="전체 8cm")
add("원뿔대의 전개도에서 옆면은 반지름 9cm인 부채꼴에서 반지름 3cm인 부채꼴을 잘라 낸 모양입니다. 두 밑면의 반지름이 1cm, 3cm일 때 겉넓이를 구하시오.", (1, 3, 3, 9), top=cm(1), bot=cm(3))
add("원뿔대의 높이는 4cm입니다. 이 원뿔대의 겉넓이를 구하시오. (필요 없는 길이도 있습니다.)", (6, 9, 10, 15), top=cm(6), bot=cm(9), sl=cm(10), fd=cm(5), h=cm(4))
add("다음 원뿔대의 옆넓이만 구하시오. (두 밑면에 적힌 길이는 지름입니다.)", (1, 4, 1, 4), ask="side", top=dia(2), bot=dia(8), sl=cm(1), fd=cm(3))
add("윗면이 뚫려 있는(윗면 없음) 원뿔대 모양 그릇이 있습니다. 이 그릇의 겉넓이를 구하시오.", (2, 3, 4, 6), ask="nolid", top=cm(2), bot=cm(3), sl=cm(4), fd=cm(2))
assert len(P) == 26

pi = lambda n: "π" if n == 1 else f"{n}π"

# ── 그림: 원뿔대(꼭짓점까지 점선) ─────────────────────────────────────────────
AX, AY, BY, BW = 280, 46, 470, 186

def ell(cx, cy, rx, a0=0, a1=360, n=40):
    """타원 위의 점 — 각 a0 → a1(도, 0 = 오른쪽, 90 = 아래)"""
    ry = rx * 0.2
    return [[round(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), 1), round(cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n)), 1)] for i in range(n + 1)]

def frustum(r, R, f, at):
    t = max(0.28, min(0.72, r / R))
    ty, tw = AY + (BY - AY) * t, BW * t
    els = []
    E = lambda **k: els.append(dict(k, at=k.get("at", "q")))
    E(k="L", x=AX, y=AY, x2=AX - tw, y2=ty, d=1, c="soft", sw=2.5)
    E(k="L", x=AX, y=AY, x2=AX + tw, y2=ty, d=1, c="soft", sw=2.5)
    E(k="L", x=AX - tw, y=ty, x2=AX - BW, y2=BY, sw=3.5)
    E(k="L", x=AX + tw, y=ty, x2=AX + BW, y2=BY, sw=3.5)
    E(k="P", pts=ell(AX, ty, tw), z=1, sw=3.5)
    E(k="P", pts=ell(AX, BY, BW, 180, 0), z=0, sw=3.5, d=1, c="soft")       # 뒤쪽 반(점선)
    E(k="P", pts=ell(AX, BY, BW, 0, 180), z=0, sw=3.5)                       # 앞쪽 반
    E(k="D", x=AX, y=AY, r=5)
    z = 28
    for y, rw, lab in ((ty, tw, f.get("top")), (BY, BW, f.get("bot"))):
        if not lab:
            continue
        if lab.startswith("지름"):
            E(k="L", x=AX - rw, y=y, x2=AX + rw, y2=y, sw=2.5)
        else:
            E(k="L", x=AX, y=y, x2=AX + rw, y2=y, sw=2.5)
            E(k="D", x=AX, y=y, r=4.5)
        E(k="T", x=AX + rw + 12, y=y + 10, s=lab.replace("cm", " cm"), z=z, a="s")
    if f.get("sl"):
        E(k="T", x=(AX + AX - tw) / 2 - 26, y=(AY + ty) / 2 + 6, s=f["sl"].replace("cm", " cm"), z=z, a="e")
    if f.get("fd"):
        E(k="T", x=(AX - tw + AX - BW) / 2 - 14, y=(ty + BY) / 2 + 8, s=f["fd"].replace("cm", " cm"), z=z, a="e")
    if f.get("bigL"):
        E(k="T", x=(AX + AX + BW) / 2 + 22, y=(AY + BY) / 2 + 8, s=f["bigL"].replace("cm", " cm"), z=z, a="s")
    if f.get("h"):
        E(k="L", x=AX, y=ty, x2=AX, y2=BY, d=1, sw=2.5, c="soft")
        E(k="T", x=AX - 10, y=(ty + BY) / 2 + 30, s=f["h"].replace("cm", " cm"), z=z, a="e", c="soft")
    # 단계마다 칠하기 — at: {"top","bot","big","small","side"} → 판서 줄 번호
    front_t, front_b = ell(AX, ty, tw, 0, 180), ell(AX, BY, BW, 0, 180)
    if "top" in at:
        E(k="P", pts=ell(AX, ty, tw), z=1, c="blue", sw=4, f="blue", fo=0.35, at=at["top"])
    if "bot" in at:
        E(k="P", pts=ell(AX, BY, BW), z=1, c="green", sw=4, f="green", fo=0.3, at=at["bot"])
    if "big" in at:
        E(k="P", pts=[[AX, AY]] + front_b, z=1, c="gold", sw=4, f="gold", fo=0.3, at=at["big"])
        E(k="L", x=AX, y=AY, x2=AX + BW, y2=BY, c="gold", sw=6, at=at["big"], dl=300)
    if "small" in at:
        E(k="P", pts=[[AX, AY]] + front_t, z=1, c="red", sw=4, f="red", fo=0.35, at=at["small"])
        E(k="L", x=AX, y=AY, x2=AX + tw, y2=ty, c="red", sw=6, at=at["small"], dl=300)
    if "side" in at:
        E(k="P", pts=front_b + front_t[::-1], z=1, c="purple", sw=4, f="purple", fo=0.32, at=at["side"])
    return {"kind": "dsl", "els": els, "must": 1}

def solve(c):
    i = int(c.no) - 1
    d = P[i]
    r, R, l, L_ = d["p"]
    f, ask = d["f"], d["ask"]
    lines, at = [], {}
    if "지름" in (f.get("top") or ""):
        lines.append(L(f"반지름 = 지름 ÷ 2 → 윗면 {2 * r} ÷ 2 = {r}, 아랫면 {2 * R} ÷ 2 = {R}", "적힌 길이가 지름이면 반으로"))
    if f.get("sl") and f.get("fd"):
        lines.append(L(f"큰 원뿔의 모선 = {l} + {L_ - l} = {L_}", "작은 원뿔의 모선 + 원뿔대의 모선"))
    elif f.get("bigL") and f.get("fd"):
        lines.append(L(f"작은 원뿔의 모선 = {L_} − {L_ - l} = {l}", "전체 모선 − 원뿔대의 모선"))
    elif not (f.get("sl") or f.get("fd") or f.get("bigL")):
        lines.append(L(f"큰 원뿔의 모선 {L_} cm, 작은 원뿔의 모선 {l} cm", "전개도의 부채꼴 반지름 = 원뿔의 모선", nc=True))
    if f.get("h"):
        lines.append(L(f"높이 {f['h'].replace('cm', ' cm')}는 쓰지 않아요", "겉넓이는 모선과 반지름으로", nc=True))
    if ask == "total":
        at["top"] = len(lines)
        lines.append(L(f"윗면 = π × {r}^{{2}} = {pi(r * r)}", "원의 넓이 πr²"))
    elif ask == "nolid":
        lines.append(L("윗면은 뚫려 있어서 넣지 않아요", "있는 면만 더해요", nc=True))
    if ask != "side":
        at["bot"] = len(lines)
        lines.append(L(f"아랫면 = π × {R}^{{2}} = {pi(R * R)}"))
    at["big"] = len(lines)
    lines.append(L(f"큰 부채꼴 = π × {R} × {L_} = {pi(R * L_)}", "원뿔의 옆넓이 = π × (반지름) × (모선)"))
    at["small"] = len(lines)
    lines.append(L(f"작은 부채꼴 = π × {r} × {l} = {pi(r * l)}", "잘라 낸 작은 원뿔의 옆면"))
    at["side"] = len(lines)
    sd = R * L_ - r * l
    lines.append(L(f"옆넓이 = {pi(R * L_)} − {pi(r * l)} = {pi(sd)}", "큰 부채꼴 − 작은 부채꼴"))
    if ask == "side":
        v = sd
    elif ask == "nolid":
        v = R * R + sd
        lines.append(L(f"겉넓이 = {pi(R * R)} + {pi(sd)} = {pi(v)}", "아랫면 + 옆넓이"))
    else:
        v = r * r + R * R + sd
        lines.append(L(f"겉넓이 = {pi(r * r)} + {pi(R * R)} + {pi(sd)} = {pi(v)}", "윗면 + 아랫면 + 옆넓이"))
    plan = "원뿔대 옆넓이 = 큰 부채꼴 − 작은 부채꼴 · 원뿔의 옆넓이 = π × (반지름) × (모선)"
    if ask != "side":
        plan = ("겉넓이 = 아랫면 + 옆넓이(윗면 없음)" if ask == "nolid" else "겉넓이 = 윗면 + 아랫면 + 옆넓이") + " · 옆넓이 = 큰 부채꼴 − 작은 부채꼴"
    q = d["t"].replace("cm", " cm")
    st = 1 if i < 10 else 2
    return dict(st=st, q=q, plan=plan, lines=lines, ans=f"{pi(v)} cm²", chk=pi(v), fig=frustum(r, R, f, at))
