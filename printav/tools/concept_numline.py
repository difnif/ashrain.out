# printav — 개념 카드 「수직선 세트」 자료 만들기 (2026-12-11)
#   python3 printav/tools/concept_numline.py      → public/concept-numline/m1-1.json
#   프린트 자료(p/data/RP6NMW.json 절댓값 사례 30 · p/data/FURXDS.json 대소 예시 60세트)를 개념 카드에 그대로 옮긴다 —
#   개념 화면의 패널 { kind: "numline", src: "<세트 id>" } 가 이 파일을 읽어 문장 · 컬러 수직선 · 부등호(답)를 카드로 그린다
#   (components/NumLinePanel.jsx · lib/numline.js). 프린트 해설(시청각)과 같은 자료라 고칠 때는 p/data 를 고치고 둘 다 다시 만든다.
#   검산: 예시는 문장을 다시 읽은 범위 = 수직선 = 부등호(p/_numline.phrase · ineq_text), 사례는 그림의 수가 범위 안.
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from fractions import Fraction as Fr
from p._numline import data, phrase, ineq_text, disp_of

ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT = os.path.join(ROOT, "public", "concept-numline", "m1-1.json")

def jv(v):
    if v is None:
        return None
    v = Fr(v)
    return int(v) if v.denominator == 1 else f"{v.numerator}/{v.denominator}"

def sets_of_furxds():
    D = data("FURXDS")
    tips = {"한쪽 범위": "경계 하나 — 크다 · 초과는 >, 작다 · 미만은 < (그 수는 빠져요 ○)",
            "같음 포함": "이상 · 이하 · 크지 않다 · 작지 않다 → ≥ ≤ (그 수도 들어가요 ●)",
            "두 조건": "작은 수를 왼쪽, 큰 수를 오른쪽에 — 경계마다 포함 ● · 빠짐 ○",
            "또는": "두 범위 중 어느 한쪽이면 돼요 — 「또는」으로 이어 써요",
            "절댓값": "절댓값 = 원점에서의 거리 — 원점 둘레에 범위가 생겨요"}
    groups, cur = [], None
    for s in D["sets"]:
        sent = s["sent"]
        body = ("절댓값이 " + sent.split("절댓값이 ", 1)[1]) if sent.startswith("x의 ") else sent.split("x는 ", 1)[1]
        P = phrase(body)
        segs = [tuple(None if v is None else Fr(v) if i in (0, 2) else v for i, v in enumerate(sg)) for sg in s["segs"]]
        assert P and [tuple(x) for x in P["segs"]] == segs, f"예시 {s['no']}: 문장 ≠ 수직선"
        assert ineq_text(segs, disp_of(sent, s["ineq"])) == s["ineq"], f"예시 {s['no']}: 부등호"
        for a, _, b, _ in segs:
            for v in (a, b):
                assert v is None or s["lo"] <= v <= s["hi"], f"예시 {s['no']}: 범위 밖"
        if cur is None or cur["h"] != s["tag"]:
            cur = {"h": s["tag"], "tip": tips[s["tag"]], "items": []}
            groups.append(cur)
        cur["items"].append({"no": s["no"], "s": sent, "a": s["ineq"], "t": s["tip"],
                             "nl": {"lo": s["lo"], "hi": s["hi"], "segs": [[jv(a), ac, jv(b), bc] for a, ac, b, bc in segs]}})
    return groups

def sets_of_rp6nmw():
    D = data("RP6NMW")
    groups = []
    for g in D["groups"]:
        title, tip = [x.strip() for x in g["title"].split("—", 1)]
        items = []
        for c in g["cases"]:
            f = c["nl"]
            for v in [d[0] for d in f["dots"]] + [x for sg in f["segs"] for x in (sg[0], sg[2])] + [x for a in f["arcs"] for x in a[:2]]:
                assert v is None or f["lo"] <= Fr(v) <= f["hi"], f"사례 {c['no']}: 범위 밖"
            nl = {k: f[k] for k in ("lo", "hi", "every", "dots", "segs", "arcs") if f.get(k) not in (None, [])}
            if g["g"] == 1 and "dots" in nl:                  # 1묶음(절댓값 구하기)의 고리 점은 「주어진 수」 — 답은 거리(글자)
                nl["dots"] = [[v, "f" if k == "r" else k, lab] for v, k, lab in nl["dots"]]
            items.append({"no": c["no"], "s": c["q"], "a": c["ans"], "steps": c["steps"], "t": c["note"], "w": c["warn"], "nl": nl})
        groups.append({"h": title, "tip": tip, "items": items})
    return groups

def main():
    out = {"v": 1, "unit": "m1-1", "note": "프린트 자료(printav/p/data)에서 만든 파일 — 손으로 고치지 말 것(printav/tools/concept_numline.py)",
           "sets": {
               "m1-1-14-sets": {"title": "문장 → 수직선 → 부등호 60세트", "kind": "sets", "code": "FUR-XDS", "groups": sets_of_furxds()},
               "m1-1-12-cases": {"title": "절댓값 사례 30 — 수직선으로 찾기", "kind": "cases", "code": "RP6-NMW", "groups": sets_of_rp6nmw()},
           }}
    n = {k: sum(len(g["items"]) for g in v["groups"]) for k, v in out["sets"].items()}
    assert n == {"m1-1-14-sets": 60, "m1-1-12-cases": 30}, n
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print(os.path.relpath(OUT, ROOT), n)

if __name__ == "__main__":
    main()
