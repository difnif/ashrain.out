import json, os
import numpy as np
from PIL import Image
raw = '/tmp/mj2/raw'; O = '/tmp/mj2/out'
picks = json.load(open('/tmp/mj2/picks2.json')); res = {r['job']: r for r in json.load(open('/tmp/mj2/index2.json'))}
jobof = lambda f: f.rsplit('_', 1)[0][-36:]
NM = {
 'A1': ('scenes', lambda c: 'ft-%s-%s-%s' % ('hillside rooftop towerforest searail suspension lighthouse terraces'.split()[c[0]], ['dusk', 'night'][c[1]], ['heal', 'risk'][c[2]])),
 'A2': ('landscapes', lambda c: 'H05-%s-%s-%s' % ('ginkgo maples persimmon scarecrow reeds logcabin snowstreet hotspring mailbox aurora'.split()[c[0]], ['golden', 'moon'][c[1]], ['peach', 'sky'][c[2]])),
 'A3': ('landscapes', lambda c: 'H09-%s-%s-%s' % ('cloudcastle lanterns whalecloud flowerisland bigmoon meteors rainbow balloons pinklake tinyisland'.split()[c[0]], ['dawn', 'dusk'][c[1]], ['coral', 'lilac'][c[2]])),
 'A4': ('landscapes', lambda c: 'P01-%s-%s-%s' % ('cliffpath lighthouse ledge boulder cliffstairs clifflake waterfall cliffroad lonetree chapel'.split()[c[0]], ['dusk', 'night'][c[1]], ['pink', 'violet'][c[2]])),
 'A5': ('landscapes', lambda c: 'H13-%s-%s-%s' % ('cloudsea lanternmeadow crystalcave pasteltrain'.split()[c[0]], ['dawn', 'glow'][c[1]], ['pink', 'mint'][c[2]])),
 'A6': ('landscapes', lambda c: 'H03-%s-%s-%s' % ('pinkgrass canola'.split()[c[0]], ['morning', 'afternoon'][c[1]], ['coral', 'lilac'][c[2]])),
 'A7': ('landscapes', lambda c: 'H12-%s-%s-%s' % ('rainroad foxtracks hydrangea'.split()[c[0]], ['morning', 'evening'][c[1]], ['coral', 'lilac'][c[2]])),
 'C1': ('chapters', lambda c: 'ch1-%s-%s-%s' % ('whiteworld footprints tree'.split()[c[0]], ['dawn', 'sunset'][c[1]], ['ink', 'pencil'][c[2]])),
 'C2': ('chapters', lambda c: 'ch2-%s-%s-%s' % ('street vinebridge canopy'.split()[c[0]], ['dusk', 'night'][c[1]], ['cpencil', 'lowpoly'][c[2]])),
 'C3': ('chapters', lambda c: 'ch3-%s-%s-%s' % ('rooftops flyaway watertank'.split()[c[0]], ['sunset', 'night'][c[1]], ['riso', 'linocut'][c[2]])),
 'C5': ('chapters', lambda c: 'ch5-%s-%s-%s' % ('lighthouse beam room'.split()[c[0]], ['dusk', 'night'][c[1]], ['impasto', 'inkwash'][c[2]])),
 'C6': ('chapters', lambda c: 'ch6-%s-%s-%s' % ('village notewall roofsteps tidalpath'.split()[c[0]], ['dawn', 'morning'][c[1]], ['collage', 'felt'][c[2]])),
 'C7': ('chapters', lambda c: 'ch8-%s-%s' % ('terraces storm rainbow bottle'.split()[c[0]], ['oilpastel', 'poster'][c[1]])),
 'C8': ('chapters', lambda c: 'ch9-%s-%s' % ('bridges broken shelter waterfall'.split()[c[0]], ['glass', 'neon'][c[1]])),
 'D4': ('rooms', lambda c: 'room-%s-%s-%s' % ('capsule shelter shed firsthouse'.split()[c[0]], ['dusk', 'night'][c[1]], ['g', 'clay'][c[2]])),
 'D5': ('coloring', lambda c: 'col2-%s-%s' % ('bird paperboat brokenbridge island alpaca terraces capsule rooftops'.split()[c[0]], ['clean', 'hand'][c[1]])),
 'D6': ('sketches', lambda c: 'sketch-%s-%s' % ('lighthouse watertank capsule village bridge island backview alpaca'.split()[c[0]], ['pencil', 'pen'][c[1]])),
}
idx = {}
for k, f in sorted(picks.items()):
    code, cb = k.split(); c = [int(x) for x in cb.split('-')]
    if code not in NM: continue
    folder, fn = NM[code]; name = fn(c); os.makedirs(f'{O}/{folder}', exist_ok=True)
    im = Image.open(os.path.join(raw, f)).convert('RGB')
    if code == 'D5':
        L = np.asarray(im.convert('L')).astype(np.float32)
        L = np.clip((L - 90) / (200 - 90) * 255, 0, 255).astype(np.uint8)
        Image.fromarray(L, 'L').save(f'{O}/{folder}/{name}.png', optimize=True); out = name + '.png'
    else:
        im.save(f'{O}/{folder}/{name}.webp', 'WEBP', quality=82, method=6); out = name + '.webp'
    r = res[jobof(f)]
    idx.setdefault(folder, {})[out] = {'line': code, 'combo': c, 'job': r['job'], 'num': int(f.rsplit('_', 1)[1][:-4]), 'prompt': r['desc'].split(' Job ID:')[0], 'size': list(im.size)}
for folder, v in idx.items():
    json.dump(v, open(f'{O}/{folder}/index.json', 'w'), ensure_ascii=False, indent=1); print(folder, len(v))
