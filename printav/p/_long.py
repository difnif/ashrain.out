# 긴 문장 꼼꼼히 읽기 5단계 40제(초2 · 2-2 표와 그래프 · 규칙 찾기) 공용 — 1세트(JKU-RP9) · 2세트(TUU-WTZ)
#   발문 · 표 · ○ 그래프 · 좌석표는 문제지에서(답 칸 줄 · 예제의 흐린 답 · 해설 쪽지는 뺀다), 답은 등록 정보의 빠른 정답을 단계마다 풀어
#   칸마다(‘보다’ 앞 · 더 많은 쪽 · 식 · 답 / 두 칸의 합 · 칸 / (1) (2) …) 나눈다. 판서는 그 답을 「읽는 차례」대로 —
#   ① 기준(‘보다’ 앞) ② 더 많은 쪽 ③ 식 ④ 답. 식은 lib/elemcheck 로 검산. 확인 = 「조건에 다시 넣어 보기」(예제는 프린트의 해설 쪽지).
import re
from lib.kit import *
from lib.core import join_lines
from lib.elemcheck import eq_check

TOPIC_ST = {"문장 쪼개기": 1, "표 빈칸 하나": 2, "빈칸 둘+조건": 3, "그래프 가려진 칸": 4, "규칙 찾기": 5}
STAGES = {1: "문장 쪼개기 — 누가 기준? 누가 더 많아?", 2: "표의 빈칸 하나", 3: "빈칸 둘 + 조건", 4: "○ 그래프의 가려진 칸", 5: "규칙 찾기 — 긴 문장"}
PLAN = {1: "‘보다’ 앞에 붙은 말이 기준 — 누가 더 많은지 먼저 찾고, 모르는 쪽이 더 많으면 더하고 적으면 빼요",
        2: "합계에서 아는 수를 하나씩 빼거나, 비교하는 문장(‘보다’)으로 빈칸을 채워요",
        3: "두 칸의 합을 먼저 구하고(합계 − 아는 수), 조건(더 많다 · 2배)에 맞게 나누어요",
        4: "보이는 ○부터 세고, 문장의 조건(합계 · 보다 · 배)으로 가려진 칸을 찾아요",
        5: "번호를 어느 방향으로 붙였는지 문장에서 먼저 찾고, 한 칸 · 한 줄마다 몇씩 커지는지 세요"}
CHECK = {1: "다시 읽기 — 구한 수를 문장에 넣어 ‘보다’ 앞뒤가 맞는지(더 많은 쪽이 정말 더 많은지)",
         2: "다시 넣기 — 표의 수를 모두 더하면 합계가 되는지",
         3: "다시 넣기 — 두 수의 합과 조건(차 · 2배)이 모두 맞는지",
         4: "다시 넣기 — ○ 수를 모두 더하면 전체 학생 수가 되는지",
         5: "다시 세기 — 첫 칸에서 규칙대로 한 칸씩 옮겨 가며 확인"}

def rows_and_stem(c):
    """문제지 줄 → (발문, 답 칸 [(이름, 단위)])"""
    stem, rows = [], []
    for l in c.x.lines():
        s = l.s.strip()
        m = re.match(r"^(.*?)\s*□\s*(\S*)$", s)
        if m and len(s) <= 24:
            rows.append((m.group(1).strip(), m.group(2).strip()))
        elif not rows:
            stem.append(s)
    return [c.text(s) for s in stem], rows

q_of = [""]
def answer_values(st, a):
    """빠른 정답 → (칸 값들, 판서 줄들)"""
    a = a.strip()
    if st == 1:
        m = re.fullmatch(r"보다 앞: (.+?) · 더 많은 쪽: (.+?) · (.+? = (\d+)), (\d+)명", a)
        need(m, f"1단계 답 {a}")
        B, big, F, r, n = m.groups()
        lines = [L(f"‘{B}보다’ → 기준은 {B}", "‘보다’ 앞에 붙은 말"), L(f"더 많은 쪽 → {big}", "문장의 ‘많습니다 · 적습니다’로"),
                 L(F, "모르는 쪽이 더 많으면 더하고, 적으면 빼요"), L(f"답 {n}명", nc=True)]
        return [B, big, F, int(n)], lines
    if st == 2:
        m = re.fullmatch(r"(\d+ − .+ = (\d+)), (\d+)명", a)
        if m:
            F, r, n = m.groups()
            return [F, int(n)], [L(f"합계 {F.split(' − ')[0]}에서 아는 수를 하나씩 빼요", nc=True), L(F), L(f"답 {n}명", nc=True)]
        m = re.fullmatch(r"(.+?) (\d+ [+−] \d+ = (\d+))명, 합계 (\d+)명", a)
        need(m, f"2단계 답 {a}")
        A, F, v, T = m.groups()
        return [int(v), int(T)], [L(f"{A}: {F}명", "‘보다’ 뒤의 칸이 기준"), L(f"합계: 표의 수를 모두 더해 {T}명", nc=True)]
    if st == 3:
        m = re.fullmatch(r"두 칸의 합 (\d+) → (.+?) (\d+)(\S), (.+?) (\d+)(\S)", a)
        need(m, f"3단계 답 {a}")
        S, A, x, u, B, y, _ = m.groups()
        return [int(S), int(x), int(y)], [L(f"두 칸의 합 = 합계 − 아는 수 = {S}", nc=True), L(f"{x} + {y} = {S}", f"{A} + {B} — 조건에 맞는 두 수를 예상해 확인"),
                                          L(f"{A} {x}{u}, {B} {y}{u}", nc=True)]
    if st == 4:
        m = re.fullmatch(r"(.+?) (\d+)명, 차 (\d+ − \d+ = (\d+))명", a)
        if m:
            X, n, F, d = m.groups()
            return [int(n), int(d)], [L(f"가려진 {X} 칸 → {n}명", "전체 − 보이는 ○ 수"), L(F, "가장 많은 것 − 가장 적은 것"), L(f"차 {d}명", nc=True)]
        m = re.fullmatch(r"(.+?) (\d+)명, (.+?) (\d+)명 \(두 칸의 합 (\d+)\)", a)
        if m:
            X, x, Y, y, S = m.groups()
            return [int(x), int(y)], [L(f"두 칸의 합 = 전체 − 보이는 ○ 수 = {S}", nc=True), L(f"{x} + {y} = {S}", "조건에 맞게 나누기"),
                                      L(f"{X} {x}명, {Y} {y}명", nc=True)]
        m = re.fullmatch(r"(.+?) (\d+)명, (.+)", a)
        need(m, f"4단계 답 {a}")
        X, n, ans = m.groups()
        return [int(n), ans], [L(f"가려진 {X} 칸 → {n}명", "전체 − 보이는 ○ 수"), L(f"가려진 칸까지 넣어 비교 → {ans}", nc=True)]
    # 5단계
    why = re.search(r"\s*\(((?!\d\))[^()]*)\)\s*$", a)
    base = a[:why.start()].strip() if why else a
    ps = re.findall(r"\((\d)\) (\d+)(씩|번|층)", base)
    if ps:
        lines = [L(f"({k}) {v}{u}", nc=True) for k, v, u in ps]
        if len(ps) == 2 and ps[0][2] == "씩" and ps[1][2] == "번" and not why:
            k, v = int(ps[0][1]), int(ps[1][1])
            col = bool(re.search(r"아래로.*(맨 위|위로)", q_of[0]))
            a_, b_ = (v - 1) // k, (v - 1) % k
            if col:                                                       # 세로로 번호(신발장) — 한 칸(세로 줄)에 k개
                lines = [L(f"(1) 세로로 {k}개씩 붙여서 오른쪽 칸으로 가면 {k}씩 커져요", nc=True),
                         L(f"(2) ♥는 {a_ + 1}째 칸 {b_ + 1}째 자리 → {a_} × {k} + {b_ + 1} = {v}", "앞의 칸들을 다 세고 그 칸에서 몇째인지")]
            else:                                                         # 가로로 번호 — 한 줄에 k개
                lines = [L(f"(1) 한 줄에 {k}자리씩이라 한 줄 내려가면 {k}씩 커져요", nc=True),
                         L(f"(2) ♥는 {a_ + 1}째 줄 {b_ + 1}째 칸 → {a_} × {k} + {b_ + 1} = {v}", "앞의 줄들을 다 세고 그 줄에서 몇째인지")]
        elif why:
            lines.append(L(why.group(1), nc=True))
        return [int(v) for _, v, _ in ps], lines
    lines = [L(f"답 {base}", nc=True)]
    if why:
        lines.insert(0, L(why.group(1), nc=True))
    return [base], lines

def solve_long(c):
    st = TOPIC_ST.get(c.topic)
    need(st, f"단계 {c.topic}")
    stem, rows = rows_and_stem(c)
    need(stem and rows, "발문 · 답 칸")
    q_of[0] = join_lines(stem)
    vals, lines = answer_values(st, c.ans0)
    need(len(vals) == len(rows), f"답 칸 {rows} · 값 {vals}")
    for ln in lines:
        n, bad, skip = eq_check(ln["s"])
        c.P.checks += n
        need(not bad, f"계산 {bad}")
        ln["_nc"] = True                                  # 「=」 검산은 elemcheck 가 했다
    parts = []
    for (lab, unit), v in zip(rows, vals):
        lab = c.text(lab)
        if isinstance(v, int):
            parts.append({"l": lab, "k": "int", "v": v, **({"u": unit} if unit else {})})
        elif re.fullmatch(r"\d+ [+−] .+ = \d+", v):                  # 식 — 「14 − 9 = 5」 · 「14 − 9」
            parts.append({"l": lab, "k": "txt", "v": [v, v.split(" = ")[0]], "ph": "식"})
        else:
            acc = [v] + ([", ".join(reversed(v.split(", ")))] if ", " in v else [])
            parts.append({"l": lab, "k": "txt", "v": acc, **({"u": unit} if unit else {})})
    a = parts[0] if len(parts) == 1 else {"k": "multi", "parts": parts}
    if len(parts) == 1 and "l" in a:
        a = {k: v for k, v in a.items() if k != "l"}
    # 그림 — 답 칸(네모) · 해설 쪽지는 빼고 표 · 그래프만
    R = c.x.R
    rows_y = min((l.y0 for l in c.x.lines() if "□" in l.s), default=None)
    note = [l for l in c.x.label_lines() if l.s.startswith("해설")]
    y1 = min([rows_y - 2] + [l.y0 - 2 for l in note]) if rows_y else None
    fig = None
    if y1:
        bb = c.it["bbox"]
        q_bottom = max((l.y1 for l in c.x.lines() if l.s.strip() and "□" not in l.s), default=bb[1])
        if y1 - q_bottom > 20:
            fig = c.fig(clip=(bb[0], q_bottom + 1, bb[2], y1))
    tip = " ".join(l.s for l in note).replace("해설 ", "", 1).strip()
    check = f"예제 해설 — {c.text(tip)}" if tip else CHECK[st]
    ans = c.ans0.replace(" · ", ", ")
    q = join_lines(stem)
    return dict(st=st, q=q, plan=PLAN[st], lines=lines, ans=c.text(ans), chk=c.ans0, fig=fig,
                cs=dict(lv="하" if st <= 2 else "중" if st <= 4 else "상", cat="2-2 " + ("규칙 찾기" if st == 5 else "표와 그래프"),
                        ty=STAGES[st].split(" — ")[0], sp=f"{st}단계", a=a, check=check))
