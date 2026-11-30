import json, os, sys
from PIL import Image, ImageDraw, ImageFont
W = os.environ['MJ_WORK']; D = W + '/fin'; roster = json.load(open(W + '/roster.json'))
ks = [k for k in sys.argv[2].split(',')] if len(sys.argv) > 2 else sorted(roster, key=int)
out = sys.argv[1]
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 12)
TH, VW, pad, per = 150, 64, 3, 6
rows = (len(ks) + per - 1) // per; CW = 3 * VW + 6
sh = Image.new('RGB', (per * (CW + pad) + pad, rows * (TH + 16 + pad) + pad), (30, 30, 36)); d = ImageDraw.Draw(sh)
for n, k in enumerate(ks):
    x0 = pad + (n % per) * (CW + pad); y0 = pad + (n // per) * (TH + 16 + pad)
    d.text((x0 + 2, y0), f"{k} {roster[k][0]}", fill=(255, 230, 120), font=font)
    for c, v in enumerate('fsb'):
        p = f'{D}/{k}-{v}.webp'
        if not os.path.exists(p): continue
        im = Image.open(p).convert('RGBA'); s = (TH - 4) / 640
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        bg = Image.new('RGBA', (VW, TH), (120, 160, 110, 255)); bg.alpha_composite(im, ((VW - im.width) // 2, TH - 2 - im.height))
        sh.paste(bg.convert('RGB'), (x0 + c * (VW + 3), y0 + 16))
sh.save(out, quality=82); print(out, sh.size)
