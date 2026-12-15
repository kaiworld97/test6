# AIMtoLUV 학생용 시작 파일

교육용 모의 쇼핑몰입니다. 실제 주문과 결제는 이루어지지 않습니다.

1. 압축을 풀고 모든 파일과 assets 폴더를 GitHub 저장소 맨 위에 올려요. 기존 실습몰을 갱신한다면 Vercel에 이미 연결된 저장소에 올려요.
2. 새로 시작하면 Vercel에서 저장소를 가져와 배포해요. 저장소의 vercel.json을 읽어 Vercel이 자동으로 페이지를 만들어요. 내 컴퓨터에 설치할 프로그램은 없어요.
3. 사이트를 열고 index.html 문구를 하나 수정한 뒤 다시 배포되는지 확인합니다.

HTML은 화면의 구조, shop.css는 디자인, shop.js와 routine-demo.js는 버튼과 모의 추천 기능을 담당합니다. 추천은 정해진 규칙에 따른 체험으로 실제 AI를 호출하지 않습니다.

시작 파일에는 Google 태그, Google Analytics, Tag Manager, Search Console 인증, 측정 이벤트 및 강사 사이트의 검색 대표주소를 넣지 않았습니다. 이후 수업에서 각자 설정합니다. 측정 설정 전에는 사용 행동이 Google Analytics에 수집되지 않습니다.
## 파일 위치

- index.html · 홈 문구
- layout.html · 홈과 상품이 함께 쓰는 페이지 틀. GTM의 head용과 body용 코드는 여기의 주석 위치에 각각 한 번 넣어요.
- product.html · 상품 상세 화면의 공통 구조
- products.json · 상품마다 다른 이름, 사진에 대응하는 상품 ID, 가격, 사용법과 FAQ
- build.mjs · 배포할 때 제품별 HTML을 생성해요. 공개 주소는 계속 /products/h01.html처럼 열려요.

기존 저장소를 갱신할 때는 수정했던 홈 문구, sitemap.xml의 내 주소, Search Console 인증 파일이나 태그, GTM을 새 파일로 옮겨요. Search Console에서 받은 google…html 인증 파일은 저장소 첫 화면에 두면 Vercel 배포에 포함돼요. HTML 메타 태그 인증을 했다면 layout.html의 head에 옮겨요.

## 사이트맵 제출하기

1. 내 사이트를 Vercel에 배포한 뒤 실제 주소를 확인합니다.
2. 내 GitHub 저장소의 sitemap.xml을 열어 편집합니다.
3. 모든 https://example.com/ 을 내 주소(끝에 / 포함)로 바꾸고 Commit changes를 누릅니다. 예: https://mina-shop.vercel.app/
4. Vercel 배포가 Ready가 된 뒤 내 사이트 주소 뒤에 /sitemap.xml을 붙여 열고 13개 주소가 모두 내 도메인인지 확인합니다. products/ 뒤의 파일명은 그대로 둡니다.
5. Search Console의 내 사이트 속성에서 Sitemaps에 sitemap.xml을 입력하고 제출합니다.

example.com은 예시 주소이므로 바꾸기 전에는 제출하지 않습니다. 사이트맵 제출이나 색인 요청이 검색 노출을 보장하지는 않습니다.

## 1~10일 실습 연결
처음에는 Google 태그·측정 ID·인증값이 없습니다. 실제 AI와 실제 결제도 없습니다.
3일차: 내 GTM을 사이트에 설치하고 GA4에 연결합니다. GitHub의 layout.html 한 곳에서 GTM 설치 코드 두 조각을 각 위치에 넣으면, 새 배포의 홈과 모든 상품 상세에 적용돼요.
4일차: 내 저장소 shop.js의 TRAINING_ENABLED = false를 true로 바꿔 Commit하고 배포합니다. 화면의 실습 이벤트 기록과 개발자 도구 dataLayer를 살펴봅니다. 상세 페이지와 홈은 서로 다른 페이지이므로 각 페이지에서 행동 직후 확인합니다.
5일차: shop.js의 track 함수에서 TRAINING_STARTER && event === "add_to_cart" 조건으로 누락된 한 줄을 찾고 워크북에 따라 고칩니다. 실제 성공 직후 1회와 H01·19000·KRW를 검증합니다.
6~10일차: 내 계정으로 이벤트, 광고 전환, UTM, Clarity를 실습하고 데이터가 부족하면 워크북의 합성 자료를 사용합니다.
기록용 코드는 처음 비활성화되어 있으며 4일차에 켜기 전에는 이벤트 로그나 dataLayer 이벤트를 만들지 않습니다. Google 태그를 추가하지 않으면 외부 측정 도구로 전송되지 않습니다.
ai_feature_view(추천 선택 화면 표시), prompt_submit(선택 제출), response_complete(모의 결과 표시)는 실제 AI 호출·실제 응답이 아닙니다.


## 상품 상세 히트맵 실습
1. Clarity 실습일에 본인 프로젝트의 태그를 배포 사이트에 연결해요. 홈과 상품 상세 페이지에서도 태그가 실행되는지 확인해요.
2. 상품 목록에서 세이지 밸런스 샴푸를 열어요. 사용법까지 스크롤하고 FAQ 질문을 펼친 다음 아래쪽 장바구니 담기를 눌러요.
3. 방문 데이터가 처리되면 Clarity → Heatmaps에서 실제 방문한 상세 URL(예: /products/h01.html)을 선택해요. 같은 기간과 기기 유형으로 비교해요.
4. Scroll에서 사용법과 FAQ 시작 지점까지 도달한 방문자 비율을 확인해요. 목차로 건너뛸 수도 있으므로 도달률은 완독률과 구분해요.
5. Click에서 상단·하단 장바구니 담기, 목차, FAQ 질문, 함께 살펴볼 제품 중 어디에 클릭이 모였는지 확인해요. 하단 담기 클릭이 적으면 해당 위치까지 도달한 방문자 비율도 함께 봐요.
