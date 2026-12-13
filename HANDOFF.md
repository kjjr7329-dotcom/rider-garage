# Rider Garage (Pi 전용 버전) — 인수인계 메모

새 대화방의 Claude에게: 이 zip은 "라이더 개러지" v2.3(한국어, GitHub Pages 배포판)의 전체 소스와,
Pi Network **Pi Next 해커톤** 출품용 "파이 전용 버전"을 만들기 위해 정해 둔 내용입니다.
사용자(제이진)는 비개발자이며, 모든 답변은 한국어로, 직접 수정 없이 바로 쓸 수 있는 완성 파일을 원합니다.

## 1. 두 앱의 관계 (중요)
- **기존 앱(한국어판)은 그대로 유지**: https://kjjr7329-dotcom.github.io/ (GitHub Pages, 저장소 `kjjr7329-dotcom.github.io`).
  파이 계정이 없는 한국 라이더용, 네이버 카페(cafe.naver.com/ridergarage)와 연계. 이 폴더 `app/`이 현재 배포본 v2.3.
- **파이 전용 버전은 별도 앱**으로 새로 만든다. 기존 앱의 코드를 복사해 시작하되, 기존 앱 파일은 건드리지 않는다.

## 2. 사용자가 정한 것
- KYC 완료, 메인넷 지갑 이전(마이그레이션) 완료 (수년간 채굴)
- 파이 결제 방식: **프리미엄 기능** (기본 무료 + 소액 파이로 Pro 잠금 해제)
- 호스팅: **Vercel** (사용자는 이미 Vercel 사용 경험 있음: saja300.vercel.app)
- 언어: **영어 + 한국어** (폰 언어로 자동 선택, 설정에서 변경) + km/마일 단위 선택
- 1인 참가, 하루 약 2시간

## 3. 무료 / Pro 구성 (제안, 사용자 확정 전)
- 무료: 바이크 1대, 소모품 교체 알림, 비용·연비·보험 장부, 라이딩 일지, 출발 전 점검, 백업 파일
- Garage Pro (1회 결제, 예: 1 Pi): 바이크 여러 대, 정비 이력서 내보내기, 클라우드 백업(파이 계정으로 복원, 사진 제외)
- 결제 기록·클라우드 백업 저장: Vercel 무료 저장소(Upstash Redis via Vercel Marketplace)

## 4. 파이 앱 필수 조건 (메인넷 등록 기준 + 해커톤)
- 로그인은 **Pi 인증만** (이메일·제3자 로그인 금지). 결제는 **Pi만** (원화·다른 코인 금지)
- 외부 사이트 이동 금지(사례별 심사) → 협찬 배너, 문의 mailto 외 외부 링크, 구글 애널리틱스 제거
- 꼭 필요한 데이터만 수집, 개인정보 처리방침 필수
- 앱 주소/이름이 "pi"로 시작하거나 파이 브랜드 오용 금지 → 영어명 "Rider Garage", 주소 예 `rider-garage.vercel.app`
- 완성도 있는 UI, 정상 작동
- 해커톤 제출물: 3분 이내 공개 시연 영상, 영어 이름·로고·설명, 미리보기 이미지, PiNet 연동, 개인정보 처리방침, 팀원 목록
- 해커톤 심사: 메인넷 등록 기준 부합, Pi 활용도, 기술 완성도·혁신, UI/UX·접근성, 장기 활용성, 독창성
- 상금: 심사위원 선정 25,000/15,000/10,000 USDT + 커뮤니티 참여상(최대 2팀, 합계 150,000 USDT, 실사용자·재방문 기준)
- **마감: 2027-01-05 23:59 PT = 한국 2027-01-06(수) 16:59**. 목표 제출일 2027-01-01
- 참가 등록: https://developers.minepi.com/hackathon/register (팀원 전원 등록 필요)
- 공식 페이지: https://minepi.com/pi-next/ , 서밋 정리: https://minepi.com/blog/ecosystem-summit-recap/

## 5. Pi SDK 기술 메모 (공식 개발자 가이드 기준, 문서 날짜 불명확 — 최신 여부 확인 필요)
- 스크립트: `<script src="https://sdk.minepi.com/pi-sdk.js"></script>` → `Pi.init({ version: "2.0", sandbox: true/false })`
- 로그인: `Pi.authenticate(["username","payments"], onIncompletePaymentFound)` → `{ accessToken, user:{uid, username} }`
- 서버에서 토큰 검증: `GET https://api.minepi.com/v2/me` 헤더 `Authorization: Bearer <accessToken>` (검증 전엔 uid 저장 금지)
- 결제(클라이언트): `Pi.createPayment({amount, memo, metadata}, {onReadyForServerApproval(paymentId), onReadyForServerCompletion(paymentId, txid), onCancel(paymentId), onError(error, payment)})`
- 서버 승인: `POST https://api.minepi.com/v2/payments/{id}/approve`, 완료: `POST .../complete` body `{txid}`, 헤더 `Authorization: Key <API 키>`
- 조회: `GET https://api.minepi.com/v2/payments/{id}`. `/complete`가 200일 때만 결제 완료로 처리
- 미완료 결제(onIncompletePaymentFound)는 서버에서 complete 처리하도록 구현할 것
- 샌드박스: 개발자 포털의 Development URL을 PC 브라우저로 열고, 파이 앱 → Pi Utilities → Authorize Sandbox에 코드 입력. 테스트넷 Test-Pi 필요
- 도메인 확인: 사이트 루트에 `validation-key.txt` (포털에 표시된 값) → "Verify domain"
- 테스트넷 앱과 메인넷 앱은 따로 등록(네트워크 선택은 변경 불가). 테스트넷은 최대 10명 화이트리스트
- 메인넷은 메인넷 API 키 따로 발급(테스트넷 키로는 실패)
- 새 "Developer Web Console"(developers.minepi.com): AI 코딩 에이전트(MCP) 지원, Laravel·Go·FastAPI·Node/Express·Ruby 지원. PC 브라우저에서 되는지는 미확인
- API 키 입력·로그인·인증은 보안상 Claude가 대신하지 않음 → 사용자가 Vercel 환경변수(예: `PI_API_KEY`)에 직접 붙여넣도록 화면 순서대로 안내

## 6. 5주 일정
| 주차 | 사용자 | Claude |
|---|---|---|
| 1주 (~12/4) | 해커톤 등록, 개발자 포털에 테스트넷 앱 등록, Vercel 새 프로젝트 | 기본판: 영어/한국어, km/마일, Pi 로그인, 외부 링크 제거 |
| 2주 (~12/11) | API 키를 Vercel에 입력, 샌드박스 연결 | 결제 서버(/api), Pro 기능, 클라우드 백업 |
| 3주 (~12/18) | 테스트넷에서 친구 최대 10명 테스트 | 피드백 반영, 메인넷 준비 |
| 4주 (~12/25) | 메인넷 앱 등록, 도메인 확인 | 영어 소개문, 로고, 미리보기 이미지, 개인정보 처리방침 |
| 5주 (~1/1) | 시연 영상 녹화, 제출 | 영상 대본, 제출 문구 |

## 7. 기존 소스 구조 (src/)
- `head_top.html`(메타·GA) + `css_v1.css` + `css_add.css` + `body.html` + `app1.js`/`app2.js`/`app3.js` → `python3 build.py` → `app/index.html`
- app1: 상수·저장(localStorage `rider_garage_v1`, v2 구조)·IndexedDB 사진·프리셋·status()·대시보드·차계부
- app2: 일지·사진 뷰어·시트·소모품/정비/비용 편집·정비 이력서·체크리스트·공유
- app3: 내 차고·설정·초기등록 마법사·백업/복원·설치 안내·탭·개인정보 처리방침·온보딩·부트
- 협찬 배너: app1 상단 `SPONSOR` 객체 / GA: `track()` 함수 + head_top.html 스니펫 → 파이판에서 제거
- 테스트: `test_v2.py`, `test_v22.py` (Playwright, `python3 -m http.server 8765`로 app/ 띄우고 실행, 경로는 새 환경에 맞게 수정 필요)
- 아이콘: 사용자 제공 메탈 엠블럼 로고 (app/icons/)
- sw.js는 배포 때마다 `CACHE` 버전 숫자를 올림

## 8. 다음 할 일 (새 방에서 바로)
1. 사용자가 해커톤 등록·개발자 콘솔 화면을 캡처해 오면 다음 단계 안내
2. Claude는 파이판 기본판 제작 시작: `rider-garage-pi/` (Vercel 구조: `public/` 정적 파일 + `api/` 서버 함수)

## 9. 진행 기록
### 2026-11-27 — 1주차 기본판 v1.0 완료 (이 폴더 `rider-garage-pi/`)
- 구조: `src/`(i18n.js 영/한 사전 · docs.json 방침/약관 · app1~3.js · pi.js · css_pi.css) → `python3 src/build.py` → `public/index.html, privacy.html, terms.html`
- 저장 키 `rider_garage_pi_v1`, IndexedDB `rider_garage_pi` (한국어판과 분리). 데이터는 항상 km·리터로 저장, 화면에서만 환산
- 언어/단위/통화는 기기 설정(localStorage `rg_lang`,`rg_unit`,`rg_cur`). 언어 전환 시 기본 소모품·점검 항목 이름 자동 번역(`relabelDefaults`)
- Pi: `/api/config`(PI_SANDBOX) → `Pi.init({version:"2.0",sandbox})` → 자동 `authenticate(["username","payments"])` (12초 제한) → `/api/me` 검증. 아무것도 저장 안 함
- `/api/incomplete`: Pi 서버에서 결제 조회 후 txid 있으면 complete, 없으면 cancel (PI_API_KEY 필요)
- 제거: GA, 협찬 배너, 네이버 쇼핑 링크, 설치 안내
- 테스트: Playwright 35개 통과(가짜 Pi SDK·서버로 영어/마일/달러, 한국어/km/원, 언어 전환, 로그인, 한국어판 백업 복원, 외부 링크 없음)
- 남은 것: 로고 이미지에 한글 "라이더 개러지"가 들어 있음 → 4주차에 영어 로고 필요
- 다음(2주차): Free/Pro 구성 사용자 확정 → Upstash Redis 연결 → /api/approve, /api/complete, Pro 잠금(바이크 2대 이상·이력서·클라우드 백업)

### 2026-11-27 (2) — 파이 공식 agents.md 기준 수정
- 해커톤 참가 등록 완료(@kjjr7329). 앱 출품은 마감 전 해커톤 페이지에서 별도로.
- 앱 생성은 콘솔 MCP(`https://developers.minepi.com/mcp`, 도구 create_app·update_app·verify_app_url_ownership 등)로 하도록 안내됨
- 샌드박스는 localhost/터널만 → Vercel 앱은 PI_SANDBOX 없이, 도메인 확인 후 받는 pinet.com 주소를 Pi 브라우저에서 테스트
- vercel.json에 CSP frame-ancestors('self', *.pinet.com, *.minepi.com) 추가, API 키 환경변수 이름 PI_NETWORK_API_KEY (PI_API_KEY도 인식)

### 2026-11-27 (3) — 1주차 완료
- 배포 주소: https://rider-garage-ten.vercel.app (Vercel 프로젝트 rider-garage, GitHub kjjr7329-dotcom/rider-garage)
- 파이 콘솔: 앱 "Rider Garage" Staging(Testnet) 수동 등록 → Public URL 도메인 확인 완료(validation-key.txt), 상태 Deployed. Pi Browser URL은 Not set(설정 화면에 subdomain 칸 없음)
- 휴대폰 Pi 브라우저에서 vercel 주소 열어 파이 로그인 성공(π kjjr7329 표시) 확인
- 작은 폰에서 헤더 부제 숨김·아이디 칩 넓힘, sw 캐시 pi-v2
- 아직 안 한 것: API key 생성(PI_NETWORK_API_KEY → Vercel), App wallet 생성, 1024×1024 영어 아이콘, Production(메인넷) 앱 — 2주차부터

### 2026-11-28 — GitHub 직접 연결
- Claude가 GitHub(kjjr7329-dotcom/rider-garage, main)에 직접 커밋·푸시 → Vercel 자동 배포. 이제 기준 파일은 GitHub 저장소 (바탕 화면 폴더는 백업)
- 헤더 수정: 파이 아이디 칩이 잘리지 않게(flex:none), 제목 한 줄 유지, 430px 이하에선 부제·헤더 공유버튼 숨김(공유는 설정에 있음), 360px 이하 글자·아이콘 축소. sw 캐시 pi-v3

### 2026-11-28 (2) — 호스팅 이전 결정 · 가격 확정
- Vercel Hobby는 비상업용 → 파이 결제 판매는 상업 이용이라 **Cloudflare Pages(무료, 상업 이용 제한 없음)로 이전** 결정 (Netlify 무료는 배포 1회 15크레딧/월 300 → 잦은 배포 시 사이트 정지 위험이라 제외)
- Cloudflare 무료: 정적 파일 무제한, Functions 100,000요청/일, Workers KV 1GB·쓰기 1,000/일 → Upstash 대신 KV로 Pro 구매 기록·클라우드 백업 저장 예정
- `functions/api/{config,me,incomplete}.js` + `lib/pi.js` + `public/_headers` 추가, wrangler pages dev로 동작 확인. `api/`·`vercel.json`은 이전 완료 후 삭제 예정
- **가격 확정: Garage Pro = 20 Pi, 1회 결제 · 평생 사용** (무료: 바이크 1대 + 기본 기능 / Pro: 바이크 여러 대 · 정비 이력서 · 클라우드 백업(기록만, 사진 제외))
- 다음: 사용자 Cloudflare 가입·GitHub 연결 → pages.dev 주소로 파이 콘솔 Public URL 변경·재확인 → Pi 브라우저 로그인 재확인 → 결제 기능

### 2026-11-28 (3) — Cloudflare는 Workers 방식으로
- Cloudflare 대시보드가 Workers 흐름(배포 명령 npx wrangler deploy)을 기본으로 보여 줘서 Pages 대신 **Workers + 정적 파일(assets)** 로 구성
- `wrangler.jsonc`(name rider-garage, assets ./public, run_worker_first /api/*) + `worker.js`(라우터 → functions/api 핸들러 재사용). wrangler dev로 API·헤더·정적 파일 확인
- Workers 정적 파일은 `/privacy.html` → `/privacy`로 자동 이동(307)

### 2026-11-28 (4) — Cloudflare 이전 완료 · PiNet 주소
- 파이 콘솔 MCP(Pi Developers 커스텀 커넥터) 연결. 테스트넷 앱 id `6b097b3d5a2374a411c18253` (.pi-onboard.json)
- update_app으로 frontend_url → https://rider-garage.kjjr7329.workers.dev, verify_app_url_ownership 성공
- **PiNet 주소: https://ridergarageyptp4122.pinet.com** (Pi 브라우저 테스트·공유 링크용, 앱의 PI_SHARE_URL)
- 남은 체크리스트: add_privacy_policy(메인넷에서 privacy_policy_url=/privacy), create_wallet, process_transaction

### 2026-11-28 (5) — Garage Pro 결제 기능 v1.1
- 앱 지갑 생성 완료(사용자, seed는 사용자가 노트에 보관). Vercel 프로젝트 정리, 저장소에서 api/·vercel.json 삭제
- 서버: lib/pi.js(PRO={garage_pro,20}, verifyUser, isProPayment, grantPro, KV), functions/api/{pay-approve,pay-complete,backup,incomplete,me,config}.js, worker.js 라우트, wrangler.jsonc에 KV RG_KV(자동 생성)
- 보안: approve/complete/incomplete 모두 accessToken으로 본인 확인 + 결제 소유자·금액·상품 검증, complete는 Pi가 준 txid 사용, Pro 지급 1회(중복 방지), 백업 512KB 제한
- 앱: 설정에 Garage Pro 카드, 바이크 2대 이상·정비 이력서·클라우드 백업 잠금(PRO 표시), 결제 완료 환영 화면, 아이디 칩에 PRO 표시, 개인정보 방침에 구매 기록·클라우드 백업 추가
- 테스트: 가짜 Pi 서버+wrangler dev로 서버 21개, 브라우저 결제 흐름 18개, 기존 35개 통과
- 다음: 사용자가 API 키 생성 → Cloudflare Secret PI_NETWORK_API_KEY 등록 → Pi 브라우저에서 실제 테스트넷 20 Test-π 결제 → 블록익스플로러에서 앱 지갑 입금 확인

### 2026-11-28 (6) — Pi 브라우저 안드로이드 하단 탭 가림 수정
- Pi 브라우저(안드로이드)가 시스템 버튼줄 밑까지 화면을 그려 하단 탭이 가려짐 → html.pi-android 클래스일 때 하단 여백 48px(--sb). 파이 로그인 성공 시 또는 UA에 PiBrowser가 있으면 적용, 기기에 기억(rg_pi_android). sw pi-v6

### 2026-11-28 (7) — 첫 테스트넷 결제 성공 ✅
- Pi 브라우저에서 Garage Pro 20 Test-π 결제 → 앱에 PRO 표시, 설정 카드 "사용 중"
- 블록체인 확인: 앱 지갑 GBYVZC7X2TT7WW5TOSJU3SBIZC6RO4NF3RVWCAMNTRHAYC7VUC5L56PE 로 20 Test-π 입금 (2026-11-28T11:43:33Z, tx 6833bb6c95970a9fe7b15b7dad2e5d7cc022f16be468743311e78c17f5fd0eba)
- 파이 콘솔 체크리스트 process_transaction: true. 남은 항목 add_privacy_policy (privacy_policy_url)
- 앱 지갑 seed는 사용자가 직접 보관 (저장소·채팅에 없음)

### 다음에 이어서 할 일
- privacy_policy_url / terms_of_service_url 은 메인넷 앱에서만 등록 가능 (테스트넷은 거절됨) → 메인넷 앱 만들 때 /privacy, /terms 등록
- 추천 순서: A 친구 테스트 준비(한/영 안내문·의견 받는 방법) → B 영어 로고 1024×1024(GPT·제미나이용 프롬프트) → C 디자인 다듬기 → 메인넷 앱 생성·출품(마감 2027-01-06 KST 16:59)
- 작업 방식: Claude가 GitHub(kjjr7329-dotcom/rider-garage) 직접 푸시 → Cloudflare 자동 배포. 파이 콘솔은 Pi Developers 커넥터로 Claude가 조작(변경 전 사용자 확인)

### 2026-11-30 — v1.2 친구 테스트 준비
- 앱 안 "의견 보내기"(대시보드 맨 아래 + 설정 > 앱 정보): 표정 4단계·좋았던 점·아쉬운 점 → 이메일 앱(설정의 문의 주소)으로 보내기 또는 복사(카톡 붙여넣기). 앱 버전·언어·단위·폰 종류·로그인·Pro 여부만 붙음, 기록 내용은 안 보냄
- sw pi-v7

### 2026-11-30 (2) — 영어 로고 교체
- 사용자가 GPT/제미나이로 만든 3안(차고·바퀴+스패너·헬멧) 중 **주황 헬멧+스패너** 채택 (작은 크기 가독성, 기존 한국어판 헬멧 로고와 연속성). π 기호·파이 보라/금색 없음
- public/icons 전체·favicon.ico 교체, 안드로이드 maskable 아이콘(80% 여백) 추가, manifest 배경 #131418, sw pi-v8
- brand/rider-garage-logo-1024.png = 메인넷 리스팅 업로드용 원본, brand/promo-*.png = 데모 영상·카페·홍보용(차고, 바퀴+스패너)

### 2026-11-30 (3) — 메인넷 앱 생성 · Worker 2개 구성
- 메인넷 앱 생성: id `6b0d3707e0ae78904aa31e9f`, slug rider-garage-rekn, 테스트넷 앱과 연결(설정 복사 시도). 파이 규칙상 테스트넷과 **다른 도메인** 필요
- wrangler.jsonc env.mainnet(name rider-garage-mainnet, KV 따로, vars PI_NETWORK=mainnet, PI_SHARE_URL는 pi_url 생기면 입력)
- worker: /validation-key.txt를 env.VALIDATION_KEY로 응답(메인넷), 없으면 테스트넷은 public 파일, 메인넷은 404
- /api/config에 network·shareUrl 추가, 앱 공유 링크는 서버 설정값 사용
- 다음: 사용자가 Cloudflare에 두 번째 Worker 생성(같은 저장소, deploy command `npx wrangler deploy --env mainnet`) → update_app frontend_url → 확인 키를 Cloudflare 변수 VALIDATION_KEY에 → verify → 리스팅(로고·카테고리·짧은 설명·개인정보/약관 URL·스크린샷), 메인넷 지갑·API 키

### 2026-11-30 (4) — 메인넷 도메인 확인 완료
- 메인넷 Worker rider-garage-mainnet 배포(사용자), VALIDATION_KEY는 Cloudflare Secret으로 사용자가 입력
- update_app: frontend_url https://rider-garage-mainnet.kjjr7329.workers.dev, privacy /privacy, terms /terms → verify 성공
- **메인넷 PiNet 주소: https://ridergaragerekn9867.pinet.com** (wrangler env.mainnet PI_SHARE_URL)
- 남은 것: 리스팅(짧은 설명·카테고리·언어·로고·스크린샷·심사 제출), 메인넷 앱 지갑·API 키, 해커톤 출품(데모 영상)

### 2026-11-30 (5) — 메인넷 리스팅 준비
- 메인넷: 짧은 설명 "Bike maintenance & ride log", 카테고리 Lifestyle, 언어 English, 로고 업로드(사용자, brand/rider-garage-logo-1024-listing.png = 안전 여백 86%), 결제 받는 지갑 = 사용자 개인 지갑(앱당 10,000 Pi 한도), 메인넷 API 키 Secret 등록 → /api/config serverReady true
- brand/screenshots: 영어 1082x1922 스크린샷 7장(환영·홈·소모품·비용·출발 전 점검·일지·Garage Pro)
- 다음: 리스팅 페이지에 스크린샷 업로드·심사 제출, 데모 영상(3분 이내, 유튜브 공개), 해커톤 출품

## 2026-12-02 데모 영상 · 메인넷 심사 신청
- 메인넷 목록 등록: 스크린샷 3장(2-home, 3-parts, 7-garage-pro) 업로드 → 2026-11-30 **심사 신청(In review)**.
- 데모 영상(1분 24초, 1920×1080, 영어): https://youtu.be/5Qr60bF-G2Q
  - 앱 화면은 Playwright로 영어 자동 녹화(모의 Pi SDK), Pi 결제 장면은 제이진 님 휴대폰 메인넷 실제 Pi 지갑 녹화.
  - 나레이션: 일레븐랩스 Bella(장면 10개), 배경음악: 제이진 님 제공 wav 1번 곡.
- 다음: 해커톤 페이지에서 메인넷 앱 출품 + 영상 링크 입력.

## 2026-12-04 중간 제출 완료
- Pi Next 중간 제출(Midpoint, 구글 설문) 제출 완료. 중간 제출용 영상 = 데모 + "What's next" 장면(1분 33초, 별도 유튜브 업로드).
- 헤더 수정(58d2a5f): 화면 제목은 안 잘리고 Pi 아이디 칩이 줄어듦. SW 캐시 pi-v10.
- 남은 일: 친구 테스트 피드백 반영 → 디자인 다듬기 → 최종 영상 재제작 → 1/5 마감 전 최종 출품(12월 말 목표).

## 2026-12-12 Pi 해커톤팀 안내 메일 요약
- 최종 출품 조건: 확인된(verified) URL에 배포 + 메인넷 목록 심사 **신청**(승인 불필요). 지갑 승인 대기 중이어도 출품 가능. 제출 URL은 Pi Browser에서 열리는 주소.
- 최종 마감 2027-01-05 23:59 PT (한국 1/6 16:59). 팀당 메인넷 앱 최대 3개, 앱마다 1명만 제출.
- 최종 영상: 3분 이하, 공개 업로드. 기능·둘러보기·대상·해결 문제·Pi 로그인/결제 포함.
- 중간 제출: 심사 미반영, 이후 앱·영상 수정 가능.
- 커뮤니티 참여상(최대 2팀): 심사위원 평가 + 실사용·재방문·커뮤니티 반응.
- 도메인 "pi"로 시작 금지. Pi 생태계 안에서는 Pi 로그인만(체험 모드는 OK).
- 2차 Q&A: 질문 폼 마감 12/17 23:59 PT, 라이브 12/22 08:00 PT(한국 12/23 01:00) Pi 개발자 디스코드.

## 2026-12-13 v1.3 — 경쟁 앱 비교 후 개선 1~3번
- **인기 차종 빠른 선택** (설정 > 바이크 정보 맨 위): 24개 모델(혼다 레블500 등). 고르면 제조사·모델·차종 타입 + 구동 방식(체인/벨트/샤프트/스쿠터 CVT)에 맞는 소모품 목록, 점화 플러그, 브레이크 오일(24개월) 설정. 같은 이름 항목의 최근 교체 값 유지. src/app4.js `modelPresets()`.
- **"지금 챙길 것"에서 바로 완료**: 소모품 행마다 "✓ 완료" 버튼 → 오늘·현재 주행거리로 정비 이력 추가 + 소모품 갱신, 토스트의 "되돌리기"로 취소(6초).
- **최근 6개월 차트** (차계부 > 비용·연비): 월별 지출 막대 + 월별 평균 연비 줄.
- APP_VER 1.3, SW 캐시 pi-v11. 회귀 테스트 35/35 통과.
