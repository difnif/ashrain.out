import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W = '/tmp/mj3B'; raw = W + '/raw'
rank = json.load(open(W + '/rank.json')); met = json.load(open(W + '/metrics.json'))
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 12)
code = sys.argv[1]; K = int(sys.argv[2]) if len(sys.argv) > 2 else 6; S = 140; pad = 3
def face(f):
    m = met[f]; im = Image.open(os.path.join(raw, f)).convert('RGB')
    if not m['boxes']: return im.resize((S, S))
    x0, y0, x1, y1 = min(m['boxes'], key=lambda b: b[0]); h = y1 - y0
    a = np.asarray(im).astype(np.int32); bg = np.array(m['bg'])
    band = a[y0:y0 + int(h * 0.2), x0:x1]; fg = np.sqrt(((band - bg) ** 2).sum(-1)) > 30
    cx = x0 + (np.where(fg.any(0))[0].mean() if fg.any() else (x1 - x0) / 2)
    s = int(h * 0.25); L = int(cx - s / 2)
    return im.crop((L, y0 - int(s * 0.04), L + s, y0 - int(s * 0.04) + s)).resize((S, S), Image.LANCZOS)
keys = [k for k in rank if k.split()[0] == code]; keys.sort(key=lambda k: int(k.split()[1]))
sh = Image.new('RGB', (pad + K * (S + pad), pad + len(keys) * (S + pad)), (25, 25, 30)); d = ImageDraw.Draw(sh)
for r, k in enumerate(keys):
    for c, cand in enumerate(rank[k][:K]):
        x = pad + c * (S + pad); y = pad + r * (S + pad); sh.paste(face(cand[1]), (x, y))
        t = f"{k.split()[1]}.{c} n{cand[3]}{'E' if cand[4] else ''}"
        d.rectangle([x, y, x + 4 + d.textlength(t, font=font), y + 14], fill=(0, 0, 0)); d.text((x + 2, y + 1), t, fill=(255, 225, 110), font=font)
out = f'/tmp/mj3B/face_{code}.jpg'; sh.save(out, quality=85); print(out, sh.size)
