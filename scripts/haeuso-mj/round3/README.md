# 3차 — 사람(플레이어 후보) · 보스 시안 · 2차 빈칸

`claude/스며듦-그림프롬프트3.md`(사람 P1 ~ P9 · 보스)로 받은 그림과 2차를 다시 돌린 그림(미드져니2 묶음, 505개 Job · 2014장)을 다룬 스크립트예요. 결과 기록은 `claude/스며듦-고른그림3.md`에 있어요.

경로가 스크립트 안에 박혀 있어요. 다음에 쓸 때는 맨 위 경로만 바꿔요.
- `/tmp/mj3/raw`: 원본 PNG
- `/tmp/mj3`: 색인(`index3.json`) · 2차 빈칸 결과(`out2`) · 3차 결과(`out3/people` · `out3/boss`)
- `/tmp/mj3B` · `/tmp/mj3P`: 3차 사람 후보 · 손질(펫 도구 `mj_cut` · `mj_finish`의 작업 폴더)
- `/tmp/mj3B2` · `/tmp/mj3P2`: 2차 엑스트라 후보 · 손질

## 차례

```bash
# 1) 묶기: PNG 메타데이터(Description)를 1차 · 2차 · 2차 다시 · 3차의 모든 판과 맞춘다(뒤의 판이 우선)
python3 -I index3.py /tmp/mj3/raw /tmp/mj3/index3.json

# 2) 3차 사람: 세 모습 재기 → 점수 → 얼굴로 고르기 → 자를 선 → 배경 빼기 → 640 → 옆모습 방향 → 내보내기
MJ_WORK=/tmp/mj3B python3 -I ../mj_analyze.py /tmp/mj3B/index_all.json /tmp/mj3B/raw /tmp/mj3B/metrics.json
python3 -I rank3.py                       # 셋 · 가장자리 · 키 비율 · 색 닮음 점수
python3 -I facesheet.py                   # 사람마다 앞모습 얼굴을 크게 — '얼굴이 정말 예쁜지'로 고른다
python3 -I fullsheet.py                   # 점수가 다 나쁜 사람은 전체 시트로
python3 -I setup3.py                      # 고른 그림 → /tmp/mj3P(roster · 자를 선: 빈 세로줄 골짜기)
MJ_WORK=/tmp/mj3P python3 -I ../mj_cut.py isnet-anime /tmp/mj3P/cut all          # 오래 걸림(백그라운드로)
MJ_WORK=/tmp/mj3P MJ_TARGET=640 python3 -I ../mj_finish.py /tmp/mj3P/cut /tmp/mj3P/fin all
MJ_WORK=/tmp/mj3P python3 -I heads_big.py 보기.jpg 0,1,2,…   # 옆모습 머리를 크게 → 왼쪽을 보는 번호를 toggle.json 에 → mj_finish 다시
MJ_WORK=/tmp/mj3P python3 -I reviewP3.py 시트.jpg            # 세 모습 확인
python3 -I people3_export.py              # → out3/people: <pid>-f|s|b.webp · atlas.webp · atlas.json · index.json

# 3) 2차 빈칸(다시 돌린 것): 풍경 · 장 · 방 · 달리기 띠, 엑스트라 사람
python3 -I score_fresh.py <코드,…> 시트.jpg;  python3 -I convert_fresh.py;  python3 -I matte3.py
python3 -I rankB2.py; python3 -I sheetB2.py; python3 -I setupP2.py      # 엑스트라 사람(2차 손질 그대로)
./chain_cut.sh                            # 3차 사람 자르기가 끝나면 엑스트라 자르기
python3 -I extras_export.py               # 새 30명 + 2차 사람 150명 atlas · index 다시

# 4) 보스 시안: 줄마다 한 장
python3 -I boss_sheet.py;  python3 -I boss_picks.py
```

## 기록 — `records/`
- `people3-index.json`: 93명(어른 76 · 아역 17). pid마다 sex · child · ko · group · line · char · pair(어른 ↔ 아역) · job · num · sideFlipped · dims · prompt. 게임의 `PEOPLE`(어른 76명)은 이것에서 만들었어요.
- `people3-picks.json` · `people3-roster.json` · `people3-toggle.json`: 고른 Job · 번호, 손질 명단, 옆모습을 뒤집은 것(37명).
- `boss-index.json`: 고른 보스 시안 14장(줄 · 판 · Job · 번호 · 프롬프트).

## 배운 것
- 옆모습 방향은 자동 판단이 자주 틀려요. 머리만 크게 잘라 눈으로 봐야 해요.
- 아역은 'natural child body proportions'를 넣어도 머리가 큰 꼬마 비율로 갔어요. 다시 돌린다면 `about five heads tall`과 `--no chibi`를 넣어요.
- 흰 옷이 흰 배경 위에 있으면 가장자리가 조금 옅어져요(P4-1 · P4-9 · P8-3 · P8-9 · P6-9).
