# 색칠한 부분의 둘레와 넓이 ① · ② · ③ (8W4-VXC · DKK-7ES · V2P-FHV · 중1-2 · 김소현) 세 장이 함께 쓰는 풀이
#   한 유형 = 예제 1(흐린 글씨 따라 쓰기) + 혼자 풀기 4 — 예제의 풀이 순서를 그대로 따라 유형마다 식을 세운다(SHAPES).
#   수치는 발문의 「… cm · …°」를 차례대로 읽고, 둘레 · 넓이 모두 등록 정보의 답과 sympy 로 맞춰 본다.
#   그림: 프린트 그림을 옮긴다(예제는 풀이 칸을 빼고 그림 칸만).
import re
import sympy as sp
from lib.kit import *
from lib.core import AV

PI = sp.pi

def R_(v):
    return sp.Rational(v) if not isinstance(v, sp.Basic) else v

def co(c):
    """π 의 계수 → 글자(1 → '' · 분수 → {a/b})"""
    c = sp.Rational(c)
    if c == 1:
        return ""
    if c.q == 1:
        return str(c.p)
    return f"{{{c.p}/{c.q}}}"

def num(c):
    c = sp.Rational(c)
    return str(c.p) if c.q == 1 else f"{{{c.p}/{c.q}}}"

def pe(e):
    """aπ + b 꼴 → 「8π − 16」 · 「64 − 16π」 · 「8π + 8」 · 「{9/2}π」"""
    e = sp.expand(sp.sympify(e))
    a = e.coeff(PI)
    b = sp.simplify(e - a * PI)
    if a == 0:
        return num(b) if b >= 0 else "−" + num(-b)
    if b == 0:
        return (f"{co(a)}π" if a > 0 else f"−{co(-a)}π")
    if a > 0:
        return f"{co(a)}π + {num(b)}" if b > 0 else f"{co(a)}π − {num(-b)}"
    return f"{num(b)} − {co(-a)}π"

def par(e):
    s = pe(e)
    return f"({s})" if (" + " in s or " − " in s) else s

def sq(v):
    return f"{num(v)}^{{2}}"

def frac(a, b):
    return f"{{{a}/{b}}}"

def arc(r, k):                       # 2π × r × k(분수 글자)
    return f"2π × {num(r)} × {k}"

# ── 유형마다: f(수들) → dict(per=[(줄, 메모)], area=[…], P, A) ─────────────────────────────
def s_overlap(a):
    a = R_(a); h = PI * a / 2; S = PI * a ** 2 / 4; T = a * a / 2
    return dict(P=2 * h, A=2 * (S - T),
                per=[(f"호 1개 = {arc(a, '{1/4}')} = {pe(h)}", "사분원의 호 · 반지름 = 한 변"), (f"둘레 = {pe(h)} × 2 = {pe(2 * h)}", "호 2개")],
                area=[(f"사분원 = π × {sq(a)} × {{1/4}} = {pe(S)}", None), (f"삼각형 = {num(a)} × {num(a)} ÷ 2 = {num(T)}", "대각선으로 자른 반쪽"),
                      (f"넓이 = ({pe(S)} − {num(T)}) × 2 = {pe(2 * (S - T))}", "(사분원 − 삼각형) × 2")])

def s_diag(a):
    a = R_(a); S = PI * a ** 2 / 4; T = a * a / 2
    return dict(P=None, A=2 * (S - T), per=None,
                area=[(f"대각선 위쪽 조각 = 사분원 − 삼각형 = {pe(S)} − {num(T)} = {pe(S - T)}", "사분원 − 직각삼각형"),
                      ("대각선 아래쪽 조각 = 두 사분원이 겹친 잎의 절반", "위쪽 조각과 같은 크기", None),
                      (f"넓이 = ({pe(S - T)}) × 2 = {pe(2 * (S - T))}", "두 조각")])

def s_petal(a):
    a = R_(a); r = a / 2; h = PI * r / 2; S = PI * r ** 2 / 4; T = r * r / 2
    return dict(P=8 * h, A=8 * (S - T),
                per=[(f"작은 반원의 반지름 = {num(a)} ÷ 2 = {num(r)}", None), (f"작은 호 1개 = {arc(r, '{1/4}')} = {pe(h)}", "꽃잎 반쪽의 호"),
                     (f"작은 호는 8개 → 둘레 = {pe(h)} × 8 = {pe(8 * h)}", None)],
                area=[(f"꽃잎 반쪽 = π × {sq(r)} × {{1/4}} − {num(r)} × {num(r)} ÷ 2 = {pe(S - T)}", "사분원 − 삼각형"),
                      (f"넓이 = ({pe(S - T)}) × 8 = {pe(8 * (S - T))}", "꽃잎 반쪽은 8개")])

def s_leaf4(a, r):
    r = R_(r); L1 = PI * r; S = (PI * r ** 2 / 4 - r * r / 2) * 2
    return dict(P=4 * L1, A=4 * S,
                per=[(f"잎 1장의 둘레 = {arc(r, '{1/4}')} × 2 = {pe(L1)}", "사분원의 호 2개"), (f"잎은 4장 → 둘레 = {pe(L1)} × 4 = {pe(4 * L1)}", None)],
                area=[(f"잎 1장 = (π × {sq(r)} × {{1/4}} − {num(r)} × {num(r)} ÷ 2) × 2 = {pe(S)}", "(사분원 − 삼각형) × 2"),
                      (f"넓이 = ({pe(S)}) × 4 = {pe(4 * S)}", "잎은 4장")])

def s_corner4(a, r):
    a, r = R_(a), R_(r); h = PI * r / 2; C = PI * r ** 2
    return dict(P=4 * h, A=a * a - C,
                per=[(f"호 1개 = {arc(r, '{1/4}')} = {pe(h)}", "귀퉁이 사분원의 호"), (f"둘레 = {pe(h)} × 4 = {pe(4 * h)}", "호 4개 — 곧은 선은 남지 않아요")],
                area=[(f"사분원 4개 = 원 1개 = π × {sq(r)} = {pe(C)}", None), (f"넓이 = {num(a * a)} − {pe(C)} = {pe(a * a - C)}", "정사각형 − 원")])

def s_twoq_semi(a, r):
    a, r = R_(a), R_(r); s = a / 2
    st = 2 * (a - r); arcs = PI * r / 2 * 2 + PI * s
    cut = PI * r ** 2 / 4 * 2 + PI * s ** 2 / 2
    return dict(P=st + arcs, A=a * a - cut,
                per=[(f"곧은 선 = ({num(a)} − {num(r)}) + ({num(a)} − {num(r)}) = {num(st)}", "양쪽 변에서 남은 부분"),
                     (f"호 = {arc(r, '{1/4}')} × 2 + {arc(s, '{1/2}')} = {pe(PI * r)} + {pe(PI * s)}", "사분원의 호 2개 + 반원의 호"),
                     (f"둘레 = {pe(st + arcs)}", None)],
                area=[(f"잘라 낸 세 조각 = π × {sq(r)} × {{1/4}} × 2 + π × {sq(s)} × {{1/2}} = {pe(cut)}", "사분원 2개 + 반원"),
                      (f"넓이 = {num(a * a)} − {pe(cut)} = {pe(a * a - cut)}", "정사각형 − 잘라 낸 부분")])

def s_adj_semi(a):
    a = R_(a); r = a / 2; arcs = PI * r / 2 * 2; cov = r * r + PI * r ** 2 / 4 * 2
    return dict(P=2 * a + arcs, A=a * a - cov,
                per=[(f"곧은 선 = {num(a)} + {num(a)} = {num(2 * a)}", "반원이 없는 두 변"), (f"호 = {arc(r, '{1/4}')} × 2 = {pe(arcs)}", "두 반원이 만나 바깥쪽에 보이는 호"),
                     (f"둘레 = {pe(2 * a + arcs)}", None)],
                area=[(f"덮인 부분 = {num(r)} × {num(r)} + π × {sq(r)} × {{1/4}} × 2 = {num(r * r)} + {pe(PI * r ** 2 / 2)}", "작은 정사각형 + 사분원 2개"),
                      (f"넓이 = {num(a * a)} − {num(r * r)} − {pe(PI * r ** 2 / 2)} = {pe(a * a - cov)}", "정사각형 − 덮인 부분")])

def s_crescent(R):
    R = R_(R); r = R / 2
    return dict(P=PI * R / 2 + PI * r + R, A=PI * R ** 2 / 4 - PI * r ** 2 / 2,
                per=[(f"호 AB = {arc(R, '{1/4}')} = {pe(PI * R / 2)}", "사분원의 호"), (f"반원의 호 = {arc(r, '{1/2}')} = {pe(PI * r)}", "반원의 반지름 = OB ÷ 2"),
                     (f"곧은 선 OA = {num(R)}", None, True), (f"둘레 = {pe(PI * R / 2 + PI * r + R)}", None)],
                area=[(f"사분원 − 반원 = π × {sq(R)} × {{1/4}} − π × {sq(r)} × {{1/2}} = {pe(PI * R ** 2 / 4)} − {pe(PI * r ** 2 / 2)}", None),
                      (f"넓이 = {pe(PI * R ** 2 / 4 - PI * r ** 2 / 2)}", None)])

def s_q2semi(R):
    R = R_(R); r = R / 2; leaf = (PI * r ** 2 / 4 - r * r / 2) * 2
    return dict(P=PI * R / 2 + PI * r * 2, A=2 * leaf,
                per=[(f"큰 호 = {arc(R, '{1/4}')} = {pe(PI * R / 2)}", "사분원의 호"), (f"작은 호 4개 = {arc(r, '{1/4}')} × 4 = {pe(2 * PI * r)}", "반원의 반지름 = 반지름 ÷ 2"),
                     (f"둘레 = {pe(PI * R / 2 + 2 * PI * r)}", None)],
                area=[(f"나뭇잎 = (π × {sq(r)} × {{1/4}} − {num(r)} × {num(r)} ÷ 2) × 2 = {pe(leaf)}", "두 반원이 겹친 부분"),
                      (f"바깥 부분 = {pe(PI * R ** 2 / 4)} − {pe(PI * r ** 2)} + 나뭇잎 = 나뭇잎", "사분원 − 반원 2개 + 겹친 부분", None),
                      (f"넓이 = 나뭇잎 × 2 = ({pe(leaf)}) × 2 = {pe(2 * leaf)}", None)])

def s_twoq_diff(a, r1, r2):
    a, r1, r2 = R_(a), R_(r1), R_(r2); st = (a - r1) * 2 + (a - r2) * 2; arcs = PI * (r1 + r2) / 2; cut = PI * (r1 ** 2 + r2 ** 2) / 4
    return dict(P=st + arcs, A=a * a - cut,
                per=[(f"곧은 선 = ({num(a)} − {num(r1)}) × 2 + ({num(a)} − {num(r2)}) × 2 = {num(st)}", "네 변에서 남은 부분"),
                     (f"호 = {arc(r1, '{1/4}')} + {arc(r2, '{1/4}')} = {pe(PI * r1 / 2)} + {pe(PI * r2 / 2)}", None), (f"둘레 = {pe(st + arcs)}", None)],
                area=[(f"사분원 2개 = π × {sq(r1)} × {{1/4}} + π × {sq(r2)} × {{1/4}} = {pe(PI * r1 ** 2 / 4)} + {pe(PI * r2 ** 2 / 4)}", None),
                      (f"넓이 = {num(a * a)} − {pe(cut)} = {pe(a * a - cut)}", "정사각형 − 사분원 2개")])

def s_pinwheel_sq(a, r):
    r = R_(r); one = 2 * r + PI * r / 2
    return dict(P=4 * one, A=2 * r * r,
                per=[(f"조각 1개 = {num(r)} + {num(r)} + {arc(r, '{1/4}')} = {pe(one)}", "반지름 2개 + 사분원의 호"), (f"조각은 4개 → 둘레 = ({pe(one)}) × 4 = {pe(4 * one)}", None)],
                area=[("귀퉁이 조각을 옆 칸의 빈 곳으로 옮기면 작은 정사각형 2개", "옮겨서 모으기", None), (f"넓이 = {num(r)} × {num(r)} × 2 = {num(2 * r * r)}", None)])

def s_twosq(a):
    a = R_(a); one = 2 * a + PI * a / 2
    return dict(P=2 * one, A=a * a,
                per=[(f"왼쪽 조각 = {num(a)} + {num(a)} + {arc(a, '{1/4}')} = {pe(one)}", "두 변 + 사분원의 호"), (f"오른쪽 조각도 같아요 → 둘레 = ({pe(one)}) × 2 = {pe(2 * one)}", None)],
                area=[("오른쪽 조각을 왼쪽 정사각형의 빈 곳으로 옮기면 정사각형 1개", "옮겨서 모으기", None), (f"넓이 = {num(a)} × {num(a)} = {num(a * a)}", None)])

def s_bumps(a):
    a = R_(a); r = a / 2
    return dict(P=4 * PI * r, A=a * a,
                per=[(f"반원의 호 1개 = {arc(r, '{1/2}')} = {pe(PI * r)}", "반지름 = 한 변 ÷ 2"), (f"호는 4개 → 둘레 = {pe(PI * r)} × 4 = {pe(4 * PI * r)}", None)],
                area=[("붙인 반원 2개로 파낸 반원 2개를 메우면 정사각형", "옮겨서 모으기", None), (f"넓이 = {num(a)} × {num(a)} = {num(a * a)}", None)])

# ── ② 원과 반원 속의 원 ──
def s_semi2(D, d1, d2):
    R, r1, r2 = R_(D) / 2, R_(d1) / 2, R_(d2) / 2
    return dict(P=PI * (R + r1 + r2), A=PI * R ** 2 / 2 - PI * (r1 ** 2 + r2 ** 2) / 2,
                per=[(f"반지름 = 지름 ÷ 2 → {num(R)}, {num(r1)}, {num(r2)}", None, True), (f"큰 호 = {arc(R, '{1/2}')} = {pe(PI * R)}", None),
                     (f"작은 호 = {arc(r1, '{1/2}')} + {arc(r2, '{1/2}')} = {pe(PI * r1)} + {pe(PI * r2)}", None), (f"둘레 = {pe(PI * (R + r1 + r2))}", None)],
                area=[(f"큰 반원 = π × {sq(R)} × {{1/2}} = {pe(PI * R ** 2 / 2)}", None),
                      (f"작은 반원 2개 = {pe(PI * r1 ** 2 / 2)} + {pe(PI * r2 ** 2 / 2)}", None),
                      (f"넓이 = {pe(PI * R ** 2 / 2)} − {pe(PI * r1 ** 2 / 2)} − {pe(PI * r2 ** 2 / 2)} = {pe(PI * R ** 2 / 2 - PI * (r1 ** 2 + r2 ** 2) / 2)}", "큰 반원 − 작은 반원 2개")])

def s_semi1(R):
    R = R_(R); r = R / 2
    return dict(P=PI * R + PI * r + R, A=PI * R ** 2 / 2 - PI * r ** 2 / 2,
                per=[(f"큰 호 = {arc(R, '{1/2}')} = {pe(PI * R)}", None), (f"작은 호 = {arc(r, '{1/2}')} = {pe(PI * r)}", "작은 반원의 반지름 = 반지름 ÷ 2"),
                     (f"곧은 선 = {num(R)}", "남은 반지름 하나", True), (f"둘레 = {pe(PI * R + PI * r + R)}", None)],
                area=[(f"큰 반원 − 작은 반원 = π × {sq(R)} × {{1/2}} − π × {sq(r)} × {{1/2}} = {pe(PI * R ** 2 / 2)} − {pe(PI * r ** 2 / 2)}", None),
                      (f"넓이 = {pe(PI * R ** 2 / 2 - PI * r ** 2 / 2)}", None)])

def s_semi3(D1, D2, D3):
    D1, D2, D3 = R_(D1), R_(D2), R_(D3); R1, R2, R3 = D1 / 2, D2 / 2, D3 / 2; st = (D1 - D2) + D3
    return dict(P=PI * (R1 + R2 + R3) + st, A=PI * (R1 ** 2 - R2 ** 2 + R3 ** 2) / 2,
                per=[(f"큰 호 = {arc(R1, '{1/2}')} = {pe(PI * R1)}", None), (f"가운데 호 = {arc(R2, '{1/2}')} = {pe(PI * R2)}", None),
                     (f"작은 호 = {arc(R3, '{1/2}')} = {pe(PI * R3)}", None), (f"곧은 선 = ({num(D1)} − {num(D2)}) + {num(D3)} = {num(st)}", "지름 위에 남은 선분"),
                     (f"둘레 = {pe(PI * (R1 + R2 + R3) + st)}", None)],
                area=[("큰 반원 − 가운데 반원 + 작은 반원", None, None),
                      (f"= {pe(PI * R1 ** 2 / 2)} − {pe(PI * R2 ** 2 / 2)} + {pe(PI * R3 ** 2 / 2)} = {pe(PI * (R1 ** 2 - R2 ** 2 + R3 ** 2) / 2)}", None)])

def s_semi_circle(R):
    R = R_(R); r = R / 2
    return dict(P=PI * R + 2 * R + 2 * PI * r, A=PI * R ** 2 / 2 - PI * r ** 2,
                per=[(f"반원의 호 = {arc(R, '{1/2}')} = {pe(PI * R)}", None), (f"지름 = {num(2 * R)}", None, True),
                     (f"원의 둘레 = 2π × {num(r)} = {pe(2 * PI * r)}", "원의 지름 = 반지름"), (f"둘레 = {pe(PI * R + 2 * R + 2 * PI * r)}", None)],
                area=[(f"반원 − 원 = π × {sq(R)} × {{1/2}} − π × {sq(r)} = {pe(PI * R ** 2 / 2)} − {pe(PI * r ** 2)}", None),
                      (f"넓이 = {pe(PI * R ** 2 / 2 - PI * r ** 2)}", None)])

def s_circ2(r1, r2):
    r1, r2 = R_(r1), R_(r2); R = r1 + r2
    return dict(P=2 * PI * (R + r1 + r2), A=PI * (R ** 2 - r1 ** 2 - r2 ** 2),
                per=[(f"큰 원의 반지름 = {num(r1)} + {num(r2)} = {num(R)}", "두 원의 지름의 합 = 큰 원의 지름"),
                     (f"둘레 = 2π × {num(R)} + 2π × {num(r1)} + 2π × {num(r2)} = {pe(2 * PI * (R + r1 + r2))}", "세 원의 둘레")],
                area=[(f"넓이 = π × {sq(R)} − π × {sq(r1)} − π × {sq(r2)} = {pe(PI * R ** 2)} − {pe(PI * r1 ** 2)} − {pe(PI * r2 ** 2)} = {pe(PI * (R ** 2 - r1 ** 2 - r2 ** 2))}", None)])

def s_circ3(r1, r2, r3):
    r1, r2, r3 = R_(r1), R_(r2), R_(r3); R = r1 + r2 + r3
    return dict(P=2 * PI * (R + r1 + r2 + r3), A=PI * (R ** 2 - r1 ** 2 - r2 ** 2 - r3 ** 2),
                per=[(f"큰 원의 지름 = {num(2 * r1)} + {num(2 * r2)} + {num(2 * r3)} = {num(2 * R)} → 반지름 {num(R)}", None),
                     (f"둘레 = 2π × {num(R)} + 2π × {num(r1)} + 2π × {num(r2)} + 2π × {num(r3)} = {pe(2 * PI * (R + r1 + r2 + r3))}", "네 원의 둘레")],
                area=[(f"넓이 = π × {sq(R)} − π × {sq(r1)} − π × {sq(r2)} − π × {sq(r3)} = {pe(PI * (R ** 2 - r1 ** 2 - r2 ** 2 - r3 ** 2))}", None)])

def s_semi4(D, d):
    D, d = R_(D), R_(d); R, r = D / 2, d / 2; m = (D - 2 * d) / 2
    return dict(P=PI * (R + 2 * r + m), A=PI * (R ** 2 - 2 * r ** 2 + m ** 2) / 2,
                per=[(f"큰 호 = {arc(R, '{1/2}')} = {pe(PI * R)}", None), (f"작은 호 2개 = {arc(r, '{1/2}')} × 2 = {pe(2 * PI * r)}", None),
                     (f"아래 반원의 지름 = {num(D)} − {num(d)} × 2 = {num(2 * m)}", "가운데 남은 부분"), (f"아래 호 = {arc(m, '{1/2}')} = {pe(PI * m)}", None),
                     (f"둘레 = {pe(PI * (R + 2 * r + m))}", None)],
                area=[("큰 반원 − 작은 반원 2개 + 아래 반원", None, None),
                      (f"= {pe(PI * R ** 2 / 2)} − {pe(PI * r ** 2)} + {pe(PI * m ** 2 / 2)} = {pe(PI * (R ** 2 - 2 * r ** 2 + m ** 2) / 2)}", None)])

def s_taeguk(R, d1, d2):
    R = R_(R); r1, r2 = R_(d1) / 2, R_(d2) / 2
    return dict(P=PI * R + PI * (r1 + r2), A=PI * (R ** 2 + r1 ** 2 - r2 ** 2) / 2,
                per=[(f"큰 원의 절반 = {arc(R, '{1/2}')} = {pe(PI * R)}", None), (f"곡선 = {arc(r1, '{1/2}')} + {arc(r2, '{1/2}')} = {pe(PI * r1)} + {pe(PI * r2)}", "반원 2개의 호"),
                     (f"둘레 = {pe(PI * R + PI * (r1 + r2))}", None)],
                area=[("큰 반원 + 아래 작은 반원 − 위 작은 반원", None, None),
                      (f"= {pe(PI * R ** 2 / 2)} + {pe(PI * r1 ** 2 / 2)} − {pe(PI * r2 ** 2 / 2)} = {pe(PI * (R ** 2 + r1 ** 2 - r2 ** 2) / 2)}", None)])

def s_circ4(R, r1, r2):
    R, r1, r2 = R_(R), R_(r1), R_(r2)
    return dict(P=2 * PI * (R + 2 * r1 + 2 * r2), A=PI * (R ** 2 - 2 * r1 ** 2 - 2 * r2 ** 2),
                per=[(f"큰 원 = 2π × {num(R)} = {pe(2 * PI * R)}", None), (f"중간 원 2개 = 2π × {num(r1)} × 2 = {pe(4 * PI * r1)}", None),
                     (f"작은 원 2개 = 2π × {num(r2)} × 2 = {pe(4 * PI * r2)}", None), (f"둘레 = {pe(2 * PI * (R + 2 * r1 + 2 * r2))}", None)],
                area=[(f"넓이 = π × {sq(R)} − π × {sq(r1)} × 2 − π × {sq(r2)} × 2 = {pe(PI * R ** 2)} − {pe(2 * PI * r1 ** 2)} − {pe(2 * PI * r2 ** 2)} = {pe(PI * (R ** 2 - 2 * r1 ** 2 - 2 * r2 ** 2))}", None)])

def s_pin1(R):
    R = R_(R); r = R / 2
    return dict(P=2 * PI * R + 4 * PI * r + 4 * R, A=PI * R ** 2 - 2 * PI * r ** 2,
                per=[(f"큰 원 = 2π × {num(R)} = {pe(2 * PI * R)}", None), (f"반원의 호 4개 = {arc(r, '{1/2}')} × 4 = {pe(4 * PI * r)}", None),
                     (f"곧은 선 = {num(R)} × 4 = {num(4 * R)}", "반지름 4개"), (f"둘레 = {pe(2 * PI * R + 4 * PI * r + 4 * R)}", None)],
                area=[(f"큰 원 − 반원 4개 = π × {sq(R)} − π × {sq(r)} × {{1/2}} × 4 = {pe(PI * R ** 2)} − {pe(2 * PI * r ** 2)}", None),
                      (f"넓이 = {pe(PI * R ** 2 - 2 * PI * r ** 2)}", None)])

def s_pin2(R):
    R = R_(R); r = R / 2
    return dict(P=PI * R + 4 * PI * r, A=PI * R ** 2 / 2,
                per=[(f"큰 원의 호 2개 = {arc(R, '{1/4}')} × 2 = {pe(PI * R)}", "사분원의 호"), (f"반원의 호 4개 = {arc(r, '{1/2}')} × 4 = {pe(4 * PI * r)}", None),
                     (f"둘레 = {pe(PI * R + 4 * PI * r)}", None)],
                area=[("색칠한 반원을 옆의 빈 반원 자리로 옮기면 사분원 2개", "옮겨서 모으기", None), (f"넓이 = π × {sq(R)} × {{1/4}} × 2 = {pe(PI * R ** 2 / 2)}", None)])

def s_wave(D, d1, d2, d3):
    R = R_(D) / 2; r1, r2, r3 = R_(d1) / 2, R_(d2) / 2, R_(d3) / 2
    return dict(P=PI * (R + r1 + r2 + r3), A=PI * (R ** 2 + r1 ** 2 + r3 ** 2 - r2 ** 2) / 2,
                per=[(f"큰 호 = {arc(R, '{1/2}')} = {pe(PI * R)}", None),
                     (f"작은 호 3개 = {arc(r1, '{1/2}')} + {arc(r2, '{1/2}')} + {arc(r3, '{1/2}')} = {pe(PI * (r1 + r2 + r3))}", None),
                     (f"둘레 = {pe(PI * (R + r1 + r2 + r3))}", None)],
                area=[("큰 반원 + 아래 반원 2개 − 위 반원 1개", None, None),
                      (f"= {pe(PI * R ** 2 / 2)} + {pe(PI * r1 ** 2 / 2)} + {pe(PI * r3 ** 2 / 2)} − {pe(PI * r2 ** 2 / 2)} = {pe(PI * (R ** 2 + r1 ** 2 + r3 ** 2 - r2 ** 2) / 2)}", None)])

# ── ③ 부채꼴과 중심각 ──
def _ring(th, r, R, pre=None):
    th, r, R = R_(th), R_(r), R_(R); k = frac(th, 360); f = th / 360
    big, small, st = 2 * PI * R * f, 2 * PI * r * f, (R - r) * 2
    per = ([pre] if pre else []) + [(f"큰 호 = {arc(R, k)} = {pe(big)}", None), (f"작은 호 = {arc(r, k)} = {pe(small)}", None),
                                    (f"곧은 선 = ({num(R)} − {num(r)}) × 2 = {num(st)}", "양쪽 끝의 선분"), (f"둘레 = {pe(big + small + st)}", None)]
    area = [(f"π × {sq(R)} × {k} − π × {sq(r)} × {k} = {pe(PI * R ** 2 * f)} − {pe(PI * r ** 2 * f)} = {pe(PI * (R ** 2 - r ** 2) * f)}", "큰 부채꼴 − 작은 부채꼴")]
    return dict(P=big + small + st, A=PI * (R ** 2 - r ** 2) * f, per=per, area=area)

def s_ring(th, r, R):
    return _ring(th, r, R)

def s_ring_big(r, R, phi):
    th = 360 - R_(phi)
    d = _ring(th, r, R, (f"부채꼴의 중심각 = 360° − {num(phi)}° = {num(th)}°", "빈 곳의 각을 빼요", True))
    d["area"] = [(f"부채꼴의 중심각 = {num(th)}°", None, None)] + d["area"]
    return d

def s_sector_semi(R, th):
    R, th = R_(R), R_(th); r = R / 2; f = th / 360
    return dict(P=2 * PI * R * f + PI * r + R, A=PI * R ** 2 * f - PI * r ** 2 / 2,
                per=[(f"부채꼴의 호 = {arc(R, frac(th, 360))} = {pe(2 * PI * R * f)}", None), (f"반원의 호 = {arc(r, '{1/2}')} = {pe(PI * r)}", "반원의 반지름 = 반지름 ÷ 2"),
                     (f"곧은 선 = {num(R)}", "남은 반지름 하나", True), (f"둘레 = {pe(2 * PI * R * f + PI * r + R)}", None)],
                area=[(f"π × {sq(R)} × {frac(th, 360)} − π × {sq(r)} × {{1/2}} = {pe(PI * R ** 2 * f)} − {pe(PI * r ** 2 / 2)} = {pe(PI * R ** 2 * f - PI * r ** 2 / 2)}", "부채꼴 − 반원")])

def s_round_ring(th, r, R):
    th, r, R = R_(th), R_(r), R_(R); f = th / 360; w = (R - r) / 2
    big, small, ends = 2 * PI * R * f, 2 * PI * r * f, 2 * PI * w
    ring = PI * (R ** 2 - r ** 2) * f
    return dict(P=big + small + ends, A=ring + PI * w ** 2,
                per=[(f"큰 호 = {arc(R, frac(th, 360))} = {pe(big)}", None), (f"작은 호 = {arc(r, frac(th, 360))} = {pe(small)}", None),
                     (f"양 끝 반원의 호 2개 = {arc(w, '{1/2}')} × 2 = {pe(ends)}", f"반원의 지름 = {num(R)} − {num(r)}"), (f"둘레 = {pe(big + small + ends)}", None)],
                area=[(f"부채꼴 고리 = {pe(PI * R ** 2 * f)} − {pe(PI * r ** 2 * f)} = {pe(ring)}", "큰 부채꼴 − 작은 부채꼴"),
                      (f"양 끝 반원 2개 = 원 1개 = π × {sq(w)} = {pe(PI * w ** 2)}", None), (f"넓이 = {pe(ring)} + {pe(PI * w ** 2)} = {pe(ring + PI * w ** 2)}", None)])

def s_fan(r, R, th):
    r, R, th = R_(r), R_(R), R_(th); f = th / 360; k = frac(th, 360)
    big, small, st = 2 * PI * R * f * 3, 2 * PI * r * f * 3, (R - r) * 6
    tot = 3 * th
    return dict(P=big + small + st, A=PI * (R ** 2 - r ** 2) * tot / 360,
                per=[(f"큰 호 3개 = {arc(R, k)} × 3 = {pe(big)}", None), (f"작은 호 3개 = {arc(r, k)} × 3 = {pe(small)}", None),
                     (f"곧은 선 = ({num(R)} − {num(r)}) × 6 = {num(st)}", "날개마다 2개"), (f"둘레 = {pe(big + small + st)}", None)],
                area=[(f"날개 3장의 중심각 합 = {num(th)}° × 3 = {num(tot)}°", None, True),
                      (f"(π × {sq(R)} − π × {sq(r)}) × {frac(tot, 360)} = ({pe(PI * R ** 2)} − {pe(PI * r ** 2)}) × {frac(tot, 360)} = {pe(PI * (R ** 2 - r ** 2) * tot / 360)}", "고리 전체의 몇 분의 몇")])

def s_target(r, w):
    r, w = R_(r), R_(w); R = r + w
    st = r * 4 + w * 4; sm = 2 * PI * r; bg = PI * R
    return dict(P=st + sm + bg, A=PI * R ** 2 / 2,
                per=[(f"큰 원의 반지름 = {num(r)} + {num(w)} = {num(R)}", None), (f"곧은 선 = {num(r)} × 4 + {num(w)} × 4 = {num(st)}", None),
                     (f"작은 호 4개 = {arc(r, '{1/4}')} × 4 = {pe(sm)}", None), (f"큰 호 2개 = {arc(R, '{1/4}')} × 2 = {pe(bg)}", None),
                     (f"둘레 = {pe(st + sm + bg)}", None)],
                area=[("안쪽 조각 1개 + 바깥 조각 1개 = 큰 사분원 1개", "옮겨서 모으기", None), (f"넓이 = π × {sq(R)} × {{1/4}} × 2 = {pe(PI * R ** 2 / 2)}", None)])

def s_stairs(th, r1, r2, r3):
    th, r1, r2, r3 = R_(th), R_(r1), R_(r2), R_(r3); f = th / 360; k = frac(th, 360)
    d = lambda a, b: f"({num(max(a, b))} − {num(min(a, b))})"
    st = r1 + abs(r2 - r1) + abs(r3 - r2) + r3
    return dict(P=st + 2 * PI * (r1 + r2 + r3) * f, A=PI * (r1 ** 2 + r2 ** 2 + r3 ** 2) * f,
                per=[(f"곧은 선 = {num(r1)} + {d(r1, r2)} + {d(r2, r3)} + {num(r3)} = {num(st)}", "계단의 세로 선분"),
                     (f"호 = 2π × ({num(r1)} + {num(r2)} + {num(r3)}) × {k} = {pe(2 * PI * (r1 + r2 + r3) * f)}", "세 부채꼴의 호"),
                     (f"둘레 = {pe(st + 2 * PI * (r1 + r2 + r3) * f)}", None)],
                area=[(f"π × ({sq(r1)} + {sq(r2)} + {sq(r3)}) × {k} = π × {num(r1 ** 2 + r2 ** 2 + r3 ** 2)} × {k} = {pe(PI * (r1 ** 2 + r2 ** 2 + r3 ** 2) * f)}", "세 부채꼴의 합")])

def s_pacman(R, th, e):
    R, th, e = R_(R), R_(th), R_(e); rest = 360 - th; f = rest / 360
    return dict(P=2 * PI * R * f + 2 * R + 2 * PI * e, A=PI * R ** 2 * f - PI * e ** 2,
                per=[(f"남은 중심각 = 360° − {num(th)}° = {num(rest)}°", None, True), (f"호 = {arc(R, frac(rest, 360))} = {pe(2 * PI * R * f)}", None),
                     (f"곧은 선 = {num(R)} × 2 = {num(2 * R)}", "입의 두 반지름"), (f"눈 = 2π × {num(e)} = {pe(2 * PI * e)}", None),
                     (f"둘레 = {pe(2 * PI * R * f + 2 * R + 2 * PI * e)}", None)],
                area=[(f"π × {sq(R)} × {frac(rest, 360)} − π × {sq(e)} = {pe(PI * R ** 2 * f)} − {pe(PI * e ** 2)} = {pe(PI * R ** 2 * f - PI * e ** 2)}", "남은 부채꼴 − 눈")])

def s_drop(R, th, a, h):
    R, th, a, h = R_(R), R_(th), R_(a), R_(h); f = th / 360
    return dict(P=2 * PI * R * f + 2 * a + 2 * PI * h, A=PI * R ** 2 * f + a * a - PI * h ** 2,
                per=[(f"호 = {arc(R, frac(th, 360))} = {pe(2 * PI * R * f)}", None), (f"곧은 선 = {num(a)} × 2 = {num(2 * a)}", "정사각형의 바깥 두 변"),
                     (f"구멍 = 2π × {num(h)} = {pe(2 * PI * h)}", None), (f"둘레 = {pe(2 * PI * R * f + 2 * a + 2 * PI * h)}", None)],
                area=[("부채꼴 + 정사각형 − 구멍", None, None),
                      (f"= {pe(PI * R ** 2 * f)} + {num(a * a)} − {pe(PI * h ** 2)} = {pe(PI * R ** 2 * f + a * a - PI * h ** 2)}", None)])

def s_rot(r, th):
    r, th = R_(r), R_(th); f = th / 360
    return dict(P=2 * PI * r + 2 * PI * 2 * r * f, A=PI * (2 * r) ** 2 * f,
                per=[(f"반원의 호 2개 = {arc(r, '{1/2}')} × 2 = {pe(2 * PI * r)}", None),
                     (f"큰 부채꼴의 반지름 = AB = {num(2 * r)} → 호 = {arc(2 * r, frac(th, 360))} = {pe(2 * PI * 2 * r * f)}", "지름이 돌아간 자국"),
                     (f"둘레 = {pe(2 * PI * r + 2 * PI * 2 * r * f)}", None)],
                area=[("돌린 반원 + 부채꼴 − 처음 반원 = 부채꼴", "같은 반원은 지워져요", None), (f"넓이 = π × {sq(2 * r)} × {frac(th, 360)} = {pe(PI * (2 * r) ** 2 * f)}", None)])

def s_tri3(a, b, c, r):
    a, b, c, r = R_(a), R_(b), R_(c), R_(r)
    st = a + b + c - 6 * r
    return dict(P=st + PI * r, A=a * b / 2 - PI * r ** 2 / 2,
                per=[(f"곧은 선 = ({num(a)} + {num(b)} + {num(c)}) − {num(r)} × 6 = {num(st)}", "세 변에서 반지름 6개를 빼요"),
                     (f"세 중심각의 합 = 180° → 호 = {arc(r, '{180/360}')} = {pe(PI * r)}", "삼각형의 세 각의 합"), (f"둘레 = {pe(st + PI * r)}", None)],
                area=[(f"삼각형 = {num(a)} × {num(b)} ÷ 2 = {num(a * b / 2)}", "직각을 낀 두 변"), (f"부채꼴 3개 = π × {sq(r)} × {{180/360}} = {pe(PI * r ** 2 / 2)}", None),
                      (f"넓이 = {num(a * b / 2)} − {pe(PI * r ** 2 / 2)} = {pe(a * b / 2 - PI * r ** 2 / 2)}", None)])

SHAPES = {
    "두 사분원이 겹친 부분": s_overlap, "사분원 3개와 대각선": s_diag, "네 반원이 만든 꽃잎": s_petal, "정사각형 속 원과 사분원이 만든 잎": s_leaf4,
    "네 귀퉁이 사분원을 잘라 낸 부분": s_corner4, "사분원 2개와 반원을 잘라 낸 부분": s_twoq_semi, "이웃한 두 변 위 반원의 바깥 부분": s_adj_semi,
    "사분원 속 반원 (초승달)": s_crescent, "사분원 속 두 반원": s_q2semi, "크기가 다른 두 사분원을 잘라 낸 부분": s_twoq_diff,
    "정사각형 속 바람개비": s_pinwheel_sq, "두 정사각형과 사분원 2개": s_twosq, "반원을 붙이고 파낸 정사각형": s_bumps,
    "반원 속 두 반원": s_semi2, "반원 속 반원 하나": s_semi1, "반원 속 반원 속 반원": s_semi3, "반원 속 원": s_semi_circle,
    "큰 원 속 두 원": s_circ2, "큰 원 속 세 원": s_circ3, "반원 4개로 만든 도형": s_semi4, "크기가 다른 태극 무늬": s_taeguk,
    "큰 원 속 네 원": s_circ4, "원 속 바람개비 ① (반원 4개 빼기)": s_pin1, "원 속 바람개비 ② (엇갈려 색칠)": s_pin2, "반원 4개로 만든 물결": s_wave,
    "부채꼴 고리": s_ring, "중심각이 큰 부채꼴 고리 (빈 곳의 각)": s_ring_big, "부채꼴 속 반원": s_sector_semi, "양 끝이 둥근 부채꼴 고리": s_round_ring,
    "선풍기 날개": s_fan, "엇갈려 색칠한 과녁": s_target, "부채꼴 계단": s_stairs, "팩맨 모양": s_pacman, "구멍 뚫린 물방울": s_drop,
    "돌린 반원": s_rot, "삼각형 세 꼭짓점의 부채꼴": s_tri3,
}
PLANS = {"per": "둘레 = 곡선(호) + 곧은 선 · 호 = 2π × (반지름) × {(중심각)/360}",
         "area": "넓이 = 큰 도형에서 빼거나 · 더하거나 · 옮겨서 모으기 · 부채꼴 = π × (반지름)^{2} × {(중심각)/360}"}

def qtext(c):
    R = c.x.R
    sp_ = sorted([s for s in R.spans if s.size > 7.5], key=lambda s: (round(s.cy / 3), s.x0))
    t = " ".join(s.t for s in sp_)
    m = re.search(r"((?:한 변|반지름|지름|중심|큰 원|세 변|중심각)[^.]*?(?:\.[^.]*?)*?구하시오\.)", t)
    need(m, "발문")
    return re.sub(r"\s+", " ", m.group(1))

def solve(c, order):
    topic = c.it["topic"]
    shape, kind = topic.rsplit(" · ", 1)
    need(shape in SHAPES, f"유형 {shape}")
    q0 = c.text(qtext(c))
    nums = [sp.Rational(v) for v in re.findall(r"(\d+(?:\.\d+)?)\s?(?:cm|°)", q0)]
    d = SHAPES[shape](*nums)
    per = kind == "둘레"
    got = d["P"] if per else d["A"]
    want = AV.val(c.ans0.replace(" ", ""))
    need(want is not None and sp.simplify(got - want) == 0, f"{c.no} 답 {pe(got)} vs {c.ans0}")
    c.P.checks += 1
    rows = d["per"] if per else d["area"]
    lines = []
    for r_ in rows:
        s, memo = r_[0], r_[1]
        nc = len(r_) > 2 and r_[2] in (True, None)
        lines.append(L(s, memo, nc=nc))
    unit = "cm" if per else "cm²"
    ans = f"{par(got)} {unit}"
    if per:
        q = re.sub(r"둘레와 넓이를 각각 구하시오\.", "둘레를 구하시오.", q0)
    else:
        q = re.sub(r"둘레와 넓이를 각각 구하시오\.", "넓이를 구하시오.", q0)
    # 그림 — 예제(풀이 칸이 있는 것)는 그림 칸만
    bb = c.it["bbox"]
    labs = c.x.label_lines()
    eqx = [l.x0 for l in labs if "=" in l.s or re.match(r"\((1|2)\)", l.s)]
    if eqx and bb[2] - bb[0] > 400:
        ql = [l for l in labs if "구하시오" in l.s]
        ytop = (max(l.y1 for l in ql) + 2) if ql else bb[1] + 30
        f = c.fig(clip=(bb[0], ytop, min(eqx) - 4, bb[3]))
    else:
        f = c.fig()
    if f:
        f["must"] = 1
    st = order.index(shape) + 1
    return dict(st=st, q=q, plan=PLANS["per" if per else "area"], lines=lines, ans=ans, chk=c.ans0, fig=f)
