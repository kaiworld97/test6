import { fieldKeys, normalize, type Field } from "./documents";

export type GuardedField = {
  text: string | null;
  evidence: string | null;
  status: "verified" | "needs_confirmation";
};

export type AiAnalysisOutcome =
  | { kind: "risk"; reason: string; matchedSignals: string[] }
  | { kind: "hold"; reason: string; maskedCount: number }
  | {
      kind: "ready";
      source: string;
      fields: Record<Field, GuardedField>;
      verifiedCount: number;
      ambiguousDate: boolean;
      maskedCount: number;
    };

const PII_PATTERNS: readonly RegExp[] = [
  /\b\d{6}\s*-\s*[1-4]\d{6}\b/g, // 주민등록번호
  /\b01[016789]\s*-\s*\d{3,4}\s*-\s*\d{4}\b/g, // 휴대전화번호
  /\b\d{4}\s*-\s*\d{4}\s*-\s*\d{4}\s*-\s*\d{4}\b/g, // 카드번호
  /\b\d{3,4}\s*-\s*\d{2,6}\s*-\s*\d{4,7}\b/g, // 계좌번호 유사 숫자열
];

const RISK_SIGNALS: readonly { label: string; pattern: RegExp }[] = [
  { label: "계좌·비밀번호 요구", pattern: /계좌\s*(?:정보|번호|비밀번호)|비밀번호|보안카드|카드\s*번호/u },
  { label: "인증 정보 제출 요구", pattern: /인증\s*(?:정보|번호)|본인\s*확인\s*앱|원격\s*(?:제어|지원)\s*앱/u },
  { label: "의심 링크·앱 설치 유도", pattern: /(?:https?:\/\/|bit\.ly|vo\.la|tinyurl|me2\.do)|앱을?\s*설치/iu },
  { label: "긴급 송금·통화 회피", pattern: /(?:통화는?\s*안\s*돼|바로\s*송금|즉시\s*이체|소멸됩니다|바로\s*취소됩니다)/u },
];

const RELATIVE_DATE = /(?:다음\s*주|이번\s*주|금주|내일|모레|오늘\s*오후|1시간\s*안)/u;
const ABSOLUTE_DATE = /(?:\d{4}\s*[년.-]\s*\d{1,2}\s*[월.-]\s*\d{1,2}|\d{1,2}\s*월\s*\d{1,2}\s*일)/u;

/** Mask obvious personal identifiers before sending notice text to any LLM (local or remote). */
export function maskPii(text: string): { masked: string; count: number } {
  let count = 0;
  let masked = text;
  for (const pattern of PII_PATTERNS) {
    masked = masked.replace(pattern, () => {
      count += 1;
      return "[개인정보 가림]";
    });
  }
  return { masked, count };
}

/** Deterministic pre-check that blocks risky phishing/scam patterns before any LLM runs. */
export function detectRisk(text: string): string[] {
  return RISK_SIGNALS.filter(item => item.pattern.test(text)).map(item => item.label);
}

/** True when the notice only mentions relative dates without an explicit calendar date. */
export function hasAmbiguousDate(text: string): boolean {
  return RELATIVE_DATE.test(text) && !ABSOLUTE_DATE.test(text);
}

/** Extract the first balanced JSON object from raw LLM text, stripping any <think> block first. */
export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```(?:json)?/gi, "")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === "\"") inString = false;
      continue;
    }
    if (ch === "\"") inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(cleaned.slice(start, i + 1));
          return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function numbersIn(value: string): string[] {
  return value.match(/\d+/g) ?? [];
}

/**
 * Independent post-validation guard shared by both on-device Qwen and future OpenAI API.
 * Rejects any field whose quote does not appear verbatim in the source or whose deadline invents numbers.
 */
export function validateAiOutput(originalSource: string, rawModelOutput: string): AiAnalysisOutcome {
  const { masked, count: maskedCount } = maskPii(originalSource);
  const risks = detectRisk(masked);
  if (risks.length > 0) {
    return {
      kind: "risk",
      reason: "계좌·인증 정보나 의심 링크를 요구하는 표현이 있어 자동으로 정리하지 않았어요. 정보를 보내지 말고 기관에 직접 확인해 주세요.",
      matchedSignals: risks,
    };
  }

  const parsed = extractJsonObject(rawModelOutput);
  if (!parsed) {
    return {
      kind: "hold",
      reason: "안내문을 안전하게 정리하지 못했어요. 원문을 직접 살펴보거나 발급 기관에 문의해 주세요.",
      maskedCount,
    };
  }

  const normalizedSource = normalize(masked);
  const ambiguousDate = hasAmbiguousDate(normalizedSource);
  const fields = {} as Record<Field, GuardedField>;
  let verifiedCount = 0;

  for (const key of fieldKeys) {
    const entry = parsed[key];
    const obj = entry && typeof entry === "object" && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)
      : null;
    // The local model selects a passage. Only literal selections can be shown.
    const phrase = typeof entry === "string" ? normalize(entry) : "";
    const rawText = phrase || (typeof obj?.text === "string" ? normalize(obj.text) : "");
    const rawEvidence = phrase || (typeof obj?.evidence === "string" ? normalize(obj.evidence) : "");

    const quoteFound = rawEvidence.length >= 2 && normalizedSource.includes(rawEvidence);
    const deadlineSafe =
      key !== "deadline" ||
      (!ambiguousDate && ABSOLUTE_DATE.test(rawEvidence) &&
        numbersIn(rawText).join("-") === numbersIn(rawEvidence).join("-"));

    if (rawText && quoteFound && deadlineSafe && !detectRisk(rawText).length &&
        numbersIn(rawText).every(num => numbersIn(rawEvidence).includes(num))) {
      fields[key] = { text: rawText, evidence: rawEvidence, status: "verified" };
      verifiedCount += 1;
    } else {
      fields[key] = { text: null, evidence: null, status: "needs_confirmation" };
    }
  }

  if (verifiedCount === 0) {
    return {
      kind: "hold",
      reason: "안내문 원문과 정확히 일치하는 근거를 찾지 못했어요. 원문을 직접 확인하거나 발급 기관에 문의해 주세요.",
      maskedCount,
    };
  }

  return { kind: "ready", source: normalizedSource, fields, verifiedCount, ambiguousDate, maskedCount };
}
