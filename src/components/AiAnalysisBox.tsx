import { useEffect, useRef, useState } from "react";
import type { AiAnalysisOutcome } from "../domain/ai-guard";
import { fields, fieldKeys, type Field } from "../domain/documents";
import { quickRead } from "../domain/quick-read";
import {
  clearLocalLlmCache, modelCacheState, type ModelCache, localLlmInterpreter, supportsLocalLlm, type LlmProgress,
} from "../services/local-llm";
import { stopSpeaking } from "../services/speech";
import { ActionCardModal } from "./ActionCard";
import { Icon } from "./Artwork";
import { ReadAloud } from "./ReadAloud";
import { Button } from "./Shell";
import s from "./ui.module.css";

type Props = { text: string; method: "photo" | "text" };
type Ready = Extract<AiAnalysisOutcome, { kind: "ready" }>;

function Reading({ result, ai }: { result: Ready; ai: boolean }) {
  const [selected, setSelected] = useState<Field | null>(null);
  const [showCard, setShowCard] = useState(false);
  const quote = selected && result.fields[selected].evidence;
  const start = quote ? result.source.indexOf(quote) : -1;
  return <>
    <p className={s.muted}>{ai ? "AI가 원문에서 고른 구절이에요. 항목을 눌러 앞뒤 조건을 확인하세요." : "관련 단어가 있는 문장을 골랐어요. 항목을 누르면 원문에서 볼 수 있어요."}</p>
    {result.maskedCount > 0 && <p>개인정보로 보이는 숫자 {result.maskedCount}곳은 자동으로 가렸어요.</p>}
    {result.ambiguousDate && <p className={s.warning}>정확한 날짜를 알 수 없어요. 기한은 기관에 직접 확인해 주세요.</p>}
    <div className={s.fields}>
      {fieldKeys.map(key => {
        const item = result.fields[key];
        const verified = item.status === "verified" && !!item.text;
        return <div className={s.actions} key={key}>
          <button type="button" className={s.field} disabled={!verified}
            aria-expanded={verified ? selected === key : undefined}
            onClick={() => setSelected(selected === key ? null : key)}>
            <span>{fields[key]}</span>
            <strong>{verified ? item.text : "원문에서 직접 확인해 주세요"}</strong>
            <span className={s.read}>{verified ? (selected === key ? "원문 접기" : "원문에서 보기") : "미확인"}</span>
          </button>
          {selected === key && quote && start >= 0 && <div className={s.meaning}>
            <strong>{fields[key]} · 원문</strong>
            <p className={s.source}>{result.source.slice(0, start)}<mark>{quote}</mark>{result.source.slice(start + quote.length)}</p>
          </div>}
        </div>;
      })}
    </div>
    <Button onClick={() => setShowCard(true)}><Icon name="card" />큰 글씨 할 일 카드 보기</Button>
    <ReadAloud text={fieldKeys.map(key => fields[key] + ". " + (result.fields[key].text ?? "원문에서 직접 확인해 주세요")).join(" ")}
      label="정리한 내용 소리로 듣기" />
    {showCard && <ActionCardModal reference data={{
      place: "참고용 · 원본 안내문과 비교하세요",
      what: result.fields.purpose.text ?? "원문에서 직접 확인해 주세요",
      when: result.fields.deadline.text ?? "기관에 직접 확인해 주세요",
      bring: result.fields.action.text ?? "원문에서 직접 확인해 주세요",
    }} onClose={() => setShowCard(false)} />}
  </>;
}

// Parent keys this component by input revision so edits always dispose of active work and old results.
export function AiAnalysisBox({ text, method }: Props) {
  const [basic, setBasic] = useState<AiAnalysisOutcome | null>(null);
  const [ai, setAi] = useState<Ready | null>(null);
  const [progress, setProgress] = useState<LlmProgress | null>(null);
  const [notice, setNotice] = useState("");
  const [cache, setCache] = useState<ModelCache>("empty");
  const cached = cache === "ready";
  const [attempts, setAttempts] = useState(0);
  const loadId = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const active = loadId;
    return () => {
      active.current++;
      localLlmInterpreter.cancel();
    };
  }, []);

  useEffect(() => {
    if (basic) heading.current?.focus();
  }, [basic, ai]);

  const ready = ai ?? (basic?.kind === "ready" ? basic : null);
  const supported = supportsLocalLlm() && typeof caches !== "undefined";

  function read() {
    setBasic(quickRead(text));
    void modelCacheState().then(setCache);
  }

  async function analyze() {
    if (progress || attempts >= 2) return;
    const id = ++loadId.current;
    stopSpeaking();
    setNotice("");
    setProgress({ stage: "loading" });
    setAttempts(attempts + 1);
    try {
      const result = await localLlmInterpreter.analyze(text, method, setProgress);
      if (id !== loadId.current) return;
      if (result.kind === "ready") setAi(result);
      else setNotice("AI가 원문과 일치하는 정리를 만들지 못했어요. 입력한 글과 원문 확인은 그대로 이용할 수 있어요.");
    } catch (error) {
      if (id !== loadId.current) return;
      const reason = error instanceof Error && error.message === "timeout" ? "시간이 오래 걸려 AI 정리를 멈췄어요." :
        error instanceof Error && error.message === "storage" ? "모델을 저장할 공간이 부족해요." : "AI를 실행하지 못했어요.";
      setNotice(reason + " 입력한 글은 그대로예요. 원문을 확인해 주세요.");
    } finally {
      if (id === loadId.current) {
        setProgress(null);
        void modelCacheState().then(setCache);
      }
    }
  }

  function stop() {
    loadId.current++;
    localLlmInterpreter.cancel();
    setProgress(null);
    setAttempts(0);
    setNotice("AI 정리를 멈췄어요. 입력한 글은 그대로예요.");
    void modelCacheState().then(setCache);
  }

  async function removeCache() {
    const removed = await clearLocalLlmCache();
    setCache(await modelCacheState());
    setNotice(removed ? "기기에 받아 둔 AI 모델을 지웠어요." : "저장된 AI 모델을 지우지 못했어요.");
  }

  if (!basic) return <div className={s.actions}>
    <Button variant="primary" onClick={read}><Icon name="book" />쉬운 말로 정리하기</Button>
    <p className={s.helper}>AI 모델을 받지 않고 원문에서 바로 찾아요.</p>
  </div>;

  const risk = basic.kind === "risk";
  const loading = progress?.stage === "loading";
  return <section className={s.actions} aria-labelledby="reading-title">
    <h2 id="reading-title" ref={heading} tabIndex={-1} className={s.readingTitle}>
      {risk ? "여기서 확인하지 않는 것이 안전해요." : ai ? "AI 정리 · 참고용" : "원문에서 찾은 문장 · 참고용"}
    </h2>
    {basic.kind !== "ready" && !ai && <p role="alert" className={s.warning}>{basic.reason}</p>}
    {!risk && !ai && supported && <div className={s.actions}>
      {progress ? <div className={s.progressPanel}>
        <strong role="status">{loading ? (cached ? "저장된 AI 모델을 읽고 있어요" : "AI 모델을 내려받고 있어요") :
          progress.stage === "initializing" ? "이 기기에서 AI를 준비하고 있어요" : "AI가 안내문을 정리하고 있어요"}</strong>
        {loading && progress.percent !== undefined && <div className={s.download}>
          <progress className={s.meter} value={progress.percent} max={100} aria-label="모델 준비 진행률" />
          <strong>{progress.percent}%</strong>
        </div>}
        <p>아래에서 원문을 계속 볼 수 있어요.</p>
        <Button onClick={stop}>정리 멈추기</Button>
      </div> : attempts < 2 && <details className={s.disclosure} open={attempts > 0 || undefined}>
        <summary>AI로 더 짧게 정리하기</summary>
        <div className={s.actions}>
          <p>{cached ? "저장된 모델이 있어요. 필요한 파일이 다르면 추가로 받을 수 있어요." : "처음에 최대 약 635MB를 받아요. 와이파이에 연결한 뒤 시작하세요."} 글은 이 기기 안에서만 처리해요.</p>
          <Button onClick={analyze}>{attempts ? "AI 다시 시도하기 (1회)" : cached ? "AI 정리 시작하기" : "모델 받고 AI 정리하기"}</Button>
        </div>
      </details>}
    </div>}
    {!risk && !supported && <p className={s.muted}>메모리를 아끼기 위해 이 기기에서는 원문 찾기만 사용해요.</p>}
    {notice && <p role="status" className={s.warning}>{notice}</p>}
    {ai && <Button onClick={() => setAi(null)}>원문 문장으로 돌아가기</Button>}
    {ready && <Reading result={ready} ai={!!ai} key={ai ? "model" : "basic"} />}
    {!progress && cache !== "empty" && <Button variant="plain" onClick={removeCache}>저장된 AI 모델 지우기</Button>}
  </section>;
}
