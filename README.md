# 쉬운생활 | Mini Project 2 모바일 웹 MVP v1
**[Vercel 공개 데모](https://easy-life-mini2.vercel.app/)** · [광고 랜딩](https://easy-life-mini2.vercel.app/notice/) · [GitHub 제출 브랜치](https://github.com/kaiworld97/test6/tree/easy-life-mini2)

[제품 명세와 인수 기준](docs/sources.md) · [개발 가이드](CLAUDE.md)

일반 안내문은 이 기기에서 읽고 관련 문장을 찾는다. 결과는 참고용이며 원본과 대조해야 한다. 연습 모드에서는 미리 작성한 합성 안내문과 승인된 해설을 사용한다. 개인정보는 입력하지 않는다.

## 1. 실행과 시연

쉬운생활 코드는 `easy-life-mini2` 브랜치에 있다. 이 저장소의 기본 브랜치 `main`에서는 별도 프로젝트인 세종 캠퍼스 가이드를 관리한다. Windows에서 Node 22.20.0과 npm 10.9.3으로 검증했다. 기본 앱 실행에 환경 변수, API 키, 계정이 필요 없다.

```sh
git clone --single-branch --branch easy-life-mini2 https://github.com/kaiworld97/test6.git easy-life-mini2
cd easy-life-mini2
npm ci
npm run build
npm run preview
```

[로컬 미리보기](http://127.0.0.1:3000/)에서 확인한다. `out/`이 이미 있으면 설치된 환경에서 `npm run preview`만 실행한다. 개발 중에는 미리보기를 종료하고 같은 포트에서 `npm run dev`를 실행한다. 파일을 직접 여는 대신 로컬 HTTP 주소를 사용한다.

1. **사진으로 확인하기**에서 카메라나 앨범을 선택한다. 가상 예시 사진은 선택 즉시 기기 내 PP-OCR이 실행된다. 사진에서 읽은 글자를 원본과 대조하고 잘못 읽힌 부분을 고친다.
2. **글자로 확인하기**에서 개인정보를 제외하고 입력한다. 일반 입력은 **쉬운 말로 정리하기**를 누르면 모델 다운로드 없이 기기 안에서 관련 문장을 찾는다. 각 항목을 눌러 원문에 표시된 부분을 확인한다. 위험 신호가 있으면 정리를 보류한다.
3. 지원 기기에서는 **AI로 더 짧게 정리하기**를 펼쳐 Qwen3-0.6B를 선택할 수 있다. 초기 모델 파일은 약 570~618MB이며 부가 파일이 필요하다. iOS·iPadOS 및 메모리 제약이 있는 기기에서는 원문 찾기, 낱말 풀이와 읽기를 사용한다.
4. **처음이신가요? 예제로 연습하기** → **연습 시작하기** → **이 안내문으로 확인하기**로 가상 예제를 본다. **기한**에서 밑줄 친 문장을 확인한다. 날짜가 불분명한 예제와 위험 예제는 해설을 보류한다. 연결 실패·확인 대기 등은 **문제가 생겼을 때도 연습해 보기**에서 선택한다. [기본 PNG](assets/synthetic-notice.png) 원본과 [등록 글](fixtures/documents.json)도 연습 경로로 들어간다.

### 검증

```sh
npx playwright install chromium
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

브라우저 시험의 AI 워커는 제어 가능한 대역을 사용한다. 실제 다운로드·생성·재사용·삭제는 `EASY_LIFE_REAL_LLM=1`을 설정하고 `npm run test:e2e -- e2e/reading.spec.ts -g "real Qwen"`으로 별도 실행한다. 합성 문구를 사용하며 새 브라우저에서 모델을 내려받는다. 이 시험은 모델의 정확도 평가와 구분한다.

브라우저 시험은 빌드한 `out/`을 127.0.0.1의 4173 포트에서 자동으로 열고 닫는다. 단위 시험에는 가상 시계로 30초 처리 상한과 취소 후 응답 무시를 확인하는 사례가 있다.

2026년 12월 14일 합성 자료로 단위 27건, 로컬 Chromium 24건을 통과했다. 이 중 시연과 복구 흐름 12건을 Vercel에서도 확인했다. 질문 복사는 시험용 클립보드로 내용과 실패 안내를 검증했다. 실제 사용자 평가와 AI 정확도 측정은 진행하지 않았다.

2026년 12월 16일 15:27 KST에 [광고 랜딩](https://easy-life-mini2.vercel.app/notice/) 공개를 확인했다. `e721755` 기반 작업 사본의 정적 파일 159개를 Vercel 운영 배포 `dpl_A7b8DX69Fo13cyJMj5esYNhur9Ja`에 올렸다. 단위 27건, 로컬 Chromium 28건, 운영 Chromium 16건을 통과했다. 랜딩에서 320·390·768px 화면과 키보드로 연습용 예제를 여는 흐름을 검증했다.

### 구현과 배포 범위

- `/`에서 안내문 체험을 제공한다. 광고 랜딩 `/notice/`에서 **연습용 안내문 보기**를 누르면 `/`의 가상 예제가 바로 열린다. 한글 폰트는 패키지에서 로컬로 제공하며 [라이선스](public/noto-sans-kr-OFL.txt)를 포함한다.
- `src/domain/`은 입력, 세션, 승인·근거 검증을 맡는다. `src/services/`는 사진 검사와 모의 응답을 담당한다. 기존 `fixtures/`와 JSON Schema를 직접 참조한다.
- 원문·사진·해설은 세션 메모리에서만 사용한다. AI 작업이 중단된 상태로 페이지가 다시 열리면 한 번만 해당 입력 화면을 연다. 탭 저장소에는 작업 중 입력 방식과 만료 시각만 표시하며 실제 원문은 복구하지 않는다. 취소, 수정, 종료 시 작업을 정리한다. 물리 메모리 삭제를 보장하지 않는다.
- PP-OCR과 풀잎 음성 합성 파일은 같은 출처에서, 선택형 AI의 고정 모델과 실행 파일은 Hugging Face와 jsDelivr에서 내려받는다. 문서 내용은 전송하지 않는다. 모델 가중치는 Cache Storage에 8MiB씩 저장한다. 지원 기기에서도 브라우저가 저장 공간을 비우면 다시 받을 수 있다. 준비는 최대 5분, 생성은 최대 30초다. 오류가 나면 원문 확인 경로를 유지한다.
- Vercel 개인 공간의 `easy-life-mini2` 프로젝트에 정적 결과인 `out/`만 배포한다. GitHub 연결 브랜치는 `easy-life-mini2`다.

### GA4와 GTM

분석용 정적 파일을 빌드할 때 `NEXT_PUBLIC_EASY_LIFE_GA4_ID=G-T3FNR9SL15`와 `NEXT_PUBLIC_EASY_LIFE_GTM_ID=GTM-PZ2SCVFL`을 함께 지정한다. 페이지 하단에서 이용 통계를 허용한 경우에만 GTM을 불러오고, GA4 전송은 [GTM 운영 컨테이너](https://tagmanager.google.com/#/versions/accounts/6438538673/containers/328225718/versions/2)에서 관리한다. GA4 웹 스트림의 향상된 측정, Google 태그의 자동 감지 및 자동 페이지 조회를 모두 끈 상태에서 앱이 페이지 조회를 기록한다.

`page_view`는 홈과 광고 랜딩의 이동을, `demo_view`는 탭 세션의 첫 홈 방문을 기록한다. 연습 흐름은 `explanation_start`, `explanation_view`, `explanation_hold`, `evidence_view`, `official_help_view`, `task_complete`를 기록한다. 원문 근거 또는 공식 확인 방법을 열고 종료를 확정한 경우에만 `task_complete`를 기록한다. 페이지 주소에는 승인된 캠페인 값만 남기며 원문, 사진, 해설 값 및 앱의 요청 식별자는 보내지 않는다.

같은 GTM ID를 설정한 상태에서 `npm run test:e2e -- e2e/analytics.spec.ts`로 동의 전 차단, 철회, 이벤트 중복 및 과업 완료 조건을 검증한다. 이 시험은 GTM 응답을 대체한다. 운영 수신은 브라우저 네트워크와 GA4 실시간 보고서에서 별도로 확인한다.

2026년 12월 17일 [Vercel 운영 배포](https://vercel.com/kai-47d6/easy-life-mini2/2VzqdhZZnedzgNxHsmwNBvuz5APE)에서 GTM 로드와 GA4 `collect` 응답을 확인했다. 광고 랜딩에서 홈으로 이동할 때 페이지 조회가 각각 1회 발생했고, 정상·보류 경로의 `task_complete` 각 1회가 `204`로 응답했다. [GA4 실시간 보고서](https://analytics.google.com/analytics/web/#/a209293419p570768844/realtime/overview)에서도 정상 해설, 보류, 원문 근거, 공식 확인 방법과 과업 완료 2회가 표시됐다. 승인된 캠페인 값만 요청에 포함됐으며 동의 전과 철회 후에는 분석 요청이 발생하지 않았다. 이 빌드로 단위 시험 27건, 로컬 브라우저 시험 30건, 운영 회귀 시험 16건을 통과했다.
