# 규칙을 그려요 40 (74T-YZZ · 초2) — 무늬 · 모양에서 규칙 찾기: 따라 그리고, 표로 확인하고, 말로 채우기
# 그림은 학부모용 지도서(s.pdf — 답이 채워진 그림)에서 옮기고, 답 칸(옅은 회색) 안의 모양 · 수는 「정답」 줄에서 그려진다.
import re
from lib.kit import *
from lib.item import X
from lib.pdfx import doc

FRAME = "eprint"
TITLE = "규칙을 그려요 40"
SHORT = "규칙을 그려요"
ICON = "🔁"
GRADE, LEVEL, UNIT, AFTER = "초2", "초등", "e2-2:규칙 찾기", "e-rule"
DESC = "모양을 숫자로 · 돌아가는 무늬 · 늘어나는 개수 · 쌓은 모양 — 되풀이되는 묶음을 찾아 따라 그리고 표로 확인해요(40문항)."
STAGES = {1: "모양을 숫자로 바꾸기", 2: "돌아가는 무늬", 3: "개수가 늘어나는 규칙", 4: "쌓은 모양의 규칙", 5: "쌓기나무의 수"}
THUMB = "2"
NO_UNIT_FIX = True
PLAN = {1: "되풀이되는 묶음을 찾고, 모양 ↔ 숫자를 한 칸씩 짝지어 바꾼다",
        2: "한 번에 어느 쪽으로 몇 칸 도는지 찾아 다음 자리를 정한다",
        3: "몇 개씩 늘어나는지 차이를 찾아 다음 수를 구한다",
        4: "층수가 바뀌는 규칙을 찾아 한 줄씩 이어 쌓는다",
        5: "늘어나는 쌓기나무 수를 세어 규칙을 찾는다"}
TOPIC = {"모양을 숫자로 바꾸기": 1, "돌아가는 무늬": 2, "개수가 늘어나는 규칙": 3, "쌓은 모양의 규칙": 4, "쌓기나무의 수": 5}
_G = {}

def guide(code):
    if code not in _G:
        t = "\n".join(p.get_text() for p in doc(code, "s.pdf"))
        blocks = re.split(r"(?m)^정답 ", t)[1:]
        out = []
        for b in blocks:
            ans = b.split("\n", 1)[0].strip()
            rule = re.search(r"(?m)^규칙 (.+?)(?=\n이렇게 도와주세요)", b, re.S)
            tip = re.search(r"이렇게 도와주세요 (.+?)(?=\n\d+\n|\n학부모용|\Z)", b, re.S)
            out.append({"ans": ans, "rule": re.sub(r"\s*\n\s*", " ", rule.group(1)).strip() if rule else "",
                        "tip": re.sub(r"\s*\n\s*", " ", tip.group(1)).strip() if tip else ""})
        _G[code] = (out, {n: (pg, bb) for n, pg, bb in guide_regions(code)})
    return _G[code]

def solve(c):
    n = int(c.no)
    G, R = guide(c.P.code)
    g = G[n - 1]
    st = TOPIC[re.sub(r"\(심화\)", "", c.topic).strip()]
    # 발문: 처음 문장들만(그림 이름표 「모양」 · 「숫자」 줄 앞까지)
    ql = c.qlines()
    keep = []
    for l in ql:
        if l in TOPIC or re.sub(r"\(심화\)", "", l) in TOPIC:
            continue
        if len(l) <= 8 and not l.endswith("."):
            break
        keep.append(l)
        if not re.search(r"[.?]$", l) and len(keep) > 3:
            pass
    from lib.core import join_lines
    q = join_lines(keep)
    pg, bb = R[n]
    xg = X(c.P.code, {"no": str(n), "bbox": bb, "page": pg}, key="s.pdf")
    fig = xg.figure(max_label=14)
    need(fig, "그림")
    # 규칙 말하기 칸(옅은 회색 긴 띠)은 판서로 — 그림에서 뺀다
    W_ = max((e.get("x", 0) + e.get("w", 0)) for e in fig["els"] if e["k"] in ("R", "I")) if any(e["k"] in ("R", "I") for e in fig["els"]) else 660
    def bar(e):
        if e["k"] == "R" and e.get("f") == "soft" and e.get("w", 0) > 260 and e.get("h", 0) < 70:
            return True
        if e["k"] == "M" and e.get("f") == "soft":
            xs = [v for a in e["pl"] for v in a[0::2]]; ys = [v for a in e["pl"] for v in a[1::2]]
            return max(xs) - min(xs) > 260 and max(ys) - min(ys) < 70
        return False
    fig["els"] = [e for e in fig["els"] if not bar(e)]
    cells = answer_cells(xg)
    for e in fig["els"]:
        if e["k"] == "T":
            e["s"] = e["s"].replace("`", "")
    k = reveal_inside(fig, xg, cells, 1)
    parts = [p.strip() for p in g["ans"].split(" / ") if p.strip()]
    lines = [L(g["rule"] or "규칙을 찾아요", None)]
    lines.append(L(parts[0], g["tip"][:60] + ("…" if len(g["tip"]) > 60 else "") if g["tip"] else None))
    for p in parts[1:]:
        lines.append(L(p))
    full = " · ".join(parts)
    return dict(st=st, q=q, plan=PLAN[st], lines=lines, ans=full if len(full) <= 30 else parts[-1], chk=False if len(full) > 30 else g["ans"], fig=fig)
