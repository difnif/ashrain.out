import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import os; D = os.environ['MJ_WORK'] + '/fin'; roster = json.load(open(os.environ['MJ_WORK'] + '/roster.json'))
ks = sys.argv[2].split(','); out = sys.argv[1]; frac = float(sys.argv[3]) if len(sys.argv) > 3 else 0.2
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 12)
C, pad, cols = 156, 3, 8
rows = (len(ks) + cols - 1) // cols
sh = Image.new('RGB', (cols * (C + pad) + pad, rows * (C + pad + 14) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
for n, k in enumerate(ks):
    im = Image.open(f'{D}/{k}-s.webp').convert('RGBA'); w, h = im.size
    a = np.asarray(im)[..., 3]
    band = a[: int(h * frac)]
    cols_on = np.where(band.max(0) > 40)[0]
    # 머리: 맨 위에서 이어지는 가장 큰 덩어리의 가로 범위(긴 소품은 좁게 솟은 것이라 덜 잡힌다)
    prof = (band > 40).sum(0); x0, x1 = cols_on.min(), cols_on.max()
    mx = prof.max(); on = np.where(prof > mx * 0.25)[0]; x0, x1 = max(0, on.min() - 10), min(w, on.max() + 10)
    head = im.crop((x0, 0, x1, int(h * frac))); s = min(C / head.width, C / head.height)
    head = head.resize((max(1, int(head.width * s)), max(1, int(head.height * s))), Image.LANCZOS)
    bg = Image.new('RGBA', (C, C), (120, 160, 110, 255)); bg.alpha_composite(head, ((C - head.width) // 2, 0))
    x = pad + (n % cols) * (C + pad); y = pad + (n // cols) * (C + pad + 14)
    d.text((x + 2, y), f"{k} {roster[k][0][2:14]}", fill=(255, 230, 120), font=font); sh.paste(bg.convert('RGB'), (x, y + 14))
sh.save(out, quality=84); print(sh.size)
