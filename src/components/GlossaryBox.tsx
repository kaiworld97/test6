import { useState } from "react";
import { findGlossaryTerms } from "../domain/glossary";
import s from "./ui.module.css";

/** Static offline glossary chips for administrative terms found in a notice. */
export function GlossaryBox({ source }: { source: string }) {
  const entries = findGlossaryTerms(source);
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  if (entries.length === 0) return null;
  const active = entries.find(item => item.term === openTerm) ?? null;

  return (
    <div className={s.glossary} aria-label="어려운 말 알아보기">
      <p className={s.glossaryTitle}>어려운 말을 눌러 쉬운 뜻을 보세요</p>
      <div className={s.chips}>
        {entries.map(entry => {
          const expanded = active?.term === entry.term;
          return (
            <button
              key={entry.term}
              type="button"
              className={s.chip}
              aria-expanded={expanded}
              onClick={() => setOpenTerm(expanded ? null : entry.term)}
            >
              {entry.term}
            </button>
          );
        })}
      </div>
      {active && (
        <div className={s.meaning} role="region" aria-label={`${active.term} 뜻`}>
          <strong>{active.term}</strong>
          <p>{active.meaning}</p>
        </div>
      )}
    </div>
  );
}
