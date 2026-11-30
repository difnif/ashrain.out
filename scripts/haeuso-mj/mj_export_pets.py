# 게임에 넣기: python3 -I buildpets.py <fin_dir> <repo_pets_dir> <js_out>
import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import json, os, sys, shutil
from PIL import Image
fin, dst, jsout = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(dst, exist_ok=True)
roster = json.load(open(WORK + '/roster.json')); info = json.load(open(os.path.join(fin, 'info.json')))
GORD = ['dog', 'cat', 'bird', 'horse', 'bear', 'farm', 'wild']
items = sorted(roster.items(), key=lambda kv: (GORD.index(kv[1][2]), kv[1][1]))
CELL, COLS = 112, 10
rows = (len(items) + COLS - 1) // COLS
atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0))
pets = []
for n, (k, r) in enumerate(items):
    pid, ko, g, z = r[:4]
    for v in 'fsb':
        shutil.copyfile(os.path.join(fin, f'{k}-{v}.webp'), os.path.join(dst, f'{pid}-{v}.webp'))
    im = Image.open(os.path.join(fin, f'{k}-f.webp')).convert('RGBA')
    s = min((CELL - 8) / im.width, (CELL - 6) / im.height)
    t = im.convert('RGBa').resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).convert('RGBA')
    atlas.alpha_composite(t, ((n % COLS) * CELL + (CELL - t.width) // 2, (n // COLS) * CELL + CELL - 3 - t.height))
    o = {'id': pid, 'ko': ko, 'g': g, 'z': z, 'd': info[k]['dims'], 'a': n}
    if len(r) > 4: o['ji'] = r[4]
    pets.append(o)
atlas.save(os.path.join(dst, 'atlas.webp'), 'WEBP', quality=84, alpha_quality=88, method=6)
def js(o):
    s = f"{{ id: '{o['id']}', ko: '{o['ko']}', g: '{o['g']}', z: '{o['z']}', d: {json.dumps(o['d']).replace(' ', '')}, a: {o['a']}"
    if 'ji' in o: s += f", ji: '{o['ji']}'"
    return s + ' }'
open(jsout, 'w').write('const PETS = [\n  ' + ',\n  '.join(js(o) for o in pets) + ',\n];\n')
tot = sum(os.path.getsize(os.path.join(dst, f)) for f in os.listdir(dst))
print(len(pets), 'pets', atlas.size, os.path.getsize(os.path.join(dst, 'atlas.webp')) // 1024, 'KB atlas', tot // 1024, 'KB total')
