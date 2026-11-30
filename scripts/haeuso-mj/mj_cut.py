# 고른 시트를 앞 · 옆 · 뒤로 나눠 배경 빼기: python3 -I cutpets.py <model> <out_dir> <idx,idx,...|all>
import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import json, sys, os, io
import numpy as np
from PIL import Image
from rembg import new_session, remove
model, out, which = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
idx = json.load(open(WORK + '/index.json')); met = json.load(open(WORK + '/metrics.json')); picks = json.load(open(WORK + '/picks.json'))
keys = list(picks.keys()) if which == 'all' else which.split(',')
sess = new_session(model)
for k in keys:
    j = idx[int(k)]; c = picks[k]
    f = [x for x in j['files'] if x.endswith(f'_{c}.png')][0]
    im = Image.open(os.path.join(WORK + '/raw', f)).convert('RGB'); W, H = im.size
    bx = met[f]['boxes']
    cuts = [0, (bx[0][2] + bx[1][0]) // 2, (bx[1][2] + bx[2][0]) // 2, W]
    for v, name in enumerate('fsb'):
        p = os.path.join(out, f'{k}-{name}.png')
        if os.path.exists(p): continue
        reg = im.crop((cuts[v], 0, cuts[v + 1], H))
        o = remove(reg, session=sess)
        o.save(p)
    print(k, f, flush=True)
