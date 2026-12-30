export type GlossaryEntry = {
  term: string;
  meaning: string;
};

/** Static offline dictionary for common administrative terms in notices. Zero network calls. */
export const glossaryEntries: readonly GlossaryEntry[] = [
  { term: "생활문해", meaning: "일상생활에 필요한 글 읽기·쓰기와 스마트폰·안내문 이용을 배우는 수업이에요." },
  { term: "주민센터", meaning: "살고 있는 동네의 행정복지센터(옛 동사무소)예요." },
  { term: "신분증", meaning: "주민등록증, 운전면허증, 여권처럼 본인임을 확인하는 증명서예요." },
  { term: "수검", meaning: "건강검진이나 검사를 받는 것을 말해요." },
  { term: "본인부담금", meaning: "건강보험에서 지원하는 금액 외에 내가 직접 내는 돈이에요." },
  { term: "대상자", meaning: "이 안내나 혜택을 받을 수 있는 해당 사람이에요." },
  { term: "납부", meaning: "세금이나 요금을 정해진 곳에 내는 것이에요." },
  { term: "기한 경과", meaning: "정해진 마감 날짜가 지나 버렸다는 뜻이에요." },
  { term: "연체료", meaning: "요금이나 세금을 제때 내지 못해 추가로 붙는 돈이에요." },
  { term: "자동이체", meaning: "매달 정해진 날에 통장에서 요금이 자동으로 빠져나가는 방식이에요." },
  { term: "구비서류", meaning: "신청하거나 접수할 때 미리 챙겨 가야 하는 서류예요." },
  { term: "외래", meaning: "입원하지 않고 병원에 들러 진료를 받고 돌아가는 것이에요." },
  { term: "접수", meaning: "신청서나 진료 요청을 창구에 내고 등록하는 것이에요." },
  { term: "예방접종", meaning: "병에 걸리지 않도록 미리 백신 주사를 맞는 것이에요." },
  { term: "재발급", meaning: "잃어버리거나 낡은 카드·서류를 새로 다시 받는 것이에요." },
  { term: "단수", meaning: "공사나 점검 때문에 일정 시간 수돗물이 나오지 않는 것이에요." },
  { term: "수령", meaning: "물건이나 서류를 직접 받아 가는 것이에요." },
  { term: "계좌 정보", meaning: "은행 계좌번호나 비밀번호 같은 중요한 금융 정보예요. 함부로 알려 주면 안 돼요." },
  { term: "인증 정보", meaning: "보안카드, 인증번호, 비밀번호처럼 본인 확인에 쓰는 정보예요. 남에게 보내면 안 돼요." },
];

export function findGlossaryTerms(source: string): GlossaryEntry[] {
  return glossaryEntries.filter(entry => source.includes(entry.term));
}
