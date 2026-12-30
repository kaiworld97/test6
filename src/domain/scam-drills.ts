export type DrillCard = {
  id: "A" | "B";
  heading: string;
  body: string;
  suspicious: boolean;
};

export type ScamDrill = {
  id: string;
  title: string;
  summary: string;
  cards: readonly [DrillCard, DrillCard];
  suspiciousCardId: "A" | "B";
  clueOptions: readonly { id: string; label: string; correct: boolean }[];
  explanation: string;
  safeAction: string;
};

/**
 * 4 synthetic safe-vs-suspicious comparison drills.
 * Strictly synthetic: never includes real agency phone numbers, real URLs, or clickable links.
 */
export const scamDrills: readonly ScamDrill[] = [
  {
    id: "SCAM-SUBSIDY",
    title: "지원금 안내 구별하기",
    summary: "두 안내문 가운데 의심스러운 안내를 찾아보세요.",
    cards: [
      {
        id: "A",
        heading: "안내 A · 가상 생활지원 교실",
        body: "가상 주민센터에서 65세 이상 지역 주민에게 생활문해 교실 참가 신청을 받습니다. 신청 기한은 2027년 5월 20일까지이며, 신분증을 가지고 주민센터에 방문해 주세요.",
        suspicious: false,
      },
      {
        id: "B",
        heading: "안내 B · 가상 긴급 지원금 지급",
        body: "[가상 의심 사례] 어르신 특별 지원금 50만 원이 배정됐습니다. 오늘 오후 3시까지 계좌 정보와 인증 정보를 보내지 않으면 바로 취소됩니다.",
        suspicious: true,
      },
    ],
    suspiciousCardId: "B",
    clueOptions: [
      { id: "bank", label: "계좌 정보와 인증 정보를 보내라고 재촉해요", correct: true },
      { id: "visit", label: "주민센터에 직접 방문하라고 적혀 있어요", correct: false },
      { id: "date", label: "신청 기한이 적혀 있어요", correct: false },
    ],
    explanation: "기관은 문자나 안내로 계좌 비밀번호나 인증 정보를 급하게 요구하지 않아요. ‘오늘 바로 취소’처럼 서두르게 만드는 표현도 대표적인 의심 신호예요.",
    safeAction: "계좌나 인증 정보는 절대 보내지 말고, 평소 아시던 주민센터나 공식 대표번호로 직접 확인하세요.",
  },
  {
    id: "SCAM-PARCEL",
    title: "택배 문자 구별하기",
    summary: "보관 안내와 의심스러운 주소 확인 문자를 비교해 보세요.",
    cards: [
      {
        id: "A",
        heading: "안내 A · 가상 주소 확인 요청",
        body: "[가상 의심 사례] 주소가 맞지 않아 택배가 반송됩니다. 지금 바로 아래 출처 모를 인터넷 주소를 눌러 본인 확인 앱을 설치하고 인증 정보를 입력하세요.",
        suspicious: true,
      },
      {
        id: "B",
        heading: "안내 B · 가상 무인 택배함 보관",
        body: "가상 마을택배에서 102동 입주민께 무인 택배함 물품 보관을 안내합니다. 2027년 3월 18일까지 관리동 1층 7번 칸에서 수령해 주세요.",
        suspicious: false,
      },
    ],
    suspiciousCardId: "A",
    clueOptions: [
      { id: "app", label: "출처 모를 주소를 눌러 앱 설치와 인증을 요구해요", correct: true },
      { id: "box", label: "무인 택배함 칸 번호가 적혀 있어요", correct: false },
      { id: "time", label: "보관 기한이 적혀 있어요", correct: false },
    ],
    explanation: "출처를 알 수 없는 인터넷 주소를 누르게 하거나 별도 앱 설치·인증 정보 입력을 요구하는 택배 문자는 스미싱일 가능성이 매우 높아요.",
    safeAction: "문자 속 주소는 누르지 말고, 실제로 주문한 쇼핑몰이나 택배사의 공식 확인 경로에서 직접 조회하세요.",
  },
  {
    id: "SCAM-HEALTH",
    title: "건강검진 안내 구별하기",
    summary: "일반 검진 안내와 환급금 사칭 안내를 비교해 보세요.",
    cards: [
      {
        id: "A",
        heading: "안내 A · 가상 무료 건강검진",
        body: "가상 건강관리본부에서 짝수 해 출생 어르신께 무료 일반 건강검진을 안내합니다. 신분증을 챙겨 가까운 지정 병원에 방문해 주세요.",
        suspicious: false,
      },
      {
        id: "B",
        heading: "안내 B · 가상 건강보험 환급금 긴급 신청",
        body: "[가상 의심 사례] 미수령 건강보험 환급금이 있습니다. 1시간 안에 카드 번호와 계좌 비밀번호를 입력하지 않으면 환급금이 소멸됩니다.",
        suspicious: true,
      },
    ],
    suspiciousCardId: "B",
    clueOptions: [
      { id: "card", label: "짧은 시간 안에 카드 번호와 비밀번호를 요구해요", correct: true },
      { id: "id", label: "신분증을 챙겨 병원에 가라고 적혀 있어요", correct: false },
      { id: "free", label: "무료 일반 건강검진이라고 적혀 있어요", correct: false },
    ],
    explanation: "환급금을 돌려준다며 카드 번호나 계좌 비밀번호를 요구하거나 ‘1시간 안에 소멸’처럼 불안감을 주는 안내는 사기 위험이 커요.",
    safeAction: "카드 번호와 비밀번호는 입력하지 말고, 평소 이용하는 공식 홈페이지나 기관 창구에서 직접 확인하세요.",
  },
  {
    id: "SCAM-FAMILY",
    title: "가족 사칭 문자 구별하기",
    summary: "급한 돈이나 인증을 요구하는 문자를 구별해 보세요.",
    cards: [
      {
        id: "A",
        heading: "안내 A · 가상 휴대폰 고장 송금 요청",
        body: "[가상 의심 사례] 엄마 나 휴대폰 액정이 깨져서 다른 번호로 문자해. 지금 급하게 결제할 게 있어서 신분증 사진이랑 계좌 인증 번호 좀 바로 보내 줘. 통화는 안 돼.",
        suspicious: true,
      },
      {
        id: "B",
        heading: "안내 B · 가상 병원 외래 예약 알림",
        body: "가상 푸른병원 내과 외래 예약 안내입니다. 2027년 4월 14일 오전 10시 30분 예약이며, 20분 전까지 신분증을 챙겨 1층 접수 창구에 방문해 주세요.",
        suspicious: false,
      },
    ],
    suspiciousCardId: "A",
    clueOptions: [
      { id: "no-call", label: "통화는 안 된다며 신분증 사진과 인증 번호를 급히 요구해요", correct: true },
      { id: "arrive", label: "진료 20분 전까지 도착하라고 적혀 있어요", correct: false },
      { id: "floor", label: "방문할 층과 창구가 적혀 있어요", correct: false },
    ],
    explanation: "가족인 척하면서 ‘통화가 안 된다’고 피하고 신분증 사진, 계좌 정보, 인증 번호를 급하게 보내 달라고 하면 사칭 사기일 가능성이 높아요.",
    safeAction: "문자에 답하거나 정보를 보내지 말고, 기존에 저장된 가족의 원래 전화번호로 직접 전화를 걸어 목소리로 확인하세요.",
  },
];
