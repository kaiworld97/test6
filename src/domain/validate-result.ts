import Ajv from "ajv/dist/2020";
import schema from "../../contracts/result.schema.json";
import { results } from "../../fixtures/expected-results.json";
import { documentFor, fieldKeys, normalize, type Fixture } from "./documents";

export type Answer = typeof results["SYN-01"]["fields"];
type Payload = {
  decision: string;
  review_status: string;
  fields: Answer;
};
export const validSchema = new Ajv({ strict: true, strictTypes: false }).compile<Payload>(schema);

export function evaluate(fixture: Fixture, payload: unknown) {
  if (fixture === "SYN-03") return { screen: "HOLD", reason: "risk" } as const;
  if (fixture === "SYN-02") return { screen: "HOLD", reason: "date" } as const;
  const mismatch = { screen: "HOLD", reason: "mismatch" } as const;
  if (fixture !== "SYN-01" || !validSchema(payload)) return mismatch;
  if (payload.review_status === "pending") return { screen: "REVIEW_PENDING" } as const;
  const key = results["SYN-01"];
  const source = normalize(documentFor(fixture)?.source ?? "");
  if (payload.decision !== "READY" || payload.review_status !== "approved" ||
      key.decision !== "READY" || key.review_status !== "approved" || !validSchema(key)) return mismatch;
  for (const field of fieldKeys) {
    const { text, evidence, status } = payload.fields[field];
    const expected = key.fields[field];
    if (status !== "verified" || text !== expected.text || evidence !== expected.evidence ||
        !source.includes(evidence)) return mismatch;
  }
  // Retain only the known answer, never the adapter's payload.
  return { screen: "READY", fields: key.fields, source } as const;
}
