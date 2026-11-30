# 대분수 ↔ 가분수 (5QB-95Z · R3S-X45 공용) — 분수 막대로 「한 막대 = 분모만큼」 묶어 세기
import re
from lib.kit import *

def bars(n, b, at_cnt=0, at_grp=1, mode="toimp"):
    """분수 막대 — n 칸(1/b 짜리)을 b 칸씩 막대에 채운다. 막대가 6개를 넘으면 그리지 않는다."""
    nb = -(-n // b)
    if nb > 6:
        return None
    W = 560
    cw = W / b
    H, G = 46, 16
    y0 = 340 - (nb * (H + G) - G) / 2
    els = []
    k = 0
    for i in range(nb):
        y = round(y0 + i * (H + G), 1)
        els.append({"k": "R", "x": 50, "y": y, "w": W, "h": H, "c": "ink", "sw": 3})
        for j in range(1, b):
            els.append({"k": "L", "x": round(50 + cw * j, 1), "y": y, "x2": round(50 + cw * j, 1), "y2": y + H, "c": "soft", "sw": 1.5})
        for j in range(b):
            if k >= n:
                break
            els.append({"k": "R", "x": round(50 + cw * j + 2, 1), "y": y + 2, "w": round(cw - 4, 1), "h": H - 4, "c": "none",
                        "f": "gold" if (i < n // b) else "coral", "fo": 0.5, "at": at_cnt, "dl": min(2600, k * 70)})
            k += 1
        full = (i + 1) * b <= n
        lab = "1" if full else "{%d/%d}" % (n - i * b, b)
        els.append({"k": "T", "x": 640, "y": y + H / 2 + 12, "s": lab, "z": 32, "a": "s", "c": "gold" if full else "coral", "b": 760, "at": at_grp, "dl": i * 200})
    return els

def to_improper(c, st):
    m = re.search(r"(\d+)\{(\d+)/(\d+)\}", c.q.split("=")[0][-14:]) or re.search(r"(\d+)\{(\d+)/(\d+)\}", c.q)
    need(m, "대분수")
    w, a, b = map(int, m.groups())
    n = w * b + a
    els = bars(n, b, 1, 0)
    lines = [L(f"{w} = {{{w * b}/{b}}}", f"자연수 1은 {{{b}/{b}}} — 막대 {w}개 = 1/{b}이 {w * b}칸"),
             L(f"{w} × {b} + {a} = {n}", f"{w * b}칸에 {a}칸을 더해요"),
             L(f"{w}{{{a}/{b}}} = {{{n}/{b}}}", "분모는 그대로")]
    q = jo(f"{w}{{{a}/{b}}}", "을를") + " 가분수로 나타내시오."
    return dict(st=st, q=q, plan="자연수 × 분모 + 분자 = 새 분자, 분모는 그대로", lines=lines, ans=f"{{{n}/{b}}}",
                **({"fig": {"kind": "dsl", "els": els}} if els else {"fig": None}))

def to_mixed(c, st):
    m = re.search(r"\{(\d+)/(\d+)\}", c.q)
    need(m, "가분수")
    n, b = map(int, m.groups())
    w, r = divmod(n, b)
    els = bars(n, b, 0, 1)
    lines = [L(f"{n} ÷ {b} = {w} … {r}", f"{b}칸씩 묶으면 1 — 묶음 {w}개, 남은 칸 {r}"),
             L(f"{{{n}/{b}}} = {w}{{{r}/{b}}}", "몫은 자연수, 나머지는 분자")]
    q = jo(f"{{{n}/{b}}}", "을를") + " 대분수로 나타내시오."
    need(r > 0, "나머지")
    return dict(st=st, q=q, plan="분자 ÷ 분모 — 몫은 자연수 부분, 나머지는 분자", lines=lines, ans=f"{w}{{{r}/{b}}}",
                **({"fig": {"kind": "dsl", "els": els}} if els else {"fig": None}))
