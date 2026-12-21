# printav — 수업 프린트 → 시청각 해설 문항

수업에서 나눠 준 프린트(보관함 저장소 `difnif/ashrainout_prints`, 비공개 — `library/<코드>/{print.json, q.pdf, as.pdf …}`)를
한 장씩 읽어 해설 문항으로 만든다. 문항 하나 = 발문 · 방침 · 판서 줄 · 답 · 그림 DSL(프린트 그림을 옮긴 것, 판서 줄에 맞춰 움직임).

| 어디에 | FRAME | 만드는 것 | 앱에서 |
|---|---|---|---|
| 초등 프린트 해설 | `eprint` | `public/av-prints/eprint-<코드>.json` | 시청각 학습 › 문제 풀이 해설(유형별 문제 세트) · 교실 모니터 액자 |
| 중등 프린트 해설 | `mprint` | `public/av-prints/mprint-<코드>.json` | 같음 |
| 컨셉 문제 초등부 | `concept` | `public/concept-sets/elem/NN.json` · `index.json` | 공부하기 › 컨셉 문제 › 초등부 |

## 쓰는 법

```
PRINTS_REPO=../ashrainout_prints   # 기본값(이 레포 옆)
python3 printav/build.py <코드> … [--preview N] [--no-write]   # eprint · mprint 문항 파일 + printav/built.json
python3 printav/export.py                                     # src/features/display/prints/sig2.js (머리 정보 · 들여오기)
python3 printav/cbuild.py [코드 …]                            # 컨셉 문제 초등부 세트 JSON (35세트)
python3 printav/tools/regress.py [코드 …]                     # lib 를 고친 뒤 — 만든 프린트가 바뀌었는지(파일은 안 씀)
NODE_PATH=… node printav/tools/render.mjs /tmp/printav/<코드>.json out.png --n 4   # 해설 판 미리 보기(노드 SSR — 기울인 글자 앞 빈칸이 빠져 보이는 건 미리 보기만)
```

검산이 하나라도 틀리면 파일을 쓰지 않는다(끝 코드 1).

## 문항 모듈 `p/<코드>.py`

머리 정보 `FRAME · TITLE · SHORT · ICON · GRADE · LEVEL · UNIT · AFTER · DESC · STAGES`(+ `XOPTS` · `NO_UNIT_FIX` · `THUMB`)와
`solve(c)` → `dict(st, q, plan, lines, ans, fig?, chk?, lab?, cs?)`.

- `c` (lib/core.Ctx): `c.x`(문항 자리에서 읽은 글자 · 선 · 칠 — lib/item.py), `c.q` 발문, `c.fig()` 그림 DSL, `c.ans0` 등록 정보의 답, `c.text()` 이름 자리 · 다듬기.
- 공용: `_kut`(학력평가 대비) · `_long`(긴 문장 꼼꼼히 읽기) · `_ppr`(빼빼로데이) · `_mission`(추석 미션) · `_shade`(색칠한 부분) · `_prop` · `_lingraph` · `_cal2` · `_perim` · `_words` · `_read40`(바르게 읽은 친구 찾기) · `_fdivops`(분수의 나눗셈 연산) · `_reduce`(약분 연습) · `_fdivlong`(분수의 나눗셈 긴 문장제) · `_fdivfill`(식 보고 빈칸 채우기) …
- `_read40`(2026-12-04 — 평균 4WZ9KD · 가능성 Q7HM3V, 초5): 친구 5명의 풀이 중 문제를 바르게 읽고 푼 친구 고르기(보기 ① ~ ⑤). 문항 글 · 보기 · 틀린 까닭은 프린트를 만든 생성기에서 옮긴 `p/data/<코드>.json`(이름 없는 판)을 쓰고, 프린트에서는 「친구들이 이렇게 풀었어요」 띠 위쪽 그림(표 · 주머니 · 회전판)만 읽는다. 등록 정보의 답 · 프린트 글의 친구 이름과 자료가 맞아야 만든다. 흑백 회전판의 빗금 · 점무늬는 그림 DSL 에서 옅은 칠로만 남아서 칸마다 이름을 적고 진하기를 달리한다(`spin_fix`).
- `_fdivops`(2026-12-09 — 초6 · 6-1 분수의 나눗셈 연산 ① ~ ④ EK38DX · UMBND5 · EUUQ59 · HTHPCU): 세트마다 5단계 × 20문제. 프린트 칸이 분수 빈칸(□/□)이라 문항 자료는 생성기에서 옮긴 `p/data/<코드>.json`(kind · 수 · 답)을 쓰고, 프린트 글 조각(`c.x.R.spans`)에 그 수들이 다 있는지만 맞춘다. 답 꼴은 분수 `frac`(초등부에서 처음 — 분자/분모 칸) · 칸 여럿(가분수 · 대분수의 자연수 부분 int · 분수 부분 frac). 같은 묶음의 개념 프린트 `9BB6UR`(확인 19문제)는 발문 · 판서를 모듈에 적었다.
- `_fdivfill`(2026-12-16 — 긴 문장제 1 ~ 4판의 「식 보고 빈칸 채우기」판 4Z3HRU · 6HUVVP · NQD4DR · PZBVEQ): 같은 글을 단계 안에서 순서만 섞고(원래 번호와 겹치지 않게), 식을 먼저 준 뒤 나눌 양 · 나누는 수(수 · 말 · 요일) · 답을 칸 여럿(multi)으로 — 나눌 양 frac/int(대분수는 int + frac) · 나누는 수 int 또는 txt(‘세’ · ‘나흘’ · ‘목요일’) · 답 frac. 묶음에서는 긴 문장제보다 앞에 둔다.
- `_fdivlong`(2026-12-16 — 초6 · 분수의 나눗셈 긴 문장제 1 ~ 4판 UFHESH · NGDHWV · YGU86R · SSKFJQ): 판마다 연산 ① ~ ④ 유형 25문제씩, 문장 길이 5단계 × 20. 문항 글 · 나눌 양 · 나누는 수(말로 쓴 것 포함) · 쓰지 않는 수 · 식은 `p/data/<코드>.json`, 프린트 글 조각에는 나눌 양의 수만 맞춘다. 판서는 구하는 것 → 나눌 양 → 나누는 수 → 쓰지 않는 수 → 식 → 답, 답 꼴은 분수 `frac`(값이 같으면 정답).
- `_reduce`(2026-12-09 — 초5 · 약분 연습 ① ~ ③ WTEQPA · CP6G7K · 62RZRZ): 진분수 약분 · 가분수 약분 → 대분수 · 가분수 약분 → 자연수, 세트마다 5단계 × 20문제. 자료는 `p/data/<코드>.json`, 분수 답은 `low: 1`(judge 가 기약분수만 정답으로 — 약분을 덜 한 답은 「더 약분할 수 있어요」).
- `_numline`(2026-12-11 — 절댓값 RP6NMW · 수의 대소관계 FURXDS, 중1 `mprint`): 프린트는 흑백이어도 해설 그림은 **컬러 수직선** DSL(`NL` — 범위 띠 · 포함 ● 빠짐 ○ · 거리 화살 · 답 고리 · ×,
  가까운 두 수는 `zoom()` 0.1 눈금 · 점 글자 층 나누기), 말 → 범위(`phrase` — 한쪽 · 두 조건 · 「또는」 · 「…이 아니다」 · 양수/음수 · 절댓값), 견주기 줄(`cmp_line` — 소수 · 대분수 · 통분).
  자료는 프린트 생성기에서 옮긴 `p/data/<코드>.json`(문항 글 · 등록 답 · 사례/예시 그림의 수). 두 모듈은 `items(P)` 로 사례 30 · 예시 60을 단계 사이에 끼우고(`fin` — 등록 답이 없는 문항의 마무리),
  문제는 발문을 다시 읽어 셈한 답이 등록 답과 글자까지 같아야 한다. 같은 자료로 개념 카드 「수직선 세트」도 만든다: `python3 printav/tools/concept_numline.py` → `public/concept-numline/m1-1.json`.
- `_lincoef`(2026-12-14 — 일차식 계산 WMSSH4 · HBKHXX · 4GCX7J, 중1 `mprint`): 「괄호 앞의 수를 두 번 곱해 (x의 계수)x + (상수항)」 그림 — 자료의 덩어리 `parts`([kind, k, a, b, d] · 미지수 글자 허용)를
  글자 조각으로 늘어놓고 위 화살표(x의 계수) · 아래 화살표(상수항) · 형광펜 · 밑줄 · 아래 줄 「(…)x + (…)」 · 답을 판서 줄 차례(`show` · `up` · `dn` · `hx` · `hc` · `rx` · `rc` · `ans_at`)에 맞춰 그린다.
  4GCX7J 는 `items(P)` 가 프린트 앞 안내 예 10개(「안내 n」, `fin`)를 문제 앞에 둔다. 판서는 x = 3 · −2 를 넣어 답과 다시 셈(`check_lines`).
- `_eqbal`(2026-12-21 — 겨울방학 숙제 7종 4YAWNC · MRW44A · R6AEYB · 9YF6A4 · HYTSYB · ZEANMX · J2URUJ, 중1 `mprint`): 일차방정식은 **저울** — 판서 줄마다 양쪽 접시의 식이 바뀌고(`balance` · 앞 식은 `un` 으로 사라짐),
  식의 값은 문자 자리에 수가 내려앉고(`subst`), 일차식은 `_lincoef.fig`(글자 → 덩어리 `parts_of`), 프린트에 그림이 있는 문항(크리스마스 24 · 도형 4)은 생성기 SVG 를 DSL 로 옮긴 `fig` 아래에 식이 차례로(`with_rows`).
  방정식은 줄마다 해를 넣어 양변을 다시 셈한다. 테스트 `tests/eqbal-prints.test.mjs`.
- 컨셉 문제 초등부(`FRAME "concept"`)는 `cs` 에 수준 `lv`(하 · 중 · 상) · 단원 `cat` · 유형 `ty` · `sp` · 답 꼴 `a` · 확인 `check`(· 발문 `stem`)를 더 준다.
  답 꼴: `opt`(보기 ① ~ ⑤ — `o:[{m,t}]`) · `int`(수 + 단위 `u`) · `txt`(받는 답 여럿 `v`, `x` 면 글 그대로만) · `multi`(칸마다 `parts:[{l,k,…}]`) · `open`(스스로 확인).

## 검산

- 답: 해설의 답(`chk`)과 등록 정보의 답이 수(數)로 같아야 한다.
- 판서 줄의 「=」: `avgen/core.chain_check`(식) · `lib/elemcheck.eq_check`(초등 풀이 글 — 「4×7=28(명)이에요」 · 「1 m 45 cm+85 cm=2 m 30 cm」 · 「40개월=36개월+4개월=3년 4개월」 · 몫과 나머지). 단위가 다른 갈래끼리 · 「2묶음=2000권」처럼 세는 말이 다른 쪽은 견주지 않는다.
- 정답지(as.pdf) 풀이를 쓰는 모듈은 `lib/ansdoc.page_lines`(오른쪽 끝까지 찬 줄은 다음 줄과 잇기) · `kut_blocks`(「N. 정답 ③ · 3점 · 단원 · 유형 · 난이도 k」).

## 학생 이름

학생 한 명을 위해 만든 프린트가 많다(`print.json` 의 `for`). 문항 글 · 그림 속 이름은 이름 자리 「＿＿」로 바꾸고(`lib/core.hide_names` — 조사는 받침 없는 이름의 꼴),
앱이 보는 사람 이름 → 닉네임 → 무작위 이름으로 채운다(`src/lib/viewer.js`). 그림 파일(래스터) 속 표의 이름 칸은 지우고 그 자리에 이름 자리 글자를 얹는다(`_kut.mask_cells`).
그런 프린트의 원본 PDF 는 공개 버킷에 올리지 않는다(`export.py` 가 `orig: 0` — `scripts/sig-files.mjs` · `lib/sigprint.sigOf`).

## 파일 크기

문항 파일은 앱 번들 밖(`public/av-prints` · `public/concept-sets/elem`) — 프린트 60여 장(20 MB 남짓)을 번들에 넣으면 8 GB 기계에서 `vite build` 가 메모리로 멈췄다.
