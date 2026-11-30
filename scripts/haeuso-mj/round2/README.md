# 2차 — 프롬프트 줄에 맞춰 묶고, 고르고, 손질하기

`claude/스며듦-그림프롬프트2.md`(27줄 · 558개)로 받은 그림을 다룬 스크립트다. 결과 기록은 `claude/스며듦-고른그림2.md`.
경로가 스크립트 안에 박혀 있다. 다음에 쓸 때는 맨 위 경로만 바꾼다.
- `/tmp/mj2/raw`: 원본 PNG
- `/tmp/mj2`: 색인 · 고름 · 결과
- `/tmp/mjB`: 사람 후보
- `/tmp/mjP`: 사람 손질(펫 도구 `mj_cut` · `mj_finish`의 작업 폴더)

## 차례

```bash
# 1) 묶기: Job마다 PNG 메타데이터(Description)를 2차 문서의 펼친 프롬프트 558개에 그대로 맞춘다
python3 -I index2.py 스며듦-그림프롬프트2.md /tmp/mj2/raw /tmp/mj2/index2.json
python3 -I missing.py  스며듦-그림프롬프트2.md /tmp/mj2/index2.json             # 안 온 보기 조합
python3 -I rerun2.py   스며듦-그림프롬프트2.md /tmp/mj2/index2.json 다시.txt    # 안 온 것만 다시 돌릴 최소 프롬프트(조금 겹치는 대신 줄 수를 줄임)

# 2) 사람(B): 세 모습 재기 → 점수 → 검토 시트 → 자를 선 · 손질
MJ_WORK=/tmp/mjB python3 -I ../mj_analyze.py /tmp/mjB/index_all.json /tmp/mjB/raw /tmp/mjB/metrics.json
python3 -I rankB.py;  python3 -I sheetB.py top /tmp/mjB/sheets            # 1순위를 보고, 이상한 것은 sheetB.py alt 로 다른 그림 보기
python3 -I setupP.py                                                      # 바꿀 것(OV)을 넣고 빈 세로줄로 자를 선 → /tmp/mjP
MJ_WORK=/tmp/mjP python3 -I ../mj_cut.py isnet-anime /tmp/mjP/cut all     # 오래 걸림(120명 ≈ 1시간, 백그라운드로)
MJ_WORK=/tmp/mjP MJ_TARGET=640 python3 -I ../mj_finish.py /tmp/mjP/cut /tmp/mjP/fin all
python3 -I heads2.py 머리.jpg 0,1,2,… 0.22                                 # 옆모습 머리만 크게 → 왼쪽 보는 번호를 /tmp/mjP/toggle.json 에 → mj_finish 다시
python3 -I reviewP.py 검토.jpg

# 3) 장면 · 풍경 · 장마다 그림체(A · C), 부족한 것(D)
python3 -I scoreAC.py A1,…,C8 /tmp/mj2/rankAC.json;  python3 -I scoreD.py
python3 -I sheetPick.py <rank.json> <out> 256 144 5 12 ''                 # 1순위만 모아 보고, 아니면 바꾼다
python3 -I convert.py   # scenes · landscapes · chapters · rooms · coloring · sketches
python3 -I matte.py     # running(띠 배경 빼기) · grow(다섯 단계로 자르기) · props(배경 빼기)
```

## 배운 것

- **사람 옆모습 방향**: 자동 판단(머리 무게중심 · 눈)이 사람에서는 거의 맞지 않는다(120장 중 81장이 틀림). 가방 · 소품이 무게중심을 끌고 가서다. 머리만 크게 잘라 눈으로 본다. 작게 보면 틀리니 한 칸 150px 이상으로 본다.
- **세 모습 사이 자르기**: 덩어리 상자(`mj_analyze`)는 소품이 붙거나 떨어지면 셋이 안 나온다. 가로로 한가운데 두 구간에서 전경이 가장 적은 세로줄로 자르면 된다.
- **고르기**: 점수(셋 · 가장자리 · 키 비율 · 세 모습 색 닮음)로 1순위를 뽑고 시트로 본다. 볼 것은 이런 것들이다.
  - 벽에 진 큰 그림자
  - 하얀 가면 얼굴
  - 얼굴이 가려진 것
  - 꼬마 비율
  - 옆 모습까지 넘어간 소품
- **현수교**는 어떻게 써도 금문교를 닮게 나온다. 덜 닮은 것을 고르거나, 프롬프트에 탑 모양을 따로 적는다.
- **달리기 띠**: 바탕 씨앗은 위쪽 줄로만 잡는다. 띠가 바닥에 닿기 때문에 아래쪽 줄을 씨앗으로 쓰면 띠가 지워진다. 옅은 안개 덩어리는 따로 지운다.
- **자라는 단계**: 정해진 자리(1/5씩)로 자르면 어긋난다. 빈 세로줄로 덩어리를 찾은 뒤 다섯이 될 때까지 합치거나 나눈다. 그 전에 작은 티끌부터 지운다.

`records/`: picks.json(보기 조합 → 고른 파일) · people-roster.json · people-toggle.json · people-cuts.json(세 모습 자른 선).
