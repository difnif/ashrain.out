import json, sys, os
from PIL import Image, ImageDraw, ImageFont
W = '/tmp/mj3B2'; raw = W + '/raw'
rank = json.load(open(f'{W}/rank.json'))
NAMES = {'B1': 'student artstudent nightowl baker grandma office hiker gardener nurse mom'.split(),
         'B2': 'musician bookworm photo skater hanbok silver dreamer athlete surfer cyclist'.split(),
         'B3': 'student engineer cook office uncle grandpa farmer barista fisher rider'.split(),
         'B4': 'ukulele painter bookish skater surfer hiker hanbok dreamer baller gamer'.split()}
ST = ['g', 'wc', 'cp', 'cel']
def label(k):
    code, c = k.split(); a, b = map(int, c.split('-'))
    return f"{'w' if code in ('B1','B2') else 'm'}-{NAMES[code][a]}-{ST[b]}"
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14)
mode = sys.argv[1]; out = sys.argv[2]; os.makedirs(out, exist_ok=True)
TW, TH, pad = 320, 180, 4
def thumb(f):
    return Image.open(os.path.join(raw, f)).convert('RGB').resize((TW, TH), Image.LANCZOS)
if mode == 'top':
    keys = list(rank); cols, rows = 4, 10
    for s in range(0, len(keys), cols * rows):
        grp = keys[s:s + cols * rows]; R = (len(grp) + cols - 1) // cols
        sh = Image.new('RGB', (cols * (TW + pad) + pad, R * (TH + pad) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
        for n, k in enumerate(grp):
            x = pad + (n % cols) * (TW + pad); y = pad + (n // cols) * (TH + pad)
            sh.paste(thumb(rank[k][0][1]), (x, y))
            t = f"{s+n} {label(k)}"
            d.rectangle([x, y, x + 6 + d.textlength(t, font=font), y + 18], fill=(0, 0, 0)); d.text((x + 3, y + 1), t, fill=(255, 230, 120), font=font)
        p = f'{out}/top_{s//(cols*rows)}.jpg'; sh.save(p, quality=80); print(p, sh.size)
else:
    keys = sys.argv[3].split(','); maxc = 6
    R = len(keys); cols = min(maxc, max(len(rank[k]) for k in keys))
    sh = Image.new('RGB', (cols * (TW + pad) + pad, R * (TH + pad) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
    for r, k in enumerate(keys):
        for c, cand in enumerate(rank[k][:cols]):
            x = pad + c * (TW + pad); y = pad + r * (TH + pad)
            sh.paste(thumb(cand[1]), (x, y))
            t = f"{label(k)} #{c} n{cand[3]}{' E' if cand[4] else ''}"
            d.rectangle([x, y, x + 6 + d.textlength(t, font=font), y + 18], fill=(0, 0, 0)); d.text((x + 3, y + 1), t, fill=(255, 230, 120), font=font)
    sh.save(out + '/' + sys.argv[4], quality=80); print(sh.size)
