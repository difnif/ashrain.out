# 개념 카드 「📘 교과서 정의」 단락 생성기 (defgen/build.py)
#   python3 defgen/build.py check-data [학기|all]     자료(d_<학기>.py)만 검사 — 꼴 · 줄 수 · 굵게/칠하기 짝 · ASCII 빼기 · 초등 · 중1 · 중2 의 √ · 길이 · 링크 id 꼴
#   python3 defgen/build.py build [학기|all]          public/concept-defs/<학기>.json 을 다시 쓴다(앱이 개념 화면에서 읽는다)
#   python3 defgen/build.py fix-sql apply|rollback|check [학기|all]
#                                                     원래 DB 단락 고침(fix) SQL — MCP 로 돌린다. apply: 지금 값이 old 일 때만 new 로(이미 new 면 그대로, 둘 다 아니면 알림만)
#                                                     rollback: new → old · check: 안 들어간 것만 나온다(total 한 줄만 = 모두 맞음)
#   python3 defgen/build.py links-sql [학기|all]      🔗 단추가 가리키는 개념이 DB 에 있는지 · 단추 이름 = 개념 제목인지 확인하는 SQL(MCP 로 돌린다)
#   python3 defgen/build.py report                    점검표 — defgen/AUDIT.md 를 다시 쓴다(자료의 a · note = 보완 전 감사 결과)
# 어디에 보이나: src/lib/conceptDefs.js 가 개념을 열 때 그 학기 파일을 한 번 받아(public/concept-defs/<학기>.json),
#   그 개념의 단락을 「핵심 정의」 단락들(정의 단락 또는 이름이 「핵심 정의」인 글 단락) 바로 뒤(앞 네 단락 안에 없으면 「왜 필요할까?」 바로 뒤)에 끼운다.
#   DB(concepts.blocks)에는 넣지 않는다 — 글이 저장소에 있으니 PR 로 고치고 머지하면 바로 반영된다(관리자 개념 편집에는 안 보인다).
#   DB 단락에 src "def" 단락이 생기면 그쪽을 쓴다(파일 단락은 끼우지 않는다).
# 단락 = { id "def", icon 📘, type text, label 「교과서 정의」(활용 단원은 「교과서 정리」), src "def",
#          lines: 교과서 정의 문장(바로 보임), panels: 5개(누르면 펼쳐짐) }
#   🔎 정의 뜯어보기(dword) — 정의의 낱말 · 조건 하나하나가 왜 들어갔는지
#   📌 핵심 포인트(dpoint)
#   🔗 전에 배운 것과 연결(dprior) — 이어지는 앞 개념 단추(links)
#   ⚠️ 헷갈리기 쉬운 말(dconfuse) — 비슷한 말 · 기호 비교(표 kind "table" 를 붙일 수 있다 — 화면에선 글 뒤에 표)
#   🧮 수학적 필요성(dmath) — 생활 속 필요(「왜 필요할까?」 단락)와 따로, 수학 안에서 이 개념이 왜 있어야 하는지
# 글은 개념 본문(Rich — **굵게** · ==칠하기==)과 같은 문법. 수식은 유니코드(x² · −3 · 2/3), 초등 · 중1 · 중2 는 √ 를 쓰지 않는다.
# 자료 파일: d_<학기>.py 의 DEF = { 개념 id: dict(a, note, defs, word, point, prior, links, confuse, table?, math, fix?, label?) }
#   a = 보완 전 감사 6칸(정의 · 설명 · 핵심 · 연결 · 필요 · 혼동) 각각 O / △ / X — 예 "△△O△△X", note = 무엇이 빠졌거나 달랐는지
#   fix = 원래 DB 단락의 정의 · 글이 교과서와 달라 고친 것 — [{b: 단락 id, f: 칸 이름, old, new}] 또는 [{b, a: "lines" | "items", old, new}](배열 안 같은 글 하나)
import importlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(REPO, "public", "concept-defs")
sys.path.insert(0, HERE)
ELEM = ["e1-1", "e1-2", "e2-1", "e2-2", "e3-1", "e3-2", "e4-1", "e4-2", "e5-1", "e5-2", "e6-1", "e6-2"]
UNITS = ELEM + ["m1-1", "m1-2", "m2-1", "m2-2", "m3-1", "m3-2", "h1-1", "h1-2", "h2-1", "h2-2", "h3-1", "h3-2", "h3-3"]
LABEL = "교과서 정의"
BASE = {"id": "def", "type": "text", "icon": {"kind": "emoji", "value": "📘"}, "src": "def",
        "style": {"size": "md", "tone": "teal", "width": "full"}, "figure": None}
PANELS = [("dword", "🔎 정의 뜯어보기", "teal", "word"), ("dpoint", "📌 핵심 포인트", "amber", "point"),
          ("dprior", "🔗 전에 배운 것과 연결", "violet", "prior"), ("dconfuse", "⚠️ 헷갈리기 쉬운 말", "coral", "confuse"),
          ("dmath", "🧮 수학적 필요성", "slate", "math")]
AUD = ["정의", "설명", "핵심", "연결", "필요", "혼동"]
AUD_HELP = {"정의": "교과서 정의와 같은가", "설명": "정의의 낱말 · 조건 풀이가 충분한가", "핵심": "중요한 점이 짚어졌나",
            "연결": "전에 배운 것과의 관계가 설명됐나", "필요": "왜 필요한지(생활 · 수학) 설명됐나", "혼동": "헷갈릴 만한 말 · 기호 안내가 있나"}
ID_RE = r"(e[1-6]-[12]-\d{2}|m[1-3]-[12]-\d{2}|h[1-3]-[1-3]-\d{2})"


def load(u):
    try:
        mod = importlib.import_module("d_" + u.replace("-", "_"))
    except ModuleNotFoundError:
        return {}
    return mod.DEF


def block(d):
    b = dict(BASE, label=d.get("label", LABEL), lines=list(d["defs"]), panels=[])
    for pid, title, tone, key in PANELS:
        p = {"id": pid, "title": title, "tone": tone, "lines": list(d[key])}
        if key == "prior" and d.get("links"):
            p["links"] = [{"id": i, "label": lab} for i, lab in d["links"]]
        if key == "confuse" and d.get("table"):
            hd, rows = d["table"]
            p["kind"] = "table"
            p["table"] = {"headers": list(hd), "rows": [list(r) for r in rows]}
        b["panels"].append(p)
    return b


def texts(d):
    out = [("defs", s) for s in d["defs"]]
    for _, _, _, key in PANELS:
        out += [(key, s) for s in d[key]]
    if d.get("table"):
        hd, rows = d["table"]
        out += [("table", s) for s in hd if s != ""] + [("table", s) for r in rows for s in r]   # 머리 첫 칸은 비워도 된다
    return out


def line_problems(u, where, s, limit=260):
    out = []
    if not isinstance(s, str) or not s.strip():
        return [f"{where}: 빈 줄"]
    if s.count("**") % 2: out.append(f"{where}: ** 짝이 안 맞음")
    if s.count("==") % 2: out.append(f"{where}: == 짝이 안 맞음")
    if re.search(r"(^|[\s(=,])-(\d|[a-zA-Z])", s) or " - " in s: out.append(f"{where}: ASCII 빼기(−)")
    if re.search(r"\d\s*\*\s*\d", s.replace("**", "")): out.append(f"{where}: * 곱하기(×)")
    if (u[0] == "e" or u[:2] in ("m1", "m2")) and "√" in s: out.append(f"{where}: 초등 · 중1 · 중2 에 √")
    if len(s) > limit: out.append(f"{where}: 너무 김({len(s)}자)")
    if "[[" in s: out.append(f"{where}: [[ ]] 쓰지 않음")
    return out


def problems(u, data):
    out = []
    for cid, d in data.items():
        t = cid
        if not re.fullmatch(rf"{u}-\d{{2}}", cid): out.append(f"{t}: 학기 {u} 의 개념 id 가 아님")
        for k, lo, hi in (("defs", 1, 6), ("word", 2, 4), ("point", 2, 4), ("prior", 1, 4), ("confuse", 1, 4), ("math", 2, 3)):
            n = len(d.get(k) or [])
            if not lo <= n <= hi: out.append(f"{t}: {k} {n}줄({lo} ~ {hi})")
        if not re.fullmatch(r"[OX△]{6}", d.get("a", "")): out.append(f"{t}: a 는 O · △ · X 6칸")
        if not d.get("note"): out.append(f"{t}: note(감사 메모) 없음")
        links = d.get("links") or []
        lo = 0 if u == "e1-1" else 1  # 초1-1 첫 개념들은 앞서 배운 개념이 없어 단추 0개도 된다
        if not lo <= len(links) <= 4: out.append(f"{t}: links {len(links)}개({lo} ~ 4)")
        for i, lab in links:
            if not re.fullmatch(ID_RE, i): out.append(f"{t}: 링크 id 꼴 {i}")
            if i == cid: out.append(f"{t}: 자기 자신 링크")
            if not lab: out.append(f"{t}: 링크 이름 없음 {i}")
        if d.get("table"):
            hd, rows = d["table"]
            if not 2 <= len(hd) <= 4: out.append(f"{t}: 표 머리 {len(hd)}칸(2 ~ 4)")
            if any("**" in h or "==" in h for h in hd): out.append(f"{t}: 표 머리는 꾸밈 없이(** · == 는 칸에서만 보인다)")
            for r in rows:
                if len(r) != len(hd): out.append(f"{t}: 표 줄 칸 수 {len(r)} ≠ {len(hd)}")
        for k, s in texts(d):
            out += line_problems(u, f"{t} {k}", s, 120 if k == "table" else 260)
        for f in d.get("fix") or []:
            if not (f.get("b") and ("f" in f or f.get("a") in ("lines", "items")) and f.get("old") and f.get("new")):
                out.append(f"{t}: fix 꼴 {f}")
            else:
                out += line_problems(u, f"{t} fix", f["new"])
    return out


def build(u, data):
    os.makedirs(OUT, exist_ok=True)
    items = {cid: block(d) for cid, d in sorted(data.items())}
    path = os.path.join(OUT, f"{u}.json")
    with open(path, "w", encoding="utf-8") as fp:
        json.dump({"v": 1, "unit": u, "count": len(items), "items": items}, fp, ensure_ascii=False, separators=(",", ":"))
        fp.write("\n")
    return path


# ── 원래 DB 단락 고침(fix) — 작은 SQL 이라 MCP 로 돌린다 ──
def q(s):
    return "'" + s.replace("'", "''") + "'"


def jq(o):
    return q(json.dumps(o, ensure_ascii=False)) + "::jsonb"


FIX_LOOP = """  for f in select * from jsonb_array_elements(r.fx) loop
    bi := null;
    select z.ord - 1 into bi from concepts c, jsonb_array_elements(c.blocks) with ordinality z(b, ord) where c.id = r.cid and z.b->>'id' = f->>'b';
    if bi is null then raise notice '% 고침: 단락 % 없음', r.cid, f->>'b'; continue; end if;
    if f ? 'f' then
      select blocks->bi->>(f->>'f') into cur from concepts where id = r.cid;
      if cur = f->>'{OLD}' then
        update concepts set blocks = jsonb_set(blocks, array[bi::text, f->>'f'], to_jsonb(f->>'{NEW}')), updated_at = now() where id = r.cid; fixed := fixed + 1;
      elsif cur is distinct from f->>'{NEW}' then raise notice '% 고침 어긋남: % 의 %', r.cid, f->>'b', f->>'f'; end if;
    else
      ei := null;
      select e.ord - 1 into ei from concepts c, jsonb_array_elements_text(c.blocks->bi->(f->>'a')) with ordinality e(s, ord) where c.id = r.cid and e.s = f->>'{OLD}';
      if ei is not null then
        update concepts set blocks = jsonb_set(blocks, array[bi::text, f->>'a', ei::text], to_jsonb(f->>'{NEW}')), updated_at = now() where id = r.cid; fixed := fixed + 1;
      elsif not exists (select 1 from concepts c, jsonb_array_elements_text(c.blocks->bi->(f->>'a')) e(s) where c.id = r.cid and e.s = f->>'{NEW}') then
        raise notice '% 고침 어긋남: % 의 % 줄', r.cid, f->>'b', f->>'a';
      end if;
    end if;
  end loop;
"""


def fix_rows(units, data):
    return [(cid, d["fix"]) for u in units for cid, d in sorted(data[u].items()) if d.get("fix")]


def fix_sql(what, units, data):
    fx = fix_rows(units, data)
    if not fx:
        return "-- 고칠 단락 없음\n"
    rows = ",\n".join(f"({q(cid)}, {jq(f)})" for cid, f in fx)
    if what == "check":
        return f"""-- 원래 단락 고침 확인 (defgen/build.py fix-sql check) — 안 들어간 것만 나온다(total 한 줄만 = 모두 맞음)
with v(cid, fx) as (values
{rows}
), fx as (
  select v.cid, f, (select z.b from concepts c, jsonb_array_elements(c.blocks) z(b) where c.id = v.cid and z.b->>'id' = f->>'b') as tb
  from v, jsonb_array_elements(v.fx) f
)
select 'fix' as problem, cid, (f->>'b') || ' ' || coalesce(f->>'f', f->>'a') as detail from fx
  where tb is null or (f ? 'f' and tb->>(f->>'f') is distinct from f->>'new')
     or (f ? 'a' and not exists (select 1 from jsonb_array_elements_text(tb->(f->>'a')) e(s) where e.s = f->>'new'))
union all select 'total', null, count(*)::text from fx
order by 1, 2;
"""
    old, new = ("old", "new") if what == "apply" else ("new", "old")
    return f"""-- 원래 단락 고침 {'넣기' if what == 'apply' else '되돌리기'} — {', '.join(sorted({c[:4] for c, _ in fx}))} (defgen/build.py fix-sql {what})
do $$
declare r record; f jsonb; bi int; ei int; cur text; fixed int := 0;
begin
for r in select * from (values
{rows}
) v(cid, fx) loop
{FIX_LOOP.replace('{OLD}', old).replace('{NEW}', new)}end loop;
raise notice '고침 %', fixed;
end $$;
"""


def links_sql(units, data):
    pairs = sorted({(i, lab) for u in units for d in data[u].values() for i, lab in d["links"]})
    vals = ",\n".join(f"({q(i)}, {q(lab)})" for i, lab in pairs)
    return f"""-- 🔗 단추가 가리키는 개념이 DB 에 있는지 · 이름이 제목과 같은지 (defgen/build.py links-sql) — 문제만 나온다(total 한 줄만 = 모두 맞음)
with v(id, label) as (values
{vals}
)
select case when c.id is null then 'missing' else 'title' end as problem, v.id, v.label, c.title from v left join concepts c on c.id = v.id
where c.id is null or c.title <> v.label
union all select 'total', null, count(*)::text, null from v
order by 1, 2;
"""


def report(data):
    lines = ["# 개념 「교과서 정의」 전수조사 · 보완 점검표", "",
             "`python3 defgen/build.py report` 가 자료(defgen/d_<학기>.py)에서 다시 쓴다 — 손으로 고치지 말 것.", "",
             "칸마다 **보완 전** 상태(O 충분 · △ 일부 · X 없음). 보완 뒤에는 모든 개념에 「📘 교과서 정의」 단락",
             "(교과서 정의 문장 + 🔎 정의 뜯어보기 · 📌 핵심 포인트 · 🔗 전에 배운 것과 연결 · ⚠️ 헷갈리기 쉬운 말 · 🧮 수학적 필요성)이 들어가 6칸이 모두 채워진다.",
             "원래 단락의 정의가 교과서와 달랐던 곳은 그 자리에서 고쳤다(메모의 「원래 단락 고침」).", "",
             "| 칸 | 보는 것 |", "|---|---|"] + [f"| {k} | {AUD_HELP[k]} |" for k in AUD] + [""]
    tot = {k: {"O": 0, "△": 0, "X": 0} for k in AUD}
    nfix = 0
    for u in UNITS:
        d = data.get(u) or {}
        if not d:
            continue
        lines += [f"## {u} ({len(d)}개념)", "", "| 개념 | " + " | ".join(AUD) + " | 보완 전 메모 |", "|---|" + "---|" * len(AUD) + "---|"]
        for cid, x in sorted(d.items()):
            for k, ch in zip(AUD, x["a"]):
                tot[k][ch] += 1
            fx = f" · **원래 단락 고침 {len(x['fix'])}곳**" if x.get("fix") else ""
            nfix += len(x.get("fix") or [])
            note = x["note"].replace("|", "\\|")  # 절댓값 |x| 가 표 칸을 가르지 않게
            lines.append(f"| {cid} | " + " | ".join(x["a"]) + f" | {note}{fx} |")
        lines.append("")
    n = sum(len(d) for d in data.values())
    done = [u for u in UNITS if data.get(u)]
    lines += [f"## 합계 — {n}개념({', '.join(done)}) · 원래 단락 고침 {nfix}곳", "", "| 칸 | O | △ | X |", "|---|---|---|---|"]
    lines += [f"| {k} | {tot[k]['O']} | {tot[k]['△']} | {tot[k]['X']} |" for k in AUD]
    return "\n".join(lines) + "\n"


def scope(arg):
    return UNITS if arg in (None, "all") else [arg]


if __name__ == "__main__":
    what = (sys.argv[1:] or ["check-data"])[0]
    if what == "fix-sql":
        sub = sys.argv[2] if len(sys.argv) > 2 else "check"
        arg = sys.argv[3] if len(sys.argv) > 3 else None
    else:
        sub, arg = None, (sys.argv[2] if len(sys.argv) > 2 else None)
    units = UNITS if what == "report" else scope(arg)
    data = {u: load(u) for u in units}
    bad = [p for u in units for p in problems(u, data[u])]
    if what == "check-data":
        n = sum(len(d) for d in data.values())
        for u in units:
            if data[u]: print(f"{u}: {len(data[u])}개념")
        print(f"합계 {n}개념 · 문제 {len(bad)}")
        for p in bad: print("  ", p)
        sys.exit(1 if bad else 0)
    if bad:
        sys.exit("자료에 문제가 있다 — python3 defgen/build.py check-data")
    if what == "build":
        for u in units:
            if data[u]: print(build(u, data[u]).replace(REPO + os.sep, ""), len(data[u]))
    elif what == "fix-sql":
        if sub not in ("apply", "rollback", "check"): sys.exit("fix-sql apply|rollback|check")
        sys.stdout.write(fix_sql(sub, units, data))
    elif what == "links-sql":
        sys.stdout.write(links_sql(units, data))
    elif what == "report":
        with open(os.path.join(HERE, "AUDIT.md"), "w", encoding="utf-8") as fp:
            fp.write(report(data))
        print("defgen/AUDIT.md")
