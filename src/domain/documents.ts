import { documents } from "../../fixtures/documents.json";
import config from "../../fixtures/scenarios.json";

export type Fixture = "SYN-01" | "SYN-02" | "SYN-03";
export const labels = {
  NORMAL: "생활문해 교실 신청 안내",
  AMBIGUOUS_DATE: "날짜가 분명하지 않은 안내",
  RISK: "계좌·인증 정보를 묻는 의심 안내",
  TRANSIENT_FAILURE: "인터넷이 잠깐 끊겼을 때",
  FAIL_TWICE: "인터넷이 두 번 끊겼을 때",
  TIMEOUT: "확인이 너무 오래 걸릴 때",
  LATE_AFTER_CANCEL: "확인을 중간에 멈출 때",
  MISMATCH: "정리한 내용이 안내문과 다를 때",
  PENDING: "확인이 끝나지 않았을 때",
  UNKNOWN: "등록되지 않은 안내문",
};
export type Scenario = keyof typeof labels;
/** Everyday examples shown first; the rest are failure drills kept behind a disclosure. */
export const mainScenarios = {
  NORMAL: "누가, 언제까지, 무엇을 해야 하는지 찾아봐요.",
  AMBIGUOUS_DATE: "마감일을 알 수 없을 때 어떻게 하는지 봐요.",
  RISK: "위험한 안내를 구별하는 연습이에요.",
} satisfies Partial<Record<Scenario, string>>;
export const isMainScenario = (scenario: Scenario): scenario is keyof typeof mainScenarios => scenario in mainScenarios;
export type Method = "practice" | "text" | "photo";
export const fields = { purpose: "목적", audience: "대상", deadline: "기한", action: "해야 할 일" };
export type Field = keyof typeof fields;
export const fieldKeys = Object.keys(fields) as Field[];

export function normalize(source: string) {
  return source.normalize("NFC").replace(/\s+/gu, " ").trim();
}

export function documentFor(id: string | null) {
  return documents.find(doc => doc.synthetic && doc.id === id);
}

export function practiceText(scenario: Scenario) {
  const fixture = config.scenarios.find(item => item.id === scenario)?.fixtureId;
  return documentFor(fixture ?? null)?.source ?? "가상 마을에서 작은 음악회를 엽니다.";
}

export function matchText(text: string): Fixture | null {
  const normalized = normalize(text);
  const id = documents.find(doc => doc.synthetic && normalize(doc.source) === normalized)?.id;
  return id === "SYN-01" || id === "SYN-02" || id === "SYN-03" ? id : null;
}

export const errors = {
  empty: "연습용 안내문을 입력해 주세요.",
  length: "글자는 4,000자까지 입력할 수 있어요.",
  missing: "사진 한 장을 골라 주세요.",
  permission: "사진을 열 수 없어요. 사진 접근 권한을 확인하거나 다른 방법을 선택해 주세요.",
  format: "JPEG 또는 PNG 사진 한 장만 선택해 주세요.",
  size: "사진 크기는 5MB(5,242,880바이트) 이하여야 해요.",
  decode: "사진이 손상됐거나 형식이 맞지 않아요. 다른 사진을 선택해 주세요.",
  unsupported: "사진 속 글자를 읽는 기능은 아직 없어요. 제공된 연습용 사진만 확인할 수 있어요.",
};
export type InputError = keyof typeof errors;
export type Draft = {
  method: Method;
  scenario: Scenario;
  text: string;
  photo?: File;
  checking?: boolean;
  matchedPhoto?: boolean;
  interrupted?: boolean;
  consent: boolean;
  revision: string;
};

export function draft(method: Method, revision: string, scenario: Scenario = "NORMAL"): Draft {
  return { method, revision, scenario, consent: false, text: method === "practice" ? practiceText(scenario) : "" };
}

export function checkDraft(input: Draft): { error: InputError } | { fixture: Fixture | null } {
  if (input.method === "photo") {
    if (!input.photo) return { error: "missing" };
    return input.matchedPhoto ? { fixture: "SYN-01" } : { error: "unsupported" };
  }
  if (Array.from(input.text).length > 4000) return { error: "length" };
  if (!normalize(input.text)) return { error: "empty" };
  return { fixture: matchText(input.text) };
}
