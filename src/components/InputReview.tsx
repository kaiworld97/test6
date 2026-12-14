import { useEffect, useRef } from "react";
import { errors, labels, practiceText, type Draft, type Scenario } from "../domain/documents";
import { fileError, verifyPhoto } from "../services/photo";
import { Icon } from "./Artwork";
import { Button, choose, Title } from "./Shell";
import type { Send } from "./useSession";
import s from "./ui.module.css";

type Props = { input: Draft; send: Send };

function Photo({ input, send }: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLImageElement>(null);
  const { photo, revision } = input;
  useEffect(() => {
    if (!photo || !preview.current) return;
    const url = URL.createObjectURL(photo);
    const img = preview.current;
    img.src = url;
    let active = true;
    verifyPhoto(photo, url).then(error => {
      if (active) send({ type: "PHOTO_CHECK", revision, error });
    });
    return () => {
      active = false;
      img.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [photo, revision, send]);

  return <>
    <p>이 기기에서만 미리 봐요. 아래 연습용 사진을 그대로 사용해 주세요. 다른 사진 속 글자는 읽지 못해요.</p>
    <a href="/examples/synthetic-notice.png" download>연습용 사진 내려받기</a>
    <input ref={picker} type="file" hidden aria-label="연습용 사진" accept="image/png,image/jpeg" onChange={e => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = "";
      const error = fileError(files);
      if (error) send({ type: "INVALID", error });
      else send({ type: "PHOTO", file: files[0], revision: crypto.randomUUID() });
    }} />
    <Button onClick={() => {
      try { picker.current?.click(); }
      catch { send({ type: "INVALID", error: "permission" }); }
    }}><Icon name="photo" />{photo ? "사진 다시 선택하기" : "사진 한 장 선택하기"}</Button>
    {photo && <>
      {/* Local blob only. Never route a selected file through an optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={preview} className={s.preview} alt="선택한 사진 미리보기" />
      {input.matchedPhoto === false
        ? <div role="alert" className={s.warning}><strong>안내문을 다시 확인해 주세요.</strong> {errors.unsupported}</div>
        : <p role="status">{input.checking ? "사진을 확인하고 있어요." : "제공된 연습용 사진과 일치해요."}</p>}
    </>}
  </>;
}

export function InputReview({ input, send }: Props) {
  return <>
    <Title>안내문을 확인해 주세요</Title>
    <p className={s.muted}>실제 개인정보는 넣지 마세요. 등록된 가상 안내문만 연습할 수 있어요.</p>
    {input.method === "practice" && <>
      <label className={s.label}>연습용 예제
        <select value={input.scenario} onChange={e => send({ type: "EXAMPLE", scenario: e.target.value as Scenario, revision: crypto.randomUUID() })}>
          {Object.entries(labels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <section className={s.card} aria-label="미리보기"><h2>연습용 원문</h2><p className={s.source}>{input.text}</p></section>
    </>}
    {input.method === "text" && <>
      <label className={s.label}>안내문 글자 입력
        <textarea autoComplete="off" spellCheck={false} autoCorrect="off" autoCapitalize="none" rows={6}
          value={input.text} aria-describedby="length" placeholder="연습용 글자를 여기에 붙여 넣으세요."
          onChange={e => send({ type: "EDIT", text: e.target.value, revision: crypto.randomUUID() })} />
      </label>
      <p id="length" className={s.muted}>{Array.from(input.text).length.toLocaleString("ko-KR")} / 4,000자</p>
      <Button onClick={() => send({ type: "EDIT", text: practiceText("NORMAL"), revision: crypto.randomUUID() })}>예제 글자 넣기</Button>
    </>}
    {input.method === "photo" && <Photo input={input} send={send} />}
    {input.matchedPhoto === false ? <>
      <Button onClick={() => choose(send, "text")}>글자로 확인하기</Button>
      <Button onClick={() => choose(send, "practice")}>연습용 안내문 보기</Button>
    </> : <div className={s.actions}>
      <Button pressed={input.consent} disabled={input.checking} onClick={() => send({ type: "CONFIRM" })}>
        <span className={s.tick}>{input.consent && <Icon name="check" />}</span>
        {input.consent ? "1. 연습 자료 확인했어요" : "1. 연습 자료 확인하기"}
      </Button>
      <Button variant="primary" disabled={!input.consent} onClick={() => send({
        type: "SUBMIT", requestId: crypto.randomUUID(), attemptId: crypto.randomUUID(),
      })}>2. 안내문 확인하기</Button>
    </div>}
    {input.method === "practice" && <Button pressed={input.scenario === "TRANSIENT_FAILURE"} onClick={() => send({
      type: "EXAMPLE", scenario: input.scenario === "TRANSIENT_FAILURE" ? "NORMAL" : "TRANSIENT_FAILURE",
      revision: crypto.randomUUID(),
    })}>{input.scenario === "TRANSIENT_FAILURE" ? "정상 예제로 돌아가기" : "연결 오류 체험하기"}</Button>}
    <Button variant="plain" onClick={() => send({ type: "BACK" })}><Icon name="back" />처음으로 돌아가기</Button>
  </>;
}
