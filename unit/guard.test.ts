import { expect, test } from "vitest";
import { results } from "../fixtures/expected-results.json";
import { documents } from "../fixtures/documents.json";
import { checkDraft, draft, matchText } from "../src/domain/documents";
import { evaluate, validSchema } from "../src/domain/validate-result";
import { fileError } from "../src/services/photo";

const key = results["SYN-01"];

test("TC-01/02 exact text after NFC and whitespace normalization only", () => {
  const text = documents[0].source;
  expect(matchText("  " + text.normalize("NFD").replaceAll("\n", "\r\n   "))).toBe("SYN-01");
  expect(matchText(text.replace("65", "66"))).toBeNull();
  expect(matchText(text + "추가 내용")).toBeNull();
  const input = draft("text", "r");
  expect(checkDraft({ ...input, text: "   " })).toEqual({ error: "empty" });
  expect(checkDraft({ ...input, text: "😀".repeat(4000) })).toEqual({ fixture: null });
  expect(checkDraft({ ...input, text: "😀".repeat(4001) })).toEqual({ error: "length" });
});

test("TC-02 one JPEG or PNG up to and including 5 MiB", () => {
  const image = new File([new Uint8Array(5242880)], "test", { type: "image/jpeg" });
  expect(fileError([])).toBe("missing");
  expect(fileError([image])).toBeNull();
  expect(fileError([image, image])).toBe("format");
  expect(fileError([new File([image, "a"], "test", { type: "image/png" })])).toBe("size");
  expect(fileError([new File(["x"], "fake.png", { type: "text/html" })])).toBe("format");
});

test("TC-03 all canonical decisions match the schema, only one approved document", () => {
  for (const result of Object.values(results)) expect(validSchema(result)).toBe(true);
  expect(evaluate("SYN-01", key)).toMatchObject({ screen: "READY", fields: key.fields });
  for (const id of ["SYN-02", "SYN-03"] as const) expect(evaluate(id, key).screen).toBe("HOLD");
});

test.each([
  null, JSON.stringify(key), { ...key, review_status: "pending" }, { ...key, review_status: "rejected" },
  { ...key, safe_next: "WAIT" }, { ...key, extra: 1 }, { ...key, reason_codes: ["RISK"] },
  { ...key, fields: { ...key.fields, purpose: undefined } },
  { ...key, fields: { ...key.fields, action: { ...key.fields.action, extra: true } } },
  { ...key, fields: { ...key.fields, audience: { ...key.fields.audience, status: "not_stated" } } },
  { ...results.PENDING, fields: key.fields },
])("TC-04 reject malformed payload %#", payload => {
  expect(validSchema(payload)).toBe(false);
  expect(evaluate("SYN-01", payload).screen).toBe("HOLD");
});

test.each([
  { text: "2026년 12월 11일까지" },
  { evidence: "신청 기한은 12월 11일입니다." },
  { evidence: key.fields.purpose.evidence },
  { text: key.fields.audience.text },
])("TC-04 valid structure but wrong value or quote %#", change => {
  const bad = structuredClone(key);
  Object.assign(bad.fields.deadline, change);
  expect(validSchema(bad)).toBe(true);
  expect(evaluate("SYN-01", bad).screen).toBe("HOLD");
});
