import sys, re, json, itertools, collections
doc, idx = sys.argv[1], sys.argv[2]
src = open(doc, encoding='utf-8').read().split('\n')
plan, head, i = [], None, 0
while i < len(src):
    m = re.match(r'\*\*\[(\w+)\] (.+?)\*\* — (\d+)개', src[i])
    if m: head = m.group(1)
    if src[i].startswith('```'):
        j = i + 1; body = []
        while not src[j].startswith('```'): body.append(src[j]); j += 1
        plan.append((head, ' '.join(body).strip())); i = j
    i += 1
res = json.load(open(idx))
have = collections.defaultdict(set); dup = collections.Counter()
for r in res: have[r['code']].add(tuple(r['combo'])); dup[(r['code'], tuple(r['combo']))] += 1
for code, p in plan:
    groups = [[o.strip() for o in x[1:-1].split(',')] for x in re.findall(r'\{[^}]*\}', p)]
    allc = set(itertools.product(*[range(len(g)) for g in groups]))
    miss = sorted(allc - have[code])
    if not miss: continue
    print(f'== {code}: missing {len(miss)} / {len(allc)}')
    # per-group coverage of missing
    for gi, g in enumerate(groups):
        c = collections.Counter(m[gi] for m in miss)
        print('   group', gi, {g[k][:38]: v for k, v in sorted(c.items())})
print('dups:', sum(v - 1 for v in dup.values()), 'extra jobs;', collections.Counter(k[0] for k, v in dup.items() if v > 1))
