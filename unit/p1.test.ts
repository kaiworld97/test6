import { expect, test } from "vitest";
import { fieldKeys, normalize } from "../src/domain/documents";
import { findGlossaryTerms, glossaryEntries } from "../src/domain/glossary";
import { noticeSentences, practiceLibrary } from "../src/domain/practice-library";
import { scamDrills } from "../src/domain/scam-drills";
import { pickLocalKoreanVoice, splitForSpeech } from "../src/services/speech";

const forbiddenContact = /https?:\/\/|www\.|\.go\.kr|\.or\.kr|\.com|010-\d|\b\d{2,3}-\d{3,4}-\d{4}\b|\b1[568]\d{2}-\d{4}\b/i;

test("P1 practice library has 9 synthetic notices with exact quotes, quiz targets, and no real contacts", () => {
  expect(practiceLibrary).toHaveLength(9);
  const ids = new Set(practiceLibrary.map(n => n.id));
  expect(ids.size).toBe(9);
  for (const notice of practiceLibrary) {
    expect(notice.synthetic).toBe(true);
    const normalized = normalize(notice.source);
    expect(normalized).not.toMatch(forbiddenContact);
    for (const key of fieldKeys) {
      const field = notice.fields[key];
      expect(field.text.length).toBeGreaterThan(0);
      expect(normalized).toContain(field.evidence);
    }
    const sentences = noticeSentences(notice.source);
    expect(sentences.length).toBeGreaterThanOrEqual(3);
    const quizEvidence = notice.fields[notice.quiz.field].evidence;
    expect(sentences.some(line => line.includes(quizEvidence))).toBe(true);
    expect(Object.values(notice.actionCard).join(" ")).not.toMatch(forbiddenContact);
  }
});

test("P1 scam drills have 4 synthetic pairs, one suspicious card, one correct clue, and no real contacts", () => {
  expect(scamDrills).toHaveLength(4);
  for (const drill of scamDrills) {
    const suspicious = drill.cards.filter(card => card.suspicious);
    expect(suspicious).toHaveLength(1);
    expect(suspicious[0].id).toBe(drill.suspiciousCardId);
    expect(drill.clueOptions.filter(option => option.correct)).toHaveLength(1);
    const combined = [
      drill.title, drill.summary, drill.explanation, drill.safeAction,
      ...drill.cards.map(c => c.heading + " " + c.body),
      ...drill.clueOptions.map(o => o.label),
    ].join(" ");
    expect(combined).not.toMatch(forbiddenContact);
  }
});

test("P1 glossary matches administrative terms in synthetic notices", () => {
  expect(glossaryEntries.length).toBeGreaterThanOrEqual(15);
  const terms = findGlossaryTerms(practiceLibrary[0].source).map(e => e.term);
  expect(terms).toEqual(expect.arrayContaining(["생활문해", "주민센터", "신분증"]));
  const taxTerms = findGlossaryTerms(practiceLibrary[2].source).map(e => e.term);
  expect(taxTerms).toEqual(expect.arrayContaining(["납부", "자동이체", "기한 경과", "연체료"]));
});

test("P1 local TTS rejects cloud voices and selects only localService Korean voices", () => {
  expect(pickLocalKoreanVoice([
    { lang: "ko-KR", localService: false, default: true },
    { lang: "en-US", localService: true, default: true },
  ])).toBeNull();

  const localDefault = { lang: "ko-KR", localService: true, default: true };
  const localOther = { lang: "ko-KR", localService: true, default: false };
  expect(pickLocalKoreanVoice([
    { lang: "ko-KR", localService: false, default: true },
    localOther,
    localDefault,
  ])).toBe(localDefault);

  expect(pickLocalKoreanVoice([localOther])).toBe(localOther);
  expect(splitForSpeech("첫 문장입니다. 둘째 문장입니다!\n셋째 문장?")).toEqual([
    "첫 문장입니다.",
    "둘째 문장입니다!",
    "셋째 문장?",
  ]);
});
