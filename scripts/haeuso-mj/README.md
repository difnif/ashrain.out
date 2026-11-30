# 해우소 · 미드저니 그림 손질 도구

스며듦(해우소)에 넣을 미드저니 그림을 **프롬프트(Job)마다 4장 중 1장씩 골라 → 배경 빼고 → 게임용으로** 만드는 파이썬 도구. 펫 97종(`public/haeuso/pets/`)을 이걸로 만들었다.

준비: `pip install pillow numpy scipy rembg onnxruntime` (rembg 모델 `isnet-anime`은 처음 돌릴 때 받는다)

## 작업 폴더

`MJ_WORK` 환경 변수(없으면 현재 폴더)에 모은다.

```
$MJ_WORK/raw/            미드저니 PNG 그대로(압축 순서 · 파일 이름 상관없음)
$MJ_WORK/index.json      Job별 묶음 · 프롬프트          ← mj_index.py
$MJ_WORK/metrics.json    세 모습 시트의 칸 · 잘림 · 글자 ← mj_analyze.py
$MJ_WORK/picks.json      {"번호": 고른 그림 0~3}         ← 사람이 정함(검토 시트를 보고)
$MJ_WORK/roster.json     {"번호": [영문 이름, 한글 이름, 무리, 몸집, (띠)]}
$MJ_WORK/toggle.json     옆모습을 뒤집을 번호들(눈으로 확인)
$MJ_WORK/open_band.json  색으로 다시 잡은 그림의 발밑 땅 선 걷기 세기
```

## 차례

```bash
export MJ_WORK=/tmp/mjw
python3 mj_index.py $MJ_WORK/raw                                   # PNG 메타데이터(Description = 프롬프트 + Job ID)로 묶기
python3 mj_analyze.py $MJ_WORK/index.json $MJ_WORK/raw $MJ_WORK/metrics.json   # 세 모습 시트만
python3 mj_rows.py $MJ_WORK/index.json $MJ_WORK/metrics.json $MJ_WORK/raw $MJ_WORK/rows   # 4장씩 한 줄 검토 시트 → 보고 picks.json
python3 mj_cut.py isnet-anime $MJ_WORK/cut all                     # 앞 · 옆 · 뒤 칸마다 배경 빼기(오래 걸림 — 두 개로 나눠 돌려도 됨)
python3 mj_finish.py $MJ_WORK/cut $MJ_WORK/fin all                 # 찌꺼기 · 그림자 · 자투리 걷기, 같은 배율, webp
python3 mj_sides.py $MJ_WORK/fin $MJ_WORK/sides.jpg                # 옆모습만 모아 보기 → 왼쪽 보는 번호를 toggle.json 에 → mj_finish 다시
python3 mj_review.py $MJ_WORK/rev $MJ_WORK/fin                     # 세 모습 검토 시트
python3 mj_export_pets.py $MJ_WORK/fin public/haeuso/pets $MJ_WORK/pets.js   # 게임 폴더로 + 고르기 판(atlas) + PETS 목록
```

풍경 라이브러리 프롬프트(26줄)는 `python3 mj_landlib.py 풍경.txt`.

## 배운 것(펫 97종)

- **모델**: `isnet-anime`이 맞다. `isnet-general-use`는 흰 몸(비숑 · 북극곰 · 사모예드)을 통째로 날린다.
- **바탕 찌꺼기**: 가장자리에서 이어지는 바탕색 중 **반투명(α < 235)** 인 것만 걷는다 — 흰 털이 바탕색과 닮아도 몸은 남게.
- **모델이 헤맬 때**(반투명 비율 > 0.2 또는 가장자리에 걸림): 윤곽 안쪽을 색으로 다시 잡는다. 그래도 지저분하면 같은 Job의 다른 그림으로 바꾸는 게 빠르다(사모예드).
- **바닥 그림자**: 그림자는 불투명이라 알파로 못 거른다. 아래 24% 띠 안에 다 들어가고, 바닥에 닿고, 옆으로 납작한(가로 ≥ 세로 × 1.6) 푸르스름한 덩어리만 지운다 — 파란 새 · 러시안 블루의 몸은 띠 위로 이어지거나 윤곽에 막혀 남는다.
- **자투리**: 가장 큰 덩어리 곁만 남기고, 발밑에 떨어진 작은 조각(땅 선 · 서명)은 지운다. 쥐 꼬리처럼 몸에 붙은 가는 것은 남는다.
- **테두리**: 반투명 테두리의 바탕빛을 빼야 밤 화면에서 밝은 줄이 안 보인다.
- **옆모습 방향**: 자동 판단(머리 무게중심 · 눈 자리)은 틀린다(97종 중 8종) — 옆모습만 모아 눈으로 보고 `toggle.json`.
- **앞 · 옆 · 뒤 차례**: 미드저니는 거의 지킨다. 가운데가 3/4 모습인 경우가 많은데 빌보드로는 괜찮다.
- `pets/` — 펫 97종을 만든 기록(picks · roster · toggle · open_band).
