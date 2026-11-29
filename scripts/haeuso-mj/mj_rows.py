# 잡마다 4장을 한 줄로, 5잡씩 한 장: python3 -I rows.py index.json metrics.json raw out_dir
import os
WORK = os.environ.get('MJ_WORK', '.')   # 작업 폴더: raw/ · index.json · metrics.json · picks.json · roster.json …
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
idx = json.load(open(sys.argv[1])); met = json.load(open(sys.argv[2])); raw, out = sys.argv[3], sys.argv[4]
os.makedirs(out, exist_ok=True)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
TW, TH, pad, per = 340, 190, 6, 5
for s in range(0, len(idx), per):
    grp = idx[s:s + per]
    sheet = Image.new('RGB', (4 * (TW + pad) + pad, len(grp) * (TH + pad) + pad), (34, 34, 40))
    d = ImageDraw.Draw(sheet)
    for r, j in enumerate(grp):
        files = sorted(j['files'], key=lambda f: int(f.rsplit('_', 1)[1][:-4]))
        for k, f in enumerate(files):
            im = Image.open(os.path.join(raw, f)).convert('RGB').resize((TW, TH), Image.LANCZOS)
            x = pad + k * (TW + pad); y = pad + r * (TH + pad)
            sheet.paste(im, (x, y))
            m = met[f]
            flag = f"{k}"
            if m['edge']: flag += ' EDGE'
            if m['stray'] >= 3: flag += f" s{m['stray']}"
            if m['hratio'] > 1.35: flag += f" h{m['hratio']:.2f}"
            d.rectangle([x + 2, y + 2, x + 8 + d.textlength(flag, font=font), y + 20], fill=(0, 0, 0))
            d.text((x + 5, y + 3), flag, fill=(255, 230, 120), font=font)
        lab = f"#{s + r} {j['subj'][10:42]}"
        x = pad; y = pad + r * (TH + pad) + TH - 20
        d.rectangle([x, y, x + 8 + d.textlength(lab, font=font), y + 19], fill=(0, 0, 0))
        d.text((x + 4, y + 1), lab, fill=(140, 230, 255), font=font)
    p = os.path.join(out, f'rows_{s:02d}.jpg'); sheet.save(p, quality=82); print(p, sheet.size)
