import { detectRisk, hasAmbiguousDate, maskPii, type AiAnalysisOutcome, type GuardedField } from "./ai-guard";
import { normalize } from "./documents";

// Direct quotations only. This reading aid never enters the approved practice result flow.
export function quickRead(text: string): AiAnalysisOutcome {
  const { masked, count: maskedCount } = maskPii(text);
  const risks = detectRisk(masked);
  if (risks.length) return {
    kind: "risk", matchedSignals: risks,
    reason: "계좌나 인증 정보를 보내거나 링크를 누르지 마세요. 평소 이용하던 방법으로 기관에 직접 확인해 주세요.",
  };

  const source = normalize(masked);
  const lines = masked.split(/\r?\n|(?<=[.!?。])\s+/u).map(normalize).filter(Boolean);
  // OCR often breaks a single instruction across two lines, e.g. "가까운 / 병원에 방문".
  const sentences = lines.filter(line => !/^가상\s*(?:시험용|예시)/u.test(line))
    .reduce<string[]>((items, line) => {
      const previous = items.at(-1);
      if (previous && /(?:가까운|준비하여|가지고|챙겨|제출할|대상자에게|태어난|어르신|[을를])$/u.test(previous)
          && source.includes(previous + " " + line)) {
        items[items.length - 1] = previous + " " + line;
      } else {
        items.push(line);
      }
      return items;
    }, []);
  const ambiguousDate = hasAmbiguousDate(source);
  function quote(line?: string): GuardedField {
    return line && source.includes(line)
      ? { status: "verified", text: line, evidence: line }
      : { status: "needs_confirmation", text: null, evidence: null };
  }
  const dates = sentences.filter(line => /\d+\s*(?:년|월|일|시|[./-]\s*\d+)/u.test(line));
  const deadline = dates.find(line => /기한|마감|까지/u.test(line)) ?? dates.find(line => /일시|기간|예약일/u.test(line));
  const fields = {
    purpose: quote(sentences.find(line => /안내|모집|알림|공지|고지|신청을 받/u.test(line))),
    audience: quote(sentences.find(line => /대상|주민(?!센터)|여러분|해당자|분들|어르신|에게|께(?:\s|$)|세 이상/u.test(line))),
    deadline: quote(!ambiguousDate && deadline && !hasAmbiguousDate(deadline) ? deadline : undefined),
    action: quote(sentences.find(line => /준비|지참|챙겨|가지고|제출|주세요|바랍니다|해야|방문해|납부해|해 주시기/u.test(line))),
  };
  const verifiedCount = Object.values(fields).filter(field => field.evidence).length;
  if (!verifiedCount) return {
    kind: "hold", maskedCount, reason: "대상이나 기한, 할 일을 나타내는 문장을 찾지 못했어요. 위 입력칸에 안내문 전체가 있는지 확인해 주세요.",
  };
  return { kind: "ready", fields, verifiedCount, maskedCount, source, ambiguousDate };
}
