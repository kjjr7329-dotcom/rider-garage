# Rider Garage — Pi 전용 버전 (v1.0, 1주차 기본판)

기존 한국어판(kjjr7329-dotcom.github.io)과 **별개의 앱**입니다. 기존 앱 파일은 건드리지 않았습니다.

## 폴더 구성
```
rider-garage-pi/
├─ public/            ← 사용자에게 보이는 앱 (Vercel이 그대로 올림)
│  ├─ index.html      ← 앱 본체 (src/에서 자동 생성)
│  ├─ privacy.html    ← 개인정보 처리방침 (영어+한국어, 파이 포털에 이 주소 입력)
│  ├─ terms.html      ← 이용약관 (영어+한국어)
│  ├─ sw.js, manifest.webmanifest, favicon.ico, icons/
├─ api/               ← Vercel 서버 함수
│  ├─ config.js       ← 샌드박스 여부 알려줌
│  ├─ me.js           ← 파이 로그인 토큰을 파이 서버에 확인
│  ├─ incomplete.js   ← 끝나지 않은 결제 정리
│  └─ _pi.js          ← 공통 도구
├─ src/               ← 수정용 원본 (Claude가 고침 → python3 src/build.py)
├─ package.json, vercel.json
```

## 이번 버전에서 바뀐 것 (한국어판 대비)
- 영어 + 한국어 (폰 언어로 자동, 설정에서 변경 · 기본 소모품/점검 항목 이름도 같이 바뀜)
- km / 마일 (연비 km/L ↔ mpg, 주유량 L ↔ gal 자동 환산), 통화 28종 선택
- Pi 로그인 (Pi 브라우저에서 자동 로그인 → 서버에서 토큰 검증, 저장 안 함)
- 제거: 구글 애널리틱스, 협찬 배너, 네이버 쇼핑 '부품 구매' 링크, 앱 설치 안내
- 개인정보 처리방침·이용약관을 파이 기준으로 새로 작성 (앱 안 + 별도 웹페이지)
- 한국어판 백업 파일도 그대로 불러올 수 있음

## Vercel 배포 (saja300 때와 같은 방식)
1. GitHub에서 새 저장소 `rider-garage` 생성 (Public) → 이 폴더 안의 내용을 **폴더 구조 그대로** 업로드
2. Vercel → **Add New → Project** → `rider-garage` 저장소 Import
3. Framework Preset: **Other** 그대로, 다른 설정은 건드리지 말고 **Deploy**
4. 주소 예: `https://rider-garage.vercel.app` (이름이 "pi"로 시작하면 안 됨)

## 환경변수 (Vercel → 프로젝트 → Settings → Environment Variables)
| 이름 | 값 | 언제 |
|---|---|---|
| `PI_NETWORK_API_KEY` | 개발자 콘솔 settings 페이지에서 만든 API 키 | 2주차 (직접 붙여넣기, 채팅·코드에 절대 올리지 마세요) |
| `PI_SANDBOX` | 넣지 않음(=false) | 내 PC에서 샌드박스(localhost)로 테스트할 때만 `true` |

※ 파이 공식 안내: 샌드박스는 localhost(내 PC)에서만 열립니다. Vercel에 올린 앱은 도메인 확인 후 받는
`https://○○.pinet.com` 주소를 **Pi 브라우저**에서 열어 테스트합니다. 그래서 Vercel에는 PI_SANDBOX를 넣지 않습니다.

환경변수를 바꾼 뒤에는 **Deployments → 맨 위 ⋯ → Redeploy** 해야 적용됩니다.

## 도메인 확인 (validation-key.txt)
개발자 포털에서 보여주는 값을 `public/validation-key.txt` 파일로 만들어 올린 뒤 "Verify domain".

## 업데이트할 때
`public/sw.js` 맨 위 `rider-garage-pi-v1` 숫자를 올려야 사용자 폰이 새 버전을 받습니다.
