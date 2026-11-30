# 추석 연휴 수학 미션(2 · 3 · 4학년 — K2B-C3S · DFE-UPF · 9MN-MVM) 공용 — 컨셉 문제 초등부
#   집에서 해 보는 미션(친척 생일 달력 · 접시 세 개 · 책상 한 개) — 답이 사람마다 다르다(스스로 확인).
#   발문 · 그림 칸은 문제지에서, 판서는 지도서의 「문항별로 짚어 주실 점」(그 번호) · 「도와주실 때」 · 「이렇게 물어봐 주세요」.
import re
from lib.kit import *
from lib.core import join_lines
from lib.pdfx import doc

def guide(code):
    """지도서 → {about, help:[…], points:{번호: (제목, 설명)}, ask, ok}"""
    t = "\n".join(p.get_text() for p in doc(code, "as.pdf"))
    t = re.sub(r"\s+\n", "\n", t)
    def sec(a, b):
        m = re.search(a + r"\n(.*?)\n" + b, t, re.S)
        return re.sub(r"\s*\n\s*", " ", m.group(1)).strip() if m else ""
    about = sec("어떤 숙제인가요", "준비물")
    helps = [x.strip() for x in re.split(r"(?:^|(?<=\.))\s*\d\s+", sec("도와주실 때 이렇게 해 주세요", "문항별로 짚어 주실 점")) if x.strip()]
    pts = {}
    body = sec("문항별로 짚어 주실 점", "이렇게 물어봐 주세요")
    for m in re.finditer(r"(\d+(?:\s*·\s*\d+)*)\s*번\s+(.+?)(?=\s\d+(?:\s*·\s*\d+)*\s*번\s|$)", body):
        nos = [int(x) for x in re.findall(r"\d+", m.group(1))]
        txt = m.group(2).strip()
        for n in nos:
            pts[n] = txt
    ask = sec("이렇게 물어봐 주세요", "못 채운 칸")
    okm = re.search(r"(못 채운 칸이 있어도 괜찮습니다\..*?)(?:\n|$)", t)
    return {"about": about, "help": helps, "points": pts, "ask": ask, "ok": okm.group(1).strip() if okm else ""}

def tidy_q(s):
    s = re.sub(r"\s+([.,?!)”’])", r"\1", s)
    s = re.sub(r"([(\"“‘])\s+", r"\1", s)
    s = re.sub(r"(\d)\s+(cm|mm|일|쪽|번|도|개|명)(?=[\s가-힣.,)]|$)", r"\1\2", s)
    s = re.sub(r"(\d(?:cm|mm|일|쪽|번|도|개|명))\s+(는|은|가|이|을|를|로|으로|도|만|에서|에|의|야)(?=[\s.,?)]|$)", r"\1\2", s)
    return re.sub(r"\s{2,}", " ", s).strip()

def make_solve(code, stage_name):
    G = {}
    def solve(c):
        if not G:
            G.update(guide(code))
        no = int(c.no)
        stem = [tidy_q(c.text(l.s)) for l in c.x.lines() if l.s.strip()]
        stem = [s for s in stem if not re.fullmatch(r"(\(\d\)\s*)?(이름|생일|답|월|일|cm|mm|°|도|\s)+", s)]
        need(stem, "발문")
        pt = G["points"].get(no)
        lines = []
        if pt:
            for part in re.split(r"(?<=[다요])\.\s+", pt):
                part = part.strip().rstrip(".")
                if part:
                    lines.append(L(tidy_q(part) + ".", nc=True))
        else:
            lines.append(L(tidy_q(G["help"][min(no - 1, len(G["help"]) - 1)]) if G["help"] else "직접 해 보고 그림 칸에 남겨요", nc=True))
        if G["ask"]:
            lines.append(L(f"이렇게 물어봐요 — {tidy_q(G['ask'])}", nc=True))
        fig = c.fig()
        if fig and len(fig["els"]) < 3:
            fig = None
        return dict(st=1, q=join_lines(stem), plan=G["about"].split(". ")[0].rstrip(".") + "." if G["about"] else "직접 해 보는 미션이에요", lines=lines,
                    ans="사람마다 달라요 — 해설의 방법대로 했는지 확인", chk=False, fig=fig,
                    cs=dict(lv="하" if no <= 2 else "중" if no <= 3 else "상", cat=stage_name, ty="미션", sp=f"미션 {no}",
                            a={"k": "open"}, check=tidy_q(G["ok"]) or "못 채운 칸이 있어도 괜찮아요 — 어떻게 했는지 말로 설명해 봐요"))
    return solve
