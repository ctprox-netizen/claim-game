# tests

Playwright 검증 스크립트 모음 (`private/index.html` 대상, 로컬 정적 서버를 자체 실행).

    cd tests && npm i && node hit_all.js

- `hit_all.js` / `hit_real.js` — 모든 컨트롤 hit-test(다른 요소가 가로채는지)
- `covaudit2.js`, `mobile2.js` — 담보 한 줄/잘림/돋보기, 폭별 가로 넘침
- `verify10.js`, `confirm2.js`(PART=1..4), `confirm3.js`, `grip.js`, `graderal.js`, `dayreal.js`, `tut10.js` — 흐름 검증
- `fingerprint.js` — 화면별 계산 스타일 지문. CSS 정리 전후 비교 (`--update`로 기준 갱신)
- `infect.js` — 11대 감염병 카드 배치 덤프

청구건은 무작위라 일부 스크립트는 조건에 맞는 건을 찾을 때까지 재시도합니다. 결과 이미지는 `tests/out/`(git 제외).
