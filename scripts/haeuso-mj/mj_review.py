# 정리된 세 모습(풀빛 바탕) — 4마리씩 한 줄: python3 -I review2.py out_prefix dir
import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
pre, D = sys.argv[1], sys.argv[2]
roster = json.load(open(WORK + '/roster.json'))
GORD = ['dog', 'cat', 'bird', 'horse', 'bear', 'farm', 'wild']
ks = [k for k, r in sorted(roster.items(), key=lambda kv: (GORD.index(kv[1][2]), kv[1][1]))]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13)
TW, TH, pad, per, rows_per = 110, 120, 3, 4, 9
for sidx in range(0, len(ks), per * rows_per):
    grp = ks[sidx:sidx + per * rows_per]; rows = (len(grp) + per - 1) // per
    sheet = Image.new('RGB', (per * 3 * (TW + pad) + per * 6 + pad, rows * (TH + pad + 15) + pad), (30, 30, 36)); d = ImageDraw.Draw(sheet)
    for n, k in enumerate(grp):
        r, c0 = n // per, (n % per) * 3
        x0 = pad + c0 * (TW + pad) + (n % per) * 6; y = pad + r * (TH + pad + 15)
        d.text((x0 + 2, y), f"{k} {roster[k][0]}", fill=(255, 230, 120), font=font)
        for c, v in enumerate('fsb'):
            im = Image.open(os.path.join(D, f'{k}-{v}.webp')).convert('RGBA'); s = (TH - 4) / 300
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
            bg = Image.new('RGBA', (TW, TH), (120, 160, 110, 255)); bg.alpha_composite(im, ((TW - im.width) // 2, TH - 2 - im.height))
            sheet.paste(bg.convert('RGB'), (x0 + c * (TW + pad), y + 15))
    p = f'{pre}{sidx // (per * rows_per)}.jpg'; sheet.save(p, quality=84); print(p, sheet.size)
