# Rider Garage — Pi 전용 버전 (v1.0, 1주차 기본판)

기존 한국어판(kjjr7329-dotcom.github.io)과 **별개의 앱**입니다. 기존 앱 파일은 건드리지 않았습니다.

## 폴더 구성
```
rider-garage/
├─ public/            ← 사용자에게 보이는 앱 (Cloudflare가 그대로 올림)
│  ├─ index.html      ← 앱 본체 (src/에서 자동 생성)
│  ├─ privacy.html    ← 개인정보 처리방침 (/privacy)
│  ├─ terms.html      ← 이용약관 (/terms)
│  ├─ _headers        ← 보안·캐시 헤더
│  ├─ validation-key.txt ← 파이 도메인 확인 키
│  ├─ sw.js, manifest.webmanifest, favicon.ico, icons/
├─ worker.js          ← Cloudflare 서버 입구 (/api/* → functions/api)
├─ functions/api/     ← 서버 기능 (config, me, incomplete …)
├─ lib/pi.js          ← 파이 서버 공통 도구
├─ src/               ← 수정용 원본 (python3 src/build.py 로 public/index.html 생성)
├─ wrangler.jsonc     ← Cloudflare 설정
└─ .pi-onboard.json   ← 파이 앱 정보 (비밀 값 없음)
```

## 이번 버전에서 바뀐 것 (한국어판 대비)
- 영어 + 한국어 (폰 언어로 자동, 설정에서 변경 · 기본 소모품/점검 항목 이름도 같이 바뀜)
- km / 마일 (연비 km/L ↔ mpg, 주유량 L ↔ gal 자동 환산), 통화 28종 선택
- Pi 로그인 (Pi 브라우저에서 자동 로그인 → 서버에서 토큰 검증, 저장 안 함)
- 제거: 구글 애널리틱스, 협찬 배너, 네이버 쇼핑 '부품 구매' 링크, 앱 설치 안내
- 개인정보 처리방침·이용약관을 파이 기준으로 새로 작성 (앱 안 + 별도 웹페이지)
- 한국어판 백업 파일도 그대로 불러올 수 있음

## 호스팅: Cloudflare Workers (무료 · 상업 이용 가능)
Vercel 무료(Hobby)는 비상업용이라, 파이 결제(Garage Pro)를 넣기 전에 Cloudflare로 옮깁니다.
- 설정 파일: `wrangler.jsonc` (앱 화면 = `public/` 폴더, 서버 = `worker.js`)
- `/api/*` 요청은 `worker.js`가 `functions/api/*.js`로 연결, 나머지는 `public/` 파일 그대로
- 헤더 설정: `public/_headers` · 개인정보 처리방침 주소: `/privacy` · 약관: `/terms`

### Cloudflare 연결 (1회)
1. dash.cloudflare.com → Workers & Pages → Create → GitHub `kjjr7329-dotcom/rider-garage` 선택
2. Project name `rider-garage`, Build command **비움**, Deploy command `npx wrangler deploy` (기본값 그대로) → Deploy
3. 주소 예: `https://rider-garage.<계정이름>.workers.dev`
4. 파이 콘솔 → My apps → Rider Garage → Settings → Public URL을 새 주소로 바꾸고 도메인 다시 확인

## 테스트넷 / 메인넷 (Worker 2개, 같은 코드)
| | 테스트넷 | 메인넷 |
|---|---|---|
| Cloudflare Worker | `rider-garage` | `rider-garage-mainnet` |
| Deploy command | `npx wrangler deploy` | `npx wrangler deploy --env mainnet` |
| 주소 | rider-garage.kjjr7329.workers.dev | rider-garage-mainnet.kjjr7329.workers.dev |
| 파이 앱 | 6b097b3d… (Test-π) | 6b0d3707… (진짜 Pi) |
| 확인 키 | public/validation-key.txt | Cloudflare 변수 `VALIDATION_KEY` (저장소에 올리지 않음) |
| API 키 | Secret `PI_NETWORK_API_KEY` (테스트넷 앱 키) | Secret `PI_NETWORK_API_KEY` (메인넷 앱 키) |
| 저장소(KV) | 자동 생성, 따로 | 자동 생성, 따로 (테스트넷 Pro가 메인넷으로 넘어가지 않음) |

## 환경변수 (Cloudflare → Workers & Pages → rider-garage → Settings → Variables and Secrets)
| 이름 | 종류 | 값 | 언제 |
|---|---|---|---|
| `PI_NETWORK_API_KEY` | **Secret** | 파이 콘솔 Settings → API key → Generate new key | 결제 기능에 필요 (직접 붙여넣기, 채팅·코드에 절대 올리지 마세요) |
| `PI_SANDBOX` | Text | 넣지 않음 | 내 PC 샌드박스 테스트 때만 `true` |

저장소(KV) `RG_KV`는 배포할 때 Cloudflare가 자동으로 만듭니다 (Pro 구매 기록 `pro:<uid>`, 결제 상태 `pay:<id>`, 클라우드 백업 `bk:<uid>`).

## Garage Pro (20 Pi, 1회 결제 · 평생)
- 무료: 바이크 1대 + 모든 기본 기능
- Pro: 바이크 무제한 · 정비 이력서 · 클라우드 백업(기록만, 사진 제외)
- 결제 흐름: 앱 `Pi.createPayment` → `/api/pay/approve`(본인·금액·상품 확인 후 승인) → `/api/pay/complete`(파이 txid로 완료 → Pro 지급 1회) · 끊긴 결제는 `/api/incomplete`
- 가격은 서버 `lib/pi.js`의 `PRO.amount`가 기준 (앱의 `PRO_PRICE`는 표시용)

## 도메인 확인 (validation-key.txt)
개발자 포털에서 보여주는 값을 `public/validation-key.txt` 파일로 만들어 올린 뒤 "Verify domain".

## 업데이트할 때
`public/sw.js` 맨 위 `rider-garage-pi-vN` 숫자를 올려야 사용자 폰이 새 버전을 받습니다.
