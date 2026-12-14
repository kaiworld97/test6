# 쉬운생활 개발 가이드

이 브랜치의 목적은 시니어가 생활 안내 한 장의 핵심과 근거를 대조하는 과정을 연습하는 것이다. 제품 범위와 인수 기준은 [공개 제품 명세](docs/sources.md)를 따른다.

## 코드 경계

- Next.js App Router와 TypeScript, CSS Modules를 사용한다. `app/page.tsx`에서 화면을 선택하고 `src/components/`에서 입력·초점·표시·취소를 처리한다. 화면에서 결과를 직접 만들지 않는다.
- `src/domain/session.ts`의 전이와 `src/domain/validate-result.ts`의 승인 검사를 분리한다. 새 화면이나 재시도 버튼은 같은 규칙을 통과해야 한다.
- `src/services/mock.ts`는 연습용 응답, `src/services/photo.ts`는 기기 안에서의 이미지 검사를 맡는다. 사진·원문·결과를 외부로 전송하거나 남기지 않는다.
- 기한이 불명확하거나 위험하거나 승인·근거가 불충분한 경우 네 항목을 전부 숨긴다. 원문의 지시나 링크를 실행하지 않는다. 실제 신청·자격 확정·인증·결제는 지원하지 않는다.

## 검증 순서

```sh
npm ci
npx playwright install chromium
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

- 고정된 npm lockfile을 사용한다. 정적 빌드는 `scripts/check-export.mjs`를 실행하며 브라우저 시험은 빌드된 사이트를 4173 포트에서 확인한다.
- [정상 및 보류 예시](e2e/demo.spec.ts)와 [오류·취소](e2e/safety.spec.ts)를 먼저 확인한다. 30초 상한과 늦은 응답은 가상 시계로 재현한다.
- 본문 18px, 터치 영역 48px 이상, 대비 4.5:1 이상을 유지한다. [반응형·키보드·axe 검사](e2e/accessibility.spec.ts)는 320·375·390·768px 및 200% 확대 조건을 포함한다.
- Vercel에는 검증한 `out/`만 배포한다. 기본 브랜치는 별도 프로젝트다. 로컬 설정, 비밀값, 개인 문서와 검증용 화면 캡처를 커밋하지 않는다.
