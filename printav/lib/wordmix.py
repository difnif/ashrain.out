# 혼합계산 활용(한 구절씩 식으로) 프린트 해설 — 문항 자료를 받아 해설 문항을 만드는 공용 틀
#   쓰는 곳: p/A3WRPY.py(단계별 40제) · p/T9QWUA.py(테스트 A) · p/NGECJF.py(테스트 B) · p/HWD4MC.py(예제와 비교 20제 — by_rows). p/PUQZP8.py(흐린 글씨 20제)는 같은 틀을 제 안에 따로 둠.
#   문항 자료(DATA)는 프린트 생성기(보관함 각 코드의 src1.py)에서 옮긴 것: q · rows(구절, 식 조각) · eq[(글자, 구절 번호)] · steps · x · kind(fwd/unk/fix) · ans
#   판서: 구절마다 식 조각(메모 = 그 구절) → 모은 식 → 풀이(메모 = 왜 이 계산 — □는 거꾸로 되돌리기)
#   그림: 모은 식을 제자리에 — 구절이 나올 때 그 조각이 나타나 밑줄, 「( ··· )」로 앞의 것을 감싸는 조각은 포장 상자, 답 때 □ 값
#   프린트와 맞춰 보기: 문제 글 = 발문 줄(모든 문항) · 흐린 글씨 문항(role faint)은 식 · 풀이 · 답이 흐린 글씨 줄에 그대로 있는지
import re
from .kit import L, need


def plain(s):
    """구절의 {끼움 말}은 괄호 없이 그대로 잇는다(메모용)"""
    return re.sub(r"\{([^}]*)\}", r"\1", s).strip()

def nsp(s):
    return re.sub(r"\s+", "", s)

def bat(n):
    return int(n) % 10 in (0, 1, 3, 6, 7, 8)

def obj(n):
    return "을" if bat(n) else "를"

def ro(n):
    d = int(n) % 10
    return "로" if d in (1, 7, 8) or not bat(n) else "으로"


# ── 판서 줄 ───────────────────────────────────────────────────────────────────
def row_kind(pc):
    if pc.startswith("※"):
        return "note"
    if pc.startswith("=") and "구하는" not in pc:
        return "eq"
    if pc.startswith(("구하는 것", "□를 구해")):
        return "ask"
    return "piece"

def step_memos(it):
    """풀이 줄마다 메모 — □ 없는 덩어리 계산 · 거꾸로 되돌리기(더했으니 빼고 …) · 바른 식에 넣기 · 계산 순서대로"""
    eq = "".join(s for s, _ in it["eq"])
    pL, pR = [x.strip() for x in eq.split("=")]
    out = []
    for st in it["steps"]:
        if st.startswith("바르게"):
            out.append(f"□ = {it['x']}{obj(it['x'])} 바른 식에 넣어 계산해요")
            continue
        parts = [x.strip() for x in st.split("=")]
        if it["kind"] == "fwd":
            if parts[0] == "□":
                out.append("식의 값이 답")
            else:
                md0, md1 = len(re.findall(r"[×÷]", pL)), len(re.findall(r"[×÷]", parts[0]))
                pr0, pr1 = pL.count("("), parts[0].count("(")
                out.append("괄호 · 곱셈 덩어리부터" if md1 < md0 and pr1 < pr0 else "곱셈 · 나눗셈 덩어리부터" if md1 < md0
                           else "괄호 안을 계산해요" if pr1 < pr0 else "앞에서부터 차례로")
                pL = parts[0]
            continue
        if len(parts) == 2:                                   # □가 든 식의 아는 덩어리만 계산
            need(parts[1] == pR, f"풀이 줄 {st}")
            md0, md1 = len(re.findall(r"[×÷]", pL)), len(re.findall(r"[×÷]", parts[0]))
            out.append("□ 없는 곱셈 덩어리부터 계산해요" if md1 < md0 else "아는 수끼리 먼저 계산해요")
            pL = parts[0]
            continue
        need(len(parts) == 3, f"풀이 줄 {st}")
        L_, M, V = parts
        m = re.match(r"^(\d+)\s*([+−×÷])\s*(.+)$", M)
        need(m, f"되돌리는 식 {M}")
        a, op, rest = m.group(1), m.group(2), m.group(3)
        if a == pR:                                           # 바깥 계산을 되돌림
            bs = [x.strip() for x in re.split(r"\s*[+−×÷]\s*", rest)]
            b = " · ".join(bs)
            last = bs[-1]
            out.append({"−": f"{b}{obj(last)} 더했으니 빼서 되돌려요", "+": f"{b}{obj(last)} 뺐으니 더해서 되돌려요",
                        "÷": f"{b}{obj(last)} 곱했으니 나눠서 되돌려요", "×": f"{b}{ro(last)} 나눴으니 곱해서 되돌려요"}[op])
        else:                                                 # 어떤 수에서 덩어리를 뺌 → 덩어리 = 그 수 − 결과
            need(op == "−" and rest.strip() == pR, f"되돌리는 식 {M}")
            out.append(f"{a}에서 뺀 덩어리 = {a} − {pR}")
        pL, pR = L_, V
    return out


# ── 그림: 모은 식을 제자리에 ──────────────────────────────────────────────────
DW, OW, PW, BW = 0.62, 0.66, 0.32, 0.74        # 글자 폭(z 배) — 무대 글자 추정(draw.jsx estimate)보다 조금 넉넉히(긴 수가 붙지 않게)
GAP, PG = 0.36, 0.06
COLS = ["sky", "gold", "teal", "coral", "leaf", "lilac"]

def eq_tokens(it):
    out = []
    for seg, r in it["eq"]:
        for m in re.finditer(r"\d+|□|[+−×÷=()]", seg):
            t = m.group(0)
            out.append((t, "n" if (t.isdigit() or t == "□") else ("p" if t in "()" else "op"), r))
    return out

def place(toks, z, cx=330):
    def w(t):
        if t[1] == "n":
            return BW * z if t[0] == "□" else len(t[0]) * DW * z
        return OW * z if t[1] == "op" else PW * z
    ws = [w(t) for t in toks]
    gs = [GAP * z if (toks[i][1] == "op" or toks[i + 1][1] == "op") else PG * z for i in range(len(toks) - 1)]
    W = sum(ws) + sum(gs)
    x, L_, R_ = cx - W / 2, [], []
    for i, wd in enumerate(ws):
        L_.append(x); R_.append(x + wd)
        x += wd + (gs[i] if i < len(gs) else 0)
    return L_, R_, W

def r1(v):
    return round(v, 1)

def figure(it, line_of, eq_line):
    toks = eq_tokens(it)
    z = 48
    W = place(toks, z)[2]
    if W > 610:
        z = round(z * 610 / W, 1)
    L_, R_, _ = place(toks, z)
    y = 120
    at_of = lambda r: eq_line if row_kind(it["rows"][r][1]) == "eq" else line_of[r]
    els = []
    rows = sorted({t[2] for t in toks})
    for r in rows:
        idx = [i for i, t in enumerate(toks) if t[2] == r]
        wrap = idx != list(range(idx[0], idx[-1] + 1))
        if wrap:                                               # 앞의 것을 감싸는 조각 — 포장 상자
            inner = [i for i in range(idx[0], idx[-1] + 1) if i not in idx]
            a, b = inner[0], inner[-1]
            els.append({"k": "R", "x": r1(L_[a] - 8), "y": r1(y - 0.9 * z), "w": r1(R_[b] - L_[a] + 16), "h": r1(1.24 * z), "rx": 14,
                        "c": "lilac", "sw": 2.6, "d": 1, "f": "lilac", "fo": 0.08, "at": at_of(r), "dl": 300})
    for i, (t, k, r) in enumerate(toks):
        rk = row_kind(it["rows"][r][1])
        idx = [j for j, u in enumerate(toks) if u[2] == r]
        wrap = idx != list(range(idx[0], idx[-1] + 1))
        e = {"k": "T", "x": r1((L_[i] + R_[i]) / 2), "y": y, "s": t, "z": z, "at": at_of(r), "dl": 120 * idx.index(i)}
        if wrap:
            e.update(c="lilac", b=760)
        elif t == "□":
            e.update(c="coral", b=760)
        elif rk == "eq":
            e.update(b=700)
        els.append(e)
    for n_, r in enumerate(rows):                              # 조각마다 밑줄(감싸는 조각은 상자로)
        idx = [i for i, t in enumerate(toks) if t[2] == r]
        if idx != list(range(idx[0], idx[-1] + 1)) or row_kind(it["rows"][r][1]) == "eq":
            continue
        a, b = idx[0], idx[-1]
        if toks[a][1] == "op":
            a += 1
        els.append({"k": "L", "x": r1(L_[a]), "y": r1(y + 0.34 * z + 6), "x2": r1(R_[b]), "y2": r1(y + 0.34 * z + 6), "c": COLS[n_ % len(COLS)],
                    "sw": 4, "dr": 1, "at": at_of(r), "dl": 260})
    a = int(it["x"])
    s = f"□ = {a}" if it["kind"] != "fix" else f"□ = {a} → 바르게 계산하면 {it['ans']}"
    els.append({"k": "T", "x": 330, "y": r1(y + 1.1 * z + 40), "s": s, "z": 40 if it["kind"] != "fix" else 32, "c": "coral", "b": 760, "at": "a"})
    return {"kind": "dsl", "els": els}


# ── 문항 ─────────────────────────────────────────────────────────────────────
PLAN = {"fwd": "구절마다 식 조각 → 조각을 모아 식 하나로 → 계산 순서대로 줄여 가기",
        "unk": "구절마다 식 조각(모르는 것은 □) → 모아 식 하나로 → 아는 덩어리부터 계산하고 □는 거꾸로",
        "fix": "잘못 계산한 구절로 식을 세워 □ 구하기(거꾸로) → □를 바른 식에 넣어 계산"}


def raw_lines(c):
    """문항 자리의 흐리지 않은 글자를 모두 줄로 — 그림 덩어리의 이름표로 빠진 글자까지.
    바탕을 칠한 강조(회색 바탕 · 괄호 묶음)와 밑줄 · 번호가 많은 프린트는 그 칠이 그림으로 읽혀 글자가 발문에서 빠지기 때문(HWD-4MC · 72A-SVV)"""
    R = c.x.R
    return [c.text(l.s) for l in R.text_lines(spans=[s for s in R.spans if not s.faint], bars=[])]


def rows_in_order(it, lines):
    """구절의 글(끼움 말 · 칸 □ 빼고)이 찍힌 글 안에 낱말 차례대로 있는지 — 긴 구절이 여러 줄로 꺾여 옆 칸 글(도움말 조각)과
    한 줄에 섞여 읽혀도 되게 낱말마다 찾는다"""
    txt = re.sub(r"[\u2460-\u2473\u2776-\u277f]", "", nsp("".join(lines))).replace("□", "")   # ❶ · ① 같은 바뀐 곳 번호는 빼고
    pos = 0
    for ph, _ in it["rows"]:
        for seg in re.split(r"\{[^}]*\}", ph):
            for wd in seg.split():
                s = nsp(wd).replace("□", "")
                if not s:
                    continue
                j = txt.find(s, pos)
                need(j >= 0, f"구절 {seg.strip()} — 「{wd}」")
                pos = j + len(s)


def make_solve(DATA, by_rows=False):
    """DATA[번호 − 1] → solve(c)
    by_rows: 문제 글 사이사이에 바뀐 곳 번호(❶)가 끼거나 구절 표로 나뉘어 찍힌 프린트(HWD-4MC) — 구절 차례로 맞춰 본다"""
    def solve(c):
        k = int(c.no)
        need(1 <= k <= len(DATA), "문항 번호")
        it = DATA[k - 1]
        if by_rows:
            rows_in_order(it, raw_lines(c))
        else:
            need(nsp(it["q"]) in nsp("".join(c.qlines())), "문제 글")
        eq = "".join(s for s, _ in it["eq"])
        if it.get("role") == "faint":
            fa = nsp("".join(c.faint))
            for s in [eq] + it["steps"] + [it["ans"]]:
                need(nsp(s) in fa, f"흐린 글씨 {s}")
        lines, line_of, eq_memo = [], {}, ""
        for r, (ph, pc) in enumerate(it["rows"]):
            kd = row_kind(pc)
            if kd == "eq":
                eq_memo = plain(ph)
                continue
            if kd == "ask":
                continue
            line_of[r] = len(lines)
            lines.append(L(pc[1:].strip() if kd == "note" else pc, plain(ph)))
        eq_line = len(lines)
        if it["kind"] == "fix":
            lines.append(L(eq, f"{eq_memo} → 잘못 계산한 식"))
        elif it["kind"] == "fwd":
            lines.append(L(eq, f"{eq_memo} → □로 두고 식 완성"))
        else:
            lines.append(L(eq, f"{eq_memo} → 식 완성"))
        for s, m in zip(it["steps"], step_memos(it)):
            lines.append(L(s, m))
        a = int(it["x"]) if it["kind"] != "fix" else int(re.search(r"(\d+)$", it["steps"][-1]).group(1))
        return dict(st=it["t"], q=it["q"], plan=PLAN[it["kind"]], lines=lines, ans=it["ans"], chk=str(a),
                    fig=figure(it, line_of, eq_line))
    return solve
