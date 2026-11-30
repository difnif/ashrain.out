# printav — 단위가 섞인 양(m cm · L mL · kg g · 시간 분) 셈 도우미 — 세로셈처럼 단위끼리, 받아올림 · 받아내림 메모까지
import re

def parse_mcm(s):
    """「13m 23cm」 → 1323(cm) · 「62m」 → 6200 · 「45cm」 → 45"""
    m = re.fullmatch(r"\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*cm)?\s*", s.replace("`", ""))
    if not m or (m.group(1) is None and m.group(2) is None):
        return None
    return int(m.group(1) or 0) * 100 + int(m.group(2) or 0)

def mcm(v, big="m", small="cm", k=100):
    a, b = divmod(v, k)
    if a and b:
        return f"{a}{big} {b}{small}"
    return f"{a}{big}" if a else f"{b}{small}"

def add_lines(a, b, big="m", small="cm", k=100):
    """a + b (작은 단위 수) → (식 글자, 메모)"""
    (a1, a2), (b1, b2) = divmod(a, k), divmod(b, k)
    s2 = a2 + b2
    memo = f"{small}끼리 {a2} + {b2} = {s2}"
    if s2 >= k:
        memo += f" → {k}{small} = 1{big} 받아올림"
    else:
        memo += f" · {big}끼리 {a1} + {b1} = {a1 + b1}"
    return f"{mcm(a, big, small, k)} + {mcm(b, big, small, k)} = {mcm(a + b, big, small, k)}", memo

def sub_lines(a, b, big="m", small="cm", k=100):
    (a1, a2), (b1, b2) = divmod(a, k), divmod(b, k)
    if a2 < b2:
        memo = f"{small}끼리 {a2} − {b2} 안 돼서 1{big} = {k}{small} 빌려 와요 → {a2 + k} − {b2} = {a2 + k - b2}"
    else:
        memo = f"{small}끼리 {a2} − {b2} = {a2 - b2} · {big}끼리 {a1} − {b1} = {a1 - b1}"
    return f"{mcm(a, big, small, k)} − {mcm(b, big, small, k)} = {mcm(a - b, big, small, k)}", memo
