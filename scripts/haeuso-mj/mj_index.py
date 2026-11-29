import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import os, re, json, collections, sys
from PIL import Image
d = sys.argv[1]
fs = sorted(os.listdir(d))
jobs = collections.OrderedDict()
for f in fs:
    m = re.match(r'(.*)_([0-9a-f\-]{36})_(\d)\.png$', f)
    if not m: continue
    jid = m.group(2)
    if jid not in jobs:
        im = Image.open(os.path.join(d, f))
        desc = im.info.get('Description', '')
        ct = im.info.get('Creation Time', '')
        jobs[jid] = {'job': jid, 'desc': desc, 'files': [], 'time': ct}
    jobs[jid]['files'].append(f)
out = []
for j in jobs.values():
    desc = j['desc']
    m = re.search(r'of one (.*?), wearing a small knitted (.*?) scarf', desc)
    subj = m.group(1) if m else desc[:80]
    scarf = m.group(2) if m else ''
    m2 = re.search(r'soft round plush shapes, (.*?), clean thin', desc)
    eyes = m2.group(1) if m2 else ''
    out.append({'job': j['job'], 'subj': subj, 'scarf': scarf, 'eyes': eyes, 'files': j['files'], 'desc': desc, 'time': j['time']})
json.dump(out, open(WORK + '/index.json', 'w'), ensure_ascii=False, indent=1)
for i, o in enumerate(out):
    print(i, o['job'][:8], '|', o['subj'], '|', o['scarf'], '|', o['eyes'], '|', len(o['files']))
