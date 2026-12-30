import { documents } from "../../fixtures/documents.json";
import { results } from "../../fixtures/expected-results.json";
import type { Field } from "./documents";

export type NoticeField = { text: string; evidence: string };
export type PracticeNotice = {
  id: string;
  category: string;
  title: string;
  summary: string;
  synthetic: true;
  source: string;
  fields: Record<Field, NoticeField>;
  quiz: {
    field: Field;
    question: string;
    hint: string;
  };
  actionCard: {
    place: string;
    what: string;
    when: string;
    bring: string;
  };
};

const syn01 = documents[0];
const syn01Answer = results["SYN-01"].fields;

/**
 * 9 everyday synthetic notices for guided reading practice.
 * Strictly synthetic: no real agency names, phone numbers, URLs, or personal data.
 */
export const practiceLibrary: readonly PracticeNotice[] = [
  {
    id: "SYN-01",
    category: "동네 배움",
    title: "생활문해 교실 신청 안내",
    summary: "주민센터 수업 신청 기한과 준비물을 찾아봐요.",
    synthetic: true,
    source: syn01.source,
    fields: {
      purpose: { text: syn01Answer.purpose.text, evidence: syn01Answer.purpose.evidence },
      audience: { text: syn01Answer.audience.text, evidence: syn01Answer.audience.evidence },
      deadline: { text: syn01Answer.deadline.text, evidence: syn01Answer.deadline.evidence },
      action: { text: syn01Answer.action.text, evidence: syn01Answer.action.evidence },
    },
    quiz: {
      field: "deadline",
      question: "언제까지 신청해야 할까요? 안내문에서 날짜가 적힌 문장을 눌러 보세요.",
      hint: "‘신청 기한’이라는 말 옆에 적힌 날짜를 찾아보세요.",
    },
    actionCard: {
      place: "가상 주민센터 창구에서 보여 주세요",
      what: syn01Answer.purpose.text,
      when: syn01Answer.deadline.text,
      bring: "신분증",
    },
  },
  {
    id: "PRACTICE-HEALTH",
    category: "건강",
    title: "가상 건강검진 안내",
    summary: "무료 건강검진 대상자와 준비할 것을 찾아봐요.",
    synthetic: true,
    source:
      "가상 건강관리본부에서 짝수 해에 태어난 어르신 대상자에게 무료 일반 건강검진 수검을 안내합니다.\n" +
      "검진 기한은 2027년 12월 20일까지입니다.\n" +
      "검진 전날 저녁 9시부터 금식하고 신분증을 챙겨 가까운 지정 병원에 방문해 주세요.\n" +
      "일반 검진 본인부담금은 없습니다.",
    fields: {
      purpose: { text: "무료 일반 건강검진 안내", evidence: "무료 일반 건강검진 수검을 안내합니다." },
      audience: { text: "짝수 해에 태어난 어르신", evidence: "짝수 해에 태어난 어르신 대상자에게" },
      deadline: { text: "2027년 12월 20일까지", evidence: "검진 기한은 2027년 12월 20일까지입니다." },
      action: { text: "전날 저녁 9시부터 금식하고 신분증을 챙겨 지정 병원 방문", evidence: "검진 전날 저녁 9시부터 금식하고 신분증을 챙겨 가까운 지정 병원에 방문해 주세요." },
    },
    quiz: {
      field: "action",
      question: "검진하러 가기 전에 무엇을 해야 할까요? 안내문에서 해당 문장을 눌러 보세요.",
      hint: "‘금식’과 ‘신분증’이 함께 적힌 문장을 찾아보세요.",
    },
    actionCard: {
      place: "지정 병원 접수 창구에서 보여 주세요",
      what: "무료 일반 건강검진 받기",
      when: "2027년 12월 20일까지",
      bring: "신분증 · 전날 저녁 9시부터 금식",
    },
  },
  {
    id: "PRACTICE-TAX",
    category: "세금",
    title: "가상 재산세 납부 안내",
    summary: "세금 내는 날짜와 늦으면 생기는 일을 찾아봐요.",
    synthetic: true,
    source:
      "가상 구청 세무과에서 주택을 소유한 지역 주민에게 정기분 재산세 납부를 안내합니다.\n" +
      "납부 기한은 2027년 7월 31일까지입니다.\n" +
      "고지서를 가지고 가까운 은행 창구에서 내시거나 미리 신청한 자동이체 통장의 잔액을 확인해 주세요.\n" +
      "기한 경과 시 연체료가 추가될 수 있습니다.",
    fields: {
      purpose: { text: "정기분 재산세 납부 안내", evidence: "정기분 재산세 납부를 안내합니다." },
      audience: { text: "주택을 소유한 지역 주민", evidence: "주택을 소유한 지역 주민에게" },
      deadline: { text: "2027년 7월 31일까지", evidence: "납부 기한은 2027년 7월 31일까지입니다." },
      action: { text: "고지서로 은행 창구 납부 또는 자동이체 통장 잔액 확인", evidence: "고지서를 가지고 가까운 은행 창구에서 내시거나 미리 신청한 자동이체 통장의 잔액을 확인해 주세요." },
    },
    quiz: {
      field: "deadline",
      question: "재산세는 언제까지 내야 할까요? 날짜가 적힌 문장을 눌러 보세요.",
      hint: "‘납부 기한’이 적힌 문장을 찾아보세요.",
    },
    actionCard: {
      place: "은행 창구에서 보여 주세요",
      what: "정기분 재산세 납부",
      when: "2027년 7월 31일까지",
      bring: "고지서 (자동이체면 통장 잔액 확인)",
    },
  },
  {
    id: "PRACTICE-FEE",
    category: "생활비",
    title: "가상 아파트 관리비 안내",
    summary: "이번 달 관리비 마감일과 확인 방법을 찾아봐요.",
    synthetic: true,
    source:
      "가상 행복아파트 관리사무소에서 입주민 여러분께 이번 달 관리비 납부를 안내합니다.\n" +
      "납부 기한은 2027년 5월 25일까지입니다.\n" +
      "자동이체 세대는 마감일 전에 통장 잔액을 확인하시고, 직접 내실 분은 관리사무소에서 납부 방법을 확인해 주세요.\n" +
      "기한이 지나면 연체료가 붙습니다.",
    fields: {
      purpose: { text: "이번 달 아파트 관리비 납부 안내", evidence: "이번 달 관리비 납부를 안내합니다." },
      audience: { text: "가상 행복아파트 입주민", evidence: "입주민 여러분께" },
      deadline: { text: "2027년 5월 25일까지", evidence: "납부 기한은 2027년 5월 25일까지입니다." },
      action: { text: "자동이체 통장 잔액 확인 또는 관리사무소에서 납부 방법 확인", evidence: "자동이체 세대는 마감일 전에 통장 잔액을 확인하시고, 직접 내실 분은 관리사무소에서 납부 방법을 확인해 주세요." },
    },
    quiz: {
      field: "deadline",
      question: "이번 달 관리비는 언제까지 내야 할까요? 해당 문장을 눌러 보세요.",
      hint: "‘5월’이 적힌 문장을 찾아보세요.",
    },
    actionCard: {
      place: "관리사무소에서 보여 주세요",
      what: "이번 달 아파트 관리비 납부 확인",
      when: "2027년 5월 25일까지",
      bring: "관리비 고지서 또는 통장 잔액 확인",
    },
  },
  {
    id: "PRACTICE-HOSPITAL",
    category: "병원",
    title: "가상 병원 외래 예약 안내",
    summary: "예약 날짜와 병원에 가져갈 준비물을 찾아봐요.",
    synthetic: true,
    source:
      "가상 푸른병원 내과에서 외래 진료를 예약한 환자분께 방문 일정을 안내합니다.\n" +
      "진료 일시는 2027년 4월 14일 오전 10시 30분입니다.\n" +
      "진료 20분 전까지 본관 1층 접수 창구에 도착해 주시고, 신분증과 평소 드시는 약 봉투를 가져와 주세요.",
    fields: {
      purpose: { text: "내과 외래 진료 예약 일정 안내", evidence: "외래 진료를 예약한 환자분께 방문 일정을 안내합니다." },
      audience: { text: "내과 외래 진료를 예약한 환자", evidence: "외래 진료를 예약한 환자분께" },
      deadline: { text: "2027년 4월 14일 오전 10시 30분", evidence: "진료 일시는 2027년 4월 14일 오전 10시 30분입니다." },
      action: { text: "20분 전 본관 1층 접수, 신분증과 복용 약 봉투 지참", evidence: "진료 20분 전까지 본관 1층 접수 창구에 도착해 주시고, 신분증과 평소 드시는 약 봉투를 가져와 주세요." },
    },
    quiz: {
      field: "action",
      question: "병원에 갈 때 무엇을 챙겨야 할까요? 안내문에서 해당 문장을 눌러 보세요.",
      hint: "‘접수 창구’와 ‘약 봉투’가 적힌 문장을 눌러 보세요.",
    },
    actionCard: {
      place: "병원 본관 1층 접수 창구에서 보여 주세요",
      what: "내과 외래 예약 진료 접수",
      when: "2027년 4월 14일 오전 10시 10분까지 도착",
      bring: "신분증 · 평소 먹는 약 봉투",
    },
  },
  {
    id: "PRACTICE-PARCEL",
    category: "택배",
    title: "가상 무인 택배함 보관 안내",
    summary: "택배 보관 위치와 찾아가야 할 날짜를 찾아봐요.",
    synthetic: true,
    source:
      "가상 마을택배에서 102동 입주민께 무인 택배함 물품 보관을 안내합니다.\n" +
      "보관 기한은 2027년 3월 18일 오후 6시까지입니다.\n" +
      "관리동 1층 무인 택배함 7번 칸에서 안내받은 보관 번호를 누르고 물품을 수령해 주세요.",
    fields: {
      purpose: { text: "무인 택배함 물품 보관 안내", evidence: "무인 택배함 물품 보관을 안내합니다." },
      audience: { text: "102동 입주민", evidence: "102동 입주민께" },
      deadline: { text: "2027년 3월 18일 오후 6시까지", evidence: "보관 기한은 2027년 3월 18일 오후 6시까지입니다." },
      action: { text: "관리동 1층 택배함 7번 칸에서 보관 번호로 수령", evidence: "관리동 1층 무인 택배함 7번 칸에서 안내받은 보관 번호를 누르고 물품을 수령해 주세요." },
    },
    quiz: {
      field: "action",
      question: "택배는 어디서 어떻게 찾으면 될까요? 안내문에서 해당 문장을 눌러 보세요.",
      hint: "‘7번 칸’과 ‘수령’이 적힌 문장을 찾아보세요.",
    },
    actionCard: {
      place: "관리동 1층 무인 택배함 앞 메모",
      what: "무인 택배함 7번 칸 물품 찾기",
      when: "2027년 3월 18일 오후 6시까지",
      bring: "안내받은 보관 번호",
    },
  },
  {
    id: "PRACTICE-VACCINE",
    category: "건강",
    title: "가상 계절 예방접종 안내",
    summary: "무료 예방접종 대상자와 준비물을 찾아봐요.",
    synthetic: true,
    source:
      "가상 보건소에서 65세 이상 어르신 대상자에게 무료 계절 독감 예방접종을 안내합니다.\n" +
      "접종 기간은 2027년 10월 15일부터 2027년 11월 30일까지입니다.\n" +
      "신분증을 가지고 가까운 지정 의원이나 보건소에 방문하여 접수해 주세요.",
    fields: {
      purpose: { text: "무료 계절 독감 예방접종 안내", evidence: "무료 계절 독감 예방접종을 안내합니다." },
      audience: { text: "65세 이상 어르신", evidence: "65세 이상 어르신 대상자에게" },
      deadline: { text: "2027년 10월 15일 ~ 11월 30일", evidence: "접종 기간은 2027년 10월 15일부터 2027년 11월 30일까지입니다." },
      action: { text: "신분증을 가지고 지정 의원이나 보건소 방문 접수", evidence: "신분증을 가지고 가까운 지정 의원이나 보건소에 방문하여 접수해 주세요." },
    },
    quiz: {
      field: "audience",
      question: "누가 무료로 접종을 받을 수 있을까요? 대상자가 적힌 문장을 눌러 보세요.",
      hint: "나이(65세 이상)가 적힌 첫 번째 문장을 살펴보세요.",
    },
    actionCard: {
      place: "지정 의원이나 보건소에서 보여 주세요",
      what: "무료 계절 독감 예방접종",
      when: "2027년 10월 15일 ~ 11월 30일",
      bring: "신분증",
    },
  },
  {
    id: "PRACTICE-CARD",
    category: "교통",
    title: "가상 경로 교통카드 재발급 안내",
    summary: "교통카드를 새로 받기 위해 챙길 서류를 찾아봐요.",
    synthetic: true,
    source:
      "가상 주민센터에서 65세 이상 주민 가운데 기존 교통카드가 낡거나 분실된 분께 경로 교통카드 재발급을 안내합니다.\n" +
      "창구 접수 시간은 평일 오전 9시부터 오후 5시까지입니다.\n" +
      "신분증과 증명사진 1장 등 구비서류를 챙겨 주민센터 민원실에 방문해 주세요.",
    fields: {
      purpose: { text: "경로 교통카드 재발급 안내", evidence: "경로 교통카드 재발급을 안내합니다." },
      audience: { text: "카드가 낡거나 분실된 65세 이상 주민", evidence: "65세 이상 주민 가운데 기존 교통카드가 낡거나 분실된 분께" },
      deadline: { text: "평일 오전 9시 ~ 오후 5시 방문", evidence: "창구 접수 시간은 평일 오전 9시부터 오후 5시까지입니다." },
      action: { text: "신분증과 증명사진 1장을 챙겨 주민센터 민원실 방문", evidence: "신분증과 증명사진 1장 등 구비서류를 챙겨 주민센터 민원실에 방문해 주세요." },
    },
    quiz: {
      field: "action",
      question: "주민센터에 갈 때 무엇을 챙겨야 할까요? 구비서류가 적힌 문장을 눌러 보세요.",
      hint: "‘신분증’과 ‘증명사진’이 적힌 문장을 찾아보세요.",
    },
    actionCard: {
      place: "주민센터 민원실에서 보여 주세요",
      what: "경로 교통카드 재발급 신청",
      when: "평일 오전 9시 ~ 오후 5시",
      bring: "신분증 · 증명사진 1장",
    },
  },
  {
    id: "PRACTICE-WATER",
    category: "동네 소식",
    title: "가상 우리 동네 단수 안내",
    summary: "물이 안 나오는 시간과 미리 준비할 것을 찾아봐요.",
    synthetic: true,
    source:
      "가상 수도사업소에서 맑은마을 1단지 전체 세대에 노후 배관 교체로 인한 일시 단수를 안내합니다.\n" +
      "단수 시간은 2027년 6월 10일 오후 1시부터 오후 5시까지입니다.\n" +
      "작업 전에 사용할 물을 미리 받아 두시고, 작업이 끝난 뒤에는 처음 나오는 물을 잠시 흘려보내 주세요.",
    fields: {
      purpose: { text: "노후 배관 교체로 인한 일시 단수 안내", evidence: "노후 배관 교체로 인한 일시 단수를 안내합니다." },
      audience: { text: "맑은마을 1단지 전체 세대", evidence: "맑은마을 1단지 전체 세대에" },
      deadline: { text: "2027년 6월 10일 오후 1시 ~ 5시", evidence: "단수 시간은 2027년 6월 10일 오후 1시부터 오후 5시까지입니다." },
      action: { text: "작업 전 물을 미리 받아 두고, 끝난 뒤 처음 물은 잠시 흘려보내기", evidence: "작업 전에 사용할 물을 미리 받아 두시고, 작업이 끝난 뒤에는 처음 나오는 물을 잠시 흘려보내 주세요." },
    },
    quiz: {
      field: "deadline",
      question: "수돗물이 안 나오는 시간은 언제일까요? 시간이 적힌 문장을 눌러 보세요.",
      hint: "‘단수 시간’이라고 적힌 문장을 눌러 보세요.",
    },
    actionCard: {
      place: "집에 붙여 두는 준비 메모",
      what: "단수 전 사용할 물 미리 받아 두기",
      when: "2027년 6월 10일 오후 1시 ~ 5시",
      bring: "물 받을 그릇 · 작업 후 처음 물 잠시 흘려보내기",
    },
  },
];

export function noticeSentences(source: string): string[] {
  return source.split("\n").map(line => line.trim()).filter(Boolean);
}

export function findPracticeNotice(id: string): PracticeNotice | undefined {
  return practiceLibrary.find(item => item.id === id);
}
