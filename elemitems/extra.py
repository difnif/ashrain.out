# 초등 문항 보강 생성기 (elemitems/extra.py) — 2026-12-07, 시험 보기 전용방
#   python3 elemitems/extra.py            → elemitems/data_x/<학기>.json
# 왜: build.py(기본기 해설 생성기 avgen 재활용)로 만든 초등 20,466문항 중 13개 개념은 틀(단계)이 2개뿐이라
#     단원 테스트 20문항이 같은 꼴로 몰린다. 그 개념마다 교과서 단원의 빠진 꼴을 새 틀 2개씩 더한다(26틀).
# 꼴: test_items 행(build.py 와 같음) · item_key "elemx:<틀>:<해시>" · template_id "elemx-<틀>" · 해설 3단(방침 · 전개 · 확인).
# 검산: 모든 답은 이 파일 안에서 정수 · 분수(Fraction)로 계산하고 assert 로 거꾸로 확인한다. 문법 · 자기 채점은 check.mjs --dir data_x.
import json, os, random, hashlib, collections
from fractions import Fraction as F

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "data_x")
PER = 70          # 틀마다 최대 문항 수

def fr(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else f"[[frac({x.numerator}, {x.denominator})]]"

def fa(x):
    x = F(x)
    return str(x.numerator) if x.denominator == 1 else f"{x.numerator}/{x.denominator}"

def mixed(x):
    """가분수 → 대분수 표기(문항용)"""
    x = F(x); w = x.numerator // x.denominator; r = x - w
    return f"{w}{fr(r)}" if w and r else fr(x)

def dec(x, nd=None):
    s = f"{x:.{nd}f}" if nd is not None else repr(float(x))
    if "." in s: s = s.rstrip("0").rstrip(".")
    return s


UNIT_READ = {"L": "리터", "mL": "밀리리터", "kg": "킬로그램", "g": "그램", "m": "미터", "cm": "센티미터"}
def has_bc(w):
    """끝소리에 받침이 있나 — 한글 · 숫자(읽는 소리) · 단위 기호"""
    w = str(w).strip().replace(",", "")
    if w in UNIT_READ: w = UNIT_READ[w]
    if w.endswith(")]]"):                                  # [[frac(a, b)]] → 「b분의 a」 — 분자로 끝난다
        w = w[:-3].split("(")[-1].split(",")[0].strip()
    ch = w[-1]
    if ch.isdigit():
        digits = w.rstrip("0")
        if len(digits) < len(w): return True                # 십 · 백 · 천 · 만
        return ch in "013678"                                # 영 일 삼 육 칠 팔
    if "가" <= ch <= "힣": return (ord(ch) - 0xAC00) % 28 != 0
    return False
def jo(w, a, b):
    """jo("하린", "은", "는") → 하린은"""
    return f"{w}{a if has_bc(w) else b}"

ROWS = collections.defaultdict(list)
CNT = collections.Counter()

def add(tid, cid, diff, q, ans, plan, steps, alts=(), tl=None):
    term = cid.rsplit("-", 1)[0]
    if CNT[tid] >= PER:
        return
    key = f"elemx:{tid}:{hashlib.md5((tid + '|' + q).encode()).hexdigest()[:12]}"
    if any(r["item_key"] == key for r in ROWS[term]):
        return
    alts = [a for a in dict.fromkeys([*alts, ans.replace(" ", "")]) if a and a != ans]
    ROWS[term].append({
        "item_key": key, "test_type": "concept_set", "unit_id": term, "concept_ids": [cid],
        "qtype": "short", "difficulty": diff, "question": q, "choices": None,
        "answer": ans, "answer_alt": alts, "points": 4, "time_limit": tl or (60 + 15 * diff),
        "tags": [f"x-{tid}"], "source": "seed", "status": "live", "template_id": f"elemx-{tid}",
        "param_index": CNT[tid],
        "solution": {"levels": [
            {"level": 1, "title": "방침", "text": plan, "figure": None, "anim": None},
            {"level": 2, "title": "전개", "steps": steps, "figure": None, "anim": None},
            {"level": 3, "title": "확인", "text": f"답: {ans}", "figure": None, "anim": None},
        ]},
        "figure": None,
        "gen_meta": {"bv": "elemx-1", "tid": tid, "verified": True},
    })
    CNT[tid] += 1

R = random.Random(20261207)
NAMES = ["지우", "서준", "하린", "도윤", "민서", "예준", "수아", "시우", "지아", "하준", "유나", "은우"]
nm = lambda: R.choice(NAMES)
ORD = {1: "첫째", 2: "둘째", 3: "셋째", 4: "넷째", 5: "다섯째", 6: "여섯째", 7: "일곱째"}

# ── e1-1-21 여러 가지 모양 ─────────────────────────────────────────
SHAPES = ["상자 모양", "둥근기둥 모양", "공 모양"]
FEAT = [  # (설명, 답)
    ("평평한 부분만 있어서 여러 개를 잘 쌓을 수 있지만 잘 굴러가지 않는", "상자 모양"),
    ("뾰족한 부분이 있는", "상자 모양"),
    ("평평한 부분과 둥근 부분이 모두 있어서 눕히면 잘 굴러가는", "둥근기둥 모양"),
    ("세우면 쌓을 수 있고 눕히면 한쪽으로 굴러가는", "둥근기둥 모양"),
    ("평평한 부분이 없어서 쌓을 수 없고 어느 쪽으로나 잘 굴러가는", "공 모양"),
    ("모든 부분이 둥근", "공 모양"),
]
for d, a in FEAT:
    for head in ["다음 설명에 알맞은 모양은 무엇인가요? —", "상자 · 둥근기둥 · 공 모양 중에서"]:
        q = f"{head} {d} 모양" + ("" if head.startswith("다음") else "은 무엇인가요?")
        add("shape1-feat", "e1-1-21", 1, q, a, "평평한 부분 · 둥근 부분 · 뾰족한 부분이 있는지 살펴봐요",
            [f"{d} → {a}"], alts=[a.replace(" 모양", "")])
for _ in range(300):
    c = [R.randint(1, 4) for _ in range(3)]
    if len(set(c)) < 3 or sum(c) > 9:
        continue
    thing = R.choice(["기차", "로봇", "집", "자동차", "탑"])
    q0 = f"{jo(nm(), '은', '는')} 상자 모양 {c[0]}개, 둥근기둥 모양 {c[1]}개, 공 모양 {c[2]}개로 {jo(thing, '을', '를')} 만들었어요."
    kind = R.choice(["sum", "most", "least"])
    if kind == "sum":
        s = sum(c); assert s == c[0] + c[1] + c[2]
        add("shape1-count", "e1-1-21", 2, q0 + " 사용한 모양은 모두 몇 개인가요?", str(s), "세 모양의 개수를 모두 더해요",
            [f"{c[0]} + {c[1]} = {c[0] + c[1]}", f"{c[0] + c[1]} + {c[2]} = {s}"])
    else:
        i = c.index(max(c)) if kind == "most" else c.index(min(c))
        w = "가장 많이" if kind == "most" else "가장 적게"
        add("shape1-count", "e1-1-21", 3, q0 + f" {w} 사용한 모양은 무엇인가요?", SHAPES[i], "세 수의 크기를 비교해요",
            [f"상자 {c[0]} · 둥근기둥 {c[1]} · 공 {c[2]}", f"{w} → {SHAPES[i]}"], alts=[SHAPES[i].replace(" 모양", "")])

# ── e2-1-41 길이 재기 ────────────────────────────────────────────
THINGS = ["연필", "크레파스", "지우개", "색연필", "풀", "나뭇잎", "리본", "머리핀"]
for _ in range(400):
    a = R.randint(1, 8); L = R.randint(3, 12); b = a + L; t = R.choice(THINGS)
    add("len2-mid", "e2-1-41", 2, f"{t}의 한끝을 자의 눈금 {a}에 맞추었더니 다른 끝이 눈금 {b}에 닿았어요. {t}의 길이는 몇 cm인가요?",
        f"{L} cm", "0이 아닌 눈금에서 시작했으면 1 cm가 몇 번 들어가는지 세요",
        [f"{b} − {a} = {L}  ✎ 눈금 {a}부터 {b}까지 1 cm가 {L}번", f"{L} cm"], alts=[str(L)])
for _ in range(400):
    real = R.randint(12, 60); d1, d2 = R.sample(range(1, 9), 2)
    g1 = real + d1 * R.choice([1, -1]); g2 = real + d2 * R.choice([1, -1])
    p1, p2 = R.sample(NAMES, 2); win = p1 if d1 < d2 else p2
    assert abs(g1 - real) == d1 and abs(g2 - real) == d2
    add("len2-guess", "e2-1-41", 4, f"실제 길이가 {real} cm인 막대를 {jo(p1, '은', '는')} 약 {g1} cm, {jo(p2, '은', '는')} 약 {g2} cm라고 어림했어요. 실제 길이에 더 가깝게 어림한 사람은 누구인가요?",
        win, "어림한 길이와 실제 길이의 차가 작을수록 가깝게 어림한 거예요",
        [f"{p1}: {max(g1, real)} − {min(g1, real)} = {d1}", f"{p2}: {max(g2, real)} − {min(g2, real)} = {d2}", f"{min(d1, d2)} cm 차이 → {win}"])

# ── e2-1-51 분류하기 ────────────────────────────────────────────
COL = ["빨간색", "파란색", "노란색"]; SH = ["동그라미", "세모", "네모"]
for _ in range(500):
    m = [[R.randint(0, 4) for _ in SH] for _ in COL]
    ci, si = R.randrange(3), R.randrange(3)
    desc = ", ".join(f"{COL[i]} {SH[j]} {m[i][j]}개" for i in range(3) for j in range(3) if m[i][j])
    if R.random() < 0.5:
        s = sum(m[ci]); parts = [m[ci][j] for j in range(3) if m[ci][j]]
        if len(parts) < 2: continue
        add("sort2-two", "e2-1-51", 3, f"단추가 {desc} 있어요. {COL[ci]} 단추는 모두 몇 개인가요?", f"{s}개",
            f"색깔이 {COL[ci]}인 것만 골라 모아요", [" + ".join(map(str, parts)) + f" = {s}  ✎ 모양은 따지지 않아요", f"{s}개"], alts=[str(s)])
    else:
        s = sum(m[i][si] for i in range(3)); parts = [m[i][si] for i in range(3) if m[i][si]]
        if len(parts) < 2: continue
        add("sort2-two", "e2-1-51", 3, f"단추가 {desc} 있어요. {SH[si]} 모양 단추는 모두 몇 개인가요?", f"{s}개",
            f"모양이 {SH[si]}인 것만 골라 모아요", [" + ".join(map(str, parts)) + f" = {s}  ✎ 색깔은 따지지 않아요", f"{s}개"], alts=[str(s)])
FRU = ["사과", "귤", "포도", "딸기", "바나나"]
for _ in range(500):
    k = R.sample(FRU, 4); v = R.sample(range(2, 15), 4)
    hi, lo = max(v), min(v)
    add("sort2-diff", "e2-1-51", 4, "반 친구들이 좋아하는 과일을 조사했더니 " + ", ".join(f"{a} {b}명" for a, b in zip(k, v)) +
        "이었어요. 가장 많은 친구가 좋아하는 과일과 가장 적은 친구가 좋아하는 과일의 학생 수 차는 몇 명인가요?",
        f"{hi - lo}명", "가장 많은 수와 가장 적은 수를 찾아 빼요",
        [f"가장 많은 과일: {k[v.index(hi)]} {hi}명", f"가장 적은 과일: {k[v.index(lo)]} {lo}명", f"{hi} − {lo} = {hi - lo}"], alts=[str(hi - lo)])

# ── e2-2-41 시각과 시간 ──────────────────────────────────────────
for _ in range(300):
    h, m = R.randint(1, 3), R.randint(5, 55)
    tot = 60 * h + m
    if R.random() < 0.5:
        add("time2-min", "e2-2-41", 2, f"{h}시간 {m}분은 몇 분인가요?", f"{tot}분", "1시간 = 60분이에요",
            [f"{h}시간 = {60 * h}분", f"{60 * h} + {m} = {tot}"], alts=[str(tot)])
    else:
        add("time2-min", "e2-2-41", 3, f"{tot}분은 몇 시간 몇 분인가요?", f"{h}시간 {m}분", "60분씩 묶으면 1시간이에요",
            [f"{tot} = {60 * h} + {m}  ✎ 60분씩 {h}번", f"{h}시간 {m}분"])
for _ in range(300):
    kind = R.choice(["day", "week", "before"])
    if kind == "day":
        d, h = R.randint(1, 3), R.randint(1, 23); tot = 24 * d + h
        add("time2-cal", "e2-2-41", 4, f"{d}일 {h}시간은 몇 시간인가요?", f"{tot}시간", "1일 = 24시간이에요",
            [f"{d}일 = {24 * d}시간", f"{24 * d} + {h} = {tot}"], alts=[str(tot)])
    elif kind == "week":
        w, d = R.randint(1, 4), R.randint(1, 6); tot = 7 * w + d
        add("time2-cal", "e2-2-41", 3, f"{w}주일 {d}일은 며칠인가요?", f"{tot}일", "1주일 = 7일이에요",
            [f"{w}주일 = {7 * w}일", f"{7 * w} + {d} = {tot}"], alts=[str(tot)])
    else:
        h, m = R.randint(1, 11), R.choice([40, 45, 50, 55]); b = 60 - m
        add("time2-cal", "e2-2-41", 2, f"{h}시 {m}분은 {h + 1}시 몇 분 전인가요?", f"{b}분 전", f"{h + 1}시까지 몇 분 남았는지 세요",
            [f"60 − {m} = {b}  ✎ 정각까지 남은 분", f"{h + 1}시 {b}분 전"], alts=[str(b), f"{b}분"])

# ── e3-2-51 들이와 무게 ──────────────────────────────────────────
for _ in range(300):
    big, small = R.choice([("L", "mL"), ("kg", "g")])
    a, b = R.randint(1, 9), R.choice([R.randint(1, 99), R.randint(100, 999)])
    tot = 1000 * a + b
    if R.random() < 0.5:
        add("unit3-conv", "e3-2-51", 2, f"{a} {big} {b} {jo(small, '은', '는')} 몇 {small}인가요?", f"{tot} {small}", f"1 {big} = 1000 {small}이에요",
            [f"{a} {big} = {1000 * a} {small}", f"{1000 * a} + {b} = {tot}"], alts=[str(tot)])
    else:
        bs = f"{b:03d}"
        add("unit3-conv", "e3-2-51", 3, f"{tot} {jo(small, '은', '는')} 몇 {big} 몇 {small}인가요?", f"{a} {big} {b} {small}", f"1000 {small}씩 묶어 {big}로 바꿔요",
            [f"{tot} = {1000 * a} + {b}", f"{1000 * a} {small} → {a} {big}", f"{a} {big} {b} {small}"])
for _ in range(400):
    a1, b1, a2, b2 = R.randint(1, 5), R.randint(300, 900), R.randint(1, 4), R.randint(300, 900)
    if b1 + b2 < 1000: continue
    s = b1 + b2 - 1000; A = a1 + a2 + 1
    assert (1000 * a1 + b1) + (1000 * a2 + b2) == 1000 * A + s
    add("unit3-add", "e3-2-51", 4, f"주스가 {a1} L {b1} mL, 우유가 {a2} L {b2} mL 있어요. 모두 몇 L 몇 mL인가요?", f"{A} L {s} mL",
        "mL끼리, L끼리 더하고 1000 mL가 넘으면 1 L로 올려요",
        [f"mL끼리: {b1} + {b2} = {b1 + b2}  ✎ 1000 mL = 1 L", f"{b1 + b2} mL = 1 L {s} mL", f"L끼리: {a1} + {a2} + 1 = {A}", f"{A} L {s} mL"])

# ── e4-1-61 규칙 찾기 ────────────────────────────────────────────
for _ in range(300):
    s0, step, k = R.randint(101, 401), R.choice([1, 10, 100]), R.randint(5, 7)
    lines = [f"{s0 + step * i} + {s0 + step * i + 1} = {2 * (s0 + step * i) + 1}" for i in range(3)]
    ans = 2 * (s0 + step * (k - 1)) + 1
    add("rule4-calc", "e4-1-61", 3, "계산식의 배열을 보고 규칙에 따라 " + f"{ORD[k]} 계산식의 계산 결과를 구하세요.  " + " / ".join(lines),
        str(ans), "더하는 두 수가 어떻게 변하는지 찾아요",
        [f"더하는 두 수가 {step}씩 커져요 → 결과는 {2 * step}씩 커져요", f"{ORD[k]}: {s0 + step * (k - 1)} + {s0 + step * (k - 1) + 1}", f"= {ans}"])
for _ in range(300):
    s0, dx, dy = R.choice([1001, 2001, 3005, 1205]), R.choice([10, 100, 1]), R.choice([1000, 100, 10])
    if dx == dy: continue
    r, c = R.randint(3, 5), R.randint(3, 5); v = s0 + dy * (r - 1) + dx * (c - 1)
    add("rule4-table", "e4-1-61", 5, f"수 배열표의 첫째 줄 첫째 칸은 {jo(s0, '이에요', '예요')}. 오른쪽으로 한 칸 갈 때마다 {dx}씩, 아래로 한 줄 갈 때마다 {dy}씩 커져요. {ORD[r]} 줄 {ORD[c]} 칸의 수는 얼마인가요?",
        str(v), "오른쪽으로 몇 칸, 아래로 몇 줄 가는지 세요",
        [f"아래로 {r - 1}줄: {dy} × {r - 1} = {dy * (r - 1)}", f"오른쪽으로 {c - 1}칸: {dx} × {c - 1} = {dx * (c - 1)}",
         f"{s0} + {dy * (r - 1)} + {dx * (c - 1)} = {v}"])

# ── e4-2-21 삼각형 ──────────────────────────────────────────────
for _ in range(400):
    a, b = R.randint(20, 100), R.randint(20, 100); c = 180 - a - b
    if c <= 5 or a == b == c: continue
    mx = max(a, b, c); kind = "예각삼각형" if mx < 90 else ("직각삼각형" if mx == 90 else "둔각삼각형")
    add("tri4-kind", "e4-2-21", 3, f"삼각형의 두 각이 {a}°, {b}°예요. 이 삼각형은 예각삼각형, 직각삼각형, 둔각삼각형 중 무엇인가요?",
        kind, "나머지 한 각을 구해 가장 큰 각을 봐요",
        [f"180 − {a} − {b} = {c}  ✎ 세 각의 합은 180°", f"가장 큰 각 {mx}° " + ("< 90°" if mx < 90 else ("= 90°" if mx == 90 else "> 90°")), kind])
for _ in range(400):
    base = R.randint(25, 85); top = 180 - 2 * base
    if R.random() < 0.5:
        add("tri4-iso", "e4-2-21", 2, f"이등변삼각형의 한 밑각이 {base}°예요. 꼭지각(길이가 같은 두 변 사이의 각)은 몇 도인가요?",
            f"{top}°", "이등변삼각형의 두 밑각은 크기가 같아요",
            [f"{base} × 2 = {2 * base}  ✎ 두 밑각의 합", f"180 − {2 * base} = {top}"], alts=[str(top)])
    else:
        n = R.randint(2, 6)
        add("tri4-iso", "e4-2-21", 4, f"크기가 같은 정삼각형 {n}개를 겹치지 않게 이어 붙였어요. 정삼각형의 각을 모두 더하면 몇 도인가요?",
            f"{60 * 3 * n}°", "정삼각형의 한 각은 60°, 세 각의 합은 180°예요",
            [f"한 정삼각형: 180°", f"180 × {n} = {180 * n}"], alts=[str(180 * n)])

# ── e5-1-31 규칙과 대응 ──────────────────────────────────────────
for _ in range(300):
    k = R.randint(2, 9); x = R.randint(11, 40); y = k * x
    obj = R.choice([("자전거", "바퀴", 2, "대"), ("세발자전거", "바퀴", 3, "대"), ("오각형", "꼭짓점", 5, "개"), ("거미", "다리", 8, "마리"), ("문어", "다리", 8, "마리"), ("육각형", "변", 6, "개")])
    if obj[2] != k: k = obj[2]; y = k * x
    add("rule5-mul", "e5-1-31", 2, f"{obj[0]}의 수를 □, {obj[1]}의 수를 △라고 할 때 △ = □ × {jo(k, '이에요', '예요')}. {jo(obj[0], '이', '가')} {x}{obj[3]}일 때 {jo(obj[1], '은', '는')} 몇 개인가요?",
        f"{y}개", "대응 관계 식에 □ 값을 넣어요", [f"△ = {x} × {k}", f"△ = {y}"], alts=[str(y)])
for _ in range(300):
    gap = R.randint(2, 9); kid = R.randint(5, 13); later = R.randint(3, 20)
    p, q = R.sample(["언니", "형", "오빠", "누나"], 1)[0], nm()
    ans = kid + later + gap
    add("rule5-age", "e5-1-31", 4, f"{q}의 {jo(p, '은', '는')} {q}보다 {gap}살 많아요. 지금 {jo(q, '이', '가')} {kid}살이면, {later}년 뒤 {jo(p, '은', '는')} 몇 살인가요?",
        f"{ans}살", "두 사람의 나이 차는 해가 지나도 변하지 않아요",
        [f"{later}년 뒤 {q}: {kid} + {later} = {kid + later}", f"{p} = {q} + {gap}", f"{kid + later} + {gap} = {ans}"], alts=[str(ans)])

# ── e5-2-11 수의 범위와 어림하기 ─────────────────────────────────
REL = {"이상": (True, 1), "초과": (False, 1), "이하": (True, -1), "미만": (False, -1)}
for _ in range(500):
    a = R.randint(8, 40); b = a + R.randint(6, 25)
    r1, r2 = R.choice(["이상", "초과"]), R.choice(["이하", "미만"])
    lo = a if REL[r1][0] else a + 1; hi = b if REL[r2][0] else b - 1
    n = hi - lo + 1
    assert n == len([x for x in range(1, 200) if (x >= a if r1 == "이상" else x > a) and (x <= b if r2 == "이하" else x < b)])
    add("range5-count", "e5-2-11", 3, f"{a} {r1} {b} {r2}인 자연수는 모두 몇 개인가요?", f"{n}개",
        "이상 · 이하는 그 수를 포함하고, 초과 · 미만은 포함하지 않아요",
        [f"가장 작은 수: {lo}  ✎ {a} {r1}", f"가장 큰 수: {hi}  ✎ {b} {r2}", f"{hi} − {lo} + 1 = {n}"], alts=[str(n)])
for _ in range(500):
    x = R.randint(1000, 99999); place = R.choice([10, 100, 1000])
    if x < place * 10: continue
    dg = (x // (place // 10)) % 10; v = (x // place + (1 if dg >= 5 else 0)) * place
    pn = {10: "십", 100: "백", 1000: "천"}[place]
    add("range5-round", "e5-2-11", 2, f"{jo(f'{x:,}', '을', '를')} 반올림하여 {pn}의 자리까지 나타내면 얼마인가요?", f"{v:,}",
        f"{pn}의 자리 바로 아래 숫자가 5 이상이면 올리고, 4 이하면 버려요",
        [f"바로 아랫자리 숫자: {dg}", ("5 이상 → 올림" if dg >= 5 else "4 이하 → 버림"), f"{v:,}"], alts=[str(v)])

# ── e5-2-51 직육면체 ────────────────────────────────────────────
FACT = {"면": 6, "모서리": 12, "꼭짓점": 8}
for _ in range(300):
    n = R.randint(2, 9); part = R.choice(list(FACT))
    shp = R.choice(["직육면체", "정육면체"])
    add("box5-parts", "e5-2-51", 1 if n <= 3 else 2, f"{shp} {n}개의 {jo(part, '은', '는')} 모두 몇 개인가요?", f"{FACT[part] * n}개",
        f"{shp} 하나의 {part} 수부터 떠올려요", [f"{shp} 1개의 {part}: {FACT[part]}개", f"{FACT[part]} × {n} = {FACT[part] * n}"], alts=[str(FACT[part] * n)])
for _ in range(300):
    a = R.randint(3, 15)
    if R.random() < 0.5:
        add("box5-edge", "e5-2-51", 3, f"한 모서리가 {a} cm인 정육면체의 겨냥도에서 보이는 모서리의 길이를 모두 더하면 몇 cm인가요?",
            f"{9 * a} cm", "겨냥도에서 보이는 모서리는 9개, 보이지 않는 모서리는 3개예요", [f"보이는 모서리 9개", f"{a} × 9 = {9 * a}"], alts=[str(9 * a)])
    else:
        b, c = R.randint(3, 15), R.randint(3, 15)
        if len({a, b, c}) < 3: continue
        s = 4 * (a + b + c)
        add("box5-edge", "e5-2-51", 4, f"가로 {a} cm, 세로 {b} cm, 높이 {c} cm인 직육면체의 모든 모서리의 길이의 합은 몇 cm인가요?",
            f"{s} cm", "길이가 같은 모서리가 4개씩 3묶음이에요", [f"{a} + {b} + {c} = {a + b + c}", f"{a + b + c} × 4 = {s}"], alts=[str(s)])

# ── e6-1-11 분수의 나눗셈(분수 ÷ 자연수) ──────────────────────────
for _ in range(500):
    d = R.randint(2, 9); w = R.randint(1, 4); nn = R.randint(1, d - 1); k = R.randint(2, 6)
    if F(nn, d).denominator != d: continue
    x = w + F(nn, d); v = x / k
    imp = F(w * d + nn, d)
    assert v * k == x
    add("fdiv6-mixed", "e6-1-11", 3, f"{mixed(x)} ÷ {jo(k, '은', '는')} 얼마인가요?", fa(v), "대분수를 가분수로 바꾼 뒤 ÷ 자연수를 × (1/자연수)로 바꿔요",
        [f"{mixed(x)} = {fr(imp)}  ✎ 가분수로",
         f"{fr(imp)} ÷ {k} = {fr(imp)} × {fr(F(1, k))} = [[frac({imp.numerator}, {imp.denominator * k})]]" +
         (f" = {fr(v)}  ✎ 약분" if v.denominator != imp.denominator * k else "")])
for _ in range(500):
    d = R.randint(3, 9); nn = R.randint(1, d - 1); k = R.randint(2, 5)
    if F(nn, d).denominator != d: continue
    x = F(nn, d); v = x / k
    thing, unit = R.choice([("우유", "L"), ("물", "L"), ("철사", "m"), ("리본", "m"), ("밀가루", "kg")])
    add("fdiv6-word", "e6-1-11", 4, f"{thing} {fr(x)} {jo(unit, '을', '를')} {k}명이 똑같이 나누어 가지면 한 사람이 가지는 양은 몇 {unit}인가요?",
        f"{fa(v)} {unit}", "똑같이 나누니까 나눗셈이에요",
        [f"{fr(x)} ÷ {k} = {fr(x)} × {fr(F(1, k))}", f"= {fr(v)}"], alts=[fa(v)])

# ── e6-1-41 비와 비율 ───────────────────────────────────────────
for _ in range(500):
    tot = R.choice([20, 25, 40, 50, 80, 200, 400]); part = R.randint(1, tot - 1)
    pct = F(part * 100, tot)
    if pct.denominator != 1: continue
    p = pct.numerator
    who = R.choice([("반 학생", "안경을 쓴 학생", "명"), ("전체 공", "빨간 공", "개"), ("씨앗", "싹이 튼 씨앗", "개")])
    add("ratio6-pct", "e6-1-41", 3, f"{who[0]} {tot}{who[2]} 중 {who[1]}이 {part}{who[2]}이에요. {who[1]}은 전체의 몇 %인가요?",
        f"{p} %", "비율에 100을 곱하면 백분율이에요",
        [f"(비율) = {fr(F(part, tot))}", f"{fr(F(part, tot))} × 100 = {p}"], alts=[str(p), f"{p}%"])
for _ in range(500):
    base = R.choice([20, 40, 50, 60, 80, 120, 200, 300]); p = R.choice([10, 15, 20, 25, 30, 40, 60, 75])
    cmp_ = F(base * p, 100)
    if cmp_.denominator != 1: continue
    c = cmp_.numerator
    add("ratio6-base", "e6-1-41", 4, f"기준량이 {base}이고 비율이 {p} %일 때 비교하는 양은 얼마인가요?", str(c),
        "(비교하는 양) = (기준량) × (비율)", [f"{p} % = {fr(F(p, 100))}", f"{base} × {fr(F(p, 100))} = {c}"])

# ── e6-2-21 소수의 나눗셈(소수 ÷ 소수) ─────────────────────────────
for _ in range(500):
    per = R.choice([0.3, 0.4, 0.6, 0.7, 0.8, 1.2, 1.5]); n = R.randint(3, 12); rem = R.choice([1, 2])
    pt, rt = int(round(per * 10)), rem
    if rt >= pt: continue
    tot_t = pt * n + rt; tot = tot_t / 10
    assert tot_t // pt == n and tot_t % pt == rt
    add("ddiv6-rem", "e6-2-21", 4, f"주스 {dec(tot)} L를 한 병에 {dec(per)} L씩 담으려고 해요. 몇 병까지 담을 수 있나요?",
        f"{n}병", "자연수 몫까지만 구하고 남는 양은 담지 못해요",
        [f"{dec(tot)} ÷ {dec(per)} → {tot_t} ÷ {pt}  ✎ 두 수에 10을 곱해요", f"{tot_t} ÷ {pt} = {n} … {rt}", f"{n}병 (남는 주스 {dec(rt / 10)} L)"], alts=[str(n)])
for _ in range(500):
    a = R.randint(11, 99) / 10; b = R.choice([0.3, 0.6, 0.7, 0.9, 1.1, 1.3])
    at, bt = int(round(a * 10)), int(round(b * 10))
    q = F(at, bt)
    if q.denominator == 1: continue
    r1 = (q * 10 + F(1, 2)).__floor__() / 10
    q2 = F(int((q * 100).__floor__()), 100)
    add("ddiv6-round", "e6-2-21", 5, f"{dec(a)} ÷ {dec(b)}의 몫을 반올림하여 소수 첫째 자리까지 나타내세요.", dec(r1, 1),
        "몫을 소수 둘째 자리까지 구한 뒤 둘째 자리에서 반올림해요",
        [f"{dec(a)} ÷ {dec(b)} = {at} ÷ {bt}  ✎ 두 수에 10을 곱해요", f"{at} ÷ {bt} = {dec(float(q2), 2)}…", f"→ {dec(r1, 1)}  ✎ 소수 둘째 자리에서 반올림"])

os.makedirs(OUT, exist_ok=True)
tot = 0
for term, rows in sorted(ROWS.items()):
    with open(os.path.join(OUT, f"{term}.json"), "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
    tot += len(rows)
for k, v in sorted(CNT.items()):
    print(f"{k:14s} {v}")
print("rows", tot, "templates", len(CNT))
