# printav — 정답지의 「문항별 풀이」 읽기: 두 단 쪽을 단마다 나누고, 들여 쓴 줄은 앞 줄에 잇고, 문항 머리 ~ 「답:」을 한 덩어리로
import re
from .pdfx import doc, page_data, Region
from .core import join_lines

def _cols(spans, W):
    """쪽의 글자 조각을 단으로 — 가운데 근처의 가장 넓은 빈틈에서 나눈다(한 단이면 하나)"""
    xs = sorted(s.x0 for s in spans)
    mid_l, mid_r = W * 0.35, W * 0.65
    cand = [s.x0 for s in spans if mid_l < s.x0 < mid_r]
    if not cand:
        return [spans]
    # 왼쪽 단 글자가 넘지 않는 x — 가운데 쪽에서 시작하는 조각이 많으면 두 단
    starts = {}
    for s in spans:
        if mid_l < s.x0 < mid_r:
            k = round(s.x0 / 4)
            starts[k] = starts.get(k, 0) + 1
    k, n = max(starts.items(), key=lambda kv: kv[1])
    if n < 4:
        return [spans]
    cut = k * 4 - 3
    return [[s for s in spans if s.x0 < cut], [s for s in spans if s.x0 >= cut]]

def sol_blocks(code, key="as.pdf", head=r"^(\d+(?:-\d+)?)\s+(\d)단계$", ans_re=r"^답\s*:?\s*(.+)$", indent=3, pages=None):
    """{번호: {"st": 단계, "lines": [줄], "ans": 답}}"""
    d = doc(code, key)
    out = {}
    cur = None
    for pno in range(d.page_count):
        if pages and pno not in pages:
            continue
        sp, paths, pr = page_data(code, pno, key)
        for col in _cols(sp, pr[2] - pr[0]):
            if not col:
                continue
            R = Region.__new__(Region)
            R.code, R.item, R.bbox, R.page, R.spans, R.paths = code, {}, pr, pno, col, paths
            L = R.text_lines(spans=col, bars=R.bars() if hasattr(R, "bars") else [])
            if not L:
                continue
            xs = {}
            for l in L:
                xs[round(l.x0)] = xs.get(round(l.x0), 0) + 1
            x0 = min(k for k, v in xs.items() if v >= max(xs.values()) * 0.5)      # 단의 왼쪽 끝(가장 흔한 줄 시작)
            merged = []
            for l in L:
                if merged and l.x0 - x0 > indent and l.x0 - x0 < 40 and not re.match(head, l.s) and not re.match(ans_re, l.s):
                    merged[-1] = join_lines([merged[-1], l.s])
                else:
                    merged.append(l.s)
            for s in merged:
                m = re.match(head, s)
                if m:
                    cur = {"st": int(m.group(2)) if m.lastindex and m.lastindex >= 2 else None, "lines": [], "ans": None}
                    out[m.group(1)] = cur
                    continue
                if cur is None:
                    continue
                a = re.match(ans_re, s)
                if a:
                    cur["ans"] = a.group(1).strip()
                    cur = None
                    continue
                if re.match(r"^(코드 |수학 · |다음 쪽에 계속|\d+ / \d+$)", s):
                    continue
                cur["lines"].append(s)
    return out
