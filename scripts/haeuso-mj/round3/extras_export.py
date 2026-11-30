# 2차 엑스트라 30명 내보내기 + 2차 사람 전체(150) atlas · index 다시 만들기
import json, os, shutil
from PIL import Image
W = '/tmp/mj3P2'; fin = W + '/fin'; OLD = '/tmp/mj2/out/people'; O = '/tmp/mj3/out2/people'; os.makedirs(O, exist_ok=True)
roster = json.load(open(W + '/roster.json')); toggle = set(json.load(open(W + '/toggle.json')))
R = {r['job']: r for r in json.load(open('/tmp/mj3/index3.json'))}
old = json.load(open(OLD + '/index.json'))
NAMES = {'B1': 'student artstudent nightowl baker grandma office hiker gardener nurse mom'.split(),
         'B2': 'musician bookworm photo skater hanbok silver dreamer athlete surfer cyclist'.split(),
         'B3': 'student engineer cook office uncle grandpa farmer barista fisher rider'.split(),
         'B4': 'ukulele painter bookish skater surfer hiker hanbok dreamer baller gamer'.split()}
KO = {}
for pid, v in old.items(): KO[pid.rsplit('-', 1)[0]] = v['ko']
KO.update({'w-dreamer': KO.get('w-dreamer', '달무늬 비옷의 몽상가'), 'w-surfer': KO.get('w-surfer', '서퍼 여자'), 'w-silver': KO.get('w-silver', '은발 중년'), 'm-uncle': KO.get('m-uncle', '낚시 아저씨'), 'w-athlete': '트레이닝복 운동가', 'w-cyclist': '자전거 타는 여자', 'm-grandpa': '플랫캡 할아버지', 'm-farmer': '밀짚모자 농부', 'm-barista': '바리스타'})
SKO = {'g': '과슈', 'wc': '수채', 'cp': '색연필', 'cel': '셀'}
new = {}
for k, r in roster.items():
    pid, code, a, b, f = r
    dims = []
    for v in 'fsb':
        src = f'{fin}/{k}-{v}.webp'; shutil.copyfile(src, f'{O}/{pid}-{v}.webp'); dims.append(list(Image.open(src).size))
    job = f.rsplit('_', 1)[0][-36:]; st = pid.rsplit('-', 1)[1]
    new[pid] = {'sex': pid[0], 'ko': KO[pid.rsplit('-', 1)[0]], 'style': st, 'styleKo': SKO[st], 'line': code, 'job': job,
                'num': int(f.rsplit('_', 1)[1][:-4]), 'sideFlipped': k in toggle, 'dims': dims, 'prompt': R[job]['desc'].split(' Job ID:')[0], 'round': '2차 다시'}
allp = dict(old); allp.update(new)
ST = ['g', 'wc', 'cp', 'cel']
def key(pid):
    v = allp[pid]; name = pid.split('-')[1]; return (v['line'], NAMES[v['line']].index(name), ST.index(v['style']))
order = sorted(allp, key=key)
CW, CH, COLS = 120, 200, 10; rows = (len(order) + COLS - 1) // COLS
atlas = Image.new('RGBA', (COLS * CW, rows * CH), (0, 0, 0, 0))
for n, pid in enumerate(order):
    p = f'{O}/{pid}-f.webp' if pid in new else f'{OLD}/{pid}-f.webp'
    im = Image.open(p).convert('RGBA'); s = min((CW - 6) / im.width, (CH - 4) / im.height)
    t = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    atlas.alpha_composite(t, ((n % COLS) * CW + (CW - t.width) // 2, (n // COLS) * CH + CH - 2 - t.height))
atlas.save(f'{O}/atlas.webp', 'WEBP', quality=84, alpha_quality=88, method=6)
json.dump({'cols': COLS, 'cell': [CW, CH], 'order': order}, open(f'{O}/atlas.json', 'w'), indent=0)
json.dump({p: allp[p] for p in order}, open(f'{O}/index.json', 'w'), ensure_ascii=False, indent=1)
print('new', len(new), 'all', len(order), atlas.size, sum(os.path.getsize(os.path.join(O, x)) for x in os.listdir(O)) // 1024, 'KB')
