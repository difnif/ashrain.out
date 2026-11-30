import sys, re, json, itertools, collections
doc, idx, out = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(doc, encoding='utf-8').read().split('\n')
plan, head, i = [], None, 0
while i < len(src):
    m = re.match(r'\*\*\[(\w+)\] (.+?)\*\* — (\d+)개', src[i])
    if m: head = (m.group(1), m.group(2))
    if src[i].startswith('```'):
        j = i + 1; body = []
        while not src[j].startswith('```'): body.append(src[j]); j += 1
        plan.append((head, ' '.join(body).strip())); i = j
    i += 1
res = json.load(open(idx))
have = collections.defaultdict(set)
for r in res: have[r['code']].add(tuple(r['combo']))
def subsets(n):
    for mask in range(1, 1 << n): yield [k for k in range(n) if mask >> k & 1]
lines, total = ['스며듦 — 2차에서 안 온 것만 다시 (2026-11-30)', '#### 줄은 제목이라 붙여 넣지 않는다.', ''], 0
for (code, name), p in plan:
    parts = re.split(r'(\{[^}]*\})', p)
    groups = [[o.strip() for o in x[1:-1].split(',')] for x in parts if x.startswith('{')]
    miss = set(itertools.product(*[range(len(g)) for g in groups])) - have[code]
    k = 0
    while miss:
        best = None
        for box in itertools.product(*[list(subsets(len(g))) for g in groups]):
            cells = set(itertools.product(*box))
            if len(cells) > 40: continue
            new = len(cells & miss)
            if not new: continue
            score = new - 0.6 * (len(cells) - new)
            if best is None or score > best[0]: best = (score, box, cells)
        _, box, cells = best; miss -= cells; k += 1
        gi = iter(box); s = ''
        for x in parts:
            if x.startswith('{'):
                sel = [groups[len([y for y in parts[:parts.index(x)] if y.startswith('{')])][q] for q in next(gi)]
                s += sel[0] if len(sel) == 1 else '{' + ', '.join(sel) + '}'
            else: s += x
        lines += [f'#### [{code}-{k}] {name} — {len(cells)}개', s, '']; total += len(cells)
lines.insert(2, f'모두 {total}개')
open(out, 'w', encoding='utf-8').write('\n'.join(lines))
print('total', total, 'prompts', sum(1 for l in lines if l.startswith('####')))
