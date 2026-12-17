# printav — 컨셉 문제 초등부(public/concept-sets/elem/) 만들기
#   python3 printav/cbuild.py [코드 …]   (코드를 주면 그 프린트만 다시 — 목록 index.json 은 늘 전부로)
#   프린트 한 장 = 세트 하나(차례 = SETS). 문항은 printav/p/<코드>.py(FRAME "concept")가 만든다 — 시청각 해설 액자와 같은 꼴
#   (발문 · 방침 · 판서 줄 · 답 · 그림 DSL)에 컨셉 문제의 칸(수준 하 · 중 · 상 · 단원 · 유형 · 답 꼴 a · 확인)을 더한 것.
#   세트 JSON: { v, cat:"elem", fmt:"av", no, key, code, title, short, sub, icon, grade, desc, stages, items:[{ id, no, lab, lv, cat, ty, sp, a, check, av }] }
#     av = 해설 문항(frames/lin10 의 L10Art 가 그대로 그린다 — 해설 영상 · 3단 해설의 전개 · 인쇄 그림)
#   이야기 속 학생 이름은 이름 자리 「＿＿」(lib/core.hide_names) — 앱이 보는 사람 이름으로 채운다(src/lib/viewer.js).
#   검산이 하나라도 틀리면 그 세트는 쓰지 않고 끝 코드 1.
import os, sys, json, datetime, warnings
warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lib.core import Print, ROOT
from lib.origin import refuse

OUT = os.path.join(ROOT, "public", "concept-sets", "elem")
CAT = {
    "id": "elem", "title": "초등부", "sub": "초2 ~ 초6 · 수업 프린트", "icon": "🌱", "fmt": "av",
    "desc": "수업에서 나눠 준 초등 프린트 가운데 이야기가 있거나 한 단원에 묶기 어려운 것들 — 학력평가 대비 · 긴 문장 꼼꼼히 읽기 · 빼빼로데이 수학 · 미션 프린트 · 수학 낱말과 문장 · 바르게 읽은 친구 찾기(평균 · 가능성) · 약분 연습 · 분수의 나눗셈(개념 · 연산 · 긴 문장제 · 식 보고 빈칸 채우기). "
            "한 문제씩 풀고 답을 확인하면 3단 해설(방침 · 전개 · 확인)과 해설 영상이 이어지고, 문제지 · 해설지를 인쇄할 수 있어요.",
}
GROUPS = [
    ("초2 · 학력평가 대비", "🏅", ["C67ZYB", "HDMTV5", "8NXQZH", "NAUSEZ", "XB55UT"]),
    ("초2 · 긴 문장 꼼꼼히 읽기", "📖", ["JKURP9", "TUUWTZ", "82AJMK"]),
    ("초2 · 물탱크와 시계", "🛢️", ["S6YCTP"]),
    ("빼빼로데이 수학", "🍫", ["WRBCKF", "DNJRFQ", "KHBKTH"]),
    ("미션 프린트", "🎯", ["K2BC3S", "DFEUPF", "9MNMVM"]),
    ("초5 · 수학 낱말과 문장", "✏️", ["3A3BW6", "YXK39X"]),
    ("초5 · 바르게 읽은 친구 찾기", "🔍", ["4WZ9KD", "Q7HM3V"]),
    ("초5 · 약분 연습", "✂️", ["WTEQPA", "CP6G7K", "62RZRZ"]),
    ("초6 · 분수의 나눗셈", "🍰", ["9BB6UR", "EK38DX", "UMBND5", "EUUQ59", "HTHPCU"]),
    ("초6 · 분수의 나눗셈 긴 문장제", "📜", ["4Z3HRU", "6HUVVP", "NQD4DR", "PZBVEQ", "UFHESH", "NGDHWV", "YGU86R", "SSKFJQ"]),
]
SETS = [c for _, _, cs in GROUPS for c in cs]
LV = ["하", "중", "상"]

def short_key(s):
    return "".join(ch for ch in s if ch not in " ·/\\:*?\"<>|()—~").strip()

def build_set(code, no):
    why = refuse(code)                     # 매쓰플랫에서 온 프린트 · 우리가 만들지 않은 프린트는 학생앱에 내놓지 않는다
    if why:
        raise SystemExit("✗ " + why)
    P = Print(code)
    out = P.build()
    M = P.mod
    print(f"{no:02d} {code} {M.TITLE}: {len(out)}문항 · 검산 {P.checks}식 · 오류 {len(P.errors)}" + (f" · 경고 {len(P.warns)}" if P.warns else ""))
    for e in P.errors[:25]:
        print("   ✗", e)
    if P.errors:
        return None
    items = []
    for it in out:
        cs = it.pop("cs", None) or {}
        if cs.get("lv") not in LV:
            raise SystemExit(f"{code} {it['lab']}: 수준(lv) 없음")
        if not cs.get("a"):
            raise SystemExit(f"{code} {it['lab']}: 답 꼴(a) 없음")
        row = {"id": f"E{it['no']}", "no": it["no"], "lab": str(it["lab"]), "lv": cs["lv"], "cat": cs.get("cat", ""), "ty": cs.get("ty", ""),
               "sp": cs.get("sp", ""), "a": cs["a"]}
        for k in ("stem", "check", "given", "find"):
            if cs.get(k):
                row[k] = cs[k]
        if it.get("fig"):
            it["fig"]["must"] = 1                       # 프린트의 그림은 자료(표 · 그래프 · 시계) — 해설 판에서 늘 보이게
        row["av"] = it
        items.append(row)
    st = {str(k): v for k, v in M.STAGES.items() if any(r["av"]["st"] == k for r in items)}
    lvc = {l: sum(1 for r in items if r["lv"] == l) for l in LV}
    S = {"v": 1, "cat": "elem", "fmt": "av", "no": no, "key": f"{no:02d}-{short_key(M.SHORT)}", "code": code,
         "title": M.TITLE, "short": M.SHORT, "sub": f"{M.GRADE} · {len(items)}문항 · {getattr(M, 'SUB', '') or M.DESC.split(' — ')[0]}",
         "icon": M.ICON, "grade": M.GRADE, "desc": M.DESC, "stages": st, "items": items}
    head = {"no": no, "key": S["key"], "code": code, "short": M.SHORT, "title": M.TITLE, "icon": M.ICON, "grade": M.GRADE, "n": len(items),
            "lv": lvc, "stage": st}
    return S, head

def main(argv):
    only = [a for a in argv if not a.startswith("--")]
    os.makedirs(OUT, exist_ok=True)
    heads, bad = [], 0
    ip = os.path.join(OUT, "index.json")
    old = {}
    if os.path.exists(ip):
        for c in json.load(open(ip, encoding="utf-8"))["categories"]:
            for s in c.get("sets", []):
                old[s["code"]] = s
    for i, code in enumerate(SETS):
        no = i + 1
        if only and code not in only:
            if code in old:
                heads.append(dict(old[code], no=no))
            continue
        try:
            r = build_set(code, no)
        except ModuleNotFoundError:
            print(f"{no:02d} {code}: 아직 없음(printav/p/{code}.py)")
            continue
        if r is None:
            bad += 1
            if code in old:
                heads.append(dict(old[code], no=no))
            continue
        S, head = r
        with open(os.path.join(OUT, f"{no:02d}.json"), "w", encoding="utf-8") as f:
            json.dump(S, f, ensure_ascii=False, separators=(",", ":"))
        heads.append(head)
    have = {h["no"] for h in heads}
    groups = [{"title": t, "icon": ic, "sets": [SETS.index(c) + 1 for c in cs if SETS.index(c) + 1 in have]} for t, ic, cs in GROUPS]
    idx = {"v": 1, "updated": datetime.date.today().isoformat(),
           "categories": [dict(CAT, groups=[g for g in groups if g["sets"]], sets=sorted(heads, key=lambda h: h["no"]))]}
    with open(ip, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=1)
    print(f"→ {os.path.relpath(OUT, ROOT)} · 세트 {len(heads)} · 문항 {sum(h['n'] for h in heads)}")
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
