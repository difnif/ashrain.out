import json, os
from PIL import Image, ImageDraw, ImageFont
R = json.load(open('/tmp/mj3/index3.json')); raw = '/tmp/mj3/raw'; O = '/tmp/mj3/out3/boss'; os.makedirs(O, exist_ok=True)
COST = ['smoke', 'roses', 'suit', 'ink', 'letters', 'mirror', 'pajama', 'rain', 'ball', 'hoodie']
# (코드, 같은 코드 안 몇 번째 Job, 그림 번호, 메모)
PICK = [('W1', 0, 1, ''), ('W3', 0, 1, ''), ('W4', 0, 2, ''), ('W6', 0, 1, ''), ('W7', 0, 1, ''), ('W9', 1, 1, ''), ('W10', 0, 3, 'v1'),
        ('M1', 0, 0, 'v1'), ('M2', 0, 1, ''), ('M3', 0, 2, ''), ('M5', 0, 1, ''), ('M6', 0, 2, ''), ('M8', 0, 0, ''), ('M10', 0, 1, '')]
jobs = {}
for r in R:
    if r['src'] in ('3', '3v') and r['code'] and r['code'][0] in 'WM' and r['code'][1:].isdigit(): jobs.setdefault(r['code'], []).append(r)
idx = {}; cells = []
for code, ji, num, note in PICK:
    r = jobs[code][ji]; f = [x for x in r['files'] if x.endswith(f'_{num}.png')][0]
    name = f"boss-{code}-{COST[int(code[1:]) - 1]}{'-v1' if note else ''}.webp"
    im = Image.open(os.path.join(raw, f)).convert('RGB'); im.save(f'{O}/{name}', 'WEBP', quality=84, method=6)
    idx[name] = {'line': code, 'version': 'v1(걱정 판)' if r['src'] == '3v' else '첫 판', 'job': r['job'], 'num': num, 'prompt': r['desc'].split(' Job ID:')[0], 'size': list(im.size)}
    cells.append((f'{code} {COST[int(code[1:]) - 1]}', im))
json.dump(idx, open(f'{O}/index.json', 'w'), ensure_ascii=False, indent=1)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
TW, TH, cols, pad = 240, 360, 7, 4; rows = (len(cells) + cols - 1) // cols
sh = Image.new('RGB', (pad + cols * (TW + pad), pad + rows * (TH + pad)), (20, 20, 24)); d = ImageDraw.Draw(sh)
for n, (lab, im) in enumerate(cells):
    x = pad + (n % cols) * (TW + pad); y = pad + (n // cols) * (TH + pad); sh.paste(im.resize((TW, TH), Image.LANCZOS), (x, y))
    d.rectangle([x, y, x + 6 + d.textlength(lab, font=font), y + 20], fill=(0, 0, 0)); d.text((x + 3, y + 1), lab, fill=(255, 225, 110), font=font)
sh.save('/mnt/user-data/outputs/보스시안-고른것.jpg', quality=86); print(sh.size, len(cells))
