# 둘레와 넓이 100 (박러비) 두 장이 함께 쓰는 풀이 — 그림의 길이 이름표(「8 cm」)와 등록 답으로 어떤 길이를 쓰는지 찾고 식을 쓴다
#   둘레: 직사각형 (가로 + 세로) × 2 · 정사각형 한 변 × 4 · 삼각형 세 변의 합(높이는 빼고)
#   넓이: 직사각형 가로 × 세로 · 삼각형 밑변 × 높이 ÷ 2(옆변은 빼고) · 낱말: 뜻 한 줄
import re
from itertools import combinations
from lib.kit import *

WORD = {"둘레": "도형의 가장자리를 따라 한 바퀴 잰 길이", "넓이": "평면에서 차지하는 크기 — 빈틈없이 덮는 양",
        "가로": "직사각형에서 옆으로 놓인 변의 길이", "세로": "직사각형에서 위아래로 놓인 변의 길이",
        "밑변": "삼각형에서 아래에 놓인 변", "높이": "꼭짓점에서 밑변까지 수직으로 잰 길이(점선)",
        "변": "도형을 이루는 곧은 선", "꼭짓점": "두 변(모서리)이 만나는 점", "각": "한 점에서 그은 두 변이 이루는 도형",
        "cm": "길이(둘레)의 단위", "cm²": "넓이의 단위 — 한 변이 1 cm인 정사각형의 넓이", "길이": "한 방향으로 잰 것 — 너비 · 높이도 길이",
        "모서리": "입체도형에서 면과 면이 만나는 선분(평면도형의 변)", "면": "입체도형을 둘러싼 평평한 부분"}
CTX = [(r"빈틈없이|덮|칠하|깔|붙이려", "넓이", "빈틈없이 덮는 것 → 넓이"), (r"한 바퀴|테두리|가장자리|두르|두릅", "둘레", "가장자리를 한 바퀴 → 둘레")]

def labels(c):
    out = []
    for s in c.x.R.spans:
        m = re.fullmatch(r"(\d+)\s?(cm|m)", s.t.strip())
        if m:
            out.append((int(m.group(1)), m.group(2), s))
    return out

def mark(fig, C, s, at, col="gold"):
    fig["els"].append({"k": "R", "x": C.X(s.x0 - 3), "y": C.Y(s.y0 - 3), "w": C.L(s.x1 - s.x0 + 6), "h": C.L(s.y1 - s.y0 + 6), "rx": 8, "c": col, "sw": 4, "at": at})

def solve(c, STAGE_OF):
    topic = c.it.get("topic") or ""
    a = c.ans0.strip()
    q = re.sub(r"\s*답 □\s*$", "", c.q)
    q = re.sub(r"\s*\d+ (cm|m)(?=\s|$)", "", q).strip()
    st = STAGE_OF(topic)
    labs0 = labels(c)
    fig = c.fig(extra_rects=[(s_.x0, s_.y0, s_.x1, s_.y1) for _, _, s_ in labs0]) if labs0 else c.fig()
    C = c.x.conv if fig else None
    if fig:                                                   # 글줄로 읽혀 빠진 길이 이름표를 제자리에
        have = {(str(e.get("s")).replace("`", ""), round(e["x"] / 8)) for e in fig["els"] if e["k"] == "T"}
        for v, u, s_ in labs0:
            if (s_.t.strip(), round(C.X(s_.cx) / 8)) not in have:
                fig["els"].append({"k": "T", "x": C.X(s_.cx), "y": C.Y(s_.oy), "s": s_.t.strip().replace(" m", " `m`") if u == "m" else s_.t.strip(),
                                   "z": max(26, C.L(s_.size)), "b": 700})
    lines = []
    if topic == "낱말":
        opts = re.search(r"\(\s*(.+?)\s*\)\s*$", q)
        need(opts, "고르기")
        q = q[:opts.start()].strip() + " (" + " , ".join(o.strip() for o in opts.group(1).split(",")) + ")"
        if re.fullmatch(r"\d+ cm, \d+ cm", a):
            lines = [L("넓이 — 직사각형은 가로 × 세로, 삼각형은 밑변 × 높이 ÷ 2", "넓이에 쓰는 두 길이"), L(f"{a} → 이 두 길이를 곱해요", None, nc=True)]
            vs = [int(v) for v in re.findall(r"\d+", a)]
            for v, u, s in labels(c):
                if fig and v in vs:
                    mark(fig, C, s, 1, "red")
        elif re.fullmatch(r"\d+개", a):
            n = int(a[:-1])
            lines = [L(f"{'사각형' if n == 4 else '삼각형'} 면 — 둘레는 모서리(변) {n}개의 길이를 더해요", "면의 변의 수만큼", nc=True)]
        else:
            cm = next(((p, w, why) for p, w, why in CTX if re.search(p, q) and "무엇을 구하는" in q), None)
            if cm:
                lines.append(L(cm[2], None, nc=True))
            lines.append(L(f"{a}: {WORD.get(a, '')}".rstrip(": "), None, nc=True))
        return dict(st=st, q=q, plan="낱말의 뜻 — 그림에서 표시한 곳을 보고 고르기", lines=lines, ans=a, fig=fig)
    m = re.fullmatch(r"(\d+) (cm|m)(²?)", a)
    cnt = re.fullmatch(r"(\d+)(장|개)", a)
    need(m or (cnt and "넓이" in topic), "답 꼴")
    if cnt:
        A, unit, sq = int(cnt.group(1)), cnt.group(2), "²"
    else:
        A, unit, sq = int(m.group(1)), m.group(2), m.group(3)
    labs = labels(c)
    need(labs, "길이 이름표")
    vals = [v for v, _, _ in labs]
    U = lambda v: f"{v} `{unit}`" if unit == "m" else f"{v} {unit}"
    used = []
    area = bool(sq)
    tri = "삼각형" in topic
    diag = "대각선" in topic
    square = (bool(re.search(r"정사각형(의| 모양)", q)) and "타일" not in q) or "정육면체" in topic or (len(set(vals)) == 1 and not tri)
    if area:
        if square:
            s0 = vals[0]
            need(s0 * s0 == A, "정사각형 넓이")
            lines = [L(f"한 변 × 한 변 = {s0} × {s0} = {A}", "정사각형의 넓이")]
            used = [labs[0]]
        elif tri or diag:
            cand = [(i, j) for i, j in combinations(range(len(labs)), 2) if vals[i] * vals[j] == 2 * A]
            need(cand, "밑변 · 높이")
            i, j = cand[0]
            b, h = sorted((vals[i], vals[j]), reverse=True)
            lines = [L(f"밑변 {b}, 높이 {h}" + (" (직사각형 면의 반)" if diag else ""), "높이는 밑변과 수직인 길이" if not diag else "대각선으로 나눈 반쪽", nc=True),
                     L(f"{b} × {h} ÷ 2 = {A}", "삼각형의 넓이 = 밑변 × 높이 ÷ 2")]
            used = [labs[i], labs[j]]
            rest = [v for k, v in enumerate(vals) if k not in (i, j)]
            if rest and not diag:
                lines.insert(1, L(f"{', '.join(map(str, rest))}은(는) 넓이에 쓰지 않아요".replace("은(는)", "은" if True else "는"), "옆변 · 남는 길이", nc=True))
        else:
            cand = [(i, j) for i, j in combinations(range(len(labs)), 2) if vals[i] * vals[j] == A]
            need(cand, "가로 · 세로")
            i, j = cand[0]
            lines = [L(f"가로 × 세로 = {vals[i]} × {vals[j]} = {A}", "직사각형의 넓이")]
            used = [labs[i], labs[j]]
        if unit in ("장", "개"):
            lines.append(L(f"한 칸(1{'m²' if '`m`' in str(labs) or any(u == 'm' for _, u, _ in labs) else 'cm²'})에 한 {unit}씩 → {A}{unit}", "넓이만큼", nc=True))
        else:
            lines.append(L(f"{A} {unit}²" if unit == "cm" else f"{A} `m`²", "넓이의 단위", nc=True))
        plan = "넓이 — 직사각형 가로 × 세로 · 삼각형 밑변 × 높이 ÷ 2 (높이가 아닌 길이는 쓰지 않아요)"
    else:
        if square:
            s0 = vals[0]
            need(s0 * 4 == A, "정사각형 둘레")
            lines = [L(f"{s0} × 4 = {A}", "네 변의 길이가 모두 같아요")]
            used = [labs[0]]
        elif tri or diag:
            cand = [cmb for cmb in combinations(range(len(labs)), 3) if sum(vals[k] for k in cmb) == A]
            need(cand, "세 변")
            cmb = cand[0]
            sides = [vals[k] for k in cmb]
            lines = [L(" + ".join(map(str, sides)) + f" = {A}", "세 변의 길이를 모두 더해요")]
            rest = [vals[k] for k in range(len(labs)) if k not in cmb]
            if rest:
                lines.insert(0, L(f"{', '.join(map(str, rest))}: 둘레가 아닌 길이(높이 · 다른 모서리)", "둘레는 가장자리만", nc=True))
            used = [labs[k] for k in cmb]
        else:
            cand = [(i, j) for i, j in combinations(range(len(labs)), 2) if (vals[i] + vals[j]) * 2 == A and vals[i] != vals[j]] or \
                   [(i, j) for i, j in combinations(range(len(labs)), 2) if (vals[i] + vals[j]) * 2 == A]
            need(cand, "가로 · 세로")
            i, j = cand[0]
            lines = [L(f"({vals[i]} + {vals[j]}) × 2 = {A}", "가로와 세로가 두 번씩")]
            used = [labs[i], labs[j]]
        lines.append(L(f"{A} {unit}" if unit == "cm" else f"{A} `m`", "둘레의 단위", nc=True))
        plan = "둘레 — 가장자리를 한 바퀴: 직사각형 (가로 + 세로) × 2 · 삼각형 세 변의 합"
    if fig:
        for k_, (v, u, s) in enumerate(used):
            mark(fig, C, s, 0 if len(lines) <= 2 else len(lines) - 2)
        fig["must"] = 1
    return dict(st=st, q=q, plan=plan, lines=lines, ans=a, fig=fig)
