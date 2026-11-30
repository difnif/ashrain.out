# printav — 문항 자리(bbox) 하나를 발문 줄 · 그림(길 + 이름표) · 답 칸으로 나눈다.
#   길 가르기: frame(문항 테두리) · sep(가름줄) · badge(번호 동그라미) · pill(머리 꼬리표) · box(답 칸) · blank(밑줄 빈칸)
#              · bar(분수 막대) · fig(그림) — fig 끼리 가까운 것을 한 덩어리로 묶고, 덩어리 안 · 가장자리의 글자는 그림 이름표.
#   흐린 글씨(따라 쓰기 · 예시 답)는 답이 나올 때 드러나는 것으로 따로 모은다(faint).
import math, re
from .pdfx import Region, Line, _Tok, lum, chroma, page_data, _inter, page_images, image_png
from .figconv import Conv, merge_runs, text_color

def pts_of(p):
    out = []
    for it in p.items:
        k = it[0]
        if k == "re":
            x0, y0, x1, y1 = it[1]
            out += [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        elif k == "qu":
            out += list(it[1])
        elif k == "l":
            out += [it[1], it[2]]
        elif k == "c":
            out += [it[1], it[4]]
    return out

def shape_kind(p):
    """'rect' 네모 · 'rrect' 둥근 네모 · 'circle' 동그라미 · 'hline' 가로줄 · 'vline' 세로줄 · 'other'"""
    x0, y0, x1, y1 = p.rect
    w, h = x1 - x0, y1 - y0
    ks = [it[0] for it in p.items]
    if len(ks) == 1 and ks[0] == "re":
        return "hline" if h <= 1.8 and w > 3 * max(h, 0.5) else "vline" if w <= 1.8 and h > 3 * max(w, 0.5) else "rect"
    if len(ks) == 1 and ks[0] == "l":
        (ax, ay), (bx, by) = p.items[0][1], p.items[0][2]
        if abs(ay - by) < 0.5:
            return "hline"
        if abs(ax - bx) < 0.5:
            return "vline"
        return "other"
    P = pts_of(p)
    if not P or w < 1 or h < 1:
        return "other"
    if all(k == "c" for k in ks) and len(ks) >= 4 and abs(w - h) <= max(0.8, 0.06 * w):
        cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, (w + h) / 4
        if all(abs(math.hypot(a - cx, b - cy) - r) <= max(0.7, 0.08 * r) for a, b in P):
            return "circle"
    tol = 0.8
    on = lambda a, b: abs(a - x0) <= tol or abs(a - x1) <= tol or abs(b - y0) <= tol or abs(b - y1) <= tol
    if all(k in ("l", "re") for k in ks) and all(on(a, b) for a, b in P):
        return "rect"
    if "c" in ks and "l" in ks:
        # 둥근 네모: 곱은 모서리 곡선 끝이 가장자리에 · 모서리 반지름은 짧은 변의 절반 이하
        rr = min(w, h) / 2 + tol
        def near_edge(a, b):
            dx = min(abs(a - x0), abs(a - x1)); dy = min(abs(b - y0), abs(b - y1))
            return dx <= tol or dy <= tol or (dx <= rr and dy <= rr)
        if all(near_edge(a, b) for a, b in P):
            return "rrect"
    return "other"

def _inside_r(a, b, m=0.5):
    return a[0] >= b[0] - m and a[1] >= b[1] - m and a[2] <= b[2] + m and a[3] <= b[3] + m

def _edge_dist(a, b):
    dx = max(0, b[0] - a[2], a[0] - b[2]); dy = max(0, b[1] - a[3], a[1] - b[3])
    return math.hypot(dx, dy)

def _inside_pt(x, y, r, m=0):
    return r[0] - m <= x <= r[2] + m and r[1] - m <= y <= r[3] + m

def _verts(p):
    """길의 꼭짓점들(선 · 사각 · 곡선의 끝점)"""
    out = []
    for it in p.items:
        if it[0] == "l":
            out += [(it[1][0], it[1][1]), (it[2][0], it[2][1])]
        elif it[0] == "c":
            out += [(it[1][0], it[1][1]), (it[4][0], it[4][1])]
        elif it[0] == "qu":
            out += [(float(q[0]), float(q[1])) for q in it[1]]
        elif it[0] == "re":
            r = it[1]
            out += [(r[0], r[1]), (r[2], r[1]), (r[0], r[3]), (r[2], r[3])]
    return out

class X:
    """문항 하나를 읽은 것"""
    def __init__(self, code, item, key="q.pdf", bbox=None, page=None, opts=None):
        o = dict(sep_frac=0.6, label_margin=10, cluster_gap=14, box_hmin=8.5, box_hmax=42, box_wmax=280, pill_hmax=17, keep_pills=False)
        o.update(opts or {})
        self.o = o
        self.code, self.item = code, item
        self.R = R = Region(code, item, key=key, bbox=bbox, page=page)
        self.no = str(item.get("no", ""))
        bb = R.bbox
        BW, BH = bb[2] - bb[0], bb[3] - bb[1]
        tags = {}
        bars = set(id(b) for b in R.bars())
        spans = R.spans
        def spans_in(r, m=0.6):
            return [s for s in spans if _inside_pt(s.cx, s.cy, r, m)]
        for p in R.paths:
            k = shape_kind(p)
            x0, y0, x1, y1 = p.rect
            w, h = x1 - x0, y1 - y0
            fill_dark = p.fill is not None and lum(p.fill) < 0.45
            stroke_only = p.stroke is not None and (p.fill is None or lum(p.fill) > 0.93)
            inside = spans_in(p.rect)
            t = "fig"
            out_bb = x0 < bb[0] - 3 or y0 < bb[1] - 3 or x1 > bb[2] + 3 or y1 > bb[3] + 3
            white_fill = p.fill is not None and lum(p.fill) >= 0.955 and chroma(p.fill) < 0.1 and p.stroke is None
            if id(p) in bars:
                t = "bar"
            elif white_fill and k in ("rect", "rrect"):
                t = "bg"
            elif k in ("hline", "vline") and out_bb:
                t = "sep"
            elif k in ("rect", "rrect") and w >= BW * 0.85 and h >= BH * 0.7:
                t = "frame"
            elif (k == "hline" or (h <= 1.8 and len(p.items) > 3)) and w >= BW * o["sep_frac"] and (y0 - bb[1] < BH * 0.14 or bb[3] - y1 < BH * 0.14):
                t = "sep"
            elif w <= 1.8 and len(p.items) > 3 and h >= BH * 0.5:
                t = "sep"                                  # 점선 세로 가름줄(두 단 사이)
            elif not (bb[0] - 2 <= (x0 + x1) / 2 <= bb[2] + 2 and bb[1] - 2 <= (y0 + y1) / 2 <= bb[3] + 2):
                t = "out"                                  # 가운데가 문항 자리 밖(위 문항의 머리 칸 · 옆 칸)
            elif k in ("hline", "vline") and (w >= BW * 0.45 or h >= BH * 0.7) and not any(q is not p and _inter(q.rect, p.rect, 1.5) for q in R.paths if q.tag not in ("frame", "sep", "bg")):
                t = "sep"
            elif k == "hline" and w >= BW * 0.3 and (abs(y0 - bb[1]) < 4 or abs(bb[3] - y1) < 4):
                t = "sep"
            elif k in ("circle", "rrect", "rect", "other") and fill_dark and w <= 26 and h <= 26 and inside and all(s.t.strip().isdigit() or lum(s.rgb) > 0.8 for s in inside):
                t = "badge"
            elif k in ("rrect", "rect") and h <= o["pill_hmax"] and inside and y0 - bb[1] < BH * 0.25 and all(s.size <= 9.5 for s in inside) and not o["keep_pills"]:
                t = "pill"
            elif k in ("rrect", "rect") and stroke_only and o["box_hmin"] <= h <= o["box_hmax"] and 8 <= w <= o["box_wmax"] and not [s for s in inside if not s.faint]:
                t = "box"
            elif not o.get("no_note") and k in ("rect", "rrect") and stroke_only is not None and len([x for x in inside if not x.faint]) >= 1 and sum(len(x.t) for x in inside) >= 14 and h <= 60 and not [q for q in R.paths if q is not p and q.tag not in ("bg", "bar", "sep", "frame") and _inside_r(q.rect, p.rect)]:
                t = "note"
            elif k in ("circle", "rrect") and w <= 30 and h <= 26 and inside and all(re.fullmatch(r"\(?%s[.)]?" % re.escape(self.no), x.t.strip()) for x in inside):
                t = "badge"
            p.tag = t
            tags.setdefault(t, []).append(p)
        # 답 밑줄(bar)로 읽힌 가로선이라도 한 끝이 그림 꼭짓점에 붙어 있으면 그림의 선(늘인 변 · 연장선)
        figs0 = [q for q in tags.get("fig", []) if max(q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]) > 20]
        for p in list(tags.get("bar", [])):
            ends = [(p.rect[0], (p.rect[1] + p.rect[3]) / 2), (p.rect[2], (p.rect[1] + p.rect[3]) / 2)]
            hit = any(any(abs(ex - vx) < 1.2 and abs(ey - vy) < 1.2 for vx, vy in _verts(q)) for q in figs0 for ex, ey in ends)
            if hit:
                p.tag = "fig"
                tags["bar"].remove(p)
                tags.setdefault("fig", []).append(p)
        # 꼬리표가 한 줄로 셋 이상 늘어서면 표 머리 칸(요일 칸 …) — 그림
        pl = tags.get("pill", [])
        for p in list(pl):
            row = [q for q in pl if abs((q.rect[1] + q.rect[3]) / 2 - (p.rect[1] + p.rect[3]) / 2) < 1.2 and abs(q.h_ - p.h_) < 1.5]
            short_txt = all(len("".join(x.t for x in spans_in(q.rect))) <= 2 for q in row)
            if len(row) >= 3 and short_txt:
                for q in row:
                    if q.tag == "pill":
                        q.tag = "fig"
        # 답 칸이 넷 이상 붙어 늘어서면(빈 달력 · 빈 표) 그림
        bx = [p for p in tags.get("box", [])]
        for p in bx:
            if p.tag != "box":
                continue
            grp, stack = [p], [p]
            while stack:
                a = stack.pop()
                for q in bx:
                    if q not in grp and _edge_dist(a.rect, q.rect) <= 4:
                        grp.append(q); stack.append(q)
            if len(grp) >= 4:
                for q in grp:
                    q.tag = "fig"
        tags = {}
        for p in R.paths:
            tags.setdefault(p.tag, []).append(p)
        # 번호 동그라미 · 꼬리표 안 글자는 쓰지 않는다(꼬리표 글은 따로 남김)
        drop = set()
        self.pills = []
        for p in tags.get("badge", []) + tags.get("pill", []):
            ins = spans_in(p.rect)
            for s in ins:
                drop.add(id(s))
            if p.tag == "pill":
                self.pills.append(" ".join(s.t for s in sorted(ins, key=lambda s: s.x0)))
        # 번호 글자(테두리 없이 굵은 번호 「17.」 · 「⑪」)
        for s in spans:
            if s.x0 - bb[0] < BW * 0.12 and s.cy - bb[1] < BH * 0.3 and re.fullmatch(r"\(?%s[.)]?|[①-⑳]" % re.escape(self.no), s.t.strip()) and id(s) not in drop:
                if s.bold or s.size >= 9:
                    drop.add(id(s))
                    break
        self.tags = tags
        # 그림 덩어리
        figs = tags.get("fig", [])
        cl = []
        gap = o["cluster_gap"]
        for p in figs:
            r = list(p.rect)
            hit = [c for c in cl if _inter(c["r"], r, gap)]
            for c in hit:
                cl.remove(c)
                r = [min(r[0], c["r"][0]), min(r[1], c["r"][1]), max(r[2], c["r"][2]), max(r[3], c["r"][3])]
            ps = [p] + [q for c in hit for q in c["ps"]]
            cl.append({"r": r, "ps": ps})
        # 다시 한 번(합쳐지며 커진 덩어리끼리)
        changed = True
        while changed:
            changed = False
            for i in range(len(cl)):
                for j in range(i + 1, len(cl)):
                    if _inter(cl[i]["r"], cl[j]["r"], gap):
                        a, b = cl[i], cl[j]
                        a["r"] = [min(a["r"][0], b["r"][0]), min(a["r"][1], b["r"][1]), max(a["r"][2], b["r"][2]), max(a["r"][3], b["r"][3])]
                        a["ps"] += b["ps"]
                        del cl[j]
                        changed = True
                        break
                if changed:
                    break
        # 래스터 그림(그림 칸 · 삽화)도 그림 덩어리 — 겹치거나 가까운 덩어리와 합친다.
        # 모양대로 자른 채움 무늬(빗금)는 그 자리를 옅게 칠한 모양으로 바꾼다(hatch) — 같은 자리의 길이 있으면 그 길을 칠하고, 없으면 네모.
        self.images, self.hatches = [], []
        if o.get("images", True):
            for im in page_images(code, R.page, key):
                r = im["rect"]
                if not _inter(r, bb, -2) or (r[2] - r[0]) > BW * 1.6:
                    continue
                if im["clipped"]:
                    self.hatches.append(r)
                    continue
                if (r[2] - r[0]) * (r[3] - r[1]) < 30:
                    continue
                self.images.append(im)
                rr = list(r)
                hit = [c for c in cl if _inter(c["r"], rr, gap)]
                for c in hit:
                    cl.remove(c)
                    rr = [min(rr[0], c["r"][0]), min(rr[1], c["r"][1]), max(rr[2], c["r"][2]), max(rr[3], c["r"][3])]
                cl.append({"r": rr, "ps": [q for c in hit for q in c["ps"]], "img": [im] + [i for c in hit for i in c.get("img", [])]})
        # 아주 작은 덩어리(점 하나 · 화살촉 하나)만 있고 글자 줄 사이에 끼면 글자 꾸밈으로 본다
        self.clusters = [c for c in cl if (c["r"][2] - c["r"][0]) + (c["r"][3] - c["r"][1]) > 6]
        self.key = key
        # 이름표: 줄을 먼저 묶고(분수 · 대분수 그대로) 멀리 떨어진 곳에서 끊은 조각마다 — 덩어리 안(또는 가장자리 가까이의 짧은 글자)이면 이름표
        lm = o["label_margin"]
        def in_cluster(r, short):
            cx, cy = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
            for c in self.clusters:
                if _inside_pt(cx, cy, c["r"], 0.8):
                    return c
                if short and (_inside_pt(cx, cy, c["r"], lm) or _edge_dist(r, c["r"]) <= 6):
                    return c
            return None
        keep = [x for x in spans if id(x) not in drop]
        lab, rest = [], []
        for ln in R.text_lines(spans=keep, bars=[p for p in R.paths if p.tag == "bar"]):
            segs, cur = [], [ln.toks[0]]
            for t in ln.toks[1:]:
                if t.x0 - cur[-1].x1 > max(t.size, cur[-1].size) * 1.2:
                    segs.append(cur); cur = [t]
                else:
                    cur.append(t)
            segs.append(cur)
            for g in segs:
                r = (min(t.x0 for t in g), min(t.y0 for t in g), max(t.x1 for t in g), max(t.y1 for t in g))
                txt = "".join(t.t for t in g)
                short = len(txt) <= 4 and re.fullmatch(r"[\d.,\-−+()/a-zA-ZOㄱ-ㅎ°{}π]+", txt) or re.fullmatch(r"\d+(\.\d+)?\s?(cm|m|km|mm|g|kg|L|mL|°|cm²|m²)?", txt.strip())
                inc = in_cluster(r, bool(short))
                if inc is None and len(txt) <= 4 and re.fullmatch(r"[\d가-힣]+", txt):
                    inc = next((c for c in self.clusters if _edge_dist(r, c["r"]) <= 6), None)
                for t in g:
                    (lab if inc is not None else rest).extend(t.spans)
        self.label_spans = lab
        self.text_spans = rest
        # 답 칸 · 밑줄 빈칸 → 글자 줄 안의 □
        boxes, fboxes = [], []
        for p in tags.get("box", []):
            x0, y0, x1, y1 = p.rect
            near = any(_edge_dist(p.rect, q.rect) <= 6 for c in self.clusters for q in c["ps"]) and (x1 - x0) <= (y1 - y0) * 1.3
            if any(_inside_pt((x0 + x1) / 2, (y0 + y1) / 2, c["r"], 0.5) for c in self.clusters) or near:
                if near:
                    p.tag = "fig"
                    for c in self.clusters:
                        if _edge_dist(p.rect, c["r"]) <= 6:
                            c["ps"].append(p)
                            c["r"] = [min(c["r"][0], x0), min(c["r"][1], y0), max(c["r"][2], x1), max(c["r"][3], y1)]
                            break
                else:
                    fboxes.append(p)
                continue
            boxes.append(_Tok("□", x0, y0, x1, y1, min(12, (y1 - y0) * 0.8), (y0 + y1) / 2, False, "box", []))
        self.boxes = boxes
        self.fig_boxes = fboxes
        self.bars = [p for p in R.paths if p.tag == "bar"]

    # ── 글자 ──
    def lines(self, faint=False, boxes=True):
        """발문 줄(흐린 글씨 빼고 — faint=None 이면 모두) · 답 칸은 □"""
        S = self.text_spans if faint is None else [s for s in self.text_spans if s.faint == faint]
        extra = self.boxes if boxes else []
        L = self.R.text_lines(spans=S, bars=self.bars, extra=extra)
        if L and L[0].s.startswith(". "):
            L[0].s = L[0].s[2:]
        return L

    def faint_lines(self):
        return self.R.text_lines(spans=[s for s in self.text_spans if s.faint], bars=self.bars)

    def fig_paths(self):
        return [p for c in self.clusters for p in c["ps"]]

    def fig_rect(self, labels=True):
        rs = [c["r"] for c in self.clusters]
        if labels:
            rs += [(s.x0, s.y0, s.x1, s.y1) for s in self.label_spans]
        if not rs:
            return None
        return (min(r[0] for r in rs), min(r[1] for r in rs), max(r[2] for r in rs), max(r[3] for r in rs))

    def label_lines(self, split_gap=0.5):
        """그림 이름표 — 같은 높이라도 멀리 떨어지면 따로"""
        L = self.R.text_lines(spans=self.label_spans, bars=self.bars)
        out = []
        for ln in L:
            groups, cur = [], [ln.toks[0]]
            for t in ln.toks[1:]:
                if t.x0 - cur[-1].x1 > max(t.size, cur[-1].size) * split_gap or t.faint != cur[-1].faint:
                    groups.append(cur); cur = [t]
                else:
                    cur.append(t)
            groups.append(cur)
            if len(groups) == 1:
                out.append(ln)
                continue
            for g in groups:
                s = self.R.join_toks(g)
                out.append(Line(s, g, sum(t.cy for t in g) / len(g), max(t.size for t in g)))
        return out

    # ── 그림 → 그림 DSL ──
    def figure(self, smax=4.2, zmin=24, faint_at="a", label_kw=None, path_kw=None, extra_rects=None, clip=None, drop_labels=None, max_label=None):
        """그림 덩어리(길 · 그림 안 답 칸 · 이름표) → { kind: "dsl", els } (없으면 None).
        흐린 이름표(따라 쓰기 · 예시 답)는 faint_at 때 나타난다(None 이면 빼기)."""
        inside = (lambda r: clip[0] <= (r[0] + r[2]) / 2 <= clip[2] and clip[1] <= (r[1] + r[3]) / 2 <= clip[3]) if clip else (lambda r: True)
        self._clip = inside
        rect = self.fig_rect()
        if clip:
            rs = [p.rect for p in self.fig_paths() if inside(p.rect)] + [(l.x0, l.y0, l.x1, l.y1) for l in self.label_lines() if inside((l.x0, l.y0, l.x1, l.y1))]
            rect = (min(r[0] for r in rs), min(r[1] for r in rs), max(r[2] for r in rs), max(r[3] for r in rs)) if rs else None
        if rect is None:
            return None
        if extra_rects:
            rs = [rect] + list(extra_rects)
            rect = (min(r[0] for r in rs), min(r[1] for r in rs), max(r[2] for r in rs), max(r[3] for r in rs))
        C = self.conv = Conv(rect, smax=smax, zmin=zmin)
        order = {id(p): i for i, p in enumerate(self.R.paths)}
        ps = sorted([p for p in self.fig_paths() + self.fig_boxes if inside(p.rect)], key=lambda p: order[id(p)])
        els = []
        src = []
        for p in ps:
            el = C.path(p, **(path_kw or {}))
            if el is None:
                continue
            if p.tag == "box":
                el["c"] = "soft"
            els.append(el)
            src.append(p)
        # 빗금 자리와 같은 테두리 길은 미리 칠해 둔다(합치기 전에)
        for r in self.hatches:
            for el, p in zip(els, src):
                if all(abs(p.rect[i] - r[i]) < 1.6 for i in range(4)):
                    el["f"], el["fo"] = "soft", 0.32
                    p.tag = "hatched"
        done = {id(p) for p in src if p.tag == "hatched"}
        self.hatches = [r for r in self.hatches if not any(all(abs(p.rect[i] - r[i]) < 1.6 for i in range(4)) for p in src)]
        order_paths = {}
        els = merge_runs(els)
        import base64
        for c in self.clusters:
            for im in c.get("img", []):
                r = im["rect"]
                if not inside(r):
                    continue
                png, colored = image_png(im, tint="ink")
                el = {"k": "I", "x": C.X(r[0]), "y": C.Y(r[1]), "w": C.L(r[2] - r[0]), "h": C.L(r[3] - r[1]),
                      "src": "data:image/png;base64," + base64.b64encode(png).decode()}
                if colored:
                    el["tint"] = "none"
                els.insert(0, el)
        # 빗금(모양대로 자른 무늬) — 같은 자리의 길(테두리)을 칠하거나, 없으면 옅은 네모
        fr = self.fig_rect()
        for r in self.hatches:
            if not fr or not _inter(r, fr, 2):
                continue
            hit = None
            for i, el in enumerate(els):
                pth = order_paths.get(i)
                if pth is not None and abs(pth.rect[0] - r[0]) < 1.5 and abs(pth.rect[1] - r[1]) < 1.5 and abs(pth.rect[2] - r[2]) < 1.5 and abs(pth.rect[3] - r[3]) < 1.5:
                    hit = el; break
            circ = None
            if abs((r[2] - r[0]) - (r[3] - r[1])) < 1.5:
                for p in self.fig_paths():
                    if shape_kind(p) == "circle" and abs((p.rect[0] + p.rect[2]) / 2 - (r[0] + r[2]) / 2) < 1.5 and abs((p.rect[1] + p.rect[3]) / 2 - (r[1] + r[3]) / 2) < 1.5:
                        circ = p; break
            if hit is not None:
                hit["f"], hit["fo"] = "soft", 0.32
            elif circ is not None:
                cx, cy = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2
                els.append({"k": "C", "x": C.X(cx), "y": C.Y(cy), "r": C.L((r[2] - r[0]) / 2), "c": "none", "f": "soft", "fo": 0.32})
            else:
                els.append({"k": "R", "x": C.X(r[0]), "y": C.Y(r[1]), "w": C.L(r[2] - r[0]), "h": C.L(r[3] - r[1]), "c": "none", "f": "soft", "fo": 0.32})
        for L in self.label_lines():
            if L.faint and faint_at is None:
                continue
            if re.fullmatch(r"[()\s]+", L.s) or not inside((L.x0, L.y0, L.x1, L.y1)):
                continue
            if drop_labels and re.search(drop_labels, L.s):
                continue
            if max_label and len(L.s) > max_label and re.search(r"[가-힣]{2,} ", L.s):
                continue                                 # 문장(규칙 말하기 칸 · 안내 글) — 판서에 쓴다
            col = text_color(L.toks[0].spans[0].rgb) if L.toks and L.toks[0].spans else None
            el = C.text(L.s, L.x0, L.y0, L.x1, L.y1, L.size, cy=L.cy, color=None if L.faint else col, bold=L.bold, at=faint_at if L.faint else "q", **(label_kw or {}))
            els.append(el)
        return {"kind": "dsl", "els": els}
