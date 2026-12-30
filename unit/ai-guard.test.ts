import { expect, test } from "vitest";
import { detectRisk, extractJsonObject, hasAmbiguousDate, maskPii, validateAiOutput } from "../src/domain/ai-guard";

test("maskPii redacts Korean RRN, phone numbers, card and bank numbers", () => {
  const input = "주민번호 550101-1234567, 연락처 010-1234-5678, 계좌 110-123-456789";
  const { masked, count } = maskPii(input);
  expect(count).toBe(3);
  expect(masked).not.toMatch(/550101|1234-5678|456789/);
  expect(masked).toContain("[개인정보 가림]");
});

test("detectRisk blocks phishing and scam cues before LLM execution", () => {
  expect(detectRisk("지원금 지급을 위해 계좌 정보와 인증 번호를 보내 주세요.")).not.toEqual([]);
  expect(detectRisk("http://bad.example/check 눌러서 앱을 설치하세요.")).not.toEqual([]);
  expect(detectRisk("가상 주민센터에서 65세 이상 주민에게 생활문해 교실 신청을 받습니다.")).toEqual([]);
});

test("hasAmbiguousDate flags unanchored relative dates and allows explicit calendar dates", () => {
  expect(hasAmbiguousDate("접수는 다음 주 금요일까지입니다.")).toBe(true);
  expect(hasAmbiguousDate("접수는 다음 주 금요일인 2027년 5월 14일까지입니다.")).toBe(false);
  expect(hasAmbiguousDate("신청 기한은 2026년 12월 10일입니다.")).toBe(false);
});

test("extractJsonObject strips Qwen think tags and markdown fences", () => {
  const raw = `<think>고민 중...</think>\n\`\`\`json\n{"purpose":{"text":"건강검진","evidence":"건강검진 안내"}}\n\`\`\``;
  expect(extractJsonObject(raw)).toEqual({
    purpose: { text: "건강검진", evidence: "건강검진 안내" },
  });
});

test("validateAiOutput keeps verified quotes and drops hallucinated dates or fake quotes", () => {
  const source = "가상 주민센터에서 65세 이상 지역 주민에게 생활문해 교실 참가 신청을 받습니다. 신청 기한은 2026년 12월 10일입니다. 신분증을 가지고 주민센터에 방문해 주세요.";
  const modelOut = JSON.stringify({
    purpose: { text: "생활문해 교실 참가 신청", evidence: "생활문해 교실 참가 신청을 받습니다." },
    audience: { text: "65세 이상 지역 주민", evidence: "65세 이상 지역 주민" },
    deadline: { text: "2026년 12월 15일까지", evidence: "신청 기한은 2026년 12월 10일입니다." }, // hallucinated 15!
    action: { text: "온라인 신청", evidence: "홈페이지에서 신청하세요." }, // fake quote!
  });
  const outcome = validateAiOutput(source, modelOut);
  expect(outcome.kind).toBe("ready");
  if (outcome.kind !== "ready") return;
  expect(outcome.verifiedCount).toBe(2);
  expect(outcome.fields.purpose.status).toBe("verified");
  expect(outcome.fields.audience.status).toBe("verified");
  expect(outcome.fields.deadline.status).toBe("needs_confirmation");
  expect(outcome.fields.action.status).toBe("needs_confirmation");
});

test("validateAiOutput holds when all fields fail quote verification or risk is detected", () => {
  const risk = validateAiOutput("계좌 비밀번호를 오늘 바로 보내 주세요.", "{}");
  expect(risk.kind).toBe("risk");

  const fake = validateAiOutput("가상 안내문입니다.", JSON.stringify({
    purpose: { text: "없는 내용", evidence: "원문에 없는 문장" },
  }));
  expect(fake.kind).toBe("hold");
});
