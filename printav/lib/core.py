# printav — 프린트 한 장 → 해설 문항(시청각 학습 해설 액자 · 컨셉 문제) 만들기 공용
#   한 프린트 = printav/p/<코드>.py 하나: 머리 정보(FRAME · TITLE · STAGES …)와 solve(c) — 문항 하나의 방침 · 판서 · 답.
#   여기(core)가 하는 일: 문항 자리 읽기(lib/item.py) → 발문 · 그림 DSL → solve → 검산(답 = 프린트 등록 정보의 답 · 「=」 계산식) → 파일.
import os, re, sys, json, importlib
from fractions import Fraction as Fr
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "avgen"))
import core as AV                      # avgen/core.py — N · MX · L · chain_check · fixminus · plain · J · RO
from .pdfx import meta, has_file, doc, page_data, Region, lum
from .item import X

MI = "−"

# ── 학생 이름 자리 ───────────────────────────────────────────────────────────
# 프린트는 학생 한 명을 위해 만든 것이 많아 이야기 속 사람 이름이 그 학생이다 — 앱에서는 「보는 사람 이름 → 닉네임 → 무작위 이름」으로
# 채운다(Park 2026-11-30, src/lib/viewer.js). 문항 글에는 이름 자리 「＿＿」만 두고, 바로 뒤 조사는 받침 없는 이름의 꼴로 맞춰 둔다
# (세은이가 · 세은은 → ＿＿가 · ＿＿는 — 화면에서 이름의 받침에 따라 「이가」 · 「가」로 다시 붙인다). 채우지 못하는 곳에서는 빈칸으로 보인다.
BLANK = "＿＿"
KNOWN = ["권도예", "홍수아", "김세은", "김려원", "김태연", "박러비", "안지후", "김소현", "최하랑", "곽유진", "김지민", "이가원"]
_P_CONS = {"은": "는", "을": "를", "과": "와", "아": "야", "이": "가"}
_PARTS = "에게|한테|하고|처럼|보다|가|는|를|와|랑|네|도|의|만|야"
def _bat(ch):
    o = ord(ch) - 0xAC00
    return 0 <= o < 11172 and o % 28 != 0
def hide_names(s, who=()):
    names = []
    for full in [str(x).strip() for x in (who or ()) if str(x).strip()] + KNOWN:
        names += [full] + ([full[1:]] if len(full) >= 3 else [])
    for nm in sorted(set(names), key=len, reverse=True):
        if len(nm) < 2 or nm not in s:
            continue
        bat = _bat(nm[-1])
        if bat:
            pat = re.escape(nm) + r"(?:이(?=%s))?(%s|은|을|과|아|이)?" % (_PARTS, _PARTS)
        else:
            pat = re.escape(nm) + r"(%s)?" % _PARTS
        def rep(m):
            pp = m.group(1) or ""
            return BLANK + _P_CONS.get(pp, pp)
        s = re.sub(pat, rep, s)
    return s

# ── 글자 다듬기 ─────────────────────────────────────────────────────────────
def unit_fix(s, letters="gmlt"):
    """홀로 선 소문자 단위(g · m · l · t)는 바로 세운다 — 무대 수식 글자는 홀로 선 소문자를 기울임(변수)으로 쓰므로 `m` 처럼 감싼다.
    앞뒤가 라틴 글자가 아닌 홀로 선 글자만(cm · mL · kg 은 그대로) · 이미 감싼 것 · 위아래 첨자 안은 건드리지 않는다."""
    if not isinstance(s, str):
        return s
    out = []
    for part in re.split(r"(`[^`]*`)", s):
        if part.startswith("`"):
            out.append(part); continue
        out.append(re.sub(r"(?<![A-Za-z`^_{])([%s])(?![A-Za-z`])" % letters, lambda m: "`" + m.group(1) + "`", part))
    return "".join(out)

def tidy(s):
    s = re.sub(r"\s+", " ", s).strip()
    s = s.replace(" ,", ",").replace("( ", "(").replace(" )", ")")
    s = re.sub(r"(?<=\d)\s?-\s?(?=\d)", " − ", s) if False else s
    return AV.fixminus(s)

# ── 줄 잇기: 프린트는 한글 낱말 가운데서도 줄이 바뀐다(브라우저 word-break: normal) — 이음매가 낱말 사이인지는 Kiwi 띄어쓰기로 본다 ──
_KIWI = None
def _kiwi():
    global _KIWI
    if _KIWI is None:
        from kiwipiepy import Kiwi
        _KIWI = Kiwi()
    return _KIWI
HANGUL = re.compile(r"[가-힣]")
def join_lines(lines):
    out = ""
    for ln in lines:
        ln = ln.strip()
        if not ln:
            continue
        if not out:
            out = ln
            continue
        a, b = out[-1], ln[0]
        if a in ".,?!:;」』" or b in "(「『" or (a == ")" and not HANGUL.match(b)):
            sp = True
        elif a == ")":
            sp = not re.match(r"(에서|에게|에|을|를|은|는|이|가|의|와|과|으로|로|까지|부터|만|도|이다|입니다|이에요|예요|라고|이라고)", ln)
        elif HANGUL.match(a) and HANGUL.match(b):
            left, right = out[-14:], ln[:14]
            sp_ = _kiwi().space(left + right)
            # 이음매 자리에 빈칸이 들어갔나 — 왼쪽 글자 수(빈칸 빼고)로 자리를 찾는다
            k = len(left.replace(" ", ""))
            seen = 0
            sp = False
            for i, ch in enumerate(sp_):
                if ch != " ":
                    seen += 1
                if seen == k:
                    sp = i + 1 < len(sp_) and sp_[i + 1] == " "
                    break
        elif a.isdigit() and HANGUL.match(b):
            sp = False
        else:
            sp = True
        out += (" " if sp else "") + ln
    return out

# ── 검산 ────────────────────────────────────────────────────────────────────
NUMRE = re.compile(r"\d+(?:\.\d+)?")
def nums_of(s):
    t = AV.plain(str(s)).replace(",", "")
    t = re.sub(r"(?<=\d),(?=\d{3})", "", t)
    return sorted(NUMRE.findall(t))
def norm(s):
    t = AV.plain(str(s))
    t = t.replace("`", "").replace("−", "-").replace("–", "-").replace("×", "*").replace("÷", "/")
    t = re.sub(r"\s+", "", t)
    return t

class Fail(Exception):
    pass

# ── 프린트 한 장 ─────────────────────────────────────────────────────────────
class Print:
    def __init__(self, code):
        self.code = code
        self.mod = importlib.import_module(f"p.{code}")
        self.meta = meta(code)
        self.items = self.meta["manifest"]["items"]
        self.who = self.meta.get("for") or []
        self.errors, self.warns, self.checks = [], [], 0

    def ctx(self, it, **kw):
        return Ctx(self, it, **kw)

    def build(self):
        M = self.mod
        out = []
        if hasattr(M, "items"):
            raw = M.items(self)
        else:
            raw = []
            for it in self.items:
                c = self.ctx(it)
                try:
                    r = M.solve(c)
                except Fail as e:
                    self.errors.append(f"{it['no']}: {e}")
                    continue
                if r is None:
                    continue
                raw.append(c.finish(r))
        for i, r in enumerate(raw):
            r["no"] = i + 1
            out.append(r)
        self.out = out
        return out

class Ctx:
    """문항 하나 — x(읽은 것) · q(발문) · fig(그림 DSL) · ans0(등록 정보의 답)"""
    def __init__(self, P, it, opts=None, drop=None, keep_boxes=True):
        self.P, self.it = P, it
        self.no = str(it["no"])
        self.ans0 = it.get("answer", "")
        self.topic = it.get("topic") or ""
        o = dict(getattr(P.mod, "XOPTS", {}) or {})
        o.update(opts or {})
        self.x = X(P.code, it, opts=o)
        self.drop = drop if drop is not None else getattr(P.mod, "DROP", None)
        self._q = None
        self._fig = "?"

    # 발문 줄(흐린 글씨 빼고 · 답 칸 □) — DROP(정규식)에 맞는 줄은 뺀다
    def qlines(self, faint=False, boxes=True):
        L = [l.s for l in self.x.lines(faint=faint, boxes=boxes)]
        if self.drop:
            L = [l for l in L if not re.search(self.drop, l)]
        return [self.text(l) for l in L]

    def text(self, s):
        return tidy(hide_names(s, self.P.who))

    @property
    def q(self):
        if self._q is None:
            self._q = join_lines(self.qlines())
        return self._q

    @property
    def faint(self):
        return [self.text(l.s) for l in self.x.faint_lines()]

    @property
    def labels(self):
        return [l.s for l in self.x.label_lines()]

    def fig(self, **kw):
        f = self.x.figure(**kw)
        if f:
            for el in f["els"]:
                if el["k"] == "T":
                    el["s"] = unit_fix(hide_names(el["s"], self.P.who))
        return f

    def nums(self, s=None):
        t = AV.plain(s if s is not None else self.q)
        t = re.sub(r"(?<=\d),(?=\d{3})", "", t)
        return [int(v) if "." not in v else Fr(v) for v in NUMRE.findall(t)]

    def finish(self, r):
        """solve 결과 → 문항(검산)"""
        P = self.P
        q = r.get("q", self.q)
        fig = r["fig"] if "fig" in r else self.fig()
        uf = (lambda t: t) if getattr(P.mod, "NO_UNIT_FIX", False) else unit_fix
        item = {"no": 0, "lab": r.get("lab", self.no), "st": r["st"], "sub": r.get("sub") or P.mod.STAGES.get(r["st"], ""),
                "q": uf(AV.fixminus(q)), "plan": uf(AV.fixminus(r["plan"])),
                "lines": [{k: (uf(AV.fixminus(v)) if isinstance(v, str) else v) for k, v in ln.items()} for ln in r["lines"]],
                "ans": uf(AV.fixminus(r["ans"]))}
        if fig:
            item["fig"] = fig
        # 컨셉 문제 초등부(FRAME concept — cbuild.py): 수준 · 단원 · 유형 · 답 꼴(a) · 확인 — 화면에 쓰는 글은 무대 수식 글자 그대로
        if r.get("cs"):
            cs = dict(r["cs"])
            for k in ("check", "given", "find", "stem"):
                if isinstance(cs.get(k), str):
                    cs[k] = uf(AV.fixminus(cs[k]))
            a = cs.get("a")
            if a and a.get("o"):
                cs["a"] = dict(a, o=[dict(o, t=uf(AV.fixminus(o["t"]))) for o in a["o"]])
            if a and a.get("parts"):
                cs["a"] = dict(a, parts=[dict(p, l=uf(AV.fixminus(p["l"]))) if isinstance(p.get("l"), str) else p for p in a["parts"]])
            item["cs"] = cs
        # 답 맞춰 보기 — 등록 정보의 답과 수(數)들이 같아야 한다(형식은 달라도 됨)
        chk = r.get("chk", item["ans"])
        if chk is not False:
            a, b = nums_of(chk), nums_of(self.ans0)
            wk = lambda t: norm(t).replace("요일", "")
            if (a != b or (not a and not b)) and norm(chk) != norm(self.ans0) and wk(chk) != wk(self.ans0) and wk(item["ans"]) != wk(self.ans0):
                P.errors.append(f"{self.no}: 답 다름 — 해설 {AV.plain(chk)!r} · 등록 {self.ans0!r}")
        # 판서 「=」 검산
        for ln in item["lines"]:
            if ln.pop("_nc", None):
                continue                                   # 단위 바꾸기처럼 「=」가 수의 같음이 아닌 줄
            n, bad = AV.chain_check(ln["s"], mixed=r.get("mixed", True))
            P.checks += n
            for b in bad:
                P.errors.append(f"{self.no}: 계산 — {b}  [{ln['s']}]")
        return item

# ── 파일 쓰기 ────────────────────────────────────────────────────────────────
# 문항 자료는 앱 번들 밖(public/av-prints/<액자>-<코드>.json)에 둔다 — 고를 때 들여온다(src/features/display/prints/sig2.js 의 SIG2_LOADERS).
#   번들에 넣으면(예전 src/.../prints/<액자>-<코드>.js) 프린트 60여 장 · 20 MB 남짓을 vite 가 한 번에 다루다 8 GB 기계에서 빌드가 멈춘다.
#   한 줄에 한 문항(고친 문항만 diff 에 보이게). 한 문항: no · lab · st 단계 · sub 단계 이름 · q 발문 · plan 방침 · lines 판서 [{ s, memo? }] · ans 답 · fig 그림 DSL
OUT_JSON = os.path.join(ROOT, "public", "av-prints")
def json_path(frame, code):
    return os.path.join(OUT_JSON, f"{frame}-{code}.json")
def write_json(P, frame):
    os.makedirs(OUT_JSON, exist_ok=True)
    fn = json_path(frame, P.code)
    with open(fn, "w", encoding="utf-8") as f:
        f.write('{"v":1,"frame":"%s","code":"%s","items":[\n' % (frame, P.code)
                + ",\n".join(json.dumps(it, ensure_ascii=False, separators=(",", ":")) for it in P.out) + "\n]}\n")
    return fn
def read_json_items(frame, code):
    with open(json_path(frame, code), encoding="utf-8") as f:
        return json.load(f)["items"]
