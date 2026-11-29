# 풍경 라이브러리 프롬프트 — 힐링 13줄 · 위태로운 곳 13줄, 줄마다 장소 10 × 때 2 × 색 2 = 40개
import sys
H_PAL = [
    ['soft pastel pink and baby blue palette with a calm healing mood', 'mint green and cream palette with a calm healing mood'],
    ['peach and lavender palette with a calm healing mood', 'sky blue and butter yellow palette with a calm healing mood'],
    ['soft coral and teal palette with a calm healing mood', 'lilac and pale gold palette with a calm healing mood'],
]
P_PAL = ['soft pastel pink and baby blue palette with a calm healing mood', 'slightly saturated pink and violet palette with a melancholic dreamy mood']

H = [
 ('바닷가', ['early morning with soft mist', 'bright afternoon with drifting clouds'], [
  'a quiet seaside village with low stone walls and blue roofs', 'a small harbor with wooden boats resting on calm water',
  'a long sandy beach with gentle waves and scattered shells', 'tide pools on flat rocks with tiny crabs and seaweed',
  'a white chapel on a green cape facing a calm sea', 'a shallow turquoise lagoon with a little wooden pier',
  'a seaside train platform with a single bench and a tiny shelter', 'a pebble beach below soft green hills',
  'a beach of pink sand with a hammock between two palm trees', 'a sleepy island ferry dock with stacked crates and seagulls']),
 ('물가', ['golden hour', 'dusk'], [
  'a quiet lake with a wooden rowboat tied to a small dock', 'a mountain lake with pine trees and a little cabin',
  'a river winding through rice fields under an old stone bridge', 'a canal town with flower boxes on every window',
  'a lotus pond with stepping stones and a small pavilion', 'a waterfall pool surrounded by moss and ferns',
  'a misty fjord with a red cottage on the shore', 'a floating village of colorful houseboats',
  'a calm salt flat reflecting the whole sky like a mirror', 'a shallow stream with smooth stones and wild irises']),
 ('들판', ['soft morning light', 'late afternoon'], [
  'a rolling meadow of wildflowers with a single tree', 'a lavender field stretching to soft hills',
  'a sunflower field with a winding dirt path', 'green tea fields curving over gentle hills',
  'a barley field swaying beside a quiet country road', 'a tulip field with a small windmill',
  'a cosmos flower field along a country railroad', 'a hill of pink fluffy grass under a wide sky',
  'a yellow canola field by the sea with black stone walls', 'a hilltop bench overlooking a green valley']),
 ('봄 · 여름 꽃', ['bright noon', 'blue hour'], [
  'a cherry blossom tunnel over a country road', 'a plum blossom valley with a narrow stream',
  'an apple orchard in full bloom', 'a hydrangea hill beside a quiet seaside road',
  'a riverside with cherry petals floating on the water', 'a field of giant dandelions with seeds drifting',
  'a wisteria arch over a garden path', 'a rose garden with a white gazebo',
  'a fence of morning glories along a village alley', 'a field of fireflies beside a small stream']),
 ('가을 · 겨울', ['golden hour', 'moonlit night'], [
  'a long avenue of ginkgo trees in bright yellow', 'a temple path lined with red maples and stone lanterns',
  'a farm village with persimmons drying under the eaves', 'a scarecrow standing in a golden rice paddy',
  'a field of tall silver reeds glowing in the light', 'a log cabin in a snowy pine forest with smoke from the chimney',
  'a snowy village street with glowing windows', 'a quiet hot spring town with snow on the roofs',
  'a snow covered field with a lone red mailbox', 'an aurora over a frozen lake with a small cabin']),
 ('숲 · 산', ['early morning with soft mist', 'afternoon after the rain'], [
  'a mossy forest path with soft light beams', 'a birch forest with white trunks and fallen leaves',
  'a bamboo grove with sunlight filtering through', 'an alpine meadow with grazing sheep and distant peaks',
  'a giant ancient tree with a swing hanging from a branch', 'a forest clearing with a ring of tiny mushrooms',
  'a fern valley with a narrow stream and a small wooden footbridge', 'a rolling green highland with low stone walls and sheep',
  'a quiet crater lake ringed with green grass', 'a mountain hut with colorful flags above a valley']),
 ('골목 · 마을', ['late afternoon', 'dusk'], [
  'a narrow alley of old houses with potted plants at every door', 'a hanok village with curved tile roofs and stone walls',
  'a hillside town of white houses with blue doors', 'a cobblestone street with a small bakery and warm windows',
  'a quiet neighborhood with laundry drying between houses', 'a tram stop on a sloping street with flower stalls',
  'a little bookstore corner with a striped awning', 'a small playground with a slide and a sandbox',
  'a quiet bus stop on a country road with a tiny shelter', 'a small schoolyard with one big tree']),
 ('도시의 쉼', ['after the rain with puddles', 'blue hour'], [
  'a riverside promenade with benches and street lamps', 'a courtyard garden with string lights and potted herbs',
  'a lantern lit night market by a river', 'a quiet convenience store glowing on a rainy corner',
  'a greenhouse cafe full of plants', 'a flower shop corner with buckets of blossoms outside',
  'a stationery shop with pastel signs and a bicycle outside', 'a small plaza with a fountain and pigeons',
  'a botanical glasshouse with palm leaves and a fountain', 'a garden with a round moon gate and a koi pond']),
 ('하늘', ['dawn', 'dusk'], [
  'a field under a giant pastel cloud castle', 'floating lanterns rising over a calm lake',
  'a whale shaped cloud drifting over a sleepy town', 'an island of flowers floating in a sea of clouds',
  'a giant moon rising over quiet hills', 'a meteor shower over a quiet meadow',
  'a rainbow after the rain over green fields', 'pastel hot air balloons drifting over valleys',
  'a pastel pink lake beside white salt hills', 'a tiny island with one tree and a little house']),
 ('창 너머', ['soft morning light', 'rainy afternoon'], [
  'a window seat looking out at rain over tiled rooftops', 'a sunroom full of plants looking out to the sea',
  'an attic window looking out at a snowy town', 'a train window view of passing green fields',
  'a cafe window with a steaming cup facing the sea', 'a bedroom window with sheer curtains and a garden outside',
  'a bus window view of a seaside road', 'a library window looking out at autumn trees',
  'a porch with a rocking chair facing a meadow', 'a round window in a lighthouse room looking out at a calm sea']),
 ('먼 나라 느낌', ['bright afternoon', 'golden hour'], [
  'a Mediterranean village of white walls and bougainvillea', 'a Nordic harbor town with colorful wooden houses',
  'an alley painted in soft blue in a North African town', 'a Dutch style canal with tall narrow houses',
  'a Japanese style garden with a red bridge and maples', 'a Provence style village with lavender and stone houses',
  'an English cottage with a garden full of foxgloves', 'an alpine village of wooden chalets with flower balconies',
  'a tropical rice terrace with palm trees', 'a Greek style island harbor with blue domes']),
 ('비 · 안개 · 눈', ['morning', 'evening'], [
  'a quiet street in gentle rain with umbrellas resting by the doors', 'a foggy pond with a single heron',
  'a meadow in light drizzle under soft clouds', 'a cherry tree in falling snow',
  'a park with puddles reflecting the sky after rain', 'a mountain village wrapped in morning fog',
  'a snowfield with the tracks of a small fox', 'a seaside road in soft rain with lights reflecting',
  'a garden in the first snow of winter', 'a lane of hydrangeas in the rainy season']),
 ('판타지 쉼', ['dawn', 'night with a soft glow'], [
  'a library tree with books growing like leaves', 'a glowing mushroom forest with soft blue lights',
  'a giant seashell house on a quiet beach', 'a garden of glass flowers chiming in the wind',
  'a village of tiny houses on top of giant mushrooms', 'a calm sea of clouds with little sailboats',
  'a meadow where paper lanterns grow like flowers', 'a crystal cave with a calm blue pool',
  'a train of pastel carriages crossing a field of flowers', 'a sleeping giant hill covered in moss and flowers']),
]
P = [
 ('절벽', ['dusk', 'night'], [
  'a narrow path along the edge of a tall sea cliff', 'a lighthouse at the very edge of a towering cliff',
  'a rock ledge jutting out over a deep fjord', 'a boulder wedged between two cliffs above a deep drop',
  'a stone staircase carved down a steep cliff to the sea', 'a lake on a cliff top hanging above the ocean',
  'a waterfall plunging off a cliff into the sea', 'a cliff top road with a low stone wall and a long drop to the sea',
  'a lone tree on a crumbling cliff edge', 'a white cliff with a tiny chapel at the edge']),
 ('산 · 바위', ['dawn in thick fog', 'golden hour'], [
  'a cliffside monastery clinging to a sheer rock face', 'temples on top of tall stone pillars above the clouds',
  'a wooden plank walkway bolted to a vertical cliff', 'a narrow mountain ridge with clouds on both sides',
  'a forest of tall stone pillars with thin bridges between them', 'a summit shelter above a sea of clouds',
  'a volcano rim with steaming vents', 'a glacier with deep blue crevasses',
  'a frozen waterfall beside a narrow ledge', 'a road of hairpin turns carved into a cliff']),
 ('다리', ['blue hour', 'night'], [
  'a long suspension bridge disappearing into fog', 'a rope bridge swaying across a deep gorge',
  'a glass bridge across a canyon full of mist', 'an old railway viaduct high above a forest valley',
  'a narrow footbridge over a rushing river', 'a broken bridge that ends halfway over the sea',
  'a low bridge just above the water with waves washing over it', 'a stone arch bridge over a deep gorge',
  'a railway bridge over a wide river', 'a pedestrian bridge over a railway yard']),
 ('바다', ['dusk', 'a storm with dark clouds'], [
  'a breakwater with tetrapods and crashing waves', 'a lone rock with a tiny lighthouse in a rough sea',
  'a sea cave with the tide rushing in', 'a black sand beach with sea stacks and heavy waves',
  'a seawall walkway with spray from huge waves', 'a sandbar path to an island disappearing under the tide',
  'a pier stretching far into a rough sea', 'a whirlpool in a dark strait between cliffs',
  'a ferry deck on a rolling gray sea', 'a shipwreck on a reef at low tide']),
 ('옥상', ['dusk', 'night'], [
  'an old rooftop with water tanks and laundry lines at the edge of a dense city', 'a rooftop of a tall building above a sea of city lights',
  'a tangle of rooftops with narrow ladders and antennas', 'a rooftop water tower against the sky',
  'a fenced rooftop court surrounded by skyscrapers', 'a rooftop greenhouse at the edge of a tall building',
  'an empty parking garage rooftop', 'a narrow balcony on a high apartment overlooking the city',
  'a rooftop with a tiny shrine and paper lanterns above a city', 'a billboard platform on a rooftop above a busy crossing']),
 ('높은 곳', ['golden hour', 'night'], [
  'a construction crane high above a city', 'a fire escape staircase zigzagging down a tall brick building',
  'a glass observation deck at the top of a tower', 'a tower ladder leading up to a blinking red light',
  'a forest of glass towers with thin skybridges between them', 'a mountain cable car hanging over a deep valley',
  'an elevated train track curving between tall buildings', 'a tall chimney of an old factory against the sky',
  'a radio tower on a lonely hill under storm clouds', 'a ferris wheel high above the sea']),
 ('길 · 밤 · 안개', ['blue hour', 'night in light rain'], [
  'a long empty road through fog with one streetlight', 'a highway overpass with empty lanes',
  'a tunnel entrance on a misty mountain road', 'a long causeway road across the sea at high tide',
  'a cliff road with a single guardrail above the sea', 'a steep staircase street dropping toward the sea',
  'a neon alley staircase climbing between buildings', 'a tram line climbing a steep hill into the clouds',
  'a railway track running right along the edge of the sea', 'a lonely bus stop on a windy cliff road']),
 ('버려진 곳', ['dusk', 'dawn in fog'], [
  'an abandoned amusement park with a still ferris wheel', 'an empty roller coaster track above the clouds',
  'an abandoned observatory on a windy mountain top', 'an old mine cart track over a chasm',
  'an empty swimming pool on a hilltop', 'a harbor with cranes and stacked containers',
  'a huge dam wall towering over a valley', 'a flooded town with rooftops above the water',
  'an old lighthouse with broken windows on a rocky island', 'a rusted pier with missing planks over the sea']),
 ('얼음 · 물', ['dawn', 'night'], [
  'a frozen lake with long cracks in the ice', 'a dam spillway with roaring white water',
  'a river of floating ice under a pale sky', 'an ice cave with a thin blue ceiling',
  'a flooded field with a single path of stepping stones', 'a waterfall seen from its very top edge',
  'a misty lake with a floating wooden walkway', 'stepping stones across a fast river',
  'a sea of drifting ice near a lone hut', 'a canyon river with a narrow ledge path']),
 ('위태로운 마을', ['golden hour', 'night'], [
  'a cliffside village of white houses stacked above the waves', 'a city built on tall stilts above the sea',
  'a hillside of tiny houses with endless narrow stairs', 'a fishing village on stilts over a muddy tidal flat',
  'a mountain village clinging to a steep slope', 'a narrow alley at the edge of a hillside city with stairs down to the sea',
  'a castle on a crumbling island cliff', 'a monastery on a rock island cut off by the tide',
  'a house balanced on a tall rock pillar in the sea', 'a row of houses on a narrow sea wall']),
 ('하늘 위', ['dusk', 'night'], [
  'floating islands with no railings drifting above the clouds', 'a road that ends in the sky above the clouds',
  'a giant broken bridge between two floating cliffs', 'a train platform hanging over a sea of clouds',
  'a narrow walkway around a tall circular tower above the clouds', 'a pastel city on thin pillars above a misty void',
  'a glass floor walkway over a glowing city', 'a lighthouse standing in the middle of a flooded city',
  'a swing hanging at the edge of a floating island', 'a long staircase between two floating islands']),
 ('바람 · 폭풍', ['dusk', 'night with distant lightning'], [
  'a hilltop with grass flattened by strong wind', 'a lighthouse in a storm with huge waves',
  'a lone windmill on a cliff under storm clouds', 'a mountain pass with snow blowing across the road',
  'a beach in a typhoon with bent palm trees', 'a harbor in a storm with boats tied tight',
  'a wheat field under a dark approaching storm', 'a rooftop with laundry flapping in strong wind',
  'a ridge path with clouds rushing past', 'a tall sea stack in crashing spray']),
 ('경계', ['blue hour', 'night'], [
  'an empty train station on a cliff above the sea', 'a lone phone booth at the edge of a sea cliff',
  'a single lamp at the end of a long pier', 'a narrow stone wall walkway above a valley of fog',
  'a viewing platform reaching out over a canyon', 'a mountain top bench above a sea of clouds',
  'a dock on a misty lake with no shore in sight', 'an elevator tower on a cliff above the sea',
  'a long dark tunnel opening onto a bright sea', 'an observation tower on a windy coast']),
]
STYLE = 'painterly anime illustration, gouache and oil brush texture, visible brush strokes, paper grain'

WHEN = {
    'early morning with soft mist': 'in the early morning with soft mist', 'bright afternoon with drifting clouds': 'on a bright afternoon with drifting clouds',
    'golden hour': 'at golden hour', 'dusk': 'at dusk', 'soft morning light': 'in soft morning light', 'late afternoon': 'in the late afternoon',
    'bright noon': 'at noon in bright sunlight', 'blue hour': 'at blue hour', 'moonlit night': 'on a moonlit night',
    'afternoon after the rain': 'in the afternoon after the rain', 'after the rain with puddles': 'after the rain with puddles',
    'dawn': 'at dawn', 'rainy afternoon': 'on a rainy afternoon', 'bright afternoon': 'on a bright afternoon',
    'morning': 'in the morning', 'evening': 'in the evening', 'night with a soft glow': 'at night with a soft glow',
    'night': 'at night', 'dawn in thick fog': 'at dawn in thick fog', 'a storm with dark clouds': 'in a storm with dark clouds',
    'night in light rain': 'at night in light rain', 'dawn in fog': 'at dawn in fog', 'night with distant lightning': 'at night with distant lightning',
}
def when(t):
    return WHEN[t]

def make(places, times, pals, mood):
    for o in places + times + pals:
        assert ',' not in o and '{' not in o and '}' not in o, o
    n = len(places) * len(times) * len(pals); assert n <= 40, n
    return ('a dreamlike scene of {' + ', '.join(places) + '}, {' + ', '.join(when(t) for t in times) + '}, no people, ' + mood + ', ' + STYLE +
            ', light from the left, soft blue shadows on the right, {' + ', '.join(pals) + '}, lyrical, no text --ar 16:9 --v 8.2'), n

out, md, total = [], [], 0
allp = set()
for cat, rows, kind in (('힐링', H, 'h'), ('위태로운 곳', P, 'p')):
    for i, (lab, times, places) in enumerate(rows):
        assert len(places) == 10, (lab, len(places))
        for p in places: assert p not in allp, p; allp.add(p)
        pals = H_PAL[i % 3] if kind == 'h' else P_PAL
        mood = 'a calm healing feeling' if kind == 'h' else 'a quiet precarious feeling, slightly surreal shapes and colors'
        pr, n = make(places, times, pals, mood)
        total += n
        tag = f'{"H" if kind == "h" else "P"}{i + 1:02d}'
        out.append(f'[{tag}] {cat} · {lab} — {n}개 ({n * 4}장)\n{pr}\n')
        md.append((tag, cat, lab, n, pr))
open(sys.argv[1] if len(sys.argv) > 1 else '풍경-라이브러리-프롬프트.txt', 'w').write(
    '스며듦 풍경 라이브러리 — 힐링 13줄 · 위태로운 곳 13줄\n'
    '줄마다 장소 10 × 때 2 × 색 2 = 40개(160장). 한 줄씩 그대로 붙여 넣으면 돼요(빠른 모드).\n'
    f'모두 {total}개 · {total * 4}장 · 빠른 시간 약 {total * 0.8 / 60:.0f}시간(V8 기본 0.8분/개 기준)\n\n' + '\n'.join(out))
import json; json.dump(md, open((sys.argv[1] if len(sys.argv) > 1 else '풍경-라이브러리-프롬프트.txt') + '.json', 'w'), ensure_ascii=False)
print(total, total * 4, len(allp), round(total * 0.8 / 60, 1))
print(out[0]); print(out[13])
