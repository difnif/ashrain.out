# printav — 정답지(as.pdf) 글을 줄로 읽기: 오른쪽 끝까지 찬 줄은 다음 줄과 잇고(쪽 넓이로 판단), 쪽 머리 · 꼬리(코드 · 쪽 번호)는 뺀다
#   kut_blocks — 학력평가 대비 정답지(「N. 정답 ③ · 3점 · 단원 · 유형 · 난이도 k」 또는 「N. 정답 ③」 + 풀이 줄 + 「답 …」 · 「함정: …」)
import re
from .pdfx import doc
from .core import join_lines

def page_lines(code, key="as.pdf", tol=22):
    """[(쪽, 글, x0, x1, y0)] — 이어지는 줄은 합친다"""
    d = doc(code, key)
    out = []
    for pno, page in enumerate(d):
        W = page.rect.width
        raw = []
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                if t:
                    raw.append((t, *l["bbox"]))
        if not raw:
            continue
        x0m = min(r[1] for r in raw)
        edge = W - x0m - tol
        merged = []
        prev_full = False
        for t, x0, y0, x1, y1 in raw:
            if re.fullmatch(r"코드 [A-Z0-9]{3}-[A-Z0-9]{3}|\d+ / \d+", t):
                prev_full = False
                continue
            if merged and prev_full and abs(x0 - merged[-1][2]) < 3 and not re.match(r"^(\d+\.\s*정답|함정\s*:|답\s)", t):
                p = merged[-1]
                merged[-1] = (p[0], join_lines([p[1], t]), p[2], x1, p[4])
            else:
                merged.append((pno, t, x0, x1, y0))
            prev_full = x1 >= edge
        out += merged
    return out

HEAD_A = re.compile(r"^(\d+)\.\s*정답\s*(\S+)\s*·\s*(\d)점\s*·\s*(.+?)\s*·\s*(.+)\s*·\s*난이도\s*(\d)$")
HEAD_B = re.compile(r"^(\d+)\.\s*정답\s*(\S+)$")
TYPE_HEAD = re.compile(r"^([TU]\d\d) · (.+) — 정답과 풀이$")

SEC_HEAD = re.compile(r"^연습 테스트 (\d+)회 — 정답과 풀이$")

def kut_blocks(code, section=None):
    """{번호(「7」 · 유형별은 「3-7」): {ans, pts, unit, type, lv, lines, ans_line, trap, tcode, tname}}
    section: 정답지 하나에 여러 회가 함께 있으면(연습 테스트 1 ~ 3회) 그 회만"""
    out, cur, tcode, tname = {}, None, None, None
    started = False
    sec = None
    for pno, t, x0, x1, y0 in page_lines(code):
        m = SEC_HEAD.match(t)
        if m:
            sec, cur, started = int(m.group(1)), None, False
            continue
        if section is not None and sec != section:
            continue
        m = TYPE_HEAD.match(t)
        if m:
            tcode, tname = m.group(1), m.group(2)
            cur, started = None, False
            continue
        a = HEAD_A.match(t)
        b = None if a else HEAD_B.match(t)
        if a or b:
            g = (a or b).groups()
            no = g[0] if not tcode else f"{int(tcode[1:])}-{g[0]}"
            cur = {"ans": g[1], "lines": [], "ans_line": None, "trap": None, "tcode": tcode, "tname": tname}
            if a:
                cur.update(pts=int(g[2]), unit=g[3].strip(), type=g[4].strip(), lv=int(g[5]))
            out[no] = cur
            started = True
            continue
        if not started or cur is None:
            continue
        if re.match(r"^(고려대학교 전국|수 학$|초등학교 \d학년)", t):
            continue
        if re.match(r"^함정\s*:", t):
            cur["trap"] = re.sub(r"^함정\s*:\s*", "", t)
            continue
        # 「… 답 ③ 4072」 — 줄 끝에 붙은 답
        m = re.search(r"(?:^|\.\s+|\s)답\s*:?\s+([①②③④⑤].*|\d[\d,]*.*)$", t)
        if m and not re.search(r"답은", t[:m.start() + 3]):
            pre = re.sub(r"\s*→$", "", t[:m.start()].strip())
            if pre:
                cur["lines"].append(pre)
            cur["ans_line"] = m.group(1).strip()
            continue
        cur["lines"].append(t)
    return out
