# 일차방정식의 활용 — 연산에서 활용까지 100 · 활용 12유형 × 100 (일반판 · 키위새판) — 권도예 학습지 생성방 2026-11-30
# 키위새판은 같은 수(같은 시드)로 이야기만 키위새 판으로 바꾼다.
from core import *
from math import gcd

def lcm(a, b):
    return a * b // gcd(a, b)

def nz(R, a, b):
    while True:
        v = R.randint(-b, b)
        if a <= abs(v) <= b:
            return v

def Jx(w, a, b):
    return J(w, a, b)

def make(key, title, short, stages, tips, note, gens, seed, kiwi):
    S = Set(key, title, short, stages, pp=10, tips=tips, note=note)
    R = rng(seed)
    for st in range(1, 6):
        g = gens[st]
        def one(g=g, st=st):
            r = g(R, kiwi)
            if not r:
                return
            q, ans, plan, lines, x = r[:5]
            lines = [dict(ln, s=re.sub(r"(^|[\s(:−+])1(x|\()", r"\1\2", ln["s"])) for ln in lines]
            ap = r[5] if len(r) > 5 else None
            omr = r[6] if len(r) > 6 else "num"
            S.add(st, q, ans, plan, lines, ap=ap, omr=omr, sub=({"x": x} if x is not None else None), key=q)
        fill(S, st, 20, one, tries=20000)
    return S

def ksel(kiwi):
    return (lambda a, b: b) if kiwi else (lambda a, b: a)

def solve_lines(a, c, x):
    """ax = c → x"""
    if a == 1:
        return [L(f"x = {N(x)}")]
    return [L(f"{mono(a, 'x', 1, True)} = {N(c)}"), L(f"x = {N(x)}")]

# ═════════════════════ 1. 수 ═════════════════════
def num_g(kiwi):
    K = ksel(kiwi)
    who = K("어떤 수", "키위새가 생각한 수")
    def s1(R, k):
        a, x, b = R.randint(2, 9), R.randint(2, 30), R.randint(1, 30)
        c = a * x + b
        q = K(f"어떤 수의 {a}배에 {J(b, '을', '를')} 더하면 {J(c, '이', '가')} 됩니다. 어떤 수를 구하세요.",
              f"키위새가 생각한 수의 {a}배에 {J(b, '을', '를')} 더했더니 {J(c, '이', '가')} 되었어요. 키위새가 생각한 수는?")
        return q, str(x), f"{J(who, '을', '를')} x로 놓고 식을 세워요", [L(f"{J(who, '을', '를')} x", memo=f"{a}배에 {b} 더하기"), L(f"{a}x + {b} = {c}"), L(f"{a}x = {c} − {b} = {c - b}"), L(f"x = {x}")], x
    def s2(R, k):
        a, c = R.randint(3, 9), R.randint(1, 8)
        if a <= c:
            return
        x, b = R.randint(2, 20), R.randint(1, 20)
        d = (a - c) * x - b
        if d <= 0:
            return
        q = K(f"어떤 수의 {a}배에서 {J(b, '을', '를')} 뺀 수는 어떤 수의 {c}배에 {J(d, '을', '를')} 더한 수와 같습니다. 어떤 수를 구하세요.",
              f"키위새가 생각한 수의 {a}배에서 {J(b, '을', '를')} 뺀 수와, 그 수의 {c}배에 {J(d, '을', '를')} 더한 수가 같아요. 키위새가 생각한 수는?")
        lines = [L(f"{a}x − {b} = {mono(c, 'x', 1, True)} + {d}"), L(f"{a}x − {mono(c, 'x', 1, True)} = {d} + {b}"), L(f"{mono(a - c, 'x', 1, True)} = {d + b}"), L(f"x = {x}")]
        return q, str(x), "x가 있는 항은 왼쪽, 수는 오른쪽으로 이항", lines, x
    def s3(R, k):
        kind = R.randint(0, 2)
        if kind == 0:
            m = R.randint(5, 60); s = 3 * m
            q = K(f"연속하는 세 자연수의 합이 {s}일 때, 가장 큰 수를 구하세요.",
                  f"키위새 세 마리가 먹은 키위 수는 연속하는 세 자연수이고, 모두 합하면 {s}개예요. 가장 많이 먹은 키위새는 몇 개를 먹었나요?")
            lines = [L("가운데 수를 x", memo="x − 1, x, x + 1"), L(f"(x − 1) + x + (x + 1) = {s}"), L(f"3x = {s}"), L(f"x = {m}"), L(f"가장 큰 수: {m} + 1 = {m + 1}")]
            return q, K(str(m + 1), f"{m + 1}개"), "가운데 수를 x로 놓으면 간단해요", lines, m, str(m + 1)
        if kind == 1:
            m = 2 * R.randint(3, 40); s = 2 * m + 2
            q = K(f"연속하는 두 짝수의 합이 {s}일 때, 작은 수를 구하세요.",
                  f"아기 키위새 두 마리의 둥지 번호는 연속하는 두 짝수이고, 합이 {s}예요. 작은 번호를 구하세요.")
            lines = [L("작은 짝수를 x", memo="다음 짝수는 x + 2"), L(f"x + (x + 2) = {s}"), L(f"2x = {s - 2}"), L(f"x = {m}")]
            return q, str(m), "연속하는 짝수는 2씩 차이", lines, m
        m = 2 * R.randint(3, 30) + 1; s = 3 * m
        q = K(f"연속하는 세 홀수의 합이 {s}일 때, 가장 작은 수를 구하세요.",
              f"키위새가 사흘 동안 먹은 키위 수는 연속하는 세 홀수이고, 모두 {s}개예요. 첫날 먹은 키위는 몇 개인가요?")
        lines = [L("가운데 홀수를 x", memo="x − 2, x, x + 2"), L(f"(x − 2) + x + (x + 2) = {s}"), L(f"3x = {s}"), L(f"x = {m}"), L(f"가장 작은 수: {m} − 2 = {m - 2}")]
        return q, K(str(m - 2), f"{m - 2}개"), "연속하는 홀수는 2씩 차이", lines, m, str(m - 2)
    def s4(R, k):
        t = R.randint(1, 8); o = R.randint(t + 1, 9); S_ = t + o; D = 9 * (o - t)
        q = K(f"각 자리 숫자의 합이 {S_}인 두 자리 자연수가 있습니다. 십의 자리 숫자와 일의 자리 숫자를 바꾼 수는 처음 수보다 {D} 큽니다. 처음 수를 구하세요.",
              f"키위새 집의 번지는 각 자리 숫자의 합이 {S_}인 두 자리 수예요. 두 숫자를 바꾸면 처음 번지보다 {D} 커져요. 처음 번지를 구하세요.")
        lines = [L("십의 자리 숫자 x", memo=f"일의 자리 숫자 {S_} − x"), L(f"10({S_} − x) + x = 10x + ({S_} − x) + {D}"),
                 L(f"{10 * S_} − 9x = 9x + {S_ + D}"), L(f"{10 * S_ - S_ - D} = 18x"), L(f"x = {t}"), L(f"처음 수: 10 × {t} + {o} = {10 * t + o}")]
        return q, str(10 * t + o), "자리 숫자를 x로 놓고, 수는 10 × 십의 자리 + 일의 자리", lines, t, str(10 * t + o)
    def s5(R, k):
        kk, m, x = R.randint(2, 5), R.randint(1, 15), R.randint(3, 25)
        S_ = x + kk * x + m
        q = K(f"두 수의 합이 {S_}이고, 큰 수는 작은 수의 {kk}배보다 {m} 큽니다. 작은 수를 구하세요.",
              f"아빠 키위새와 아기 키위새가 먹은 키위는 모두 {S_}개예요. 아빠는 아기의 {kk}배보다 {m}개 더 먹었어요. 아기 키위새는 몇 개를 먹었나요?")
        lines = [L("작은 수 x", memo=f"큰 수 {kk}x + {m}"), L(f"x + ({kk}x + {m}) = {S_}"), L(f"{kk + 1}x = {S_ - m}"), L(f"x = {x}")]
        return q, K(str(x), f"{x}개"), "작은 수를 x로 놓고 큰 수를 x로 나타내요", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 2. 나이 ═════════════════════
def age_g(kiwi):
    K = ksel(kiwi)
    A, B = K("아버지", "아빠 키위새"), K("아들", "아기 키위새")
    def s1(R, k):
        F, s_, x = R.randint(30, 50), R.randint(3, 15), R.randint(2, 15)
        T = F + s_ + 2 * x
        q = K(f"현재 아버지는 {F}살, 아들은 {s_}살입니다. 두 사람의 나이의 합이 {T}살이 되는 것은 몇 년 후인가요?",
              f"아빠 키위새는 {F}살, 아기 키위새는 {s_}살이에요. 두 키위새 나이의 합이 {T}살이 되는 것은 몇 년 후일까요?")
        lines = [L("x년 후", memo=f"{A} {F} + x · {B} {s_} + x"), L(f"({F} + x) + ({s_} + x) = {T}"), L(f"2x = {T - F - s_}"), L(f"x = {x}")]
        return q, f"{x}년 후", "x년 후의 두 나이를 모두 x로 나타내요", lines, x, str(x)
    def s2(R, k):
        s_, kk, x = R.randint(4, 15), R.choice([2, 3]), R.randint(2, 20)
        F = kk * (s_ + x) - x
        if F - s_ < 20 or F > 60:
            return
        q = K(f"현재 아버지는 {F}살, 아들은 {s_}살입니다. 아버지의 나이가 아들의 나이의 {kk}배가 되는 것은 몇 년 후인가요?",
              f"아빠 키위새는 {F}살, 아기 키위새는 {s_}살이에요. 아빠 나이가 아기 나이의 {kk}배가 되는 것은 몇 년 후일까요?")
        lines = [L("x년 후", memo=f"{A} {F} + x · {B} {s_} + x"), L(f"{F} + x = {kk}({s_} + x)"), L(f"{F} + x = {kk * s_} + {kk}x"), L(f"{F - kk * s_} = {mono(kk - 1, 'x', 1, True)}")] + ([L(f"x = {x}")] if kk > 2 else [])
        return q, f"{x}년 후", "x년 뒤의 두 나이로 식을 세워요", lines, x, str(x)
    def s3(R, k):
        s_, kk, x = R.randint(10, 20), R.choice([3, 4, 5]), R.randint(1, 8)
        if s_ - x < 2:
            return
        F = kk * (s_ - x) + x
        if F - s_ < 20 or F > 60:
            return
        q = K(f"현재 어머니는 {F}살, 딸은 {s_}살입니다. 어머니의 나이가 딸의 나이의 {kk}배였던 것은 몇 년 전인가요?",
              f"엄마 키위새는 {F}살, 아기 키위새는 {s_}살이에요. 엄마 나이가 아기 나이의 {kk}배였던 것은 몇 년 전일까요?")
        lines = [L("x년 전", memo=f"{F} − x · {s_} − x"), L(f"{F} − x = {kk}({s_} − x)"), L(f"{F} − x = {kk * s_} − {kk}x"), L(f"{kk}x − x = {kk * s_} − {F}"), L(f"{kk - 1}x = {kk * s_ - F}"), L(f"x = {x}")]
        return q, f"{x}년 전", "x년 전에는 두 나이에서 x를 빼요", lines, x, str(x)
    def s4(R, k):
        x, D, n, kk = R.randint(5, 15), R.randint(22, 34), R.randint(1, 10), R.choice([2, 3])
        if x + D + n != kk * (x + n):
            # 맞추기: D = (kk-1)(x+n)
            D = (kk - 1) * (x + n)
            if not (20 <= D <= 40):
                return
        q = K(f"어머니는 딸보다 {D}살 많고, {n}년 후에는 어머니의 나이가 딸의 나이의 {kk}배가 됩니다. 현재 딸의 나이를 구하세요.",
              f"엄마 키위새는 아기 키위새보다 {D}살 많고, {n}년 후에는 엄마 나이가 아기 나이의 {kk}배가 돼요. 지금 아기 키위새는 몇 살일까요?")
        lines = [L("현재 딸의 나이 x" if not k else "현재 아기 나이 x", memo=f"{n}년 후 {x and ''}x + {n} · x + {D + n}"), L(f"x + {D + n} = {kk}(x + {n})"), L(f"x + {D + n} = {kk}x + {kk * n}"),
                 L(f"{D + n - kk * n} = {mono(kk - 1, 'x', 1, True)}")] + ([L(f"x = {x}")] if kk > 2 else [])
        return q, f"{x}살", "지금 나이를 x로, 나이 차는 그대로", lines, x, str(x)
    def s5(R, k):
        o, d, F = R.randint(8, 15), R.randint(2, 5), R.randint(36, 48)
        y = o - d
        x = F - o - y
        if not (2 <= x <= 30):
            return
        q = K(f"아버지는 {F}살, 형은 {o}살이고 동생은 형보다 {d}살 어립니다. 아버지의 나이가 형과 동생의 나이의 합과 같아지는 것은 몇 년 후인가요?",
              f"아빠 키위새는 {F}살, 형 키위새는 {o}살이고 동생 키위새는 형보다 {d}살 어려요. 아빠 나이가 형제 나이의 합과 같아지는 것은 몇 년 후일까요?")
        lines = [L("x년 후", memo=f"형 {o} + x · 동생 {y} + x"), L(f"{F} + x = ({o} + x) + ({y} + x)"), L(f"{F} + x = {o + y} + 2x"), L(f"x = {F} − {o + y} = {x}")]
        return q, f"{x}년 후", "x년 뒤에는 세 사람 모두 x살씩 더 먹어요", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 3. 개수·금액 ═════════════════════
def cnt_g(kiwi):
    K = ksel(kiwi)
    def s1(R, k):
        p1, p2 = R.choice([(500, 800), (300, 700), (600, 900), (400, 1000), (700, 1200), (200, 500)])
        n = R.randint(8, 20); x = R.randint(1, n - 1)
        T = p1 * x + p2 * (n - x)
        q = K(f"한 개에 {com(p1)}원인 사탕과 {com(p2)}원인 초콜릿을 합하여 {n}개 사고 {com(T)}원을 냈습니다. 사탕은 몇 개 샀나요?",
              f"키위새가 한 개에 {com(p1)}원인 키위와 {com(p2)}원인 망고를 합하여 {n}개 사고 {com(T)}원을 냈어요. 키위는 몇 개 샀나요?")
        lines = [L(K("사탕 x개", "키위 x개"), memo=f"나머지 {n} − x개"), L(f"{p1}x + {p2}({n} − x) = {T}"), L(f"{p1}x + {p2 * n} − {p2}x = {T}"), L(f"{N(p1 - p2)}x = {N(T - p2 * n)}"), L(f"x = {x}")]
        return q, f"{x}개", "개수를 x로 놓고 금액으로 식을 세워요", lines, x, str(x)
    def s2(R, k):
        n = R.randint(10, 30); x = R.randint(1, n - 1); Lg = 2 * x + 4 * (n - x)
        q = K(f"닭과 토끼가 모두 {n}마리 있고, 다리 수의 합은 {Lg}개입니다. 닭은 몇 마리인가요?",
              f"키위새와 거북이 모두 {n}마리 모여 있고, 다리 수의 합은 {Lg}개예요. 키위새는 몇 마리인가요?")
        lines = [L(K("닭 x마리", "키위새 x마리"), memo=f"다리 2개 · 나머지 {n} − x마리는 다리 4개"), L(f"2x + 4({n} − x) = {Lg}"), L(f"2x + {4 * n} − 4x = {Lg}"), L(f"−2x = {N(Lg - 4 * n)}"), L(f"x = {x}")]
        return q, f"{x}마리", "마리 수를 x로, 다리 수로 식을 세워요", lines, x, str(x)
    def s3(R, k):
        n = R.randint(8, 30); x = R.randint(1, n - 1); T = 500 * x + 100 * (n - x)
        q = K(f"100원짜리 동전과 500원짜리 동전이 모두 {n}개 있고, 금액의 합은 {com(T)}원입니다. 500원짜리 동전은 몇 개인가요?",
              f"키위새 저금통에 100원짜리와 500원짜리 동전이 모두 {n}개 있고, 합은 {com(T)}원이에요. 500원짜리 동전은 몇 개인가요?")
        lines = [L("500원짜리 x개", memo=f"100원짜리 {n} − x개"), L(f"500x + 100({n} − x) = {T}"), L(f"400x + {100 * n} = {T}"), L(f"400x = {T - 100 * n}"), L(f"x = {x}")]
        return q, f"{x}개", "동전 개수를 x로 놓고 금액의 합으로", lines, x, str(x)
    def s4(R, k):
        p1, p2 = R.choice([(800, 1200), (500, 900), (700, 1500), (600, 1000), (400, 700)])
        n = R.randint(4, 9); x = R.randint(1, n - 1)
        cost = p1 * x + p2 * (n - x); pay = 10000 * ((cost // 10000) + 1); c = pay - cost
        q = K(f"한 개에 {com(p1)}원인 연필과 {com(p2)}원인 볼펜을 합하여 {n}자루 사고 {com(pay)}원을 냈더니 거스름돈으로 {com(c)}원을 받았습니다. 연필은 몇 자루 샀나요?",
              f"키위새가 한 개에 {com(p1)}원인 키위 젤리와 {com(p2)}원인 키위 케이크를 합하여 {n}개 사고 {com(pay)}원을 냈더니 거스름돈 {com(c)}원을 받았어요. 젤리는 몇 개 샀나요?")
        lines = [L(K("연필 x자루", "젤리 x개"), memo=f"나머지 {n} − x"), L(f"{pay} − ({p1}x + {p2}({n} − x)) = {c}"), L(f"{p1}x + {p2 * n} − {p2}x = {pay - c}"), L(f"{N(p1 - p2)}x = {N(pay - c - p2 * n)}"), L(f"x = {x}")]
        return q, K(f"{x}자루", f"{x}개"), "낸 돈 − 물건값 = 거스름돈", lines, x, str(x)
    def s5(R, k):
        p1, p2 = R.choice([(1000, 500), (1200, 300), (800, 400), (1500, 600)])
        a, b = R.choice([2, 3]), R.randint(1, 3)
        x = R.randint(2, 9)
        T = p1 * x + p2 * (a * x - b)
        q = K(f"공책과 연필을 사는데, 연필은 공책의 {a}배보다 {b}자루 적게 샀습니다. 공책은 한 권에 {com(p1)}원, 연필은 한 자루에 {com(p2)}원이고 모두 {com(T)}원이었습니다. 공책은 몇 권 샀나요?",
              f"키위새가 리본과 방울을 샀어요. 방울은 리본의 {a}배보다 {b}개 적게 샀어요. 리본은 한 개에 {com(p1)}원, 방울은 한 개에 {com(p2)}원이고 모두 {com(T)}원이에요. 리본은 몇 개 샀나요?")
        lines = [L(K("공책 x권", "리본 x개"), memo=f"{a}x − {b}개"), L(f"{p1}x + {p2}({a}x − {b}) = {T}"), L(f"{p1 + p2 * a}x − {p2 * b} = {T}"), L(f"{p1 + p2 * a}x = {T + p2 * b}"), L(f"x = {x}")]
        return q, K(f"{x}권", f"{x}개"), "한 쪽을 x로, 다른 쪽을 x의 식으로", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 4. 과부족 ═════════════════════
def share_g(kiwi):
    K = ksel(kiwi)
    P_, I_ = K("학생", "아기 키위새"), K("사탕", "키위")
    def s1(R, k):
        a, b = R.randint(2, 6), R.randint(3, 8)
        if b <= a:
            return
        x = R.randint(5, 25); r = R.randint(1, 12); s = (b - a) * x - r
        if s <= 0:
            return
        q = K(f"학생들에게 사탕을 {a}개씩 나누어 주면 {r}개가 남고, {b}개씩 나누어 주면 {s}개가 모자랍니다. 학생은 몇 명인가요?",
              f"아기 키위새들에게 키위를 {a}개씩 나누어 주면 {r}개가 남고, {b}개씩 나누어 주면 {s}개가 모자라요. 아기 키위새는 몇 마리인가요?")
        lines = [L(f"{P_} x" + K("명", "마리"), memo=f"{I_} 수는 어느 방법이든 같아요"), L(f"{a}x + {r} = {b}x − {s}"), L(f"{a}x − {b}x = −{s} − {r}"), L(f"{N(a - b)}x = {N(-s - r)}"), L(f"x = {x}")]
        return q, K(f"{x}명", f"{x}마리"), "나누는 방법이 달라도 전체 개수는 같아요", lines, x, str(x)
    def s2(R, k):
        a, b = R.randint(3, 7), R.randint(4, 9)
        if b <= a:
            return
        x = R.randint(5, 20); r = R.randint(1, 10); s = (b - a) * x - r
        if s <= 0:
            return
        tot = a * x + r
        q = K(f"귤을 학생들에게 {a}개씩 나누어 주면 {r}개가 남고, {b}개씩 나누어 주면 {s}개가 모자랍니다. 귤은 모두 몇 개인가요?",
              f"키위새가 친구들에게 키위를 {a}개씩 나누어 주면 {r}개가 남고, {b}개씩 나누어 주면 {s}개가 모자라요. 키위는 모두 몇 개인가요?")
        lines = [L(K("학생 x명", "친구 x마리")), L(f"{a}x + {r} = {b}x − {s}"), L(f"{N(a - b)}x = {N(-s - r)}"), L(f"x = {x}"), L(f"전체: {a} × {x} + {r} = {tot}")]
        return q, f"{tot}개", "먼저 사람 수를 x로 구하고 전체 개수를 계산", lines, x, str(tot)
    def s3(R, k):
        a, b = R.randint(3, 5), R.randint(5, 8)
        if b <= a:
            return
        x, r, c, d = R.randint(6, 20), R.randint(2, 9), R.randint(1, 4), R.randint(1, 3)
        if c >= b:
            return
        # a x + r = b (x − d − 1) + c
        if a * x + r != b * (x - d - 1) + c:
            r = b * (x - d - 1) + c - a * x
            if not (1 <= r <= 15):
                return
        q = K(f"긴 의자에 학생들이 앉는데, 한 의자에 {a}명씩 앉으면 {r}명이 앉지 못하고, {b}명씩 앉으면 마지막 의자에는 {c}명만 앉고 빈 의자가 {d}개 남습니다. 의자는 몇 개인가요?",
              f"긴 나뭇가지에 아기 키위새들이 앉아요. 한 가지에 {a}마리씩 앉으면 {r}마리가 못 앉고, {b}마리씩 앉으면 마지막 가지에는 {c}마리만 앉고 빈 가지가 {d}개 남아요. 나뭇가지는 몇 개인가요?")
        lines = [L(K("의자 x개", "나뭇가지 x개"), memo=f"꽉 찬 것 x − {d + 1}개 + {c}" + K("명", "마리")), L(f"{a}x + {r} = {b}(x − {d + 1}) + {c}"), L(f"{a}x + {r} = {b}x − {b * (d + 1) - c}"),
                 L(f"{N(a - b)}x = {N(-(b * (d + 1) - c) - r)}"), L(f"x = {x}")]
        return q, f"{x}개", "꽉 찬 의자 수에 주의해서 사람 수를 두 가지로", lines, x, str(x)
    def s4(R, k):
        a, b = R.randint(3, 6), R.randint(4, 8)
        if b <= a:
            return
        x, s = R.randint(5, 15), R.randint(1, 3)
        r = b * (x - s) - a * x
        if not (1 <= r <= 20):
            return
        q = K(f"캠프에서 텐트 한 개에 {a}명씩 자면 {r}명이 잘 곳이 없고, {b}명씩 자면 텐트가 {s}개 남습니다. 텐트는 몇 개인가요?",
              f"키위새 캠프에서 둥지 한 개에 {a}마리씩 자면 {r}마리가 잘 곳이 없고, {b}마리씩 자면 둥지가 {s}개 남아요. 둥지는 몇 개인가요?")
        lines = [L(K("텐트 x개", "둥지 x개"), memo=f"{b}" + K("명", "마리") + f"씩이면 x − {s}개만 씀"), L(f"{a}x + {r} = {b}(x − {s})"), L(f"{a}x + {r} = {b}x − {b * s}"), L(f"{N(a - b)}x = {N(-b * s - r)}"), L(f"x = {x}")]
        return q, f"{x}개", "남는 텐트는 x에서 빼요", lines, x, str(x)
    def s5(R, k):
        a, b = R.randint(3, 6), R.randint(4, 9)
        if b <= a:
            return
        x, c = R.randint(5, 20), R.randint(1, 3)
        if c >= b:
            return
        r = b * (x - 1) + c - a * x
        if not (1 <= r <= 20):
            return
        tot = a * x + r
        q = K(f"사탕을 한 사람에게 {a}개씩 주면 {r}개가 남고, {b}개씩 주면 마지막 한 사람은 {c}개만 받습니다. 사람은 몇 명인가요?",
              f"산타 모자를 쓴 키위새가 선물 사탕을 한 마리에게 {a}개씩 주면 {r}개가 남고, {b}개씩 주면 마지막 한 마리는 {c}개만 받아요. 선물을 받는 키위새는 몇 마리인가요?")
        lines = [L(K("사람 x명", "키위새 x마리"), memo=f"{b}개씩 받는 것은 x − 1" + K("명", "마리")), L(f"{a}x + {r} = {b}(x − 1) + {c}"), L(f"{a}x + {r} = {b}x − {b - c}"), L(f"{N(a - b)}x = {N(-(b - c) - r)}"), L(f"x = {x}")]
        return q, K(f"{x}명", f"{x}마리"), "마지막 한 사람만 덜 받는 것을 식에", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 5. 거리·속력·시간 ═════════════════════
def spd_g(kiwi):
    K = ksel(kiwi)
    def s1(R, k):
        a, b = R.choice([(2, 3), (3, 4), (4, 6), (3, 6), (4, 5), (2, 4), (5, 10), (6, 12)])
        m = lcm(a, b); x = m * R.randint(1, 3); T = Fr(x, a) + Fr(x, b)
        if T.denominator != 1:
            return
        T = int(T)
        q = K(f"두 지점 사이를 갈 때는 시속 {a} km, 올 때는 시속 {b} km로 걸었더니 모두 {T}시간이 걸렸습니다. 두 지점 사이의 거리는 몇 km인가요?",
              f"키위새가 숲속 샘물까지 갈 때는 시속 {a} km, 돌아올 때는 시속 {b} km로 걸었더니 모두 {T}시간이 걸렸어요. 샘물까지 거리는 몇 km인가요?")
        lines = [L("거리 x km", memo="시간 = 거리 ÷ 속력"), L(f"{{x/{a}}} + {{x/{b}}} = {T}"), L(f"양변 × {m}: {m // a}x + {m // b}x = {T * m}"), L(f"{m // a + m // b}x = {T * m}"), L(f"x = {x}")]
        return q, f"{x} km", "갈 때 시간 + 올 때 시간 = 전체 시간", lines, x, str(x)
    def s2(R, k):
        a, b = R.choice([(4, 6), (3, 6), (2, 4), (4, 8), (6, 12), (3, 5), (5, 10)])
        x = lcm(a, b) * R.randint(1, 2); y = lcm(a, b) * R.randint(1, 3)
        D = x + y; T = Fr(x, a) + Fr(y, b)
        if T.denominator != 1:
            return
        T = int(T)
        m = lcm(a, b)
        q = K(f"{D} km 떨어진 곳에 가는데, 처음에는 시속 {a} km로 걷다가 도중에 시속 {b} km로 뛰어갔더니 {T}시간이 걸렸습니다. 걸어간 거리는 몇 km인가요?",
              f"키위새가 {D} km 떨어진 할머니 둥지에 가는데, 처음에는 시속 {a} km로 걷다가 도중에 시속 {b} km로 달렸더니 {T}시간이 걸렸어요. 걸어간 거리는 몇 km인가요?")
        lines = [L("걸은 거리 x km", memo=f"뛴 거리 {D} − x"), L(f"{{x/{a}}} + {{{D} − x/{b}}} = {T}"), L(f"양변 × {m}: {m // a}x + {m // b}({D} − x) = {T * m}"), L(f"{m // a - m // b}x = {T * m - m // b * D}"), L(f"x = {x}")]
        return q, f"{x} km", "걸은 거리를 x, 나머지를 전체 − x", lines, x, str(x)
    def s3(R, k):
        a, b = R.choice([(60, 80), (50, 75), (60, 90), (40, 60), (50, 100), (70, 105), (80, 120)])
        t = R.randint(3, 15); x = Fr(a * t, b - a)
        if x.denominator != 1:
            return
        x = int(x)
        q = K(f"동생이 집에서 분속 {a} m로 학교를 향해 출발한 지 {t}분 후에 형이 분속 {b} m로 따라갔습니다. 형은 출발한 지 몇 분 후에 동생을 만나나요?",
              f"아기 키위새가 분속 {a} m로 둥지를 떠난 지 {t}분 후에 아빠 키위새가 분속 {b} m로 뒤따라갔어요. 아빠는 출발한 지 몇 분 후에 아기를 만날까요?")
        lines = [L("형이 출발한 지 x분 후" if not k else "아빠가 출발한 지 x분 후", memo=f"앞선 쪽은 x + {t}분 걸음"), L(f"{b}x = {a}(x + {t})"), L(f"{b}x = {a}x + {a * t}"), L(f"{b - a}x = {a * t}"), L(f"x = {x}")]
        return q, f"{x}분 후", "만날 때 두 사람이 간 거리가 같아요", lines, x, str(x)
    def s4(R, k):
        a, b = R.choice([(50, 70), (60, 90), (40, 80), (70, 80), (55, 65), (45, 75), (60, 100)])
        x = R.randint(5, 30); D = (a + b) * x
        q = K(f"{com(D)} m 떨어진 두 지점에서 수빈이는 분속 {a} m, 지호는 분속 {b} m로 마주 보고 동시에 출발했습니다. 두 사람은 몇 분 후에 만나나요?",
              f"{com(D)} m 떨어진 두 둥지에서 키위새 두 마리가 분속 {a} m, 분속 {b} m로 마주 보고 동시에 출발했어요. 몇 분 후에 만날까요?")
        lines = [L("x분 후", memo="두 사람이 간 거리의 합 = 전체 거리"), L(f"{a}x + {b}x = {D}"), L(f"{a + b}x = {D}"), L(f"x = {x}")]
        return q, f"{x}분 후", "마주 보고 가면 간 거리를 더해요", lines, x, str(x)
    def s5(R, k):
        v, t = R.choice([20, 25, 30, 40]), R.randint(20, 60)
        x = R.choice([100, 120, 150, 160, 180, 200, 240, 250]); Lb = v * t - x
        if Lb < 200:
            return
        q = K(f"초속 {v} m로 달리는 기차가 길이 {Lb} m인 다리를 완전히 지나는 데 {t}초가 걸렸습니다. 기차의 길이는 몇 m인가요?",
              f"키위새들이 탄 크리스마스 기차가 초속 {v} m로 달려 길이 {Lb} m인 다리를 완전히 지나는 데 {t}초가 걸렸어요. 기차의 길이는 몇 m인가요?")
        lines = [L("기차 길이 x m", memo="완전히 지나려면 다리 + 기차 길이만큼"), L(f"{Lb} + x = {v} × {t}"), L(f"{Lb} + x = {v * t}"), L(f"x = {v * t} − {Lb} = {x}")]
        return q, f"{x} m", "달린 거리 = 다리 길이 + 기차 길이", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 6. 농도 ═════════════════════
def salt_g(kiwi):
    K = ksel(kiwi)
    W, Sa = K("소금물", "설탕물"), K("소금", "설탕")
    def s1(R, k):
        a, b = R.choice([(10, 8), (12, 8), (15, 10), (20, 16), (10, 5), (12, 9), (9, 6), (8, 5)])
        m = R.choice([100, 150, 200, 250, 300, 400, 500, 600])
        if (m * (a - b)) % b:
            return
        x = m * (a - b) // b
        q = K(f"{a}%의 소금물 {m} g에 물을 더 넣어 {b}%의 소금물을 만들려고 합니다. 물을 몇 g 넣어야 하나요?",
              f"키위새 카페의 {a}% 설탕물 {m} g에 물을 더 넣어 {b}% 설탕물을 만들려고 해요. 물을 몇 g 넣어야 할까요?")
        lines = [L("넣는 물 x g", memo=f"{Sa}의 양은 그대로"), L(f"{{{a}/100}} × {m} = {{{b}/100}} × ({m} + x)"), L(f"{a * m} = {b}({m} + x)"), L(f"{a * m} = {b * m} + {b}x"), L(f"x = {x}")]
        return q, f"{x} g", f"물을 넣어도 {Sa}의 양은 변하지 않아요", lines, x, str(x)
    def s2(R, k):
        a, b = R.choice([(8, 10), (6, 8), (12, 15), (4, 5), (9, 12), (10, 12), (6, 10)])
        m = R.choice([100, 200, 300, 400, 500, 600])
        if (m * (b - a)) % b:
            return
        x = m * (b - a) // b
        q = K(f"{a}%의 소금물 {m} g에서 물을 증발시켜 {b}%의 소금물을 만들려고 합니다. 물을 몇 g 증발시켜야 하나요?",
              f"{a}% 설탕물 {m} g을 키위새가 끓여서 물을 증발시켜 {b}% 설탕물로 만들려고 해요. 물을 몇 g 증발시켜야 할까요?")
        lines = [L("증발시킬 물 x g", memo=f"{Sa}의 양은 그대로"), L(f"{{{a}/100}} × {m} = {{{b}/100}} × ({m} − x)"), L(f"{a * m} = {b}({m} − x)"), L(f"{b}x = {b * m - a * m}"), L(f"x = {x}")]
        return q, f"{x} g", "증발해도 녹아 있는 양은 그대로", lines, x, str(x)
    def s3(R, k):
        a, b = R.choice([(10, 20), (5, 24), (10, 25), (4, 20), (8, 20), (12, 20), (6, 20)])
        m = R.choice([100, 150, 200, 240, 300, 400, 450, 600])
        if (m * (b - a)) % (100 - b):
            return
        x = m * (b - a) // (100 - b)
        q = K(f"{a}%의 소금물 {m} g에 소금을 더 넣어 {b}%의 소금물을 만들려고 합니다. 소금을 몇 g 넣어야 하나요?",
              f"{a}% 설탕물 {m} g에 키위새가 설탕을 더 넣어 {b}% 설탕물을 만들려고 해요. 설탕을 몇 g 넣어야 할까요?")
        lines = [L(f"넣는 {Sa} x g", memo=f"{W}의 양도 x g 늘어요"), L(f"{{{a}/100}} × {m} + x = {{{b}/100}} × ({m} + x)"), L(f"{a * m} + 100x = {b}({m} + x)"), L(f"{100 - b}x = {b * m - a * m}"), L(f"x = {x}")]
        return q, f"{x} g", f"{Sa}을(를) 넣으면 {Sa}의 양과 전체 양이 함께 늘어요", lines, x, str(x)
    def s4(R, k):
        a, b, c = R.choice([(10, 4, 6), (12, 6, 8), (15, 5, 9), (8, 3, 5), (10, 5, 8), (12, 4, 9), (14, 6, 10)])
        m = R.choice([100, 150, 200, 300, 400, 500, 600])
        if (m * (a - c)) % (c - b):
            return
        x = m * (a - c) // (c - b)
        q = K(f"{a}%의 소금물 {m} g과 {b}%의 소금물을 섞어 {c}%의 소금물을 만들었습니다. {b}%의 소금물을 몇 g 섞었나요?",
              f"키위새가 {a}% 설탕물 {m} g과 {b}% 설탕물을 섞어 {c}% 설탕물을 만들었어요. {b}% 설탕물은 몇 g 섞었을까요?")
        lines = [L(f"{b}% {W} x g", memo=f"섞기 전 {Sa}의 합 = 섞은 뒤 {Sa}"), L(f"{{{a}/100}} × {m} + {{{b}/100}}x = {{{c}/100}} × ({m} + x)"), L(f"{a * m} + {b}x = {c * m} + {c}x"), L(f"{c - b}x = {a * m - c * m}"), L(f"x = {x}")]
        return q, f"{x} g", f"두 {W}의 {Sa}을(를) 더해요", lines, x, str(x)
    def s5(R, k):
        a, b = R.choice([(10, 8), (12, 9), (15, 12), (20, 15), (8, 6), (10, 6), (16, 12)])
        m = R.choice([100, 200, 300, 400, 500, 600])
        if (m * (a - b)) % a:
            return
        x = m * (a - b) // a
        q = K(f"{a}%의 소금물 {m} g에서 소금물을 조금 퍼내고, 퍼낸 만큼 물을 넣었더니 {b}%의 소금물이 되었습니다. 퍼낸 소금물은 몇 g인가요?",
              f"{a}% 설탕물 {m} g에서 키위새가 조금 마시고, 마신 만큼 물을 채웠더니 {b}% 설탕물이 되었어요. 키위새가 마신 설탕물은 몇 g일까요?")
        lines = [L(f"퍼낸 양 x g", memo=f"남은 {W} {m} − x g, 물을 채워 다시 {m} g"), L(f"{{{a}/100}} × ({m} − x) = {{{b}/100}} × {m}"), L(f"{a}({m} − x) = {b * m}"), L(f"{a}x = {a * m - b * m}"), L(f"x = {x}")]
        return q, f"{x} g", f"퍼내면 {Sa}도 줄고, 물을 넣으면 전체만 회복", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 7. 원가·정가 ═════════════════════
def price_g(kiwi):
    K = ksel(kiwi)
    def s1(R, k):
        p = R.choice([10, 20, 25, 30, 40, 50]); x = 100 * R.randint(5, 60)
        P = x * (100 + p) // 100
        if x * (100 + p) % 100:
            return
        q = K(f"어떤 물건의 원가에 {p}%의 이익을 붙여 정가를 {com(P)}원으로 정했습니다. 이 물건의 원가를 구하세요.",
              f"키위새 가게에서 키위 잼의 원가에 {p}%의 이익을 붙여 정가를 {com(P)}원으로 정했어요. 키위 잼의 원가는 얼마인가요?")
        lines = [L("원가 x원", memo=f"정가 = 원가 × (1 + {{{p}/100}})"), L(f"x × {{{100 + p}/100}} = {P}"), L(f"{100 + p}x = {P * 100}"), L(f"x = {x}")]
        return q, f"{com(x)}원", "원가를 x로, 이익을 붙이면 원가의 몇 %", lines, x, str(x)
    def s2(R, k):
        a = R.choice([20, 25, 30, 40, 50]); x = 100 * R.randint(10, 80); d = 100 * R.randint(1, 10)
        e = x * a // 100 - d
        if x * a % 100 or e <= 0:
            return
        q = K(f"원가에 {a}%의 이익을 붙여 정가를 정한 물건을 정가에서 {com(d)}원 할인하여 팔았더니 {com(e)}원의 이익이 생겼습니다. 이 물건의 원가를 구하세요.",
              f"키위새가 원가에 {a}% 이익을 붙여 정한 정가에서 {com(d)}원을 깎아 키위 케이크를 팔았더니 {com(e)}원이 남았어요. 케이크의 원가는?")
        lines = [L("원가 x원", memo=f"판매가 = 정가 − {d}"), L(f"{{{100 + a}/100}}x − {d} = x + {e}"), L(f"{{{a}/100}}x = {d + e}"), L(f"x = {x}")]
        return q, f"{com(x)}원", "판매가 − 원가 = 이익", lines, x, str(x)
    def s3(R, k):
        P = 1000 * R.randint(2, 30); x = R.choice([10, 15, 20, 25, 30, 40, 50])
        Sv = P * (100 - x) // 100
        if P * (100 - x) % 100:
            return
        q = K(f"정가가 {com(P)}원인 물건을 할인하여 {com(Sv)}원에 팔았습니다. 정가의 몇 %를 할인했나요?",
              f"정가가 {com(P)}원인 키위 인형을 크리스마스 할인으로 {com(Sv)}원에 팔았어요. 정가의 몇 %를 할인했을까요?")
        lines = [L("x% 할인", memo=f"판매가 = 정가 × (1 − {{x/100}})"), L(f"{P} × {{100 − x/100}} = {Sv}"), L(f"{P // 100}(100 − x) = {Sv}"), L(f"100 − x = {Sv * 100 // P}"), L(f"x = {x}")]
        return q, f"{x}%", "할인한 비율을 x %로", lines, x, str(x)
    def s4(R, k):
        a, b = R.choice([(20, 10), (25, 20), (30, 10), (40, 25), (50, 20), (20, 5), (30, 20)])
        x = 1000 * R.randint(1, 20)
        e = Fr(x * (100 + a) * (100 - b), 10000) - x
        if e.denominator != 1 or e <= 0:
            return
        e = int(e)
        m = (100 + a) * (100 - b)
        q = K(f"원가에 {a}%의 이익을 붙여 정가를 정하고, 정가에서 {b}%를 할인하여 팔았더니 {com(e)}원의 이익이 생겼습니다. 원가를 구하세요.",
              f"키위새가 장난감 원가에 {a}% 이익을 붙여 정가를 정하고, 정가에서 {b}% 할인해 팔았더니 {com(e)}원이 남았어요. 원가는?")
        lines = [L("원가 x원", memo=f"판매가 = x × {{{100 + a}/100}} × {{{100 - b}/100}}"), L(f"{N(Fr(m, 10000))}x − x = {e}"), L(f"{N(Fr(m - 10000, 10000))}x = {e}"), L(f"x = {x}")]
        return q, f"{com(x)}원", "이익률 → 할인율 순서로 곱해요", lines, x, str(x)
    def s5(R, k):
        c = 100 * R.choice([10, 20, 30, 40, 50]); a = R.choice([20, 30, 40, 50]); n = R.choice([20, 30, 40, 50]); d = 100 * R.randint(1, 5)
        P = c * (100 + a) // 100
        x = R.randint(5, n - 5)
        E = P * x + (P - d) * (n - x) - n * c
        if E <= 0:
            return
        q = K(f"한 개에 {com(c)}원인 물건을 {n}개 사서, 원가에 {a}%의 이익을 붙인 정가로 몇 개를 팔고 나머지는 정가에서 {com(d)}원씩 할인해 모두 팔았더니 이익이 {com(E)}원이었습니다. 정가로 판 물건은 몇 개인가요?",
              f"키위새가 한 개 {com(c)}원인 키위 쿠키를 {n}개 사서, {a}% 이익을 붙인 정가로 몇 개를 팔고 나머지는 {com(d)}원씩 깎아 다 팔았더니 이익이 {com(E)}원이었어요. 정가로 판 쿠키는 몇 개?")
        lines = [L("정가로 판 것 x개", memo=f"정가 {c} × {{{100 + a}/100}} = {P}"), L(f"{P}x + {P - d}({n} − x) − {n * c} = {E}"), L(f"{d}x + {(P - d) * n - n * c} = {E}"), L(f"{d}x = {E - (P - d) * n + n * c}"), L(f"x = {x}")]
        return q, f"{x}개", "번 돈 전체 − 산 값 전체 = 이익", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 8. 일의 양 ═════════════════════
def work_g(kiwi):
    K = ksel(kiwi)
    A, B = K("민수", "아빠 키위새"), K("지영", "엄마 키위새")
    job = K("어떤 일", "둥지 짓기")
    PAIRS = [(3, 6, 2), (4, 12, 3), (6, 12, 4), (10, 15, 6), (12, 24, 8), (6, 3, 2), (12, 4, 3), (20, 30, 12), (15, 10, 6), (8, 24, 6), (6, 30, 5), (18, 9, 6)]
    def s1(R, k):
        a, b, x = R.choice(PAIRS)
        t = R.choice([1, 1, 2, 3])
        a, b, x = a * t, b * t, x * t
        if R.random() < 0.5:
            a, b = b, a
        m = lcm(a, b)
        q = K(f"어떤 일을 {A}가 혼자 하면 {a}일, {B}이 혼자 하면 {b}일이 걸립니다. 두 사람이 함께 하면 며칠이 걸리나요?",
              f"둥지 짓기를 아빠 키위새가 혼자 하면 {a}일, 엄마 키위새가 혼자 하면 {b}일이 걸려요. 둘이 함께 하면 며칠이 걸릴까요?")
        lines = [L("전체 일의 양 1", memo=f"하루에 {{1/{a}}}, {{1/{b}}}"), L(f"{{x/{a}}} + {{x/{b}}} = 1"), L(f"양변 × {m}: {m // a}x + {m // b}x = {m}"), L(f"{m // a + m // b}x = {m}"), L(f"x = {x}")]
        return q, f"{x}일", "전체 일을 1로, 하루에 하는 양을 분수로", lines, x, str(x)
    def s2(R, k):
        a, b = R.choice([(6, 12), (8, 12), (10, 15), (12, 18), (6, 9), (9, 12), (10, 20), (12, 16), (15, 20), (20, 30)])
        if R.random() < 0.5:
            a, b = b, a
        t = R.randint(1, a - 1); x = Fr(b) * (1 - Fr(t, a))
        if x.denominator != 1:
            return
        x = int(x); m = lcm(a, b)
        q = K(f"어떤 일을 {A}가 혼자 하면 {a}일, {B}이 혼자 하면 {b}일이 걸립니다. {A}가 {t}일 동안 하고 나머지를 {B}이 끝냈다면 {B}은 며칠 동안 일했나요?",
              f"둥지 짓기를 아빠 키위새는 {a}일, 엄마 키위새는 {b}일 만에 혼자 끝낼 수 있어요. 아빠가 {t}일 동안 짓고 나머지를 엄마가 끝냈다면, 엄마는 며칠 동안 지었을까요?")
        lines = [L(f"{B}이 일한 날 x일" if not k else "엄마가 지은 날 x일"), L(f"{{{t}/{a}}} + {{x/{b}}} = 1"), L(f"양변 × {m}: {m // a * t} + {m // b}x = {m}"), L(f"{m // b}x = {m - m // a * t}"), L(f"x = {x}")]
        return q, f"{x}일", "두 사람이 한 일의 양을 더하면 1", lines, x, str(x)
    def s3(R, k):
        a, b = R.choice([(6, 12), (8, 24), (10, 15), (12, 24), (9, 18), (6, 18), (10, 30), (12, 18), (15, 30), (20, 30)])
        if R.random() < 0.5:
            a, b = b, a
        t = R.randint(1, 6); x = Fr(a) * (1 - Fr(t, a) - Fr(t, b))
        if x.denominator != 1 or x <= 0:
            return
        x = int(x); m = lcm(a, b)
        q = K(f"어떤 일을 {A}가 혼자 하면 {a}일, {B}이 혼자 하면 {b}일이 걸립니다. 두 사람이 함께 {t}일 동안 하다가 나머지를 {A}가 혼자 끝냈습니다. {A}가 혼자 일한 날은 며칠인가요?",
              f"아빠 키위새는 {a}일, 엄마 키위새는 {b}일 만에 둥지를 혼자 지을 수 있어요. 둘이 {t}일 동안 함께 짓다가 나머지는 아빠가 혼자 지었어요. 아빠가 혼자 지은 날은 며칠인가요?")
        lines = [L("혼자 일한 날 x일"), L(f"{{{t}/{a}}} + {{{t}/{b}}} + {{x/{a}}} = 1"), L(f"양변 × {m}: {m // a * t} + {m // b * t} + {m // a}x = {m}"), L(f"{m // a}x = {m - m // a * t - m // b * t}"), L(f"x = {x}")]
        return q, f"{x}일", "함께 한 양 + 혼자 한 양 = 1", lines, x, str(x)
    def s4(R, k):
        a, b = R.choice([(2, 3), (3, 4), (4, 6), (3, 6), (4, 5), (6, 8), (5, 6), (6, 9), (4, 12), (2, 6), (3, 12), (5, 20)])
        sc = R.choice([1, 2, 3]); a, b = a * sc, b * sc
        un = R.choice(["시간", "분"])
        x = Fr(a * b, b - a)
        if x.denominator != 1:
            return
        x = int(x); m = lcm(a, b)
        q = K(f"빈 물탱크를 A관으로 가득 채우는 데 {a}{un}, 가득 찬 물탱크를 B관으로 비우는 데 {b}{un}이 걸립니다. 빈 물탱크에 두 관을 동시에 열면 가득 차는 데 몇 {un}이 걸리나요?",
              f"키위새 연못을 A관으로 가득 채우는 데 {a}{un}, 가득 찬 연못을 B관으로 비우는 데 {b}{un}이 걸려요. 빈 연못에 두 관을 동시에 열면 가득 차는 데 몇 {un}이 걸릴까요?")
        lines = [L(f"x{un}", memo="채우는 양 − 빠지는 양 = 1"), L(f"{{x/{a}}} − {{x/{b}}} = 1"), L(f"양변 × {m}: {m // a}x − {m // b}x = {m}"), L(f"{m // a - m // b}x = {m}"), L(f"x = {x}")]
        return q, f"{x}{un}", "빼는 관은 빼요", lines, x, str(x)
    def s5(R, k):
        a, b, c, x = R.choice([(4, 6, 12, 2), (6, 10, 15, 3), (10, 15, 30, 5), (12, 18, 36, 6), (8, 12, 24, 4), (6, 9, 18, 3), (3, 6, 6, 1.5), (20, 30, 60, 10), (16, 24, 48, 8)])
        if not float(x).is_integer():
            return
        sc = R.choice([1, 2, 3]); x = int(x) * sc
        abc = [a * sc, b * sc, c * sc]; R.shuffle(abc); a, b, c = abc
        m = lcm(lcm(a, b), c)
        q = K(f"어떤 일을 A, B, C가 혼자 하면 각각 {a}일, {b}일, {c}일이 걸립니다. 세 사람이 함께 하면 며칠이 걸리나요?",
              f"아빠·엄마·형 키위새가 혼자 둥지를 지으면 각각 {a}일, {b}일, {c}일이 걸려요. 셋이 함께 지으면 며칠이 걸릴까요?")
        lines = [L("x일"), L(f"{{x/{a}}} + {{x/{b}}} + {{x/{c}}} = 1"), L(f"양변 × {m}: {m // a}x + {m // b}x + {m // c}x = {m}"), L(f"{m // a + m // b + m // c}x = {m}"), L(f"x = {x}")]
        return q, f"{x}일", "세 사람이 하루에 하는 양을 모두 더해요", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 9. 도형 ═════════════════════
def shape_g(kiwi):
    K = ksel(kiwi)
    def s1(R, k):
        x, d = R.randint(3, 25), R.randint(1, 12); P = 2 * (2 * x + d)
        q = K(f"가로의 길이가 세로의 길이보다 {d} cm 긴 직사각형의 둘레의 길이가 {P} cm입니다. 세로의 길이를 구하세요.",
              f"키위새가 직사각형 모양 텃밭에 울타리를 쳤어요. 가로가 세로보다 {d} m 길고 울타리 길이(둘레)가 {P} m예요. 세로는 몇 m인가요?")
        lines = [L("세로 x", memo=f"가로 x + {d}"), L(f"2(x + x + {d}) = {P}"), L(f"4x + {2 * d} = {P}"), L(f"4x = {P - 2 * d}"), L(f"x = {x}")]
        return q, K(f"{x} cm", f"{x} m"), "둘레 = 2 × (가로 + 세로)", lines, x, str(x)
    def s2(R, k):
        a, b, d = R.randint(4, 20), R.randint(4, 20), R.randint(1, 3)
        if b <= d or (a * d) % (b - d):
            return
        x = a * d // (b - d)
        if x > 40:
            return
        q = K(f"가로 {a} cm, 세로 {b} cm인 직사각형에서 가로를 x cm 늘이고 세로를 {d} cm 줄였더니 넓이가 처음과 같았습니다. x의 값을 구하세요.",
              f"가로 {a} m, 세로 {b} m인 키위새 놀이터에서 가로를 x m 늘이고 세로를 {d} m 줄였더니 넓이가 처음과 같았어요. x의 값은?")
        lines = [L("처음 넓이 = 바뀐 넓이"), L(f"({a} + x) × {b - d} = {a} × {b}"), L(f"{a * (b - d)} + {b - d}x = {a * b}"), L(f"{b - d}x = {a * b - a * (b - d)}"), L(f"x = {x}")]
        return q, str(x), "바뀐 직사각형의 넓이를 x로", lines, x
    def s3(R, k):
        x, p = R.randint(3, 15), R.randint(1, 6); P = x + (x + p) + 2 * x
        if not (2 * x < x + (x + p)):
            return
        q = K(f"삼각형의 두 번째 변은 첫 번째 변보다 {p} cm 길고, 세 번째 변은 첫 번째 변의 2배입니다. 둘레의 길이가 {P} cm일 때 첫 번째 변의 길이를 구하세요.",
              f"키위새가 삼각형 모양 깃발을 만들었어요. 두 번째 변은 첫 번째 변보다 {p} cm 길고, 세 번째 변은 첫 번째 변의 2배예요. 둘레가 {P} cm일 때 첫 번째 변은 몇 cm?")
        lines = [L("첫 번째 변 x", memo=f"x + {p}, 2x"), L(f"x + (x + {p}) + 2x = {P}"), L(f"4x = {P - p}"), L(f"x = {x}")]
        return q, f"{x} cm", "세 변을 모두 x로 나타내 더해요", lines, x, str(x)
    def s4(R, k):
        x, d, h = R.randint(2, 15), R.randint(1, 10), 2 * R.randint(2, 8)
        A = (2 * x + d) * h // 2
        q = K(f"아랫변의 길이가 윗변의 길이보다 {d} cm 긴 사다리꼴의 높이가 {h} cm이고 넓이가 {A} cm²입니다. 윗변의 길이를 구하세요.",
              f"키위새 둥지 지붕은 사다리꼴이에요. 아랫변이 윗변보다 {d} cm 길고 높이가 {h} cm, 넓이가 {A} cm²예요. 윗변은 몇 cm?")
        lines = [L("윗변 x", memo=f"아랫변 x + {d}"), L(f"{{1/2}} × (x + x + {d}) × {h} = {A}"), L(f"{h // 2}(2x + {d}) = {A}"), L(f"2x + {d} = {A // (h // 2)}"), L(f"x = {x}")]
        return q, f"{x} cm", "사다리꼴 넓이 = (윗변 + 아랫변) × 높이 ÷ 2", lines, x, str(x)
    def s5(R, k):
        kk, x = R.randint(2, 5), R.randint(3, 20); Lw = 2 * (kk * x + x)
        q = K(f"길이가 {Lw} cm인 철사를 모두 사용하여 가로의 길이가 세로의 길이의 {kk}배인 직사각형을 만들었습니다. 이 직사각형의 넓이를 구하세요.",
              f"키위새가 길이 {Lw} cm인 금빛 리본을 모두 써서 가로가 세로의 {kk}배인 직사각형 액자를 만들었어요. 액자의 넓이는?")
        lines = [L("세로 x", memo=f"가로 {kk}x"), L(f"2({kk}x + x) = {Lw}"), L(f"{2 * (kk + 1)}x = {Lw}"), L(f"x = {x}"), L(f"넓이: {kk * x} × {x} = {kk * x * x}")]
        return q, f"{kk * x * x} cm²", "세로를 x로 구한 뒤 넓이 계산", lines, x, str(kk * x * x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 10. 증가·감소 ═════════════════════
def rate_g(kiwi):
    K = ksel(kiwi)
    def s1(R, k):
        a = R.choice([5, 10, 15, 20, 25, 30, 40]); x = 20 * R.randint(5, 50)
        Nn = x * (100 + a) // 100
        if x * (100 + a) % 100:
            return
        q = K(f"올해 학생 수는 작년보다 {a}% 늘어서 {Nn}명입니다. 작년 학생 수를 구하세요.",
              f"키위새 마을의 키위새 수가 작년보다 {a}% 늘어서 올해 {Nn}마리가 되었어요. 작년에는 몇 마리였을까요?")
        lines = [L("작년 x", memo=f"x × (1 + {{{a}/100}})"), L(f"x × {{{100 + a}/100}} = {Nn}"), L(f"{100 + a}x = {Nn * 100}"), L(f"x = {x}")]
        return q, K(f"{x}명", f"{x}마리"), "늘어난 뒤 = 처음 × (100 + 증가율)%", lines, x, str(x)
    def s2(R, k):
        a = R.choice([5, 10, 15, 20, 25, 30, 40]); x = 20 * R.randint(5, 50)
        Nn = x * (100 - a) // 100
        if x * (100 - a) % 100:
            return
        q = K(f"올해 쌀 생산량은 작년보다 {a}% 줄어서 {Nn} kg입니다. 작년 생산량을 구하세요.",
              f"올해 키위새 농장의 키위 수확량은 작년보다 {a}% 줄어서 {Nn}개예요. 작년에는 몇 개를 수확했을까요?")
        lines = [L("작년 x", memo=f"x × (1 − {{{a}/100}})"), L(f"x × {{{100 - a}/100}} = {Nn}"), L(f"{100 - a}x = {Nn * 100}"), L(f"x = {x}")]
        return q, K(f"{x} kg", f"{x}개"), "줄어든 뒤 = 처음 × (100 − 감소율)%", lines, x, str(x)
    def s3(R, k):
        a, b = R.choice([(10, 5), (5, 10), (20, 10), (10, 20), (15, 5), (4, 6), (6, 4), (8, 5)])
        T = 20 * R.randint(20, 60); x = 20 * R.randint(5, T // 20 - 5)
        c = Fr(a * x - b * (T - x), 100)
        if c.denominator != 1 or c == 0:
            return
        c = int(c)
        word = "늘었" if c > 0 else "줄었"
        q = K(f"작년 학생 수는 {T}명이었습니다. 올해는 작년보다 남학생이 {a}% 늘고 여학생이 {b}% 줄어서 전체가 {abs(c)}명 {word}습니다. 작년 남학생 수를 구하세요.",
              f"작년 키위새 마을에는 키위새가 {T}마리 살았어요. 올해 수컷은 {a}% 늘고 암컷은 {b}% 줄어서 전체가 {abs(c)}마리 {word}어요. 작년 수컷은 몇 마리?")
        lines = [L(K("작년 남학생 x", "작년 수컷 x"), memo=f"나머지 {T} − x"), L(f"{{{a}/100}}x − {{{b}/100}}({T} − x) = {N(c)}"), L(f"{a}x − {b}({T} − x) = {N(c * 100)}"), L(f"{a + b}x = {c * 100 + b * T}"), L(f"x = {x}")]
        return q, K(f"{x}명", f"{x}마리"), "늘어난 수 − 줄어든 수 = 전체 변화", lines, x, str(x)
    def s4(R, k):
        a, b = R.choice([(20, 10), (25, 20), (10, 10), (50, 20), (20, 25), (30, 10), (40, 25)])
        x = 1000 * R.randint(1, 30)
        P = Fr(x * (100 + a) * (100 - b), 10000)
        if P.denominator != 1 or (100 + a) * (100 - b) == 10000:
            return
        P = int(P); m = (100 + a) * (100 - b)
        q = K(f"어떤 물건의 가격을 {a}% 올렸다가 다시 {b}% 내렸더니 {com(P)}원이 되었습니다. 처음 가격을 구하세요.",
              f"키위새 장난감 가게에서 썰매 가격을 {a}% 올렸다가 크리스마스에 {b}% 내렸더니 {com(P)}원이 되었어요. 처음 가격은?")
        lines = [L("처음 가격 x원"), L(f"x × {{{100 + a}/100}} × {{{100 - b}/100}} = {P}"), L(f"{N(Fr(m, 10000))}x = {P}"), L(f"x = {x}")]
        return q, f"{com(x)}원", "올린 뒤 가격에서 다시 내려요", lines, x, str(x)
    def s5(R, k):
        a, b, cc = R.choice([(10, 5, 8), (20, 10, 14), (6, 2, 3), (8, 4, 5), (15, 5, 9), (12, 6, 10)])
        T = 50 * R.randint(4, 30); x = Fr((cc - b) * T, a - b)
        if x.denominator != 1 or not (0 < x < T):
            return
        x = int(x)
        q = K(f"어느 학교의 작년 학생 수는 {T}명이었습니다. 올해 남학생은 {a}%, 여학생은 {b}% 늘어서 전체가 {cc}% 늘었습니다. 작년 남학생 수를 구하세요.",
              f"키위새 학교의 작년 학생 수는 {T}마리였어요. 올해 수컷은 {a}%, 암컷은 {b}% 늘어서 전체가 {cc}% 늘었어요. 작년 수컷은 몇 마리?")
        lines = [L(K("작년 남학생 x", "작년 수컷 x"), memo=f"나머지 {T} − x"), L(f"{{{a}/100}}x + {{{b}/100}}({T} − x) = {{{cc}/100}} × {T}"), L(f"{a}x + {b}({T} − x) = {cc * T}"), L(f"{a - b}x = {cc * T - b * T}"), L(f"x = {x}")]
        return q, K(f"{x}명", f"{x}마리"), "늘어난 학생 수의 합 = 전체 늘어난 수", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 11. 시계 ═════════════════════
def clock_g(kiwi):
    K = ksel(kiwi)
    def ansT(h, x):
        return f"{h}시 {MX(x)}분", f"{h}시 {plain(MX(x))}분"
    def after(q, h, x, a, ap, R):
        """반은 「정각에서 몇 분 후」로 묻기"""
        if R.random() < 0.5:
            return q, a, ap
        q = q.replace("시각을 구하세요.", "때는 " + f"{h}시 정각에서 몇 분 후인가요?").replace("몇 시 몇 분일까요?", f"{h}시 정각에서 몇 분 후일까요?")
        return q, f"{MX(x)}분 후", plain(MX(x))
    def s1(R, k):
        A = 11 * R.randint(1, 30); x = Fr(2 * A, 11)
        q = K(f"분침은 1분에 6°, 시침은 1분에 {{1/2}}°씩 움직입니다. 정각부터 분침이 시침보다 {A}° 더 움직이는 데 걸리는 시간은 몇 분인가요?",
              f"키위새 시계탑의 분침은 1분에 6°, 시침은 1분에 {{1/2}}°씩 움직여요. 정각부터 분침이 시침보다 {A}° 더 움직이는 데 몇 분이 걸릴까요?")
        lines = [L("x분 동안", memo="분침 6x°, 시침 {x/2}°"), L(f"6x − {{x/2}} = {A}"), L(f"{{11/2}}x = {A}"), L(f"x = {N(x)}")]
        return q, f"{N(x)}분", "1분에 6 − {1/2} = {11/2}°씩 차이가 나요", lines, x, plain(N(x))
    def s2(R, k):
        h = R.randint(1, 10); x = Fr(60 * h, 11)
        a, ap = ansT(h, x)
        q = K(f"{h}시와 {h + 1}시 사이에 시계의 시침과 분침이 겹치는 시각을 구하세요.",
              f"키위새가 {h}시와 {h + 1}시 사이에 시계를 보니 시침과 분침이 겹쳐 있었어요. 몇 시 몇 분일까요?")
        lines = [L(f"{h}시 x분", memo=f"시침 {30 * h} + {{x/2}}°, 분침 6x°"), L(f"6x = {30 * h} + {{x/2}}"), L(f"{{11/2}}x = {30 * h}"), L(f"x = {N(x)}")]
        q, a, ap = after(q, h, x, a, ap, R)
        return q, a, "12시 방향에서 잰 두 바늘의 각이 같아요", lines, x, ap, "ex"
    def s3(R, k):
        h = R.choice([0, 1, 2, 3, 4, 7, 8, 9, 10, 11])
        if h <= 4:
            x = Fr(60 * h + 360, 11); eqs = f"6x = {30 * h} + {{x/2}} + 180"; mid = f"{{11/2}}x = {30 * h + 180}"
        else:
            x = Fr(60 * h - 360, 11); eqs = f"6x + 180 = {30 * h} + {{x/2}}"; mid = f"{{11/2}}x = {30 * h - 180}"
        hh = h if h else 12
        a, ap = ansT(hh, x)
        q = K(f"{hh}시와 {hh % 12 + 1}시 사이에 시계의 시침과 분침이 일직선(180°)을 이루는 시각을 구하세요.",
              f"키위새가 {hh}시와 {hh % 12 + 1}시 사이에 시계를 보니 두 바늘이 반대 방향으로 일직선이었어요. 몇 시 몇 분일까요?")
        lines = [L(f"{hh}시 x분", memo=f"시침 {30 * h} + {{x/2}}°, 분침 6x°"), L(eqs), L(mid), L(f"x = {N(x)}")]
        q, a, ap = after(q, hh, x, a, ap, R)
        return q, a, "두 바늘의 각의 차가 180°", lines, x, ap, "ex"
    def s4(R, k):
        h = R.randint(1, 11)
        if h >= 3:
            x = Fr(60 * h - 180, 11); eqs = f"6x + 90 = {30 * h} + {{x/2}}"; mid = f"{{11/2}}x = {30 * h - 90}"
        else:
            x = Fr(60 * h + 180, 11); eqs = f"6x = {30 * h} + {{x/2}} + 90"; mid = f"{{11/2}}x = {30 * h + 90}"
        if x == 0:
            return
        a, ap = ansT(h, x)
        q = K(f"{h}시와 {h + 1}시 사이에 시계의 시침과 분침이 처음으로 직각(90°)을 이루는 시각을 구하세요.",
              f"키위새 시계탑의 두 바늘이 {h}시와 {h + 1}시 사이에 처음으로 직각(90°)을 이루는 시각을 구하세요.")
        lines = [L(f"{h}시 x분", memo=f"시침 {30 * h} + {{x/2}}°, 분침 6x°"), L(eqs), L(mid), L(f"x = {N(x)}")]
        q, a, ap = after(q, h, x, a, ap, R)
        return q, a, "분침이 시침보다 뒤에 있는지 앞에 있는지 먼저 봐요", lines, x, ap, "ex"
    def s5(R, k):
        h = R.randint(2, 11); th = R.choice([30, 60, 120, 150, 45, 75, 105])
        if th >= 30 * h:
            return
        x = Fr(2 * (30 * h - th), 11)
        a, ap = ansT(h, x)
        q = K(f"{h}시와 {h + 1}시 사이에 시계의 시침과 분침이 처음으로 {th}°를 이루는 시각을 구하세요.",
              f"키위새가 {h}시와 {h + 1}시 사이에 시계를 보니 두 바늘 사이의 각이 처음으로 {th}°였어요. 몇 시 몇 분일까요?")
        lines = [L(f"{h}시 x분", memo="처음에는 분침이 시침 뒤에"), L(f"6x + {th} = {30 * h} + {{x/2}}"), L(f"{{11/2}}x = {30 * h - th}"), L(f"x = {N(x)}")]
        return q, a, "시침 각 − 분침 각 = 주어진 각", lines, x, ap, "ex"
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 12. 저금·예금 ═════════════════════
def save_g(kiwi):
    K = ksel(kiwi)
    A, B = K("형", "형 키위새"), K("동생", "동생 키위새")
    def s1(R, k):
        a, m, x = 1000 * R.randint(0, 20), 500 * R.randint(1, 10), R.randint(2, 24)
        T = a + m * x
        q = K(f"지금 저금통에 {com(a)}원이 있습니다. 매달 {com(m)}원씩 저금하면 몇 개월 후에 {com(T)}원이 되나요?",
              f"아기 키위새 저금통에 지금 {com(a)}원이 있어요. 매달 {com(m)}원씩 넣으면 몇 개월 후에 {com(T)}원이 될까요?")
        lines = [L("x개월 후"), L(f"{a} + {m}x = {T}"), L(f"{m}x = {T - a}"), L(f"x = {x}")]
        return q, f"{x}개월 후", "처음 금액 + 매달 금액 × x", lines, x, str(x)
    def s2(R, k):
        a, b = 1000 * R.randint(5, 40), 1000 * R.randint(0, 20)
        p, q_ = 500 * R.randint(1, 6), 500 * R.randint(2, 10)
        if a <= b or q_ <= p or (a - b) % (q_ - p):
            return
        x = (a - b) // (q_ - p)
        if not (2 <= x <= 30):
            return
        q = K(f"현재 형은 {com(a)}원, 동생은 {com(b)}원을 저금했습니다. 앞으로 형은 매달 {com(p)}원, 동생은 매달 {com(q_)}원씩 저금하면 몇 개월 후에 두 사람의 저금액이 같아지나요?",
              f"형 키위새 저금통에는 {com(a)}원, 동생 키위새 저금통에는 {com(b)}원이 있어요. 형은 매달 {com(p)}원, 동생은 매달 {com(q_)}원씩 넣으면 몇 개월 후에 두 저금통의 돈이 같아질까요?")
        lines = [L("x개월 후"), L(f"{a} + {p}x = {b} + {q_}x"), L(f"{p - q_}x = {b - a}"), L(f"x = {x}")]
        return q, f"{x}개월 후", "두 사람의 x개월 후 금액이 같아요", lines, x, str(x)
    def s3(R, k):
        a, b = 1000 * R.randint(10, 50), 1000 * R.randint(1, 10)
        p, q_ = 1000 * R.randint(2, 6), 500 * R.randint(1, 4)
        if 2 * q_ <= p and 2 * q_ == p:
            return
        if (2 * b - a) % (p - 2 * q_) if p != 2 * q_ else True:
            return
        x = (2 * b - a) // (p - 2 * q_)
        if not (2 <= x <= 30):
            return
        q = K(f"현재 형은 {com(a)}원, 동생은 {com(b)}원을 저금했습니다. 형은 매달 {com(p)}원, 동생은 매달 {com(q_)}원씩 저금하면 몇 개월 후에 형의 저금액이 동생의 2배가 되나요?",
              f"형 키위새는 {com(a)}원, 동생 키위새는 {com(b)}원을 모았어요. 형은 매달 {com(p)}원, 동생은 매달 {com(q_)}원씩 모으면 몇 개월 후에 형의 돈이 동생의 2배가 될까요?")
        lines = [L("x개월 후"), L(f"{a} + {p}x = 2({b} + {q_}x)"), L(f"{a} + {p}x = {2 * b} + {2 * q_}x"), L(f"{p - 2 * q_}x = {2 * b - a}"), L(f"x = {x}")]
        return q, f"{x}개월 후", "2배가 되는 쪽에 괄호로 2를 곱해요", lines, x, str(x)
    def s4(R, k):
        a, b = 1000 * R.randint(20, 60), 1000 * R.randint(0, 10)
        m, q_ = 500 * R.randint(1, 6), 500 * R.randint(1, 6)
        if a <= b or (a - b) % (m + q_):
            return
        x = (a - b) // (m + q_)
        if not (2 <= x <= 30):
            return
        q = K(f"형은 {com(a)}원을 가지고 있다가 매달 {com(m)}원씩 쓰고, 동생은 {com(b)}원을 가지고 있다가 매달 {com(q_)}원씩 저금합니다. 몇 개월 후에 두 사람이 가진 돈이 같아지나요?",
              f"형 키위새는 {com(a)}원을 가지고 매달 {com(m)}원씩 키위를 사 먹고, 동생 키위새는 {com(b)}원에서 매달 {com(q_)}원씩 저금해요. 몇 개월 후에 둘의 돈이 같아질까요?")
        lines = [L("x개월 후", memo="쓰는 쪽은 빼요"), L(f"{a} − {m}x = {b} + {q_}x"), L(f"{N(-m - q_)}x = {b - a}"), L(f"x = {x}")]
        return q, f"{x}개월 후", "줄어드는 돈과 늘어나는 돈이 같아지는 때", lines, x, str(x)
    def s5(R, k):
        r, n = R.choice([2, 3, 4, 5]), R.randint(1, 5); x = 10000 * R.randint(5, 100)
        T = x + x * r * n // 100
        q = K(f"연이율 {r}%인 단리 예금에 돈을 넣고 {n}년이 지나 원금과 이자를 합하여 {com(T)}원을 받았습니다. 처음 넣은 원금을 구하세요.",
              f"키위새가 연이율 {r}%인 단리 예금에 돈을 맡기고 {n}년 뒤 원금과 이자를 합해 {com(T)}원을 받았어요. 처음 맡긴 돈은 얼마일까요?")
        lines = [L("원금 x원", memo=f"이자 = x × {{{r}/100}} × {n}"), L(f"x + x × {{{r}/100}} × {n} = {T}"), L(f"{{{100 + r * n}/100}}x = {T}"), L(f"x = {x}")]
        return q, f"{com(x)}원", "단리: 해마다 원금에만 이자가 붙어요", lines, x, str(x)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 0. 연산에서 활용까지 ═════════════════════
def eqx_g(kiwi):
    K = ksel(kiwi)
    def ask(eq):
        return K(f"방정식 {J(eq, '을', '를')} 푸세요.", f"키위새가 쪽지에 적은 방정식 {J(eq, '을', '를')} 풀어 주세요.")
    def s1(R, k):
        a, x, b = nz(R, 2, 9), nz(R, 1, 12), nz(R, 1, 20)
        c = a * x + b
        eq = f"{lin(a, b)} = {N(c)}"
        lines = [L(f"{N(b)} 이항", memo="부호가 바뀌어요"), L(f"{mono(a, 'x', 1, True)} = {N(c)}{mono(-b, '', 0)}"), L(f"{mono(a, 'x', 1, True)} = {N(c - b)}"), L(f"x = {N(x)}")]
        return ask(eq), f"x = {N(x)}", "상수항을 이항하고 x의 계수로 나눠요", lines, x, N(x)
    def s2(R, k):
        a, c = nz(R, 1, 9), nz(R, 1, 9)
        if a == c:
            return
        x, b = nz(R, 1, 9), nz(R, 1, 15)
        d = (a - c) * x + b
        eq = f"{lin(a, b)} = {lin(c, d)}"
        lines = [L("x항은 왼쪽, 수는 오른쪽"), L(f"{mono(a, 'x', 1, True)}{mono(-c, 'x')} = {N(d)}{mono(-b, '', 0)}"), L(f"{mono(a - c, 'x', 1, True)} = {N(d - b)}"), L(f"x = {N(x)}")]
        return ask(eq), f"x = {N(x)}", "x항끼리, 수끼리 모아요", lines, x, N(x)
    def s3(R, k):
        kd = R.randint(0, 2); x = nz(R, 1, 9)
        if kd == 0:
            a, p, c = R.randint(2, 5), nz(R, 1, 6), nz(R, 1, 4)
            if a == c:
                return
            d = a * (x + p) - c * x
            eq = f"{a}({lin(1, p)}) = {lin(c, d)}"
            lines = [L(f"{lin(a, a * p)} = {lin(c, d)}", memo="괄호 풀기"), L(f"{mono(a - c, 'x', 1, True)} = {N(d - a * p)}"), L(f"x = {N(x)}")]
            plan = "괄호를 먼저 풀어요"
        elif kd == 1:
            p, r = R.choice([(2, 3), (3, 4), (2, 5), (4, 3), (3, 2), (6, 4)])
            m = lcm(p, r); b = nz(R, 1, 5)
            v = Fr(x, p) - Fr(x - b, r)
            if v.denominator != 1:
                return
            c = v.numerator
            eq = f"{{x/{p}}} − {{x {'−' if b > 0 else '+'} {abs(b)}/{r}}} = {N(c)}"
            lines = [L(f"양변 × {m}", memo=f"분모 {p}, {r}의 최소공배수"), L(f"{m // p}x − {m // r}(x {'−' if b > 0 else '+'} {abs(b)}) = {N(c * m)}"), L(f"{lin(m // p - m // r, m // r * b)} = {N(c * m)}"), L(f"x = {N(x)}")]
            plan = "분모의 최소공배수를 양변에 곱해요"
        else:
            a, c = R.randint(1, 9), R.randint(1, 9)
            if a == c:
                return
            b = R.randint(1, 30) * (1 if R.random() < 0.5 else -1)
            d = (a - c) * x + b
            if d == 0 or abs(d) > 99 or b % 10 == 0 or d % 10 == 0:
                return
            A_, B_, C_, D_ = Fr(a, 10), Fr(b, 10), Fr(c, 10), Fr(d, 10)
            eq = f"{DEC(A_)}x {'+' if B_ > 0 else '−'} {DEC(abs(B_))} = {DEC(C_)}x {'+' if D_ > 0 else '−'} {DEC(abs(D_))}"
            lines = [L("양변 × 10", memo="소수를 자연수로"), L(f"{lin(a, b)} = {lin(c, d)}"), L(f"{mono(a - c, 'x', 1, True)} = {N(d - b)}"), L(f"x = {N(x)}")]
            plan = "양변에 10을 곱해 계수를 자연수로"
        return ask(eq), f"x = {N(x)}", plan, lines, x, N(x)
    NUM = num_g(kiwi)
    def s4(R, k):
        kd = R.randint(0, 2)
        if kd < 2:
            return NUM[1 + kd](R, k)
        a, b, x = R.randint(2, 6), R.randint(1, 12), R.randint(2, 20)
        c = a * (x - b)
        if c <= 0:
            return
        q = K(f"어떤 수에서 {J(b, '을', '를')} 뺀 뒤 {a}배 하였더니 {J(c, '이', '가')} 되었습니다. 어떤 수를 구하세요.",
              f"키위새가 가진 키위 수에서 {b}개를 먹고 남은 수의 {a}배가 {c}개예요. 처음에 키위는 몇 개였을까요?")
        lines = [L(K("어떤 수 x", "처음 키위 x개")), L(f"{a}(x − {b}) = {c}"), L(f"x − {b} = {c // a}"), L(f"x = {x}")]
        return q, K(str(x), f"{x}개"), "괄호로 묶어 순서대로 식을 세워요", lines, x, str(x)
    MIX = [age_g(kiwi)[1], cnt_g(kiwi)[1], share_g(kiwi)[1], spd_g(kiwi)[4], shape_g(kiwi)[1], save_g(kiwi)[1], cnt_g(kiwi)[2], age_g(kiwi)[2]]
    def s5(R, k):
        return R.choice(MIX)(R, k)
    return {1: s1, 2: s2, 3: s3, 4: s4, 5: s5}

# ═════════════════════ 등록 ═════════════════════
NOTE = "구하는 것을 x로 놓고 → 문장의 관계를 등식으로 → 풀기 → 답이 문제의 조건에 맞는지 확인. 판서 첫 줄의 메모가 ‘무엇을 x로 놓았는지’이니 꼭 소리 내어 읽게 해 주세요."
KNOTE = "키위새 이야기로 바꾼 판이에요. 키위새가 얼마나 움직였는지, 키위를 몇 개 먹었는지처럼 구하는 것을 x로 놓고 → 등식 → 풀기 → 확인. 산타 모자를 쓴 키위새 이야기로 즐겁게 읽게 해 주세요."
TYPES = [
    # (일반 id, 키위 id, 이름, 짧은 이름, 단계 이름, 요령, 생성기, 시드)
    ("eqx", "kwx", "일차방정식 — 연산에서 활용까지", "연산에서 활용까지", {1: "이항 — ax + b = c", 2: "양변에 x가 있는 식", 3: "괄호 · 분수 · 소수", 4: "문장을 식으로", 5: "활용 맛보기"},
     {1: "상수항을 부호를 바꿔 옮기고 x의 계수로 나눠요", 2: "x항은 왼쪽, 수는 오른쪽", 3: "괄호 풀기 · 분모의 최소공배수 · 10을 곱하기", 4: "‘어떤 수’를 x로 놓고 문장 순서대로", 5: "구하는 것을 x로 → 식 → 풀기 → 확인"}, eqx_g, 3001),
    ("eqnum", "kwnum", "일차방정식의 활용 — 수", "활용 · 수", {1: "어떤 수", 2: "양쪽에 어떤 수", 3: "연속하는 수", 4: "자리 숫자", 5: "두 수의 관계"},
     {1: "어떤 수를 x로", 2: "x항끼리 모으기", 3: "가운데 수를 x로", 4: "10 × 십의 자리 + 일의 자리", 5: "작은 수를 x로, 큰 수를 x의 식으로"}, num_g, 3011),
    ("eqage", "kwage", "일차방정식의 활용 — 나이", "활용 · 나이", {1: "나이의 합", 2: "몇 배가 되는 해", 3: "몇 년 전", 4: "지금 나이 구하기", 5: "세 사람의 나이"},
     {1: "x년 후에는 모두 x살씩 늘어요", 2: "x년 후 두 나이로 몇 배 식", 3: "x년 전에는 x살씩 빼요", 4: "나이 차는 변하지 않아요", 5: "사람마다 x년씩 더해요"}, age_g, 3021),
    ("eqcnt", "kwcnt", "일차방정식의 활용 — 개수와 금액", "활용 · 개수와 금액", {1: "두 물건의 값", 2: "다리 수", 3: "동전", 4: "거스름돈", 5: "개수 사이의 관계"},
     {1: "하나를 x개, 다른 것은 전체 − x", 2: "마리 수를 x로", 3: "동전 개수를 x로", 4: "낸 돈 − 물건값 = 거스름돈", 5: "다른 개수를 x의 식으로"}, cnt_g, 3031),
    ("eqshr", "kwshr", "일차방정식의 활용 — 과부족(나누어 주기)", "활용 · 과부족", {1: "사람 수 구하기", 2: "전체 개수 구하기", 3: "긴 의자", 4: "남는 텐트", 5: "마지막 한 사람"},
     {1: "전체 개수는 같아요", 2: "사람 수부터 구해요", 3: "꽉 찬 의자 수에 주의", 4: "남는 텐트는 빼요", 5: "마지막만 덜 받아요"}, share_g, 3041),
    ("eqspd", "kwspd", "일차방정식의 활용 — 거리 · 속력 · 시간", "활용 · 거리 속력 시간", {1: "왕복", 2: "도중에 속력 바꾸기", 3: "따라잡기", 4: "마주 보고 가기", 5: "기차와 다리"},
     {1: "시간 = 거리 ÷ 속력", 2: "시간을 더해요", 3: "만날 때 간 거리가 같아요", 4: "간 거리의 합 = 전체 거리", 5: "다리 + 기차 길이"}, spd_g, 3051),
    ("eqsalt", "kwsalt", "일차방정식의 활용 — 농도", "활용 · 농도", {1: "물 넣기", 2: "물 증발", 3: "소금 넣기", 4: "두 소금물 섞기", 5: "퍼내고 물 채우기"},
     {1: "소금의 양은 그대로", 2: "증발해도 소금은 그대로", 3: "소금과 전체가 함께 늘어요", 4: "소금의 양을 더해요", 5: "퍼내면 소금도 줄어요"}, salt_g, 3061),
    ("eqprc", "kwprc", "일차방정식의 활용 — 원가와 정가", "활용 · 원가와 정가", {1: "이익을 붙인 정가", 2: "할인 금액과 이익", 3: "할인율", 4: "이익률과 할인율", 5: "여러 개 팔기"},
     {1: "정가 = 원가 × (1 + 이익률)", 2: "판매가 − 원가 = 이익", 3: "판매가 = 정가 × (1 − 할인율)", 4: "곱하는 순서대로", 5: "번 돈 − 산 값 = 이익"}, price_g, 3071),
    ("eqwrk", "kwwrk", "일차방정식의 활용 — 일의 양", "활용 · 일의 양", {1: "함께 하기", 2: "이어서 하기", 3: "함께 하다 혼자", 4: "채우는 관과 빼는 관", 5: "세 사람"},
     {1: "전체 일 = 1", 2: "한 일의 양을 더하면 1", 3: "함께 + 혼자 = 1", 4: "빼는 관은 빼요", 5: "하루 양을 모두 더해요"}, work_g, 3081),
    ("eqfig", "kwfig", "일차방정식의 활용 — 도형", "활용 · 도형", {1: "직사각형의 둘레", 2: "넓이가 같은 직사각형", 3: "삼각형의 둘레", 4: "사다리꼴의 넓이", 5: "철사로 만든 직사각형"},
     {1: "둘레 = 2 × (가로 + 세로)", 2: "바뀐 넓이 = 처음 넓이", 3: "세 변을 x로", 4: "(윗변 + 아랫변) × 높이 ÷ 2", 5: "세로를 구한 뒤 넓이"}, shape_g, 3091),
    ("eqrate", "kwrate", "일차방정식의 활용 — 증가와 감소", "활용 · 증가와 감소", {1: "늘어난 뒤", 2: "줄어든 뒤", 3: "남녀 늘고 줄고", 4: "올렸다가 내리기", 5: "전체 증가율"},
     {1: "처음 × (100 + a)%", 2: "처음 × (100 − a)%", 3: "변화량끼리 계산", 4: "차례로 곱해요", 5: "늘어난 수의 합"}, rate_g, 3101),
    ("eqclk", "kwclk", "일차방정식의 활용 — 시계", "활용 · 시계", {1: "바늘이 움직이는 각", 2: "두 바늘이 겹칠 때", 3: "일직선일 때", 4: "직각일 때", 5: "주어진 각일 때"},
     {1: "분침 6°, 시침 {1/2}°", 2: "두 각이 같아요", 3: "각의 차가 180°", 4: "각의 차가 90°", 5: "시침 각 − 분침 각"}, clock_g, 3111),
    ("eqsav", "kwsav", "일차방정식의 활용 — 저금과 예금", "활용 · 저금과 예금", {1: "목표 금액", 2: "저금액이 같아질 때", 3: "2배가 될 때", 4: "쓰는 돈과 모으는 돈", 5: "단리 예금"},
     {1: "처음 + 매달 × x", 2: "두 금액이 같아요", 3: "2배 쪽에 괄호", 4: "쓰는 쪽은 빼요", 5: "이자는 원금에만"}, save_g, 3121),
]

def _mk(i, kiwi):
    nid, kid, title, short, stages, tips, gen, seed = TYPES[i]
    if kiwi:
        t2 = title.replace("일차방정식의 활용 — ", "키위새 일차방정식 — ") if "활용 — " in title else title.replace("일차방정식 — ", "키위새 일차방정식 — ")
        return make(kid, t2, "키위새 · " + short.replace("활용 · ", ""), stages, tips, KNOTE, gen(True), seed, True)
    return make(nid, title, short, stages, tips, NOTE, gen(False), seed, False)

for _i, _t in enumerate(TYPES):
    globals()[_t[0]] = (lambda i: (lambda: _mk(i, False)))(_i)
    globals()[_t[1]] = (lambda i: (lambda: _mk(i, True)))(_i)
