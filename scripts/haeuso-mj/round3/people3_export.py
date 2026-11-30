# 3차 사람(플레이어 후보) 내보내기: fin → out3/people (세 모습 webp · atlas · index.json)
import json, os, shutil, sys
from PIL import Image
W = '/tmp/mj3P'; fin = W + '/fin'; O = '/tmp/mj3/out3/people'; os.makedirs(O, exist_ok=True)
roster = json.load(open(W + '/roster.json')); toggle = set(json.load(open(W + '/toggle.json'))) if os.path.exists(W + '/toggle.json') else set()
R = {r['job']: r for r in json.load(open('/tmp/mj3/index3.json'))}
KO = {
 'P1': ['검은 긴 머리 · 하늘색 후드', '애쉬 핑크 단발 · 라일락 원피스', '밤색 포니테일 · 청재킷', '은발 땋은 머리 · 베이지 트렌치', '검은 울프컷 · 가죽 재킷',
        '라벤더 웨이브 · 비치는 우비', '낮은 올림머리 · 한복 재킷', '꿀색 양 갈래 · 민트 야구 점퍼', '동그란 안경 · 크림 조끼', '붉은 긴 머리 · 흰 셔츠'],
 'P2': ['웨이브 · 더플코트와 빨간 목도리', '검은 단발 · 하늘색 카디건', '백금발 · 검은 리본 · 검은 코트', '갈색 픽시 · 흰 바람막이', '복숭아빛 긴 머리 · 하트 카디건',
        '검은 긴 머리 · 초록 벨벳 코트', '구리색 곱슬 · 노란 우비', '검정 · 파랑 반묶음 · 테크웨어', '옆으로 땋은 머리 · 흰 패딩과 귀마개', '청록 포니테일 · 리본 재킷'],
 'P3': ['부스스한 검은 머리 · 하늘색 후드', '은발 묶음 · 흰 셔츠', '연갈색 곱슬 · 니트와 낙타색 코트', '검은 울프컷 · 가죽 재킷', '안경 · 남색 카디건',
        '꿀색 웨이브 · 파스텔 셔츠', '반묶음 긴 검은 머리 · 한복 재킷', '연보라 머리 · 별 목도리', '갈색 머리 · 흰 트랙 재킷', '짙은 빨강 머리 · 숯색 코트'],
 'P4': ['밤색 곱슬 · 초록 니트 조끼', '흑백 투톤 · 테크웨어', '넘긴 검은 머리 · 베이지 트렌치', '민트 머리 · 야구 점퍼', '은발 긴 땋은 머리 · 흰 코트',
        '애쉬 브라운 · 데님 재킷', '동그란 안경 · 긴 니트 카디건', '젖은 머리 · 투명 우산', '갈색 머리 · 흰 패딩과 빨간 목도리', '푸른 검은 머리 · 흰 크롭 재킷'],
 'P5a': ['검은 긴 머리 · 하늘색 후드', '분홍 단발 · 라일락 원피스', '포니테일과 흰 리본 · 청재킷', '은발 땋은 머리 · 더플코트', '짧은 검은 머리 · 노란 우비',
         '라벤더 웨이브 · 비치는 우비', '양쪽 올림머리 · 한복 재킷', '꿀색 양 갈래 · 민트 야구 점퍼', '단발과 안경 · 크림 니트', '붉은 긴 머리 · 멜빵바지'],
 'P5b': ['검은 머리 · 하늘색 후드', '은발 · 흰 셔츠와 반바지', '연갈색 · 니트와 더플코트', '검은 울프컷 · 검은 후드 재킷', '안경 · 남색 카디건',
         '꿀색 웨이브 · 파스텔 셔츠', '작은 상투 · 한복 재킷', '연보라 머리 · 별 목도리', '갈색 머리 · 흰 트랙 재킷', '민트 머리 · 야구 점퍼와 가방'],
 'P6': ['은발과 티아라 · 하늘색 드레스', '로즈골드 머리 · 왕실 한복', '보석 비녀 · 진홍 동양 판타지', '분홍 양 갈래 · 무대 의상', '꽃관 · 요정 드레스',
        '작은 실크해트 · 고딕 드레스', '금발 · 흰 금빛 갑옷 드레스', '검은 단발 · 치파오풍 드레스', '민트 머리 · 마법소녀', '흰 머리 · 천상의 사제'],
 'P7': ['검은 머리 · 진주 자수 재킷', '은발 단발 · 스팽글 코트', '밤색 웨이브 · 레이스 블라우스와 벨벳 치마', '높은 포니테일 · 버건디 정장', '복숭아빛 머리 · 튤 치마',
        '파랑 브릿지 · 홀로그램 재킷', '올림머리 · 에메랄드 새틴 드레스', '꿀색 곱슬 · 분홍 트위드', '검은 웨이브 · 흰 레이스와 꽃 모자', '무지개 땋은 머리 · 술 장식 재킷'],
 'P8': ['은발 · 흰 금빛 왕자 제복', '상투 · 왕실 한복', '진홍 긴 머리 · 동양 검객', '파스텔 파랑 · 무대 의상', '백금발 · 별 자수 연미복',
        '검은 머리 빨간 눈 · 고딕 코트', '금발 · 흰 기사 갑옷', '검은 머리 · 차이나 칼라 재킷과 부채', '민트 머리 · 마법 왕자', '흰 머리 · 천상의 사제'],
 'P9': ['검은 머리 · 학 자수 검은 코트', '은발 언더컷 · 은빛 봄버', '밤색 웨이브 · 벨벳 조끼', '넘긴 머리 · 버건디 더블 정장', '복숭아빛 머리 · 오간자 코트와 진주',
        '파랑 브릿지 · 홀로그램 테크웨어', '진주 귀걸이 · 에메랄드 새틴 코트', '꿀색 곱슬 · 체크 블레이저', '긴 검은 웨이브 · 레이스 셔츠와 망토', '땋은 파스텔 머리 · 꽃 자수 점퍼'],
}
GROUP = {'P1': '일상', 'P3': '일상', 'P2': '계절 · 꿈', 'P4': '계절 · 꿈', 'P5a': '아역', 'P5b': '아역', 'P6': '화려 · 판타지', 'P8': '화려 · 판타지', 'P7': '하이패션', 'P9': '하이패션'}
ORDER = ['P1', 'P2', 'P6', 'P7', 'P3', 'P4', 'P8', 'P9', 'P5a', 'P5b']
items = sorted(roster.items(), key=lambda kv: (ORDER.index(kv[1][1]), kv[1][2]))
CW, CH, COLS = 120, 200, 10
rows = (len(items) + COLS - 1) // COLS
atlas = Image.new('RGBA', (COLS * CW, rows * CH), (0, 0, 0, 0)); index = {}; order = []
for n, (k, r) in enumerate(items):
    pid, code, a, ci, f = r
    dims = []
    for v in 'fsb':
        src = f'{fin}/{k}-{v}.webp'; shutil.copyfile(src, f'{O}/{pid}-{v}.webp'); dims.append(list(Image.open(src).size))
    im = Image.open(f'{fin}/{k}-f.webp').convert('RGBA'); s = min((CW - 6) / im.width, (CH - 4) / im.height)
    t = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    atlas.alpha_composite(t, ((n % COLS) * CW + (CW - t.width) // 2, (n // COLS) * CH + CH - 2 - t.height))
    job = f.rsplit('_', 1)[0][-36:]; rr = R[job]
    pair = {'P1': 'P5a', 'P5a': 'P1', 'P3': 'P5b', 'P5b': 'P3'}.get(code)
    index[pid] = {'sex': pid[0], 'child': code.startswith('P5'), 'ko': KO[code][a], 'group': GROUP[code], 'line': code, 'char': a,
                  'pair': f"{'w' if pair in ('P1', 'P5a') else 'm'}-{pair.lower()}-{a}" if pair else None,
                  'job': job, 'num': int(f.rsplit('_', 1)[1][:-4]), 'sideFlipped': k in toggle, 'dims': dims, 'prompt': rr['desc'].split(' Job ID:')[0]}
    order.append(pid)
atlas.save(f'{O}/atlas.webp', 'WEBP', quality=84, alpha_quality=88, method=6)
json.dump({'cols': COLS, 'cell': [CW, CH], 'order': order}, open(f'{O}/atlas.json', 'w'), indent=0)
json.dump(index, open(f'{O}/index.json', 'w'), ensure_ascii=False, indent=1)
tot = sum(os.path.getsize(os.path.join(O, x)) for x in os.listdir(O))
print(len(index), 'people', atlas.size, tot // 1024, 'KB')
