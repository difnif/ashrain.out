import sys, os, re, json, itertools, collections, difflib
from PIL import Image
raw, out = sys.argv[1], sys.argv[2]
SRC = [  # 뒤의 것이 앞의 것보다 우선(최신 판)
 ('1',  '/mnt/user-data/outputs/스며듦-그림프롬프트.md', 'md'),
 ('2',  '/mnt/user-data/outputs/스며듦-그림프롬프트2.md', 'md'),
 ('2r', '/mnt/user-data/outputs/스며듦-프롬프트-2차-다시.txt', 'txt'),
 ('3o', '/tmp/p3/그림프롬프트3.before.md', 'md'),
 ('3a', '/tmp/p3/그림프롬프트3.v2.md', 'md'),
 ('3v', '/tmp/p3/그림프롬프트3.v3.md', 'md'),
 ('3',  '/mnt/user-data/outputs/스며듦-그림프롬프트3.md', 'md'),
]
def blocks_md(path):
    L = open(path, encoding='utf-8').read().split('\n'); res, head, i = [], None, 0
    while i < len(L):
        m = re.match(r'\*\*\[([\w-]+)\] (.+?)\*\* — ', L[i])
        if m: head = (m.group(1), m.group(2))
        if L[i].startswith('```'):
            j = i + 1; body = []
            while not L[j].startswith('```'): body.append(L[j]); j += 1
            res.append((head, ' '.join(body).strip())); i = j
        i += 1
    return res
def blocks_txt(path):
    L = open(path, encoding='utf-8').read().split('\n'); res = []
    for i, l in enumerate(L):
        m = re.match(r'#### \[([\w-]+)\] (.+?)(?: — .*)?$', l)
        if m:
            k = i + 1
            while not L[k].strip(): k += 1
            res.append(((m.group(1), m.group(2)), L[k].strip()))
    return res
def norm(s):
    s = re.sub(r'https?://\S+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip().lower()
table = {}
for tag, path, kind in SRC:
    for head, p in (blocks_md(path) if kind == 'md' else blocks_txt(path)):
        if head is None or '<' in p: continue
        code, name = head
        parts = re.split(r'(\{[^}]*\})', p)
        groups = [[o.strip() for o in x[1:-1].split(',')] for x in parts if x.startswith('{')]
        for combo in itertools.product(*[range(len(g)) for g in groups]):
            it = iter(combo); gi = iter(groups); s = ''
            for x in parts:
                if x.startswith('{'): g = next(gi); s += g[next(it)]
                else: s += x
            body = norm(s.split(' --')[0])
            table.setdefault(body, []).append({'src': tag, 'code': code, 'name': name, 'combo': list(combo)})
print('table bodies', len(table))
jobs = collections.OrderedDict()
for f in sorted(os.listdir(raw)):
    m = re.match(r'(.*)_([0-9a-f\-]{36})_(\d)\.png$', f)
    if not m: print('odd name', f); continue
    jobs.setdefault(m.group(2), []).append(f)
keys = list(table); res = []
for jid, files in jobs.items():
    im = Image.open(os.path.join(raw, files[0])); desc = im.info.get('Description', '')
    head = desc.split(' Job ID:')[0]
    body = norm(head.split(' --')[0]); params = ('--' + head.split(' --', 1)[1]) if ' --' in head else ''
    hits = table.get(body); how = 'exact'
    if not hits:
        c = difflib.get_close_matches(body, keys, n=1, cutoff=0.9)
        hits = table.get(c[0]) if c else None; how = 'close' if hits else 'none'
    best = hits[-1] if hits else None   # 가장 최신 판
    res.append({'job': jid, 'files': sorted(files), 'size': im.size, 'params': params, 'how': how,
                'src': best['src'] if best else None, 'code': best['code'] if best else None,
                'name': best['name'] if best else None, 'combo': best['combo'] if best else None,
                'also': sorted({h['src'] for h in hits}) if hits else [], 'hits': hits or [], 'desc': desc})
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
print('jobs', len(res), 'images', sum(len(r['files']) for r in res),
      'exact', sum(r['how']=='exact' for r in res), 'close', sum(r['how']=='close' for r in res), 'none', sum(r['how']=='none' for r in res))
cnt = collections.Counter((r['src'], r['code']) for r in res if r['code'])
for (s, c), n in sorted(cnt.items(), key=lambda x: (x[0][0], x[0][1])): print(f'  {s:3} {c:6} {n:3} jobs')
sizes = collections.Counter(tuple(r['size']) for r in res); print('sizes', sizes.most_common(8))
pc = collections.Counter(re.sub(r'https?://\S+', 'URL', r['params']) for r in res); print('params'); [print('  ', n, p[:150]) for p, n in pc.most_common(12)]
for r in [r for r in res if r['how'] != 'exact'][:12]: print('MISS', r['how'], r['code'], r['desc'][:170])
