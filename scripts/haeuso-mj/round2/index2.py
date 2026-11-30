import sys, os, re, json, itertools, collections, difflib
from PIL import Image
doc, raw, out = sys.argv[1], sys.argv[2], sys.argv[3]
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
def norm(s): return re.sub(r'\s+', ' ', s).strip().lower()
table = {}
for (code, name), p in plan:
    parts = re.split(r'(\{[^}]*\})', p)
    groups = [[o.strip() for o in x[1:-1].split(',')] for x in parts if x.startswith('{')]
    for combo in itertools.product(*[range(len(g)) for g in groups]):
        it = iter(combo); gi = iter(groups); s = ''
        for x in parts:
            if x.startswith('{'): g = next(gi); s += g[next(it)]
            else: s += x
        body = norm(s.split(' --')[0])
        table.setdefault(body, []).append((code, combo, s))
print('plan prompts', sum(len(v) for v in table.values()), 'unique', len(table))
fs = sorted(os.listdir(raw)); jobs = collections.OrderedDict()
for f in fs:
    m = re.match(r'(.*)_([0-9a-f\-]{36})_(\d)\.png$', f)
    jobs.setdefault(m.group(2), []).append(f)
res, miss = [], []
keys = list(table)
for jid, files in jobs.items():
    im = Image.open(os.path.join(raw, files[0])); desc = im.info.get('Description', '')
    body = norm(desc.split(' Job ID:')[0].split(' --')[0])
    params = ' --' + desc.split(' Job ID:')[0].split(' --', 1)[1] if ' --' in desc else ''
    hit = table.get(body)
    how = 'exact'
    if not hit:
        c = difflib.get_close_matches(body, keys, n=1, cutoff=0.9)
        hit = table.get(c[0]) if c else None; how = 'close' if hit else 'none'
    rec = {'job': jid, 'files': sorted(files), 'size': im.size, 'params': params.strip(), 'desc': desc, 'how': how,
           'code': hit[0][0] if hit else None, 'combo': list(hit[0][1]) if hit else None}
    res.append(rec)
    if how != 'exact': miss.append(rec)
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
cnt = collections.Counter(r['code'] for r in res)
want = collections.Counter()
for v in table.values():
    for code, combo, s in v: want[code] += 1
print('jobs', len(res), 'matched', sum(1 for r in res if r['code']), 'close', sum(1 for r in res if r['how']=='close'), 'none', sum(1 for r in res if r['how']=='none'))
for code in [c for (c, n), p in plan]:
    got = cnt.get(code, 0)
    uniq = len({tuple(r['combo']) for r in res if r['code'] == code})
    print(f'{code:5} got {got:3} jobs  distinct {uniq:3} / {want[code]:3}')
for r in miss[:20]: print('MISS', r['how'], r['job'][:8], r['desc'][:160])
