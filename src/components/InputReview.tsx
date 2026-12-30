import { useRef, useState } from "react";
import { matchText, isMainScenario, labels, mainScenarios, practiceText, type Draft, type Scenario } from "../domain/documents";
import { AiAnalysisBox } from "./AiAnalysisBox";
import { Icon } from "./Artwork";
import { GlossaryBox } from "./GlossaryBox";
import { PhotoInput } from "./PhotoInput";
import { ReadAloud } from "./ReadAloud";
import { Button, Title } from "./Shell";
import type { Send } from "./useSession";
import s from "./ui.module.css";

type Props = { input: Draft; send: Send };

function Option({ id, input, send }: Props & { id: Scenario }) {
  const description = isMainScenario(id) ? mainScenarios[id] : null;
  return <label className={s.option}>
    <input type="radio" name="scenario" value={id} checked={input.scenario === id}
      aria-labelledby={"scenario-" + id} aria-describedby={description ? "scenario-" + id + "-desc" : undefined}
      onChange={() => send({ type: "EXAMPLE", scenario: id, revision: crypto.randomUUID() })} />
    <span>
      <strong id={"scenario-" + id}>{labels[id]}</strong>
      {description && <span id={"scenario-" + id + "-desc"}>{description}</span>}
    </span>
  </label>;
}

function Examples({ input, send }: Props) {
  const all = Object.keys(labels) as Scenario[];
  const others = all.filter(id => !isMainScenario(id));
  return <div role="radiogroup" aria-labelledby="scenario-legend" className={s.options}>
    <h2 id="scenario-legend">연습할 안내문 고르기</h2>
    {all.filter(isMainScenario).map(id => <Option key={id} id={id} input={input} send={send} />)}
    <details className={s.disclosure} open={!isMainScenario(input.scenario) || undefined}>
      <summary>문제가 생겼을 때도 연습해 보기</summary>
      <div className={s.options}>
        {others.map(id => <Option key={id} id={id} input={input} send={send} />)}
      </div>
    </details>
  </div>;
}

export function InputReview({ input, send }: Props) {
  const count = Array.from(input.text).length;
  const empty = !input.text.trim();
  const fixture = input.method === "text" && matchText(input.text);
  const [prompt, setPrompt] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const error = count > 4000 ? "글자는 4,000자까지 입력할 수 있어요. 내용을 줄여 주세요." :
    prompt && empty ? "글자를 넣거나 아래에서 예제 글자를 골라 주세요." : null;

  function submit() {
    if (input.method === "text" && (empty || error)) {
      setPrompt(true);
      editor.current?.focus();
      return;
    }
    if (!input.consent) send({ type: "CONFIRM" });
    send({ type: "SUBMIT", requestId: crypto.randomUUID(), attemptId: crypto.randomUUID() });
  }

  const confirm = <Button variant="primary" disabled={input.checking} onClick={submit}>이 안내문으로 확인하기</Button>;
  return <>
    <Title>{input.method === "photo" ? "안내문 사진으로 확인하기" : input.method === "text" ? "안내문 글자로 확인하기" : "안내문을 확인해 주세요"}</Title>
    {input.interrupted && <div role="alert" className={s.warning}>
      <strong>AI 정리 중에 화면이 다시 열렸어요.</strong>
      <p>개인정보 보호를 위해 원본은 저장하지 않아요. {input.method === "photo" ? "사진을 다시 골라" : "글을 다시 넣어"} 주세요. 모델을 받지 않고 바로 확인할 수 있어요.</p>
    </div>}
    {input.method === "practice" && <>
      <p className={s.muted}>가상 안내문으로 연습해요. 개인정보는 넣지 마세요.</p>
      <Examples input={input} send={send} />
      <section className={s.card} aria-label="미리보기"><h2>연습용 안내문</h2><p className={s.source}>{input.text}</p></section>
      {confirm}
    </>}
    {input.method === "text" && <>
      <div className={s.actions}>
        <p className={s.muted}>주민번호, 계좌번호 등 개인정보는 빼고 안내문을 붙여 넣으세요.</p>
        <label className={s.label}>
          <span className={s.editorHead}>안내문 글자 입력<span id="length" aria-hidden="true">{count.toLocaleString("ko-KR")} / 4,000자</span></span>
          <textarea ref={editor} autoComplete="off" spellCheck={false} autoCorrect="off" autoCapitalize="none" rows={5}
            aria-invalid={!!error} aria-describedby={error ? "length input-error" : "length"} value={input.text} placeholder="여기에 글자를 붙여 넣으세요."
            onChange={e => {
              setPrompt(false);
              send({ type: "EDIT", text: e.target.value, revision: crypto.randomUUID() });
            }} />
        </label>
        {error && <div id="input-error" className={s.warning} role="alert">{error}</div>}
        {empty && <Button onClick={() => {
          setPrompt(false);
          send({ type: "EDIT", text: practiceText("NORMAL"), revision: crypto.randomUUID() });
          editor.current?.focus();
        }}>예제 글자 넣기</Button>}
        {fixture && <p className={s.helper}>등록된 연습 예제예요. AI 모델 없이 확인해요.</p>}
        {(empty || fixture || error) ? confirm : <AiAnalysisBox key={input.revision} text={input.text} method="text" />}
      </div>
      {!empty && !error && <>
        <ReadAloud text={input.text} label="입력한 글자 소리로 듣기" />
        <GlossaryBox source={input.text} />
      </>}
    </>}
    {input.method === "photo" && <PhotoInput input={input} send={send} confirm={confirm} />}
    <Button variant="plain" onClick={() => send({ type: "BACK" })}><Icon name="back" />처음으로 돌아가기</Button>
  </>;
}
