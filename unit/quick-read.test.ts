import { expect, test } from "vitest";
import { quickRead } from "../src/domain/quick-read";
import { validateAiOutput } from "../src/domain/ai-guard";

test("quick reading joins wrapped OCR instructions, ignores example labels and only quotes source", () => {
  const note = "가상 시험용 안내문 · 관람\n전시 관람 안내\n관람 대상은 주민입니다.\n신청 기한은 2027년 2월 3일까지입니다.\n입장권을 가지고 가까운\n안내대에 방문해 주세요.";
  const result = quickRead(note);
  expect(result.kind).toBe("ready");
  if (result.kind !== "ready") return;
  expect(result.fields.purpose.text).toBe("전시 관람 안내");
  expect(result.fields.action.text).toBe("입장권을 가지고 가까운 안내대에 방문해 주세요.");
  expect(result.verifiedCount).toBe(4);
  for (const field of Object.values(result.fields)) {
    expect(field.evidence).toBe(field.text);
    expect(result.source).toContain(field.evidence!);
  }
});

test("quick reading never infers a relative date and blocks risk before model setup", () => {
  const result = quickRead("가상 문화센터 안내입니다. 신청 기한은 다음 주 금요일까지입니다.");
  expect(result).toMatchObject({ kind: "ready", ambiguousDate: true, fields: { deadline: { text: null } } });
  expect(quickRead("인증 번호를 입력해 주세요.")).toMatchObject({ kind: "risk" });
  expect(quickRead("자세한 내용은 별첨")).toMatchObject({ kind: "hold" });
});

test("Qwen phrase selections must be literal, with a calendar date for deadlines", () => {
  const result = validateAiOutput("가상 문화센터 모집 안내. 8세 이상 대상. 신청 기한은 2027년 3월 20일까지입니다.", JSON.stringify({
    purpose: "가상 문화센터 모집", audience: "8세 이상", deadline: "2027년 3월 2일까지", action: "신분증 제출",
  }));
  expect(result).toMatchObject({ kind: "ready", verifiedCount: 2, fields: { deadline: { text: null }, action: { text: null } } });
  expect(validateAiOutput("접수일은 내일입니다.", '{"deadline":"내일"}')).toMatchObject({ kind: "hold" });
});
