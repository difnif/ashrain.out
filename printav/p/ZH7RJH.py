# 5-2 분수의 계산 — 수직선 어림 280문제 (ZH7-RJH · 초5) — 대분수 · 가분수가 어느 두 수 사이에? 계산 결과는?
#   1 · 2 · 5 · 6단계: 프린트 수직선(눈금 · ㉠ ~ ㉥ 칸 기호)을 옮기고, 값의 자리에 점 → 그 칸을 빨갛게 · 기호에 동그라미
#   3 · 4 · 7단계: 수직선을 새로 그려 값의 자리에 점 → 그보다 작은 자연수 눈금에 하나씩 동그라미
import re
from fractions import Fraction as Fr
from lib.kit import *
from lib.fracs import parse_term, addsub, mixed, fs

FRAME = "eprint"
TITLE = "분수의 계산 — 수직선 어림 280문제"
SHORT = "수직선 어림 280"
ICON = "📏"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-1:분수의 덧셈과 뺄셈", "e-red"
DESC = "대분수 · 가분수가 어느 두 자연수 사이에 있는지, 덧셈 · 뺄셈 결과는 어디쯤인지 수직선으로 어림하고 계산으로 확인해요(280문항)."
STAGES = {1: "대분수는 어느 두 수 사이에?", 2: "가분수는 어느 두 수 사이에?", 3: "대분수보다 작은 자연수", 4: "가분수보다 작은 자연수",
          5: "덧셈 결과는 어디에?", 6: "뺄셈 결과는 어디에?", 7: "계산 결과보다 작은 자연수"}
MARK = "㉠㉡㉢㉣㉤㉥㉦㉧"
TERM = r"(?:\d+)?\{\d+/\d+\}|\d+"

def where(v):
    """v 가 들어가는 두 자연수 W ~ W+1 과 판서 줄"""
    W = v.numerator // v.denominator
    assert W < v < W + 1
    return W, L(f"{W} < {mixed(v)} < {W + 1}", f"{mixed(v)}의 자연수 부분은 {W}")

def solve(c):
    sec = int(c.no.split("-")[0])
    q = c.q
    lines = []
    if sec >= 5:
        mm = re.search(rf"({TERM})\s*([+−])\s*({TERM})", q)
        need(mm, "식")
        t1, op, t2 = parse_term(mm.group(1)), mm.group(2), parse_term(mm.group(3))
        ls, v = addsub(t1, op, t2)
        assert v == (Fr(t1[0]) + Fr(t1[1], t1[2])) + (1 if op == "+" else -1) * (Fr(t2[0]) + Fr(t2[1], t2[2]))
        lines += ls
        expr = f"{mm.group(1)} {op} {mm.group(3)}"
    else:
        mm = re.search(r"((?:\d+)?\{\d+/\d+\})", q)
        need(mm, "분수")
        w, n, d = parse_term(mm.group(1))
        v = Fr(w) + Fr(n, d)
        expr = mm.group(1)
        if n >= d:
            A, R = divmod(n, d)
            lines.append(L(f"{{{n}/{d}}} = {fs(A, R, d)}", f"{n} ÷ {d} = {A} … {R}"))
    need(v > 0, "값")
    if sec in (1, 2, 5, 6):
        W, ln = where(v)
        lines.append(ln)
        x = c.x
        sym = next((l for l in x.lines() if "㉠" in l.s), None)
        need(sym, "칸 기호 줄")
        marks = [t for t in sym.toks if t.t in MARK]
        ticks = sorted(((int(l.s), l) for l in x.label_lines() if re.fullmatch(r"\d+", l.s)), key=lambda t: t[1].x0)
        need(len(ticks) >= 2 and len(marks) == len(ticks) - 1, "수직선 눈금 · 칸")
        tx = [(l.x0 + l.x1) / 2 for _, l in ticks]
        k = W - ticks[0][0]
        need(0 <= k < len(marks), "구간")
        mk = marks[k]
        need(tx[k] < (mk.x0 + mk.x1) / 2 < tx[k + 1], "칸 기호 자리")      # 기호가 정말 그 두 눈금 사이에 있나
        lines.append(L(f"{jo(W, '과와')} {W + 1} 사이 → {mk.t}", "그 칸의 기호"))
        bot = max(l.y1 for _, l in ticks) + 2
        top = sym.y0 - 2
        fig = c.fig(clip=(x.R.bbox[0] - 30, top, x.R.bbox[2] + 30, bot), drop_labels=r"^계산$")
        need(fig, "그림")
        C = x.conv
        ly = next(p.rect[1] for p in x.fig_paths() if p.rect[1] == p.rect[3] and p.rect[2] - p.rect[0] > 100)   # 수직선(가로 긴 선)
        for t in marks:
            fig["els"].append({"k": "T", "x": C.X((t.x0 + t.x1) / 2), "y": C.Y(t.cy + t.size * 0.36), "s": t.t, "z": max(24, C.L(t.size))})
        a1 = len(lines) - 2            # W < v < W+1 줄
        a2 = len(lines) - 1            # 칸 기호 줄
        px = tx[k] + (tx[k + 1] - tx[k]) * float(v - W)
        fig["els"] += [
            {"k": "D", "x": C.X(px), "y": C.Y(ly), "r": 10, "f": "red", "at": a1},
            {"k": "T", "x": C.X(px), "y": C.Y(sym.y0) - 26, "s": mixed(v), "z": 30, "c": "red", "b": 760, "at": a1},
            {"k": "L", "x": C.X(tx[k]), "y": C.Y(ly), "x2": C.X(tx[k + 1]), "y2": C.Y(ly), "c": "red", "sw": 8, "at": a2, "dr": 1},
            {"k": "C", "x": C.X((mk.x0 + mk.x1) / 2), "y": C.Y(mk.cy), "r": max(20, C.L(mk.size) * 0.8), "c": "red", "sw": 4, "at": a2},
        ]
        qq = f"{jo(expr, '은는')}" if sec <= 2 else f"{expr}의 계산 결과는"
        ans = {1: f"{mk.t} {W}~{W + 1}", 2: f"{mk.t} ({mixed(v)})"}.get(sec, f"{mixed(v)} → {mk.t}")
        plan = {1: "대분수의 자연수 부분을 보면 어느 두 자연수 사이에 있는지 안다", 2: "가분수를 대분수로 바꾼 뒤 자연수 부분을 본다",
                5: "통분해서 더한 값을 대분수로 → 자연수 부분으로 칸 찾기", 6: "통분해서 뺀 값(받아내림 주의) → 자연수 부분으로 칸 찾기"}[sec]
        return dict(st=sec, q=f"{qq} 수직선의 어느 칸({marks[0].t} ~ {marks[-1].t})에 있습니까?", plan=plan, lines=lines, ans=ans, fig=fig)
    # 3 · 4 · 7: 작은 자연수의 개수 — 수직선을 새로 그린다
    W = v.numerator // v.denominator
    cnt = W if v.denominator != 1 else W - 1
    assert cnt == sum(1 for i in range(1, int(v) + 2) if i < v)
    lo = 0 if W <= 15 else W - 12
    hi = W + 1
    els, X = numline(lo, hi, x0=70, x1=590, z=26 if hi - lo > 10 else 30)
    if lo > 0:
        els.append({"k": "T", "x": X(lo) - 40, "y": 330 + 10, "s": "…", "z": 30})
    if sec != 7:
        lines_pre = len(lines)
    nat = list(range(1, cnt + 1))
    if cnt == 0:
        lines.append(L(f"{mixed(v)}보다 작은 자연수는 없어요 → 0개", "1보다 작은 수"))
    elif cnt <= 3:
        lines.append(L(f"{mixed(v)}보다 작은 자연수: " + ", ".join(map(str, nat)) + f" → {cnt}개", "1부터 자연수 부분까지"))
    else:
        lines.append(L(f"{mixed(v)}보다 작은 자연수: 1, 2, …, {cnt} → {cnt}개", "1부터 자연수 부분까지"))
    a0 = max(0, len(lines) - 2) if len(lines) > 1 else "p"
    a = len(lines) - 1
    els += [{"k": "D", "x": X(v), "y": 330, "r": 10, "f": "red", "at": a0},
            {"k": "T", "x": X(v), "y": 330 - 40, "s": mixed(v), "z": 30, "c": "red", "b": 760, "at": a0}]
    for i, nv in enumerate(n for n in nat if n >= lo):
        els.append({"k": "C", "x": X(nv), "y": 330 + 38, "r": 21, "c": "gold", "sw": 3, "at": a, "dl": 90 * i})
    plan = {3: "대분수의 자연수 부분 = 그보다 작은 자연수의 개수", 4: "가분수를 대분수로 바꿔 자연수 부분을 본다", 7: "계산한 뒤 자연수 부분을 본다"}[sec]
    ans = f"{cnt}개" if sec != 7 else f"{mixed(v)} → {cnt}개"
    qq = f"{expr}보다" if sec != 7 else f"{expr}의 계산 결과보다"
    return dict(st=sec, q=f"{qq} 작은 자연수는 모두 몇 개입니까?", plan=plan, lines=lines, ans=ans, fig={"kind": "dsl", "els": els})
