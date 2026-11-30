# 빼빼로데이 수학 2 · 3 · 4학년(WRB-CKF · DNJ-RFQ · KHB-KTH) 공용 — 컨셉 문제 초등부
#   이야기 · 물음 (1)(2)(3) · 그림(레시피 카드 · 계량컵 · 저울 · 표 · 그래프)은 문제지에서(답 칸 줄 · 「생각 칸」은 빼고),
#   판서는 등록 정보의 정답을 물음마다 한 줄씩(계산식은 lib/elemcheck 로 검산), 확인은 지도서의 「지도 포인트」.
#   답 꼴: 물음마다 — 수(+ 단위)만이면 그 칸을 채점, 표 · 그래프 그리기 · 문장 답은 스스로 확인(해설과 견주기).
import re
from lib.kit import *
from lib.core import join_lines
from lib.ansdoc import page_lines
from lib.elemcheck import eq_check

UNIT_WORDS = ["표와 그래프 (심화)", "표와 그래프", "규칙 찾기 (심화)", "규칙 찾기", "들이와 무게 (심화)", "들이와 무게", "그림그래프 (심화)", "그림그래프",
              "꺾은선그래프 (심화)", "꺾은선그래프", "다각형 (심화)", "다각형"]
PLAN_KW = [
    ("들이", "L는 L끼리, mL는 mL끼리 — 1 L = 1000 mL, 받아올림 · 받아내림도 1000으로"),
    ("무게", "kg는 kg끼리, g는 g끼리 — 1 kg = 1000 g · 1 t = 1000 kg"),
    ("저울|눈금", "큰 눈금 한 칸이 얼마인지, 작은 눈금 한 칸이 얼마인지 먼저 정해요"),
    ("그림그래프", "큰 그림 하나 · 작은 그림 하나가 몇인지 먼저 — 큰 그림부터 세어요"),
    ("꺾은선", "가로 눈금(때)과 세로 눈금(양)을 짝지어 읽고, 선이 가파를수록 많이 변해요"),
    ("물결선", "물결선 위의 눈금부터 — 필요 없는 부분을 줄여 변화를 크게 보여요"),
    ("대각선", "대각선은 이웃하지 않는 두 꼭짓점을 잇는 선분 — 한 꼭짓점에서 (변의 수 − 3)개"),
    ("정다각형|다각형", "선분으로만 둘러싸인 도형 — 변의 수로 이름, 정다각형은 변과 각이 모두 같아요"),
    ("덧셈표|곱셈표", "세로줄과 가로줄이 만나는 칸 — 오른쪽 · 아래 · ↘ 방향으로 몇씩 커지는지"),
    ("달력", "같은 요일은 7일마다 — 아래 칸은 7 큰 수"),
    ("시계|시각", "긴바늘 한 바퀴는 60분 · 숫자 한 칸은 5분 — 몇 분씩 지나는지 규칙을 찾아요"),
    ("규칙|배열|무늬|쌓는|미로|암호", "되풀이되는 묶음을 찾아 — 몇 개씩 되풀이되는지 세어 이어가요"),
    ("그래프|표|분류", "기준을 정해 빠짐없이 세고(표시하며), 합계가 맞는지 확인해요"),
]

def plan_of(title):
    for pat, p in PLAN_KW:
        if re.search(pat, title):
            return p
    return "물음을 하나씩 — 그림에서 필요한 수를 찾아 차례로 계산해요"

def blocks(code):
    """지도서 → {번호: {title, unit, tip}}"""
    out, nxt, cur = {}, 1, None
    for _, t, *_ in page_lines(code):
        m = re.match(r"^(\d+)\. (.+)$", t)
        if m and int(m.group(1)) == nxt:
            title, unit = m.group(2).strip(), ""
            for u in UNIT_WORDS:
                if u in title:
                    unit = u.replace(" (심화)", ""); title = title[:title.index(u)].strip(); break
            if "융합" in title and " · " in m.group(2):
                unit = "융합"; title = re.sub(r"융합 · .*$", "", title).strip()
            cur = {"title": title, "unit": unit, "tip": ""}
            out[str(nxt)] = cur; nxt += 1
            continue
        if cur is None:
            continue
        m = re.match(r"^지도 포인트\s*—\s*(.+)$", t)
        if m:
            cur["tip"] = m.group(1).strip()
        elif cur["tip"] and not cur.get("tip_done") and not re.match(r"^(\d+\.|코드 |정답 )", t) and len(t) > 8 and re.search(r"[가-힣]{2}", t) and t.endswith(("요.", "다.", ".")):
            cur["tip"] = join_lines([cur["tip"], t]); cur["tip_done"] = True
    return out

NUM_PART = re.compile(r"^(?:약\s*)?(\d[\d,]*)\s*(개|명|번|일|층|권|장|상자|묶음|봉지|g|kg|t|mL|L|°C|cm|m|분|시간|원|칸|씩|°)?$")
def part_kind(lab, s):
    t = re.sub(r"\s*\([^()]*\)\s*$", "", s).strip()
    t = re.sub(r"^.*=\s*", "", t) if re.search(r"\d\s*[+−×÷]\s*\d", t) and "=" in t else t
    m = COMPOUND.match(t)
    if m:
        return {"l": lab, "k": "txt", "v": [t], "x": 1}
    m = NUM_PART.match(t)
    if m:
        return {"l": lab, "k": "int", "v": int(m.group(1).replace(",", "")), **({"u": m.group(2)} if m.group(2) else {})}
    return {"l": lab, "k": "open"}

def short_ans(labs, c):
    """답 칸(한 줄)에 들어갈 짧은 답 — 물음마다 마지막 「=」 뒤 · 괄호 설명 빼고 · 긴 글은 앞부분만"""
    out = []
    for lab, s in labs:
        t = c.text(s)
        if "=" in t and re.search(r"[+−×÷]", t):
            t = t.split("=")[-1].strip()
        t = re.sub(r"\s*\([^()]*\)", "", t).strip()
        if len(t) > 16:
            t = re.split(r"[,—(]", t)[0].strip()
            t = t if len(t) <= 16 else t[:15] + "…"
        out.append(f"{lab} {t}" if len(labs) > 1 else t)
    return "  ".join(out)

COMPOUND = re.compile(r"^(\d+)\s*(L|kg|m|시간|년)\s*(\d+)\s*(mL|g|cm|분|개월)$")
def make_solve(code, stage_of):
    B = {}
    def solve(c):
        if not B:
            B.update(blocks(code))
        b = B.get(c.no)
        need(b, "지도서")
        ans = c.ans0.strip()
        parts = [p.strip() for p in ans.split(" / ")]
        labs = []
        for i, p in enumerate(parts):
            m = re.match(r"^\((\d)\)\s*(.*)$", p)
            labs.append((f"({m.group(1)})" if m else (f"({i + 1})" if len(parts) > 1 else "답"), m.group(2) if m else p))
        lines = []
        for lab, s in labs:
            s = c.text(s)
            n, bad, skip = eq_check(s)
            c.P.checks += n
            need(not bad, f"계산 {bad}")
            lines.append(L(f"{lab} {s}" if len(labs) > 1 else s, nc=True))
        kinds = [part_kind(lab, c.text(s)) for lab, s in labs]
        a = {"k": "open"} if all(k["k"] == "open" for k in kinds) else ({k: v for k, v in kinds[0].items() if k != "l"} if len(kinds) == 1 else {"k": "multi", "parts": kinds})
        # 발문 — 그림 안의 이름표 줄 · 답 칸 줄(단위만 · 「답:」 · 물음 뒤의 짧은 빈칸 줄)은 빼고
        labw = {w for x in c.x.label_lines() for w in x.s.split()}
        stem, after_ask = [], False
        for l in c.x.lines():
            s = l.s.strip()
            if not s:
                continue
            if len(s) < 30 and all(w in labw for w in s.split()):                 # 그림 속 이름표가 줄로 읽힌 것
                continue
            if re.fullmatch(r"[\d\s]+", s) or re.fullmatch(r"\([^)]{1,6}\)(\s+\S+(\([^)]*\))?)?", s):   # 번호 줄 · 축 이름
                continue
            if re.fullmatch(r"답\s*:?.*", s) and len(s) < 14:
                continue
            if after_ask and len(s) < 18 and not re.search(r"[.?]$", s) and not re.match(r"^\(\d\)", s):
                continue
            after_ask = after_ask or bool(re.match(r"^\(\d\)", s))
            if re.search(r"[?.]$", s) and re.match(r"^\(\d\)", s):
                after_ask = True
            stem.append(c.text(s))
        need(stem, "발문")
        stem[0] = f"‹{stem[0]}›" if len(stem) > 1 and len(stem[0]) <= 22 and not re.search(r"[.?]$", stem[0]) else stem[0]
        # 그림 — 이야기 글 아래 ~ (1) 물음 위(레시피 카드 · 계량컵 · 그래프), 물음 사이의 빈 그래프 · 「생각 칸」은 빼고
        xl = c.x.lines()
        q1 = next((l for l in xl if re.match(r"^\(1\)", l.s.strip())), None)
        intro = [l for l in xl if q1 is not None and l.y1 <= q1.y0 + 1 and re.search(r"(요|다|까)[.?]$", l.s.strip())]
        bb = c.it["bbox"]
        fig = None
        if q1 is not None and intro and q1.y0 - max(l.y1 for l in intro) > 30:
            fig = c.fig(clip=(bb[0], max(l.y1 for l in intro) + 1, bb[2], q1.y0 - 1))
        if not fig:
            fig = c.fig()
        if fig:
            fig["els"] = [e for e in fig["els"] if not (e["k"] == "T" and re.search(r"생각 칸|셈이나 그림을", e.get("s", "")))]
            fig["must"] = 1
        no = int(c.no)
        st = stage_of(b["unit"], no)
        return dict(st=st, q=join_lines(stem), plan=plan_of(b["title"] + " " + b["unit"]), lines=lines, ans=short_ans(labs, c), chk=False, fig=fig,
                    cs=dict(lv="하" if no <= 6 or 13 <= no <= 18 else "중" if no <= 10 or 19 <= no <= 22 else "상", cat=b["unit"], ty=b["title"],
                            sp=("심화" if "심화" in b["title"] else "융합" if b["unit"] == "융합" else b["unit"]), a=a,
                            check=f"지도 포인트 — {c.text(b['tip'])}" if b["tip"] else "해설의 답과 견주어 보고, 어떻게 셌는지 말로 설명해 봐요"))
    return solve
