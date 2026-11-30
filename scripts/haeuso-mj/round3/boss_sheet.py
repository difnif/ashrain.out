import json, os, sys
from PIL import Image, ImageDraw, ImageFont
R = json.load(open('/tmp/mj3/index3.json')); raw = '/tmp/mj3/raw'
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13)
COST = ['smoke', 'roses', 'suit', 'ink', 'letters', 'mirror', 'pajama', 'rain', 'ball', 'hoodie']
def sheet(jobs, out, tw, th, per_row):
    cols = per_row * 4; rows = (len(jobs) + per_row - 1) // per_row; pad = 3
    sh = Image.new('RGB', (cols * (tw + pad) + pad, rows * (th + pad) + pad), (25, 25, 30)); d = ImageDraw.Draw(sh)
    for n, (lab, r) in enumerate(jobs):
        for k, f in enumerate(r['files'][:4]):
            x = pad + ((n % per_row) * 4 + k) * (tw + pad); y = pad + (n // per_row) * (th + pad)
            im = Image.open(os.path.join(raw, f)).convert('RGB'); im.thumbnail((tw, th), Image.LANCZOS)
            sh.paste(im, (x, y))
            t = f'{lab} #{f.rsplit("_",1)[1][0]}'
            d.rectangle([x, y, x + 5 + d.textlength(t, font=font), y + 16], fill=(0, 0, 0)); d.text((x + 2, y + 1), t, fill=(255, 225, 110), font=font)
    sh.save(out, quality=82); print(out, sh.size)
def lab(r):
    c = r['code']
    if c in ('B1a', 'B1b'): return f"{c} {COST[r['combo'][0]]}"
    if c == 'B1': return f"B1 {'w' if r['combo'][0]==0 else 'm'} {COST[r['combo'][1]]}"
    i = int(c[1:]) - 1; return f"{c} {COST[i]}{' v1' if r['src']=='3v' else ''}"
wm = [r for r in R if r['src'] in ('3', '3v') and r['code'] and r['code'][0] in 'WM' and r['code'][1:].isdigit()]
key = lambda r: (r['code'][0], int(r['code'][1:]))
W = sorted([r for r in wm if r['code'][0] == 'W'], key=key); M = sorted([r for r in wm if r['code'][0] == 'M'], key=key)
sheet([(lab(r), r) for r in W], '/tmp/mj3/boss/wm_women.jpg', 150, 225, 2)
sheet([(lab(r), r) for r in M], '/tmp/mj3/boss/wm_men.jpg', 150, 225, 2)
ab = sorted([r for r in R if r['code'] in ('B1a', 'B1b')], key=lambda r: (r['code'], r['combo']))
sheet([(lab(r), r) for r in ab], '/tmp/mj3/boss/b1ab.jpg', 110, 165, 2)
old = sorted([r for r in R if r['src'] == '3o'], key=lambda r: r['combo'])
sheet([(lab(r), r) for r in old], '/tmp/mj3/boss/b1old.jpg', 200, 112, 1)
