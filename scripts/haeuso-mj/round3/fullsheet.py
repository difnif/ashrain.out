import json, os, sys
from PIL import Image, ImageDraw, ImageFont
W = '/tmp/mj3B'; raw = W + '/raw'
rank = json.load(open(W + '/rank.json'))
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 13)
keys = sys.argv[1].split(','); K = int(sys.argv[2]); out = sys.argv[3]; TW, TH, pad = int(sys.argv[4]), int(sys.argv[5]), 3
sh = Image.new('RGB', (pad + K * (TW + pad), pad + len(keys) * (TH + pad)), (25, 25, 30)); d = ImageDraw.Draw(sh)
for r, k in enumerate(keys):
    for c, cand in enumerate(rank[k][:K]):
        x = pad + c * (TW + pad); y = pad + r * (TH + pad)
        im = Image.open(os.path.join(raw, cand[1])).convert('RGB').resize((TW, TH), Image.LANCZOS); sh.paste(im, (x, y))
        t = f"{k.replace(' ', '-')}.{c} n{cand[3]}{'E' if cand[4] else ''}"
        d.rectangle([x, y, x + 4 + d.textlength(t, font=font), y + 15], fill=(0, 0, 0)); d.text((x + 2, y + 1), t, fill=(255, 225, 110), font=font)
sh.save(out, quality=82); print(out, sh.size)
