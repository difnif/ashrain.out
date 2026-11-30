# 고려대 전국 수학학력평가 대비(초2) — 연습 테스트 1 ~ 3회 · 유형별 유사문제 1 · 2차 공용 (컨셉 문제 초등부)
#   발문 · 보기(①~⑤) · 그림은 문제지(q.pdf)에서, 풀이 줄 · 함정은 정답지(as.pdf — lib/ansdoc.kut_blocks)에서 그대로 읽는다.
#   풀이 줄의 계산식은 lib/elemcheck 로 검산(단위 붙은 수 · 이어 쓴 길이 · 시간), 답은 등록 정보(보기 번호 · 단답)와 맞춘다.
#   방침은 유형마다 한 줄(TYPE_PLAN · 키워드 PLAN_KW), 확인은 정답지의 함정(연습 테스트) 또는 「묻는 것 다시 읽기 · 보기 맞추기」.
import re
from lib.kit import *
from lib.core import join_lines, hide_names, tidy, unit_fix
from lib.ansdoc import kut_blocks
from lib.elemcheck import eq_check

CH = "①②③④⑤"

def stem_choices(c):
    """문제지 → (발문 줄, [(번호, 보기 글)])"""
    L_ = [re.sub(r"\s*\[\d점\]\s*", " ", l.s).strip() for l in c.x.lines()]
    L_ = [s for s in L_ if s and not re.match(r"^답\s*:", s)]
    # 보기 줄 = 마지막 「①」 줄부터(그 앞의 「② ③」처럼 번호만 있는 줄은 그림 아래 이름표)
    i0 = max((i for i, s in enumerate(L_) if s.startswith("①")), default=len(L_))
    stem = [s for s in L_[:i0] if not re.fullmatch(r"[①②③④⑤\s]+", s)]
    if stem:
        stem[0] = re.sub(r"^\d+\.\s*", "", stem[0])                         # 문제지의 문항 번호
    ch = L_[i0:]
    opts = []
    for s in ch:
        s = re.sub(r"([①②③④⑤])번", lambda m: "\x00%d" % CH.index(m.group(1)), s)          # 「①번 시계」의 ①은 보기 글
        for m in re.finditer(r"([①②③④⑤])\s*([^①②③④⑤]*)", s):
            t = re.sub(r"\x00(\d)", lambda k: CH[int(k.group(1))] + "번", m.group(2).strip())
            opts.append((m.group(1), c.text(t)))
    return [c.text(s) for s in stem], opts

# ── 그림 보태기 ──────────────────────────────────────────────────────────────
def choice_marks(c, fig, ans_mark):
    """보기가 그림(①번 시계 …)인 문항 — 그림 아래 번호(①~⑤)를 그림에 넣고, 답 그림에 금색 테두리(답 때)"""
    C = getattr(c.x, "conv", None)
    if not fig or C is None:
        return
    spans = [sp for sp in c.x.R.spans if sp.t.strip() in CH]
    stem_y = min((l.y0 for l in c.x.lines() if l.s.strip().startswith("①") and len(l.s.strip()) > 2), default=1e9)
    marks = [sp for sp in spans if sp.y1 < stem_y - 1]
    if len(marks) < 5:
        return
    big = [e for e in fig["els"] if e["k"] in ("C", "R") and (e.get("r", 0) >= 30 or min(e.get("w", 0), e.get("h", 0)) >= 60)]
    for sp in marks:
        fig["els"].append(C.text(sp.t.strip(), sp.x0, sp.y0, sp.x1, sp.y1, sp.size, cy=sp.cy, bold=True))
        if sp.t.strip() != ans_mark or not big:
            continue
        mx, my = C.X(sp.cx), C.Y(sp.cy)
        def d(e):
            ex = e["x"] if e["k"] == "C" else e["x"] + e["w"] / 2
            ey = e["y"] if e["k"] == "C" else e["y"] + e["h"] / 2
            return (ex - mx) ** 2 + (ey - my) ** 2
        e = min(big, key=d)
        if e["k"] == "C":
            fig["els"].append({"k": "C", "x": e["x"], "y": e["y"], "r": round(e["r"] + 10, 1), "c": "gold", "sw": 6, "at": "a"})
        else:
            fig["els"].append({"k": "R", "x": e["x"] - 8, "y": e["y"] - 8, "w": e["w"] + 16, "h": e["h"] + 16, "rx": 10, "c": "gold", "sw": 6, "at": "a"})

def mask_cells(fig, specs):
    """그림 파일(I) 속 표 칸의 글(학생 이름)을 지우고 그 자리에 글(이름 자리 「＿＿」)을 얹는다 — specs [(행, 열, 글)]"""
    import base64, io
    import numpy as np
    from PIL import Image
    el = next(e for e in fig["els"] if e["k"] == "I")
    raw = base64.b64decode(el["src"].split(",", 1)[1])
    im = Image.open(io.BytesIO(raw)).convert("LA")
    A = np.array(im)[:, :, 1].astype(int)
    H, W = A.shape
    dark = A > 128
    def lines(prof, n):
        idx = [i for i, v in enumerate(prof) if v > 0.55 * n]
        out, run = [], []
        for i in idx:
            if run and i != run[-1] + 1:
                out.append(run); run = []
            run.append(i)
        if run:
            out.append(run)
        return [(r[0], r[-1]) for r in out]
    hs = lines(dark.sum(axis=1), W)
    vs = lines(dark.sum(axis=0), H)
    sx, sy = el["w"] / W, el["h"] / H
    for row, col, text in specs:
        y0, y1 = hs[row][1] + 1, hs[row + 1][0] - 1
        x0, x1 = vs[col][1] + 1, vs[col + 1][0] - 1
        A[y0:y1 + 1, x0:x1 + 1] = 0
        el_h = (y1 - y0) * sy
        fig["els"].append({"k": "T", "x": round(el["x"] + (x0 + x1) / 2 * sx, 1), "y": round(el["y"] + (y0 + y1) / 2 * sy + el_h * 0.16, 1),
                           "s": text, "z": round(max(22, el_h * 0.42)), "ho": 0})
    arr = np.array(im)
    arr[:, :, 1] = A.clip(0, 255).astype("uint8")
    buf = io.BytesIO()
    Image.fromarray(arr, "LA").save(buf, "PNG", optimize=True)
    el["src"] = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

def split_board(lines, maxlen=40):
    """정답지 풀이 줄 → 판서 줄(긴 줄은 문장 끝 · 「→」에서 나눈다 · 「=」로 시작하는 줄은 앞 줄에 잇는다)"""
    out = []
    lines2 = []
    for s in lines:
        if lines2 and s.lstrip().startswith("="):
            lines2[-1] = lines2[-1].rstrip() + " " + s.strip()
        else:
            lines2.append(s)
    for s in lines2:
        parts = [s]
        if len(s) > maxlen:
            parts = [p.strip() for p in re.split(r"(?<=[요다음함임됨셈])\.\s+", s) if p.strip()]
            parts = [p if p.endswith((".", ")", "다", "요")) or p is parts[-1] else p + "." for p in parts]
        for p in parts:
            if len(p) > maxlen + 14 and " → " in p:
                bits = p.split(" → ")
                cur = bits[0]
                for b in bits[1:]:
                    if len(cur) + len(b) + 3 <= maxlen:
                        cur += " → " + b
                    else:
                        out.append(cur); cur = "→ " + b
                out.append(cur)
            else:
                out.append(p)
    return out

def checked_lines(c, raw):
    """판서 줄 + 검산(틀리면 이 문항 실패) — 줄마다 L(…, nc) : 무대 쪽 「=」 검산은 elemcheck 가 대신한다"""
    out = []
    for s in raw:
        n, bad, skip = eq_check(s)
        c.P.checks += n
        need(not bad, f"계산 — {bad}")
        if skip:
            c.P.warns.append(f"{c.no}: 못 읽은 식 {skip}")
        out.append(L(s, nc=True))
    return out

def last_ask(stem):
    """발문의 묻는 문장(마지막 문장)"""
    t = join_lines(stem)
    parts = re.split(r"(?<=[.?])\s+", t)
    return parts[-1] if parts else t

# ── 방침 ─────────────────────────────────────────────────────────────────────
PLAN_KW = [
    (r"시계|시각 읽|바늘", "짧은바늘로 몇 시, 긴바늘로 몇 분 — 숫자 한 칸은 5분, 작은 눈금 한 칸은 1분"),
    (r"날짜|넘는|기간|머문|며칠", "날짜가 바뀌면 하루(24시간)씩 끊어 세고, 남은 시간을 더해요"),
    (r"개월|년", "1년 = 12개월 — 년과 개월을 나누어 생각해요"),
    (r"시간|걸린|흐름|간격|빨라|느려", "시작 시각에서 끝 시각까지 시간과 분을 나누어 세요(1시간 = 60분)"),
    (r"뛰어 세|거꾸로 뛰어", "몇씩 뛰어 세는지 찾고 — 그 자리의 숫자만 1씩 바뀌어요"),
    (r"□.*비교|크기 비교|경우의 수", "높은 자리부터 차례로 비교하고, 같은 자리가 나오면 다음 자리를 봐요"),
    (r"수 카드|숫자 카드|조건에 맞는|숫자가 쓰인|횟수 세기", "자리마다 놓을 수 있는 숫자를 차례로 정해요(가장 높은 자리부터)"),
    (r"돈|원|금액|동전|지폐", "1000원 · 100원 · 10원짜리를 자리마다 모아 네 자리 수로 — 큰 돈부터"),
    (r"자릿값|자리|재구성|나타내기|수 만들기|쓰기", "천 · 백 · 십 · 일의 자리로 나누어 — 빈 자리에는 0"),
    (r"겹쳐|이은", "길이를 모두 더한 뒤 겹친 부분만큼 빼요"),
    (r"눈금|시작한 길이|재기", "끝 눈금에서 시작 눈금을 빼면 길이"),
    (r"몸의 단위|걸음|뼘|어림", "한 번의 길이가 몇 번인지 — 같은 길이를 여러 번 더해요(곱셈)"),
    (r"m와 cm|길이의 (덧셈|뺄셈)|길이 계산|cm|m\b", "m는 m끼리, cm는 cm끼리 — 100 cm = 1 m"),
    (r"점수|이긴|진 경우|승패", "표에서 빈칸부터 구한 뒤, 경우마다 점수 × 횟수를 더해요"),
    (r"표|그래프|조사|순위|분류", "합계에서 아는 칸을 빼 빈칸부터 — 그다음 묻는 것을 비교해요"),
    (r"규칙|배열|번호", "앞의 몇 개로 규칙을 찾고, 그 규칙을 그대로 이어가요"),
    (r"최대|최소|가장 큰|가장 작은", "가장 큰 곱(작은 곱)은 큰 수(작은 수)끼리 곱해서 — 경우를 나누어 비교해요"),
    (r"곱셈구구|곱|배|묶음|단", "몇씩 몇 묶음인지 찾아 곱셈식으로 — 곱셈구구로 계산해요"),
    (r"덧셈|뺄셈|어떤 수|바르게", "순서대로 한 단계씩 — 거꾸로 구할 때는 반대 계산으로"),
]
def plan_of(*keys):
    t = " ".join(k for k in keys if k)
    for pat, plan in PLAN_KW:
        if re.search(pat, t):
            return plan
    return "문제의 조건을 하나씩 나누어 차례로 계산해요"

def lv_of_kut(no_in_type):
    return "하" if no_in_type <= 3 else "중" if no_in_type <= 7 else "상"

def lv_of_test(k):
    return "하" if k <= 2 else "중" if k == 3 else "상"

UNITS = ["네 자리 수", "곱셈구구", "길이 재기", "시각과 시간", "표와 그래프", "규칙 찾기", "덧셈과 뺄셈"]
TEST_STAGES = {i + 1: u for i, u in enumerate(UNITS)}

def solve_kut(c, B, *, mode, type_unit=None, mask=None):
    """mode: "test"(연습 테스트 — 번호 1 ~ 30) · "type"(유형별 — 번호 「유형-문항」)"""
    b = B.get(c.no)
    need(b, "정답지 풀이")
    stem, opts = stem_choices(c)
    need(stem, "발문")
    choice = bool(c.it.get("choice"))
    if choice:
        need(len(opts) == 5, f"보기 {len(opts)}개")
        need(b["ans"] in CH, f"정답 {b['ans']}")
        k = CH.index(b["ans"])
        need(str(k + 1) == str(c.ans0), f"보기 번호 {k + 1} vs 등록 {c.ans0}")
    fig = c.fig()
    if choice and opts and all(re.fullmatch(r"([①②③④⑤]번\s*\S+)?", t) for _, t in opts):
        choice_marks(c, fig, b["ans"])
    if mask and c.no in mask:
        mask_cells(fig, mask[c.no])
    raw = [c.text(s) for s in b["lines"]]
    raw = [s for s in raw if s]
    need(raw, "풀이 줄")
    board = split_board(raw)
    lines = checked_lines(c, board)
    q = join_lines(stem)
    figchoice = choice and all(re.fullmatch(r"([①②③④⑤]번\s*\S+)?", t) for _, t in opts)
    if choice and not figchoice:
        q += "  " + "  ".join(f"{m} {t}".strip() for m, t in opts)
    if choice:
        ot = opts[k][1]
        ans = ot if ot.startswith(b["ans"]) else f"{b['ans']} {ot}".strip()
        a = {"k": "opt", "v": b["ans"], "o": [{"m": m, "t": t} for m, t in opts]}
        chk = str(k + 1)
    else:
        v = b["ans_line"] or b["ans"]
        v = re.sub(r"^[①②③④⑤]\s*", "", c.text(v)).strip()
        need(re.fullmatch(r"\d[\d,]*", b["ans"]), f"단답 {b['ans']}")
        ans = v
        a = {"k": "int", "v": int(b["ans"].replace(",", ""))}
        chk = b["ans"]
    ask = last_ask(stem)
    if mode == "test":
        st = UNITS.index(re.sub(r"^\d-\d\s*", "", b["unit"])) + 1
        lv = lv_of_test(b["lv"])
        ty, cat, sp = b["type"], b["unit"], f"{b['pts']}점 · 난이도 {b['lv']}"
        plan = plan_of(b["type"], b["unit"])
        trap = c.text(b["trap"]) if b["trap"] else ""
        check = f"함정 — {trap}" if trap else f"다시 읽기 — 「{ask}」 → {ans}"
    else:
        ti, ni = (int(x) for x in c.no.split("-"))
        st, lv = ti, lv_of_kut(ni)
        ty, cat = b["tname"], (type_unit or {}).get(b["tcode"], "")
        sp = f"{b['tcode']} · " + ("기본" if ni <= 3 else "기출 수준" if ni <= 7 else "심화")
        plan = TYPE_PLAN.get(b["tcode"]) if "TYPE_PLAN" in globals() and TYPE_PLAN.get(b["tcode"]) else plan_of(b["tname"])
        check = f"보기 맞추기 — 구한 답과 같은 보기는 {ans}" if choice else f"다시 읽기 — 「{ask}」 → {ans}"
    cs = dict(lv=lv, cat=cat, ty=ty, sp=sp, a=a, check=check)
    if choice and not figchoice:
        cs["stem"] = join_lines(stem)                       # 한 문제씩 풀기 · 문제지: 보기는 따로 그린다
    return dict(st=st, q=q, plan=plan, lines=lines, ans=ans, chk=chk, fig=fig, cs=cs)

# 유형별 유사문제 — 유형마다 방침(정답지 유형 이름 · 문항을 보고 한 줄로)
TYPE_PLAN = {
    # 1차(T)
    "T01": "짧은바늘로 몇 시(지나간 숫자), 긴바늘로 몇 분 — 숫자 한 칸 5분, 작은 눈금 한 칸 1분",
    "T02": "시작 시각 → 끝 시각을 정시에서 끊어 세요 — 하루가 바뀌면 24시간씩",
    "T03": "몇씩 뛰어 세는지 찾고 — 그 자리의 숫자만 1씩 커지거나 작아져요(받아올림 조심)",
    "T04": "천 · 백 · 십 · 일 높은 자리부터 비교 — □ 자리에서 같아지면 다음 자리까지 봐요",
    "T05": "조건에 맞게 가장 높은 자리부터 숫자를 정하고, 자리마다 숫자가 몇 번 나오는지 세요",
    "T06": "1000원 · 100원 · 10원짜리를 자리마다 모아 금액을 만들고, 모자란 만큼은 빼서 구해요",
    "T07": "곱셈구구를 차례로 써 보고 — 두 단에 모두 나오는 값, 조건에 맞는 값을 찾아요",
    "T08": "몇씩 몇 묶음 → 곱셈식, 두 곱을 더하거나 다시 나누어 담을 때는 전체부터 구해요",
    "T09": "가장 큰 곱은 큰 수끼리, 가장 작은 곱은 작은 수끼리 — 카드를 나누는 경우를 비교해요",
    "T10": "m는 m끼리, cm는 cm끼리 더하고(100 cm = 1 m), 겹쳐 이으면 겹친 부분만큼 빼요",
    "T11": "한 걸음 · 한 뼘의 길이가 몇 번인지 — 같은 길이를 그만큼 더해요",
    "T12": "표 · 그래프에서 빈칸(지워진 것)부터 구하고, 묻는 것(가장 많은 것 · 차 · 합)을 계산해요",
    # 2차(U)
    "U01": "긴바늘이 한 바퀴 = 60분, 짧은바늘이 숫자 한 칸 = 1시간 · 1년 = 12개월",
    "U02": "한 시간마다 빨라지는(느려지는) 만큼을 모두 더해 바른 시각에서 더하거나 빼요",
    "U03": "몇씩 몇 묶음, 몇의 몇 배 → 곱셈식 · 거꾸로 찾을 때는 곱셈구구에서 그 곱을 찾아요",
    "U04": "100이 17개처럼 10개가 넘으면 윗자리로 — 1000 + 700, 자리마다 다시 모아요",
    "U05": "큰 돈부터 쓰면 개수가 가장 적어요 — 남은 돈을 다음 돈으로",
    "U06": "끝 눈금 − 시작 눈금 = 길이 — 0에서 시작하지 않아도 칸 수를 세요",
    "U07": "합계에서 아는 것을 빼 빈 항목부터 구하고, 크기 순서대로 늘어놓아요",
    "U08": "이긴 · 진 · 비긴 횟수를 표에서 구한 뒤, 점수 × 횟수를 모두 더하고 잃은 점수는 빼요",
    "U09": "나온 것을 하나씩 세어 표에 옮기고 — 센 것에 표시해 빠뜨리지 않아요",
    "U10": "도형이 늘어나는 수를 찾아 — 앞의 몇 개로 규칙을 정하고 그대로 이어가요",
    "U11": "곱셈구구에서 그 곱이 되는 짝을 모두 찾고, 조건에 맞는 경우만 세요",
}
