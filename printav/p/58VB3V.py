# 혼합계산, 왜 이 순서일까? 100제 (58V-B3V · 초5) — 개념 설명(사칙연산의 뿌리 → 덩어리 → 괄호) + 5단계 × 20문제
#   식은 문항 자리에서 읽는다(흐린 안내 표시 · 순서 번호는 흐린 글씨 · 이름표라 발문에 들지 않음).
#   계산 순서는 프린트 생성기(보관함 58VB3V/src1.py 의 run)와 같은 약속으로 다시 짠다:
#     가장 안쪽 괄호 → 그 안에서 곱셈 · 나눗셈 앞에서부터 → 덧셈 · 뺄셈 앞에서부터 (정답지의 ① ② ③ 순서와 같음)
#   판서: 식을 한 줄씩 줄여 쓰기(‹ › 이번에 계산하는 곳 — 기본기 e-mix 와 같은 꼴), 메모는 「왜 지금 이것」
#   그림: 방침 때 괄호 포장(점선) · 곱셈 · 나눗셈 덩어리(상자) · 연산 기호 위 순서 번호 → 판서 줄마다 계산 순서 나무(아래로 내려가며 결과)
#   97 ~ 100 괄호 넣기: 괄호 없이 계산한 값 → 괄호 자리를 모두 넣어 보아 목표가 되는 한 자리(등록 정보의 답과 맞춰 봄) → 그 식을 한 줄씩
import re
from lib.kit import *

FRAME = "eprint"
TITLE = "혼합계산, 왜 이 순서일까? 100제"
SHORT = "혼합계산 순서 100"
ICON = "🧮"
GRADE, LEVEL, UNIT, AFTER = "초5", "초등", "e5-1:자연수의 혼합 계산", "e-mix"
DESC = ("곱셈 · 나눗셈은 기준이 붙은 한 덩어리라 먼저, 덧셈 · 뺄셈은 이야기의 차례라 앞에서부터, 괄호는 결과를 한 덩어리로 포장 — "
        "덩어리 상자 · 순서 번호 · 계산 순서 나무로 5단계 100문항(괄호 넣기 4문항 포함).")
STAGES = {1: "덧셈 · 뺄셈 — 이야기의 차례대로", 2: "곱셈 · 나눗셈 — 앞에서 만든 덩어리가 다음의 기준",
          3: "곱셈이 섞이면 — 덩어리 먼저", 4: "나눗셈까지 — 사칙연산이 모두 섞인 식", 5: "괄호 — 계산한 결과를 한 덩어리로 포장"}
THUMB = "94"

CIRC = "①②③④⑤⑥⑦⑧⑨"
TOKRE = re.compile(r"\d+|[+−×÷()]")


# ── 식 ──────────────────────────────────────────────────────────────────────
def toks_of(s):
    s = s.replace("-", "−").replace("*", "×").replace("/", "÷").replace(" ", "")
    need(re.fullmatch(r"[\d+−×÷()]+", s), f"식 글자 {s!r}")
    out = []
    for t in TOKRE.findall(s):
        out.append(("n", int(t)) if t.isdigit() else ((t,) if t in "()" else ("op", t)))
    return out

def txt(ts):
    s = ""
    for t in ts:
        s += str(t[1]) if t[0] == "n" else (f" {t[1]} " if t[0] == "op" else t[0])
    return s

def apply(a, op, b):
    if op == "+":
        return a + b
    if op == "−":
        return a - b if a >= b else None
    if op == "×":
        return a * b
    return a // b if b and a % b == 0 else None

def bat(n):
    """수를 읽은 끝소리에 받침 — 일 · 삼 · 육 · 칠 · 팔 · 십 · 백 · 천 …"""
    return n % 10 in (0, 1, 3, 6, 7, 8)

def obj(n):
    return "을" if bat(n) else "를"

def subj(n):
    return "이" if bat(n) else "가"


def spans(ts):
    """곱셈 · 나눗셈 덩어리(인수가 둘 이상인 항)와 괄호 묶음 — [(시작, 끝, 'chunk' | 'paren')] (토큰 자리)"""
    out = []

    def expr(i):
        i = term(i)
        while i < len(ts) and ts[i][0] == "op" and ts[i][1] in "+−":
            i = term(i + 1)
        return i

    def term(i):
        s, i, nf = i, factor(i), 1
        while i < len(ts) and ts[i][0] == "op" and ts[i][1] in "×÷":
            i, nf = factor(i + 1), nf + 1
        if nf > 1:
            out.append((s, i - 1, "chunk"))
        return i

    def factor(i):
        need(i < len(ts), "식 끝")
        if ts[i][0] == "(":
            j = expr(i + 1)
            need(j < len(ts) and ts[j][0] == ")", "괄호 짝")
            out.append((i, j, "paren"))
            return j + 1
        need(ts[i][0] == "n", "식 읽기")
        return i + 1

    need(expr(0) == len(ts), "식 끝")
    return out


def run(ts):
    """약속대로 한 번에 한 계산씩 — 단계마다 판서 줄(‹ ›) · 그림 나무에 쓸 것"""
    w, nodes = [], []
    for k, t in enumerate(ts):
        if t[0] == "n":
            nodes.append({"tok": k, "step": None, "v": t[1]})
            w.append({"k": "n", "v": t[1], "nd": len(nodes) - 1})
        elif t[0] == "op":
            w.append({"k": "op", "s": t[1], "t": k})
        else:
            w.append({"k": t[0], "t": k})

    def show(lst, mark=None):
        s = ""
        for i, e in enumerate(lst):
            if mark and i == mark[0]:
                s += "‹"
            s += str(e["v"]) if e["k"] == "n" else (f" {e['s']} " if e["k"] == "op" else e["k"])
            if mark and i == mark[1]:
                s += "›"
        return s

    steps, seen = [], set()
    while not (len(w) == 1 and w[0]["k"] == "n"):
        lo, hi, grp = 0, len(w), None
        close = next((i for i, e in enumerate(w) if e["k"] == ")"), None)
        if close is not None:
            op_ = max(i for i in range(close) if w[i]["k"] == "(")
            lo, hi = op_ + 1, close
            if hi - lo == 1:                        # 괄호 안이 수 하나 — 괄호를 걷는다
                w = w[:op_] + [w[lo]] + w[close + 1:]
                continue
            grp = (op_, close)
        idx = next((i for i in range(lo, hi) if w[i]["k"] == "op" and w[i]["s"] in "×÷"), None)
        if idx is None:
            idx = next(i for i in range(lo, hi) if w[i]["k"] == "op")
        A, OP, B = w[idx - 1], w[idx], w[idx + 1]
        need(A["k"] == "n" and B["k"] == "n", "계산할 두 수")
        r = apply(A["v"], OP["s"], B["v"])
        need(r is not None, "자연수 계산")
        only = grp is not None and hi - lo == 3     # 괄호 안 계산이 이것 하나 — 결과가 괄호째 들어간다
        mark = grp if only else (idx - 1, idx + 1)
        nodes.append({"tok": None, "step": len(steps), "v": r})
        nn = {"k": "n", "v": r, "nd": len(nodes) - 1}
        new = w[:mark[0]] + [nn] + w[mark[1] + 1:]
        gid = w[grp[0]]["t"] if grp else None
        steps.append({"a": A["nd"], "b": B["nd"], "op": OP["s"], "opt": OP["t"], "r": r, "nd": nn["nd"],
                      "before": show(w, mark), "after": show(new), "grp": gid, "first_in_grp": gid is not None and gid not in seen,
                      "grp_mixed": grp is not None and len({w[i]["s"] in "×÷" for i in range(lo, hi) if w[i]["k"] == "op"}) == 2,
                      "pm_left": any(e["k"] == "op" and e["s"] in "+−" for e in w)})
        if gid is not None:
            seen.add(gid)
        w = new
    return w[0]["v"], steps, nodes


def memos(steps, nodes):
    """판서 줄마다 「왜 지금 이것」 — 괄호(포장) → 곱셈 · 나눗셈 덩어리(기준이 붙은 계산) → 덧셈 · 뺄셈(이야기의 차례)"""
    out, done_md, done_paren = [], False, False
    for s, st in enumerate(steps):
        op = st["op"]
        A, B = nodes[st["a"]], nodes[st["b"]]
        a_md = A["step"] is not None and steps[A["step"]]["op"] in "×÷" and steps[A["step"]]["grp"] == st["grp"]
        from_paren = any(N["step"] is not None and steps[N["step"]]["grp"] is not None for N in (A, B))
        prev_pm = any(steps[j]["op"] in "+−" and steps[j]["grp"] is None for j in range(s))
        if st["grp"] is not None:
            if st["first_in_grp"]:
                m = "괄호 안 — 곱셈 · 나눗셈 먼저" if (op in "×÷" and st["grp_mixed"]) else "괄호 안을 먼저 — 포장한 덩어리"
            else:
                m = "괄호 안을 마저 — 앞에서부터"
            done_paren = True
        elif op in "×÷":
            if st["pm_left"]:
                m = "덩어리 안에서는 앞에서부터" if a_md else ("다음 덩어리도 먼저" if done_md else "곱셈 · 나눗셈 덩어리 먼저")
            elif a_md:
                m = "앞에서 만든 덩어리가 다음의 기준"
            elif from_paren:
                m = "포장한 수로 — 앞에서부터"
            else:
                m = "곱셈 · 나눗셈만 — 앞에서부터"
            done_md = True
        else:
            if s == 0:
                m = "이야기의 차례대로 — 앞에서부터"
            elif done_md and not prev_pm:
                m = "덩어리를 다 풀었으니 앞에서부터"
            elif done_paren and not prev_pm:
                m = "괄호를 풀었으니 앞에서부터"
            else:
                m = "앞에서부터 차례로"
        out.append(m)
    return out


def plan_of(ts):
    sp = spans(ts)
    ops = {t[1] for t in ts if t[0] == "op"}
    has_md, has_pm = bool(ops & set("×÷")), bool(ops & set("+−"))
    parens = [(a, b) for a, b, k in sp if k == "paren"]
    if not parens:
        if not has_md:
            return "덧셈 · 뺄셈만 — 이야기의 차례대로 앞에서부터"
        if not has_pm:
            return "곱셈 · 나눗셈만 — 앞에서부터 (앞에서 만든 덩어리가 다음 계산의 기준)"
        ch = [txt(ts[a:b + 1]) for a, b, k in sp if k == "chunk"]
        return "곱셈 · 나눗셈 덩어리 " + " · ".join(f"「{c}」" for c in ch) + " 먼저 → 덧셈 · 뺄셈은 앞에서부터"
    top = [p for p in parens if not any(q != p and q[0] < p[0] and p[1] < q[1] for q in parens)]
    inner, mixed = [], False
    for a, b in top:
        g = ts[a + 1:b]
        go = {t[1] for t in g if t[0] == "op"}
        inner.append(f"「{txt(g)}」")
        mixed = mixed or bool((go & set("×÷")) and (go & set("+−")))
    rest = []
    keep = [t for i, t in enumerate(ts) if not any(a < i <= b for a, b in top)]   # 괄호 묶음을 수 하나로
    ko = {t[1] for t in keep if t[0] == "op"}
    if (ko & set("×÷")) and (ko & set("+−")):
        rest = ["곱셈 · 나눗셈 덩어리", "덧셈 · 뺄셈은 앞에서부터"]
    elif ko:
        rest = ["앞에서부터"]
    return "괄호 " + " · ".join(inner) + " 먼저(포장" + (" — 안에서도 곱셈 · 나눗셈 먼저" if mixed else "") + ")" + "".join(" → " + x for x in rest)


# ── 그림: 식 · 상자 · 순서 번호 · 계산 순서 나무 ────────────────────────────
DW, OW, PW = 0.58, 0.66, 0.32               # 글자 폭(z 배) — 무대 글자 추정치(src/features/display/draw.jsx estimate)
GAP, PG = 0.36, 0.05                        # 연산 기호 양옆 · 괄호와 수 사이

def place(ts, z, cx=330):
    ws = [len(str(t[1])) * DW * z if t[0] == "n" else (OW * z if t[0] == "op" else PW * z) for t in ts]
    gs = [GAP * z if (ts[i][0] == "op" or ts[i + 1][0] == "op") else PG * z for i in range(len(ts) - 1)]
    W = sum(ws) + sum(gs)
    x, L_, R_, C_ = cx - W / 2, [], [], []
    for i, w in enumerate(ws):
        L_.append(x); R_.append(x + w); C_.append(x + w / 2)
        x += w + (gs[i] if i < len(gs) else 0)
    return L_, R_, C_, W

def fit(ts, z0=46, wmax=600):
    W = place(ts, z0)[3]
    return z0 if W <= wmax else round(z0 * wmax / W, 1)

def r1(v):
    return round(v, 1)

def expr_els(ts, z, y, at="q", paren_at=None, dl=0):
    _, _, C_, _ = place(ts, z)
    els = []
    for i, t in enumerate(ts):
        e = {"k": "T", "x": r1(C_[i]), "y": y, "s": str(t[1]) if t[0] == "n" else (t[1] if t[0] == "op" else t[0]), "z": z, "at": at, "dl": dl}
        if t[0] in "()" and paren_at is not None:
            e.update(c="lilac", b=760, at=paren_at, dl=dl + 380, fr={"dx": 0, "dy": -46, "dl": 0, "ms": 520})
        els.append(e)
    return els

def boxes(ts, z, y, at="p", dl=0):
    """괄호 포장(점선) · 곱셈 · 나눗셈 덩어리(상자) — 안에 든 상자가 있으면 그만큼 넉넉하게"""
    sp = spans(ts)
    L_, R_, _, _ = place(ts, z)
    h = {}
    def height(b):
        if b not in h:
            kids = [c for c in sp if c != b and b[0] <= c[0] and c[1] <= b[1]]
            h[b] = 1 + max(height(c) for c in kids) if kids else 0
        return h[b]
    els = []
    for b in sorted(sp, key=lambda b: -height(b)):
        hb = height(b)
        px, top, bot = 6 + 9 * hb, y - 0.86 * z - 8 * hb, y + 0.30 * z + 8 * hb
        e = {"k": "R", "x": r1(L_[b[0]] - px), "y": r1(top), "w": r1(R_[b[1]] - L_[b[0]] + 2 * px), "h": r1(bot - top), "rx": 14, "at": at}
        if b[2] == "paren":
            e.update(c="lilac", sw=2.6, d=1, f="lilac", fo=0.07, dl=dl)
        else:
            e.update(c="sky", sw=2.2, f="sky", fo=0.14, dl=dl + 380)
        els.append(e)
    hmax = max(h.values()) + 1 if h else 0
    return els, hmax

def tree(ts, z, y, steps, nodes, hmax, off=0, num_at="p", num_dl=700):
    """연산 기호 위 순서 번호 + 계산 순서 나무(아래로 한 줄씩 — 두 수에서 내려온 선이 만나는 곳에 결과)
    그림은 판서를 다 놓고 남은 빈자리에 줄여 넣으므로(board.js — 배율 0.6 아래면 뺌) 세로를 촘촘하게 둔다."""
    _, _, C_, _ = place(ts, z)
    els = []
    yn = r1(y - 0.86 * z - 8 * hmax - 10)
    for s, st in enumerate(steps):
        els.append({"k": "T", "x": r1(C_[st["opt"]]), "y": yn, "s": CIRC[s], "z": 26, "c": "teal", "b": 700, "at": num_at, "dl": num_dl + 330 * s})
    y_top = y + 0.30 * z + 8 * hmax + 8
    y1, d = y_top + 20, 58
    lab = {}
    def anchor(nd):
        N = nodes[nd]
        if N["step"] is None:
            return C_[N["tok"]], y_top
        lx, ly = lab[N["step"]]
        return lx, ly + 9
    for s, st in enumerate(steps):
        (xa, ya), (xb, yb) = anchor(st["a"]), anchor(st["b"])
        ys = y1 + s * d
        at = s + off
        els.append({"k": "P", "pts": [[r1(xa), r1(ya)], [r1(xa), r1(ys)], [r1(xb), r1(ys)], [r1(xb), r1(yb)]], "z": 0, "c": "teal", "sw": 3.2,
                    "dr": 1, "at": at, "dl": 0})
        mid = (xa + xb) / 2
        els.append({"k": "T", "x": r1(mid), "y": r1(ys + 32), "s": str(st["r"]), "z": 30, "b": 760, "c": "gold", "at": at, "dl": 520})
        lab[s] = (mid, ys + 32)
    mid, yl = lab[len(steps) - 1]
    wl = len(str(steps[-1]["r"])) * DW * 30 + 26
    els.append({"k": "R", "x": r1(mid - wl / 2), "y": r1(yl - 30), "w": r1(wl), "h": 40, "rx": 13, "c": "coral", "sw": 3.4, "at": "a"})
    return els


# ── 문항 ────────────────────────────────────────────────────────────────────
def paren_find(base_ts, target):
    """괄호 한 쌍을 넣을 수 있는 자리를 모두 넣어 보아 목표가 되는 식"""
    nums = [i for i, t in enumerate(base_ts) if t[0] == "n"]
    hits = []
    for a in range(len(nums)):
        for b in range(a + 1, len(nums)):
            if a == 0 and b == len(nums) - 1:
                continue
            ts = base_ts[:nums[a]] + [("(",)] + base_ts[nums[a]:nums[b] + 1] + [(")",)] + base_ts[nums[b] + 1:]
            try:
                v = run(ts)[0]
            except Fail:
                continue
            if v == target:
                hits.append(ts)
    return hits

def find_memo(ts, base, target):
    a = next(i for i, t in enumerate(ts) if t[0] == "(")
    b = next(i for i, t in enumerate(ts) if t[0] == ")")
    prv = ts[a - 1][1] if a > 0 else None
    nxt = ts[b + 1][1] if b + 1 < len(ts) else None
    act = ("묶은 결과를 곱해요" if nxt == "×" else "곱할 수를 묶어요" if prv == "×" else "빼는 양을 묶어요" if prv == "−"
           else "묶은 결과를 나눠요" if nxt == "÷" else "나누는 수를 묶어요" if prv == "÷" else "괄호로 묶어 먼저")
    return ("목표가 더 커요 → " if target > base else "목표가 더 작아요 → ") + act

def solve(c):
    k = int(c.no)
    st = (k - 1) // 20 + 1
    ql = [l for l in c.qlines() if l.strip() and not re.match(r"^답\b", l)]
    if "괄호를 한 쌍" in ql[0]:                        # 97 ~ 100 괄호 넣기
        m = re.fullmatch(r"\s*([\d\s+−×÷-]+?)\s*=\s*(\d+)\s*", ql[1])
        need(m, "괄호 넣기 식")
        base_ts, T = toks_of(m.group(1)), int(m.group(2))
        base = run(base_ts)[0]
        hits = paren_find(base_ts, T)
        need(len({txt(h) for h in hits}) == 1, f"괄호 자리 {len(hits)}곳")
        ts = hits[0]
        need(txt(ts).replace(" ", "") == c.ans0.replace(" ", ""), f"찾은 식 {txt(ts)} · 등록 {c.ans0}")
        v, steps, nodes = run(ts)
        z = fit(ts, 44)
        yA = 80
        hmax = boxes(ts, z, 0)[1]
        yB = round(yA + 40 + 0.26 * 24 + 10 + 22 + 0.86 * z + 8 * hmax + 10)     # 메모 줄 아래로 순서 번호 · 식(괄호를 넣은 것)
        bx, _ = boxes(ts, z, yB, at=1, dl=700)
        els = expr_els(base_ts, z, yA)
        els.append({"k": "T", "x": 330, "y": yA + 40, "s": f"괄호 없이 = {base} · 목표 {T}", "z": 24, "c": "coral", "b": 700, "at": 0})
        els += bx + expr_els(ts, z, yB, at=1, paren_at=1)
        els += tree(ts, z, yB, steps, nodes, hmax, off=2, num_at=1, num_dl=1100)
        lines = [L(f"{txt(base_ts)} = {base}", f"괄호 없이 계산하면 {base} — 목표는 {T}"),
                 L(f"{txt(ts)} = {T}", find_memo(ts, base, T))]
        lines += [L(f"{s['before']} = {s['after']}", m) for s, m in zip(steps, memos(steps, nodes))]
        return dict(st=st, q=f"괄호를 한 쌍 넣어 {txt(base_ts)}의 계산 결과가 {T}{subj(T)} 되게 하세요.",
                    plan="괄호 없이 계산해 목표와 견주기 → 괄호 자리를 넣어 보기 → 찾은 식을 차례대로 계산해 확인",
                    lines=lines, ans=txt(ts), fig={"kind": "dsl", "els": els})
    ex = next((l for l in ql if re.fullmatch(r"[\d\s+−×÷()-]+", l)), None)
    need(ex, "식 줄")
    ts = toks_of(ex)
    v, steps, nodes = run(ts)
    need(str(v) == c.ans0.strip(), f"답 {v} · 등록 {c.ans0}")
    z = fit(ts, 46)
    y = 130
    bx, hmax = boxes(ts, z, y)
    els = bx + expr_els(ts, z, y) + tree(ts, z, y, steps, nodes, hmax)
    lines = [L(f"{s['before']} = {s['after']}", m) for s, m in zip(steps, memos(steps, nodes))]
    last = next(t[1] for t in reversed(ts) if t[0] == "n")
    return dict(st=st, q=f"{txt(ts)}{obj(last)} 계산하세요.", plan=plan_of(ts), lines=lines, ans=str(v),
                fig={"kind": "dsl", "els": els})
