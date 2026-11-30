import json, os, re
from PIL import Image
raw = '/tmp/mj3/raw'; O = '/tmp/mj3/out2'
rank = json.load(open('/tmp/mj3/rank_fresh.json')); res = {r['job']: r for r in json.load(open('/tmp/mj3/index3.json'))}
src = open('/home/claude/ashrain.out/scripts/haeuso-mj/round2/convert.py', encoding='utf-8').read()
NM = eval(src[src.index('NM = {') + 5: src.index('\n}\n', src.index('NM = {')) + 2])
NM['C4'] = ('chapters', lambda c: 'ch4-%s-%s' % ('capsuletrain paperboat rainbowpath shootingstars'.split()[c[0]], ['watercolor', 'chalk'][c[1]]))
jobof = lambda f: f.rsplit('_', 1)[0][-36:]
idx = {}; picks = {}
for k, cands in sorted(rank.items()):
    code, cb = k.split(); c = [int(x) for x in cb.split('-')]
    f = cands[0][1]; picks[k] = f
    folder, fn = NM[code]; name = fn(c); os.makedirs(f'{O}/{folder}', exist_ok=True)
    im = Image.open(os.path.join(raw, f)).convert('RGB'); im.save(f'{O}/{folder}/{name}.webp', 'WEBP', quality=82, method=6)
    r = res[jobof(f)]
    idx.setdefault(folder, {})[name + '.webp'] = {'line': code, 'combo': c, 'job': r['job'], 'num': int(f.rsplit('_', 1)[1][:-4]),
                                                  'prompt': r['desc'].split(' Job ID:')[0], 'size': list(im.size), 'round': '2차 다시'}
for folder, v in idx.items():
    json.dump(v, open(f'{O}/{folder}/index.json', 'w'), ensure_ascii=False, indent=1); print(folder, len(v))
json.dump(picks, open('/tmp/mj3/picks_fresh_AC.json', 'w'), indent=0)
