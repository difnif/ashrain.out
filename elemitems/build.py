# 초등 연습문제 문항 생성기 (elemitems/build.py) — 2026-11-30
#   python3 elemitems/build.py [--per 300] [--out elemitems/out]
# 하는 일
#   기본기 해설 생성기(../avgen)의 단원 생성기를 SEED_SHIFT 를 바꿔 가며 돌려, 교과서 단원(= 초등 개념 하나)마다
#   단계(1 ~ 5) 문항을 모은다. 단원 → 생성기 단계 연결은 avgen/weeks.py 의 TAG(+ weeks_extra.EXTRA) 그대로.
#   모은 문항을 test_items 행(연습문제 · 개념 묶음 시험이 읽는 꼴)으로 바꾼다.
# 개념 id = <학기>-<단원 번호>1 (elemgen 규칙 — e3-2-51 = 초3-2 다섯째 단원의 첫 개념)
# 검산: avgen Set.add 가 판서의 「=」를 sympy 로 다시 계산한다(틀리면 그 문항은 애초에 만들어지지 않는다).
#       여기서는 글자 변환 뒤 mathir 문법 오류 0 · 답 비어 있음 0 · 단원 안 발문 겹침 0 을 확인한다(check.mjs).
# 출력: out/rows.jsonl(행) · out/figs.json(그림 그릴 문항 — figs.mjs 가 SVG 로 굽는다)
import json, os, re, sys, hashlib, argparse, collections

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, ".."))
sys.path.insert(0, os.path.join(REPO, "avgen"))
import weeks  # noqa: E402  (avgen/weeks.py — STAGES · run · qkey · CURR)

MI = "−"

def conv(s):
    """avgen 무대 글자 → mathir 혼합문 (평문 + [[마커]])"""
    s = str(s or "")
    s = re.sub(r"⟪([^⟫]*)⟫", r"\1", s)                      # 모양 글자 ⟪○⟫ → ○
    s = s.replace("‹", "").replace("›", "").replace("`", "")
    s = s.replace("⟦", "(").replace("⟧", ")")
    def frac(m):
        a, b = m.group(1).strip(), m.group(2).strip()
        a = a.replace(MI, "-"); b = b.replace(MI, "-")
        return f"[[frac({a}, {b})]]"
    s = re.sub(r"\{([^{}/]+)/([^{}]+)\}", frac, s)          # {a/b} → [[frac(a, b)]] (대분수 2{1/3} 은 앞 숫자에 그대로 붙는다)
    s = re.sub(r"\^\{(\d)\}", lambda m: "⁰¹²³⁴⁵⁶⁷⁸⁹"[int(m.group(1))], s)
    s = re.sub(r"_\{([^{}]*)\}", r"\1", s)
    s = s.replace(" ", " ")
    return s

def ans_alts(ap):
    """빠른 정답(평문) → 정답 · 다른 표기"""
    a = str(ap or "").replace(" ", " ").strip()
    alts = []
    m = re.fullmatch(r"(\d+) (\d+)/(\d+)", a)                # 대분수 2 1/4 → 9/4 도 받는다
    if m:
        w, n, d = map(int, m.groups())
        alts.append(f"{w * d + n}/{d}")
    if a.replace(" ", "") != a:
        alts.append(a.replace(" ", ""))
    return a, alts

def step_text(ln):
    s = conv((ln.get("pre") or "") + ln["s"])
    if ln.get("memo"):
        s += f"  ✎ {conv(ln['memo'])}"
    return s

def concept_of(unit_key):
    term, name = unit_key.split(":")
    return f"{term}-{weeks.CURR[term].index(name) + 1}1", term

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--per", type=int, default=300)
    ap.add_argument("--maxshift", type=int, default=40)
    ap.add_argument("--out", default=os.path.join(HERE, "out"))
    o = ap.parse_args()
    os.makedirs(o.out, exist_ok=True)

    units = [f"{t}:{n}" for t in weeks.CURR if t.startswith("e") for n in weeks.CURR[t]]
    rows, figs, report = [], [], []
    for u in units:
        cid, term = concept_of(u)
        stages = weeks.STAGES.get(u, [])
        per_stage = {k: [] for k in stages}
        seen = set()
        cap = max(20, -(-o.per // max(1, len(stages))) * 2)  # 한 단계가 단원을 다 채우지 않게
        idle = 0
        for shift in range(o.maxshift):
            before = len(seen)
            for (sid, st) in stages:
                if len(per_stage[(sid, st)]) >= cap:
                    continue
                S = weeks.run(sid, shift)
                if not S:
                    continue
                for it in S.items:
                    if it["st"] != st:
                        continue
                    k = weeks.qkey(it)
                    if k in seen:
                        continue
                    seen.add(k)
                    per_stage[(sid, st)].append((shift, it, sid, st))
                    if len(per_stage[(sid, st)]) >= cap:
                        break
            total = sum(min(len(v), cap) for v in per_stage.values())
            idle = idle + 1 if len(seen) == before else 0
            if total >= o.per * 1.3 or idle >= 4:
                break
        # 단계별로 고르게 — 돌아가며 하나씩
        picked, queues = [], [list(v) for v in per_stage.values()]
        while len(picked) < o.per and any(queues):
            for qu in queues:
                if qu and len(picked) < o.per:
                    picked.append(qu.pop(0))
        keys = {}
        for (shift, it, sid, st) in picked:
            q = conv(it["q"])
            alltxt = q + conv(it["plan"]) + "".join(conv(ln["s"]) for ln in it["lines"])
            if re.search(r"\[\[frac\([^\]]*[□?ㄱ-ㅎ가-힣][^\]]*\]\]", alltxt):
                continue                                   # 분수 칸에 □ 같은 글자 — mathir 로 못 그린다(오류보다 침묵)
            a, alts = ans_alts(it.get("ap") or it["ans"])
            h = hashlib.md5(f"{sid}|{st}|{weeks.qkey(it)}".encode()).hexdigest()[:12]
            key = f"elem:{sid}:{st}:{h}"
            if key in keys:
                continue
            keys[key] = 1
            steps = [step_text(ln) for ln in it["lines"]]
            row = {
                "item_key": key, "test_type": "concept_set", "unit_id": term, "concept_ids": [cid],
                "qtype": "short", "difficulty": int(st), "question": q, "choices": None,
                "answer": a, "answer_alt": alts, "points": 4, "time_limit": 60 + 15 * int(st),
                "tags": [sid], "source": "seed", "status": "live", "template_id": f"elem-{sid}-s{st}",
                "param_index": shift * 1000 + it["no"],
                "solution": {"levels": [
                    {"level": 1, "title": "방침", "text": conv(it["plan"]), "figure": None, "anim": None},
                    {"level": 2, "title": "전개", "steps": steps, "figure": None, "anim": None},
                    {"level": 3, "title": "확인", "text": f"답: {conv(it['ans'])}", "figure": None, "anim": None},
                ]},
                "figure": None,
                "gen_meta": {"bv": "elemitems-1", "sid": sid, "st": st, "shift": shift, "no": it["no"], "unit": u, "verified": True},
            }
            if it.get("fig"):
                # 그림 DSL 은 그대로 싣고 화면이 그린다(src/lib/avFigure.js) — 판서 박자 계산에 발문 · 방침 · 판서 줄이 필요하다
                fit = {"q": it["q"], "plan": it["plan"], "lines": it["lines"], "fig": it["fig"]}
                row["solution"]["levels"][1]["figure"] = [{"fn": "avdsl", "args": {"when": "end", "it": fit}}]
                if it.get("qf"):
                    row["figure"] = [{"fn": "avdsl", "args": {"when": "q", "it": fit}}]
                    figs.append({"key": key, "when": "q", "it": fit})
                figs.append({"key": key, "when": "end", "it": fit})
            rows.append(row)
        # 난이도: 생성기 단계(학년을 가로지르는 1 ~ 5)를 이 개념 안의 차례로 다시 편다 — 개념마다 하 ~ 상이 고르게
        mine = [r for r in rows if r["concept_ids"][0] == cid]
        sts = sorted({r["difficulty"] for r in mine})
        spread = {1: [3], 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5]}[len(sts)]
        remap = dict(zip(sts, spread))
        for r in mine:
            r["gen_meta"]["stage"] = r["difficulty"]
            r["difficulty"] = remap[r["difficulty"]]
        cnt = collections.Counter(r["difficulty"] for r in rows if r["concept_ids"][0] == cid)
        report.append((u, cid, sum(cnt.values()), dict(sorted(cnt.items()))))
        print(f"{u:28s} {cid:9s} {sum(cnt.values()):4d} {dict(sorted(cnt.items()))}", flush=True)
    # 같은 문면(발문 · 보기 · 그림)이 두 단원에 나오면 한 행으로 합치고 개념을 둘 다 단다 — DB 의 content_key 유일성
    merged, by_key = [], {}
    for r in rows:
        k = (r["question"], json.dumps(r["figure"], sort_keys=True, ensure_ascii=False), json.dumps(r["choices"]))
        if k in by_key:
            keep = by_key[k]
            for c in r["concept_ids"]:
                if c not in keep["concept_ids"]:
                    keep["concept_ids"].append(c)
            continue
        by_key[k] = r; merged.append(r)
    print("merged duplicates", len(rows) - len(merged))
    rows = merged
    with open(os.path.join(o.out, "rows.jsonl"), "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    # DB 적재용 — 학기마다 한 파일(JSON 배열). load.sql 이 GitHub 원본 주소에서 읽어 넣는다
    data = os.path.join(HERE, "data")
    os.makedirs(data, exist_ok=True)
    by = collections.defaultdict(list)
    for r in rows:
        by[r["unit_id"]].append(r)
    for term, lst in by.items():
        with open(os.path.join(data, f"{term}.json"), "w", encoding="utf-8") as f:
            json.dump(lst, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(o.out, "figs.json"), "w", encoding="utf-8") as f:
        json.dump(figs, f, ensure_ascii=False)
    print("rows", len(rows), "figs", len(figs))

if __name__ == "__main__":
    main()
