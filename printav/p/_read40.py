# 바르게 읽은 친구 찾기 40 (평균 4WZ-9KD · 가능성 Q7H-M3V · 초5 · 5-2 평균과 가능성) — 컨셉 문제 초등부 공용
#   한 문제 = 문제(+ 표 · 주머니 · 회전판 그림) + 친구 5명이 저마다 다르게 읽고 푼 풀이 → 바르게 읽고 푼 친구 고르기(보기 ① ~ ⑤).
#   문항 글 · 보기 · 틀린 까닭은 프린트를 만든 생성기에서 그대로 옮긴 자료(p/data/<코드>.json — 이름 없는 판)를 쓰고,
#   프린트에서는 그림(문제 칸 위쪽 — 「친구들이 이렇게 풀었어요」 띠 위까지)을 읽고, 등록 정보의 답 · 프린트 글의 친구 이름과 자료를 맞춰 본다.
#   판서: 구하는 것 → 바른 풀이의 계산(「=」 검산) → 고른 친구 → 틀린 친구마다 잘못 읽은 곳.
import json, os, re
from lib.kit import L, need

CH = "①②③④⑤"
_D = {}
EXPR = re.compile(r"\(?\d[\d.]*(?:\s*[+−×÷]\s*\(?[\d.]+\)?)+\s*\)?(?:\s*[÷×]\s*\(?[\d.]+(?:\s*[+−]\s*[\d.]+)*\)?)?\s*=\s*[\d.]+(?:\s*=\s*[\d.]+)*")


def data(code):
    if code not in _D:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", f"{code}.json"), encoding="utf-8") as f:
            _D[code] = json.load(f)
    return _D[code]


def calc_lines(text):
    """바른 친구 풀이 속 계산식(「a + b = c」 · 「a ÷ b = c」)을 한 줄씩 — 판서 「=」 검산을 받는다"""
    out = []
    for m in EXPR.finditer(text):
        s = m.group(0).strip()
        s = s.rstrip(".")
        if s.count("(") != s.count(")"):
            s = s.strip("()")
        if s not in out:
            out.append(s)
    return out


def fig_above_ask(c, tags):
    """문제 칸에서 「친구들이 이렇게 풀었어요」 띠 위쪽의 그림(표 · 주머니 · 회전판)만"""
    ask = next((l for l in c.x.lines() if l.s.startswith("친구들이 이렇게")), None)
    need(ask, "친구 풀이 띠")
    bb = c.x.R.bbox
    f = c.fig(clip=(bb[0] - 2, bb[1] - 2, bb[2] + 2, ask.y0 - 3), drop_labels="|".join(re.escape(t) for t in tags))
    return f if f and f.get("els") else None


# 흑백 프린트의 회전판 무늬(빗금 · 점무늬)는 그림 DSL 에서 옅은 칠로만 남는다 — 칸마다 이름을 적고 진하기를 달리해 가린다
SHADE = {"흰색": ("paper", None), "점무늬": ("soft", 0.14), "빗금": ("soft", 0.38), "회색": ("soft", 0.72)}


def spin_fix(fig, spin):
    import math
    secs = [e for e in fig["els"] if e["k"] == "M" and e.get("zc")]
    big = max((e for e in fig["els"] if e["k"] == "C"), key=lambda e: e["r"])
    need(len(secs) == len(spin), f"회전판 칸 {len(secs)} · 자료 {len(spin)}")
    cx, cy, r = big["x"], big["y"], big["r"]
    labels = []
    for e, (name, st, ln) in zip(secs, spin):
        f, fo = SHADE[name]
        e["f"] = f
        e.pop("fo", None)
        if fo is not None:
            e["fo"] = fo
        pts = e["pl"][0]
        xs, ys = pts[0::2], pts[1::2]
        mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
        a = math.atan2(my - cy, mx - cx)
        k = 0.6 if ln >= 2 else 0.68
        labels.append({"k": "T", "x": round(cx + k * r * math.cos(a), 1), "y": round(cy + k * r * math.sin(a), 1), "s": name,
                       "z": 26 if ln >= 2 else 22, "b": 760, "ho": 0})
    # 오른쪽 표시(네모 + 이름)의 칠도 같게
    rects = [e for e in fig["els"] if e["k"] == "R"]
    names = [e for e in fig["els"] if e["k"] == "T" and e["s"] in SHADE]
    for rc in rects:
        t = min(names, key=lambda t: abs(t["y"] - (rc["y"] + rc["h"] / 2)), default=None)
        if t and abs(t["y"] - (rc["y"] + rc["h"] / 2)) < rc["h"]:
            f, fo = SHADE[t["s"]]
            rc["f"] = f
            rc.pop("fo", None)
            if fo is not None:
                rc["fo"] = fo
    fig["els"] += labels
    return fig


def solve_read40(c, code, plan, cat, sp):
    D = data(code)
    it = D["items"][int(c.no) - 1]
    need(it["no"] == int(c.no), f"번호 {it['no']}")
    need(str(it["ans"]) == str(c.ans0), f"답 {it['ans']} · 등록 {c.ans0}")
    pdf = c.q
    for o in it["opts"]:
        need(o["name"] in pdf, f"프린트에 친구 이름 {o['name']} 없음")
    k = it["ans"] - 1
    ok = it["opts"][k]
    lines = [L(f"구하는 것 — {it['goal']}", nc=True)]
    calc = calc_lines(ok["text"])
    lines += [L(s) for s in calc] if calc else [L(it["sol"], nc=True)]
    lines.append(L(f"바르게 읽고 푼 친구 — {CH[k]} {ok['name']}", nc=True))
    for i, o in enumerate(it["opts"]):
        if i != k:
            lines.append(L(f"{CH[i]} {o['name']} ✗ {o['why']}", memo="잘못 읽은 곳", nc=True))
    tags = sorted({x["tag"] for x in D["items"]}, key=len, reverse=True)
    fig = fig_above_ask(c, tags)
    if it.get("spin"):
        need(fig, "회전판 그림")
        fig = spin_fix(fig, it["spin"])
    q = it["stem"] + "  " + "  ".join(f"{CH[i]} {o['name']}: {o['text']}" for i, o in enumerate(it["opts"]))
    a = {"k": "opt", "v": CH[k], "o": [{"m": CH[i], "t": f"{o['name']}: {o['text']}"} for i, o in enumerate(it["opts"])]}
    return dict(st=it["st"], q=q, plan=plan, lines=lines, ans=f"{CH[k]} {ok['name']}", chk=str(it["ans"]), fig=fig,
                cs=dict(lv=it["lv"], cat=cat, ty=it["tag"], sp=sp, a=a, stem=it["stem"],
                        check=f"{CH[k]} {ok['name']} — {it['goal']}: {it['sol']}"))
