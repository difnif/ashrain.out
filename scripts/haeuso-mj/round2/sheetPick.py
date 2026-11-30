import json, sys, os
from PIL import Image, ImageDraw, ImageFont
rank = json.load(open(sys.argv[1])); out = sys.argv[2]; TW, TH = int(sys.argv[3]), int(sys.argv[4]); cols, rows = int(sys.argv[5]), int(sys.argv[6])
keys = sys.argv[7].split(',') if len(sys.argv) > 7 and sys.argv[7] else list(rank)
order = lambda k: (k.split()[0], [int(x) for x in k.split()[1].split('-')])
keys.sort(key=order)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 12)
pad = 3; per = cols * rows
os.makedirs(os.path.dirname(out), exist_ok=True)
for s in range(0, len(keys), per):
    grp = keys[s:s + per]; R = (len(grp) + cols - 1) // cols
    sh = Image.new('RGB', (cols * (TW + pad) + pad, R * (TH + pad) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
    for n, k in enumerate(grp):
        f = rank[k][0][1] if isinstance(rank[k][0], list) else rank[k][0]
        im = Image.open(os.path.join('/tmp/mj2/raw', f)).convert('RGB'); im.thumbnail((TW, TH), Image.LANCZOS)
        x = pad + (n % cols) * (TW + pad); y = pad + (n // cols) * (TH + pad)
        sh.paste(im, (x + (TW - im.width) // 2, y + (TH - im.height) // 2))
        t = f"{s+n} {k}"; d.rectangle([x, y, x + 4 + d.textlength(t, font=font), y + 15], fill=(0, 0, 0)); d.text((x + 2, y + 1), t, fill=(255, 230, 120), font=font)
    p = f'{out}_{s // per}.jpg'; sh.save(p, quality=78); print(p, sh.size)
