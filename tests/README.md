# tests

Playwright 검증 스크립트 모음 (`private/index.html` 대상). 정적 서버를 스스로 띄우므로 따로 서버를 켤 필요가 없습니다.

    cd tests && npm i && node verify10.js

청구건은 무작위라 일부 스크립트는 조건에 맞는 건을 찾을 때까지 재시도합니다. 결과 이미지는 `tests/out/`(git 제외)에 저장됩니다.
시계를 감아야 하는 스크립트는 `Date.now`에 `window.__skew`(밀리초)를 더하는 방식을 씁니다.

## 매번 돌리는 기본 점검
| 스크립트 | 내용 |
|---|---|
| `verify10.js` | 핵심 흐름(하단 버튼, 서류보기, 심사도구, 심사완료, 설정) |
| `hit_all.js` | 320/360/390px에서 모든 컨트롤이 다른 요소에 가려지지 않는지 |
| `mobile2.js` | 주요 화면 가로 넘침 |
| `leak.js` | 심사 직후 화면에 정답·오답 단서가 남는지 (실손 포함) |
| `fingerprint.js` | 화면별 계산 스타일 지문. 의도한 변경 뒤에는 `--update`로 기준 갱신 |

## 기능별
| 스크립트 | 내용 |
|---|---|
| `quit.js` | 시나리오: 접수를 다 처리해야 퇴근, 18:00 이후 남은 접수 도착 |
| `night.js` | 시나리오 퇴근 정산 → 밤 선택 카드와 내일 아침 예상 |
| `endscreen.js` | 업무 종료 화면과 오판정 금액 (`MODE`, `PICK` 환경변수) |
| `compete.js` | 챌린지·AI 대결 종료 화면 |
| `pressure.js` | 1일차 허브 접힘, 대기 시간 막대·도트·오래 대기 표시 |
| `firstclaims.js` | 시나리오 1~2일차 첫 건·세 번째 건이 부지급 정답인지 |
| `policy.js` | 증권 탭 표가 화면 밖으로 튀어나오는지 |
| `confirm2.js` `confirm3.js` `grip.js` | 두 번 눌러 확정, 조절 막대 |
| `covaudit2.js` `graderal.js` `dayreal.js` `hit_real.js` | 담보 줄 배치, 급수·일수 창 |
| `tut10.js` `tut11.js` | 튜토리얼 따라가기 (`CH`로 장 선택) |

## 진단용
`flicker*.js` `anim.js` `scrolljump.js` `stamp.js` 깜빡임 조사, `borders.js` 테두리 점검, `shots.js` 주요 화면 스크린샷,
`playthrough.js` 첫 하루 기록, `infect.js` 11대 감염병 카드(무작위라 못 찾을 수 있음).
