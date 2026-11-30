# printav — 초등 풀이 글의 「=」 검산: 문장 속 계산식(단위 붙은 수 · 괄호 · 몫과 나머지)을 찾아 양쪽 값을 맞춰 본다
#   「4×7=28(명)이에요」 · 「1 m 45 cm+85 cm=2 m 30 cm」 · 「40개월=36개월+4개월=3년 4개월」 · 「17÷5=3…2」
#   단위: 길이(mm · cm · m · km) · 들이(mL · L) · 무게(g · kg · t) · 시간(초 · 분 · 시간 · 시) · 기간(일 · 주 · 개월 · 년) — 같은 갈래끼리만 비교,
#   세는 말(개 · 명 · 원 · 번 · 가지 …)은 단위 없는 수로 본다. 이어 쓴 양(3 m 5 cm · 2시간 30분)은 더한 값.
#   못 읽는 쪽(㉠ · □ · 글자)은 건너뛴다 — 읽은 두 쪽이 다르면 틀림.
import re
from fractions import Fraction as Fr

DIM = {
    "mm": ("len", 1), "cm": ("len", 10), "m": ("len", 1000), "km": ("len", 1000000),
    "mL": ("vol", 1), "ml": ("vol", 1), "L": ("vol", 1000), "l": ("vol", 1000),
    "g": ("mass", 1), "kg": ("mass", 1000), "t": ("mass", 1000000),
    "초": ("time", 1), "분": ("time", 60), "시간": ("time", 3600), "시": ("time", 3600),
    "일": ("time", 86400), "주일": ("time", 604800), "주": ("time", 604800), "개월": ("mon", 1), "달": ("mon", 1), "년": ("mon", 12),
    "°C": ("deg", 1), "℃": ("deg", 1), "°": ("ang", 1), "cm²": ("area", 1), "m²": ("area", 10000),
}
COUNT = ["가지", "개", "명", "원", "번", "대", "장", "권", "자루", "봉지", "상자", "판", "점", "칸", "마리", "송이", "묶음", "줄", "층", "살",
         "쪽", "통", "켤레", "그루", "잔", "병", "컵", "곳", "회", "배", "걸음", "뼘", "모둠", "팀", "조각", "알", "포기", "다발", "벌"]
UNIT_RE = "|".join(sorted([re.escape(u) for u in DIM] + COUNT, key=len, reverse=True))
# 단위 뒤에 올 수 있는 것 — 끝 · 빈칸 · 수 · 기호 · 조사(「28명이에요」 · 「3시간을」) — 「배웠어요」 · 「개수」 같은 낱말은 단위가 아니다
PART = "이가은는을를와과로으의에씩만도까보짜예입쯤라인였야부째"
UNIT_END = r"(?=$|[\s\d)+\-*/×÷=.,~:]|[%s])" % PART
TOK = re.compile(r"\s*(?:(?P<num>\d+(?:\.\d+)?)|(?P<pu>\((?:%s)\))|(?P<unit>(?:%s))%s|(?P<op>[+\-*/×÷])|(?P<lp>\()|(?P<rp>\))|(?P<eq>=))" % (UNIT_RE, UNIT_RE, UNIT_END))

def _norm(s):
    s = s.replace("−", "-").replace("–", "-").replace("×", "*").replace("÷", "/").replace("`", "")
    s = re.sub(r"(?<=\d),(?=\d{3})", "", s)
    return s

class Q:
    """값 + 갈래(None 이면 단위 없는 수) · sc 가장 작은 단위의 크기(단위 없는 쪽과 비교할 때) · cu 세는 말"""
    __slots__ = ("v", "d", "sc", "cu")
    def __init__(self, v, d=None, sc=1, cu=None):
        self.v, self.d, self.sc, self.cu = Fr(v), d, Fr(sc), cu

def _qty(num, unit):
    if unit and unit in DIM:
        d, k = DIM[unit]
        return Q(Fr(num) * k, d, k)
    return Q(Fr(num), None, 1, unit or None)

class _P:
    def __init__(self, toks):
        self.t, self.i = toks, 0
    def peek(self):
        return self.t[self.i] if self.i < len(self.t) else (None, None)
    def take(self):
        x = self.peek(); self.i += 1; return x
    def expr(self):
        a = self.term()
        while self.peek()[0] == "op" and self.peek()[1] in "+-":
            op = self.take()[1]
            b = self.term()
            if a is None or b is None:
                return None
            if a.d != b.d and not (a.d is None and b.v == 0) and not (b.d is None and a.v == 0):
                return None
            d = a.d or b.d
            a = Q(a.v + b.v if op == "+" else a.v - b.v, d, min(a.sc, b.sc) if a.d and b.d else (a.sc if a.d else b.sc), a.cu or b.cu)
        return a
    def term(self):
        a = self.atom()
        while self.peek()[0] == "op" and self.peek()[1] in "*/×÷":
            op = self.take()[1]
            b = self.atom()
            if a is None or b is None:
                return None
            if op in "*×":
                if a.d and b.d:
                    return None
                a = Q(a.v * b.v, a.d or b.d, a.sc if a.d else b.sc, a.cu or b.cu)
            else:
                if b.v == 0:
                    return None
                if a.d and b.d:
                    if a.d != b.d:
                        return None
                    a = Q(a.v / b.v, None)
                elif b.d:
                    return None
                else:
                    a = Q(a.v / b.v, a.d, a.sc, a.cu)
        return a
    def atom(self):
        k, v = self.peek()
        if k == "lp":
            self.take()
            a = self.expr()
            if self.peek()[0] != "rp":
                return None
            self.take()
            return a
        if k == "num":
            # 이어 쓴 양: 3 m 5 cm · 2시간 30분 · 1 L 300 mL
            tot, d, sc, cu = None, None, 1, None
            while self.peek()[0] == "num":
                num = self.take()[1]
                unit = None
                if self.peek()[0] in ("unit", "pu"):
                    unit = self.take()[1].strip("()")
                q = _qty(num, unit)
                if tot is None:
                    tot, d, sc, cu = q.v, q.d, q.sc, q.cu
                elif q.d is None or q.d != d:
                    return None
                else:
                    tot += q.v
                    sc = min(sc, q.sc)
                if unit is None or (unit not in DIM):
                    break
            return Q(tot, d, sc, cu)
        return None

def _sides(chain):
    toks = [(m.lastgroup, m.group(m.lastgroup)) for m in TOK.finditer(chain)]
    out, cur = [], []
    for t in toks:
        if t[0] == "eq":
            out.append(cur); cur = []
        else:
            cur.append(t)
    out.append(cur)
    return out

def _val(toks):
    # 쪽 하나의 괄호 짝 맞추기 — 「(25분」 · 「15분)」 · 「6*4 (」 처럼 문장 괄호가 걸린 것
    toks = list(toks)
    while toks and toks[-1][0] == "lp":
        toks.pop()
    while toks and toks[0][0] == "lp" and sum(t[0] == "lp" for t in toks) > sum(t[0] == "rp" for t in toks):
        toks.pop(0)
    while toks and toks[-1][0] == "rp" and sum(t[0] == "rp" for t in toks) > sum(t[0] == "lp" for t in toks):
        toks.pop()
    if not toks:
        return None
    p = _P(toks)
    try:
        v = p.expr()
    except Exception:
        return None
    return v if v is not None and p.i == len(toks) else None

# 식 덩어리: 수 · 단위 · 연산 · 괄호 · = 가 이어진 것(한글 낱말이 끼면 끊긴다 — 단, 단위 낱말은 식의 일부)
CHUNK = re.compile(r"(?:\(|\d)(?:[\d.\s+\-*/×÷()=]|(?:%s)%s)*" % (UNIT_RE, UNIT_END))

def _same(a, b):
    """두 쪽 값이 같은가 — None: 견줄 수 없음(갈래가 다름 · 세는 말이 다름)"""
    if a.d and b.d:
        return None if a.d != b.d else a.v == b.v
    if a.d and not b.d:
        return b.v * a.sc == a.v
    if b.d and not a.d:
        return a.v * b.sc == b.v
    if a.cu and b.cu and a.cu != b.cu:
        return None
    return a.v == b.v

def eq_check(s):
    """→ (본 등식 수, 틀린 것 목록, 못 읽은 등식 목록)"""
    t = _norm(s)
    checked, bad, skip = 0, [], []
    for m in re.finditer(r"(\d+)\s*/\s*(\d+)\s*=\s*(\d+)\s*…\s*(\d+)", t):            # 몫과 나머지
        a, b, q, r = map(int, m.groups())
        checked += 1
        if not (a == b * q + r and 0 <= r < b):
            bad.append(f"나머지 틀림: {m.group(0)}")
    t = re.sub(r"(\d+)\s*/\s*(\d+)\s*=\s*(\d+)\s*…\s*(\d+)", " ", t)
    for part in re.split(r"→|⇒|,\s|;|·|이고|이니|이므로|이면|라서|니까", t):
        if "=" not in part:
            continue
        for m in CHUNK.finditer(part):
            ch = m.group(0).strip()
            if "=" not in ch:
                continue
            while ch.startswith("(") and ch.count("(") > ch.count(")"):
                ch = ch[1:].strip()
            while ch.endswith(")") and ch.count(")") > ch.count("("):
                ch = ch[:-1].strip()
            sides = _sides(ch)
            vals = [_val(x) for x in sides]
            before = part[:m.start()]
            bs = before.rstrip()
            lab = re.sub(r"[가-힣A-Za-z0-9]+$", "", bs).rstrip()            # 「12 − 2반 9」 — 이름 붙은 수 앞의 연산
            if bs and (bs[-1] in "+-*/×÷♥♡□■△▲○●☆★◇◆?" or (bs == before and bs[-1] in "㉠㉡㉢㉣㉤㉥㉦㉧㉨㉩㉪㉫㉬㉭")
                       or (lab != bs and lab[-1:] in ("+", "-", "*", "/", "×", "÷"))):
                vals[0] = None                               # 「♥×4=24」 · 「어떤 수 − 27 = 38」 — 앞쪽이 덜 읽힘
            pairs = 0
            for i in range(len(vals) - 1):
                a, b = vals[i], vals[i + 1]
                if a is None or b is None:
                    continue
                same = _same(a, b)
                if same is None:
                    continue
                pairs += 1
                if not same:
                    bad.append(f"{ch}  ({float(a.v):g} ≠ {float(b.v):g})")
            checked += pairs
            if not pairs:
                skip.append(ch)
    return checked, bad, skip

if __name__ == "__main__":
    for s in ["4×7=28(명)이에요.", "1 m 45 cm+85 cm=2 m 30 cm", "40개월=36개월+4개월=3년 4개월이에요.",
              "305 cm=300 cm+5 cm=3 m 5 cm예요.", "동물원: 22-6-2-5=9(명)", "㉠=4, ㉡=37이므로 4+37=41이에요.",
              "17÷5=3…2", "얻은 점수: 4×6=24, 2×3=6 → 30점, 잃은 점수: 1×3=3점", "100+10+10=120(번)", "4×7=29(명)",
              "2 m 30 cm-20 cm=2 m 10 cm. 답 ② 2 m 10 cm", "(3+4)×2=14", "1 L 300 mL + 850 mL = 2 L 150 mL", "1300 mL − 850 mL = 450 mL",
              "250 + 400 + 700 = 1350 mL = 1 L 350 mL", "3시 20분+40분=4시"]:
        print(s, "→", eq_check(s))
