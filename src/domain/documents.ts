import { documents } from "../../fixtures/documents.json";
import config from "../../fixtures/scenarios.json";

export type Fixture = "SYN-01" | "SYN-02" | "SYN-03";
export const labels = {
  NORMAL: "정상 안내문",
  AMBIGUOUS_DATE: "모호한 날짜",
  RISK: "위험 안내",
  TRANSIENT_FAILURE: "연결 실패 후 복구",
  FAIL_TWICE: "연결 실패 두 번",
  TIMEOUT: "시간 초과",
  LATE_AFTER_CANCEL: "취소 뒤 늦은 응답",
  MISMATCH: "원문과 해설 불일치",
  PENDING: "승인 대기",
  UNKNOWN: "등록되지 않은 안내문",
};
export type Scenario = keyof typeof labels;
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
