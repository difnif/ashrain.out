import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W = os.environ['MJ_WORK']; D = W + '/fin'; roster = json.load(open(W + '/roster.json'))
ks = sys.argv[2].split(','); out = sys.argv[1]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
C, pad, cols = 190, 4, 8; rows = (len(ks) + cols - 1) // cols
sh = Image.new('RGB', (cols * (C + pad) + pad, rows * (C + pad + 18) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
for n, k in enumerate(ks):
    im = Image.open(f'{D}/{k}-s.webp').convert('RGBA'); w, h = im.size
    frac = 0.40 if '-p5' in roster[k][0] else 0.21
    a = np.asarray(im)[..., 3]; band = a[: int(h * frac)] > 40; prof = band.sum(0); on = np.where(prof > prof.max() * 0.25)[0]
    x0, x1 = max(0, on.min() - 12), min(w, on.max() + 12)
    head = im.crop((x0, 0, x1, int(h * frac))); s = min(C / head.width, C / head.height)
    head = head.resize((max(1, int(head.width * s)), max(1, int(head.height * s))), Image.LANCZOS)
    bg = Image.new('RGBA', (C, C), (120, 160, 110, 255)); bg.alpha_composite(head, ((C - head.width) // 2, 0))
    x = pad + (n % cols) * (C + pad); y = pad + (n // cols) * (C + pad + 18)
    d.text((x + 2, y), f"{k}", fill=(255, 230, 120), font=font); sh.paste(bg.convert('RGB'), (x, y + 18))
sh.save(out, quality=86); print(out, sh.size)
