# 쉬운생활 | Mini Project 2 모바일 웹 MVP v1
**[Vercel 공개 데모](https://easy-life-mini2.vercel.app/)** · [GitHub 제출 브랜치](https://github.com/kaiworld97/test6/tree/easy-life-mini2)

[제품 명세와 인수 기준](docs/sources.md) · [개발 가이드](CLAUDE.md)

미리 작성한 가상 안내문에서 목적, 대상, 기한, 해야 할 일을 원문과 대조한다. 날짜가 모호하거나 위험하거나 근거가 다르면 해설을 보류한다. 실제 문서와 개인정보를 입력하지 않는다.

## 1. 실행과 시연

쉬운생활 코드는 `easy-life-mini2` 브랜치에 있다. 이 저장소의 기본 브랜치 `main`에서는 별도 프로젝트인 세종 캠퍼스 가이드를 관리한다. Windows에서 Node 22.20.0과 npm 10.9.3으로 검증했다. 앱 실행에 환경 변수, API 키, 계정이 필요 없다.

```sh
git clone --single-branch --branch easy-life-mini2 https://github.com/kaiworld97/test6.git easy-life-mini2
cd easy-life-mini2
npm ci
npm run build
npm run preview
```

[로컬 미리보기](http://127.0.0.1:3000/)에서 확인한다. `out/`이 이미 있으면 설치된 환경에서 `npm run preview`만 실행한다. 개발 중에는 미리보기를 종료하고 같은 포트에서 `npm run dev`를 실행한다. 파일을 직접 여는 대신 로컬 HTTP 주소를 사용한다.

1. **연습용 안내문 보기** → 기본값 **정상 안내문** → **1. 연습 자료 확인하기** → **2. 안내문 확인하기**. 세 단계의 진행 문구와 대상·기한·행동 요약을 확인한다. 네 항목 중 **기한**을 열면 원문에서 가상 기한인 2026년 12월 10일이 담긴 문장에 밑줄이 그어진다.
2. **해설로 돌아가기** → **안내문 확인 마치기** → **처음으로 돌아가기**. 같은 방식으로 **모호한 날짜**를 고르면 날짜 추정 없이 공식 확인 방법을 안내한다.
3. **연결 오류 체험하기**를 누르고 연습 자료를 확인한 뒤 진행하면 연결 실패 후 한 번 재시도할 수 있다. **연결 실패 두 번**, **위험 안내**, **승인 대기**도 선택할 수 있다. 예제를 바꾸면 확인 단계부터 다시 시작한다.
4. 사진은 앱에서 내려받은 [예제 PNG](assets/synthetic-notice.png) 원본만 지원한다. 글자는 **예제 글자 넣기** 또는 [등록된 글](fixtures/documents.json)을 사용한다.

### 검증

```sh
npx playwright install chromium
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

브라우저 시험은 빌드한 `out/`을 127.0.0.1의 4173 포트에서 자동으로 열고 닫는다. 단위 시험에는 가상 시계로 30초 처리 상한과 취소 후 응답 무시를 확인하는 사례가 있다.

2026년 12월 14일 합성 자료로 단위 27건, 로컬 Chromium 24건을 통과했다. 이 중 시연과 복구 흐름 12건을 Vercel에서도 확인했다. 질문 복사는 시험용 클립보드로 내용과 실패 안내를 검증했다. 실제 사용자 평가와 AI 정확도 측정은 진행하지 않았다.

### 구현과 배포 범위

- `app/`, `src/components/`에서 Next.js App Router 단일 페이지, CSS Modules, 화면 이동 및 포커스를 처리한다. 한글 폰트는 패키지에서 로컬로 제공하며 [라이선스](public/noto-sans-kr-OFL.txt)를 포함한다.
- `src/domain/`은 입력, 세션, 승인·근거 검증을 맡는다. `src/services/`는 사진 검사와 모의 응답을 담당한다. 기존 `fixtures/`와 JSON Schema를 직접 참조한다.
- 원문과 결과는 현재 브라우저의 앱 메모리에서만 사용한다. 종료, 취소, 새 입력, 만료 및 새로고침 시 상태를 정리한다. 기기 메모리의 물리적 삭제까지 보장하지 않는다. 실제 AI·OCR·사람 검수, 저장 서버, 인증, 신청, 결제 기능은 없다.
- 정적 배포에는 빌드 결과인 `out/`만 사용한다. Vercel에 수동으로 배포했으며 Git 자동 배포는 연결하지 않았다.
