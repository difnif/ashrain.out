import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
D, out = sys.argv[1], sys.argv[2]
roster = json.load(open(WORK + '/roster.json'))
ks = sorted(roster, key=int)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 14)
TW, TH, pad, cols = 128, 132, 4, 10
rows = (len(ks) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (TW + pad) + pad, rows * (TH + pad + 16) + pad), (30, 30, 36)); d = ImageDraw.Draw(sheet)
for n, k in enumerate(ks):
    x = pad + (n % cols) * (TW + pad); y = pad + (n // cols) * (TH + pad + 16)
    d.text((x + 2, y), k, fill=(255, 230, 120), font=font)
    im = Image.open(os.path.join(D, f'{k}-s.webp')).convert('RGBA'); s = min((TW - 4) / im.width, (TH - 4) / im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    bg = Image.new('RGBA', (TW, TH), (120, 160, 110, 255)); bg.alpha_composite(im, ((TW - im.width) // 2, TH - 2 - im.height))
    sheet.paste(bg.convert('RGB'), (x, y + 16))
sheet.save(out, quality=85); print(sheet.size)
