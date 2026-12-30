import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Draft, InputError } from "../domain/documents";
import { cancelOcr, runOnDeviceOcr, supportsOnDeviceOcr, type OcrProgress } from "../services/ocr";
import { fileError, verifyPhoto } from "../services/photo";
import { AiAnalysisBox } from "./AiAnalysisBox";
import { Icon } from "./Artwork";
import { GlossaryBox } from "./GlossaryBox";
import { ReadAloud } from "./ReadAloud";
import { FlowSteps, SeniorProgress, type ProgressStep } from "./SeniorProgress";
import { Button, choose } from "./Shell";
import type { Send } from "./useSession";
import s from "./ui.module.css";

type Props = { input: Draft; send: Send };

export const ocrSamples = [
  { id: "health", label: "건강검진 안내문", desc: "검진 기한과 금식·신분증 준비", path: "/examples/sample-health.png" },
  { id: "tax", label: "재산세 고지서", desc: "납부 마감일과 연체료 안내", path: "/examples/sample-tax.png" },
  { id: "hospital", label: "병원 외래 예약", desc: "진료 시간과 챙길 약 봉투", path: "/examples/sample-hospital.png" },
  { id: "scam", label: "사기 의심 문자", desc: "계좌·인증 요구 위험 차단 체험", path: "/examples/sample-scam.png" },
] as const;

const MAX_CAMERA_BYTES = 20 * 1024 * 1024;

function validateMobilePhoto(files: File[]): InputError | null {
  if (!files.length) return "missing";
  if (files.length !== 1) return "format";
  const file = files[0];
  if (file.type === "image/png") return fileError(files);
  const isImage =
    file.type === "image/jpeg" ||
    file.type === "image/webp" ||
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    file.type === "";
  if (!isImage) return "format";
  if (file.size > MAX_CAMERA_BYTES) return "size";
  return null;
}

async function checkPhotoFile(file: File, previewUrl: string): Promise<InputError | null> {
  if (file.type === "image/png" || file.type === "image/jpeg") {
    return verifyPhoto(file, previewUrl);
  }
  try {
    const img = new Image();
    img.src = previewUrl;
    await img.decode();
    return "unsupported";
  } catch {
    return "decode";
  }
}

function ocrProgressInfo(progress?: OcrProgress): { title: string; reason: string; steps: ProgressStep[] } {
  const stage = progress?.stage ?? "loading";
  const loading = stage === "loading" || stage === "init";
  const detecting = stage === "detect";
  const recognizing = stage === "recognize";
  return {
    title: loading
      ? "글자 읽는 도구를 준비하고 있어요"
      : detecting
        ? "사진에서 글자 위치를 찾고 있어요"
        : "사진 속 글자를 하나씩 읽고 있어요",
    reason: loading
      ? "처음 한 번만 준비하면 다음부터는 훨씬 빨라져요. 사진은 이 기기 밖으로 나가지 않아요."
      : detecting
        ? "안내문 줄을 위에서 아래로 차례대로 살펴보고 있어요."
        : "거의 다 읽었어요. 잠시만 기다리시면 읽은 글자를 크게 보여 드릴게요.",
    steps: [
      { label: "1. 글자 읽는 도구 준비", done: !loading, active: loading },
      { label: "2. 사진에서 글자 위치 찾기", done: recognizing, active: detecting },
      { label: "3. 글자 하나씩 읽기", done: false, active: recognizing },
    ],
  };
}

export function PhotoInput({ input, send, confirm }: Props & { confirm: ReactNode }) {
  const preview = useRef<HTMLImageElement>(null);
  const sampleRequest = useRef<AbortController | null>(null);
  const autoStartRef = useRef(false);
  const generation = useRef(0);
  const reading = useRef<HTMLDivElement>(null);
  useEffect(() => () => sampleRequest.current?.abort(), []);
  const { photo, revision } = input;
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [ocrState, setOcrState] = useState<{
    revision: string;
    edit?: number;
    status: "idle" | "running" | "done" | "error";
    progress?: OcrProgress;
    text: string;
  }>({ revision, status: "idle", text: "" });

  const currentOcr = ocrState.revision === revision ? ocrState : { revision, status: "idle" as const, text: "" };

  const startOcr = useCallback(async (targetPhoto: File, targetRevision: string) => {
    const id = ++generation.current;
    setOcrState({ revision: targetRevision, status: "running", progress: { stage: "loading", percent: 0 }, text: "" });
    try {
      const result = await runOnDeviceOcr(targetPhoto, progress => {
        setOcrState(prev => (prev.revision === targetRevision && prev.status === "running" ? { ...prev, progress } : prev));
      });
      if (id !== generation.current) return;
      setOcrState({ revision: targetRevision, status: "done", text: result.text });
    } catch (error) {
      if (id !== generation.current) return;
      if (error instanceof Error && error.message === "cancelled") {
        setOcrState({ revision: targetRevision, status: "idle", text: "" });
      } else {
        setOcrState({ revision: targetRevision, status: "error", text: "" });
      }
    }
  }, []);

  useEffect(() => {
    if (!photo || !preview.current) return;
    const url = URL.createObjectURL(photo);
    const activeGeneration = generation;
    const img = preview.current;
    img.src = url;
    let active = true;
    const shouldAutoOcr = autoStartRef.current;
    autoStartRef.current = false;
    checkPhotoFile(photo, url).then(error => {
      if (!active) return;
      send({ type: "PHOTO_CHECK", revision, error });
      if (shouldAutoOcr && error === "unsupported" && supportsOnDeviceOcr()) {
        startOcr(photo, revision);
      }
    });
    return () => {
      active = false;
      activeGeneration.current++;
      cancelOcr();
      img.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [photo, revision, send, startOcr]);

  useEffect(() => {
    if (currentOcr.status !== "idle" || input.matchedPhoto === true) {
      reading.current?.scrollIntoView({ block: "start" });
    }
  }, [currentOcr.status, input.matchedPhoto]);

  function onFilePicked(fileList: FileList | null) {
    if (!fileList?.length) return;
    sampleRequest.current?.abort();
    setLoadingSample(null);
    autoStartRef.current = false;
    const files = Array.from(fileList ?? []);
    const error = validateMobilePhoto(files);
    if (error) send({ type: "INVALID", error });
    else send({ type: "PHOTO", file: files[0], revision: crypto.randomUUID() });
  }

  async function pickSample(sample: (typeof ocrSamples)[number]) {
    sampleRequest.current?.abort();
    const request = new AbortController();
    sampleRequest.current = request;
    setLoadingSample(sample.id);
    try {
      const res = await fetch(sample.path, { signal: request.signal });
      if (!res.ok) throw new Error("fetch");
      const blob = await res.blob();
      if (request.signal.aborted) return;
      const file = new File([blob], `${sample.id}.png`, { type: "image/png" });
      autoStartRef.current = true;
      send({ type: "PHOTO", file, revision: crypto.randomUUID() });
    } catch {
      if (!request.signal.aborted) send({ type: "INVALID", error: "decode" });
    } finally {
      if (!request.signal.aborted) setLoadingSample(null);
    }
  }

  const currentStep = !photo ? 0 : currentOcr.status === "done" || input.matchedPhoto ? 2 : 1;
  const tooLong = Array.from(currentOcr.text).length > 4000;
  const info = ocrProgressInfo(currentOcr.progress);

  return <>
    <p className={s.muted}>개인정보를 가리고 글자가 선명하게 보이도록 찍어 주세요.</p>
    <FlowSteps labels={["사진 선택", "글자 읽기", "내용 확인"]} current={currentStep} />

    {/* Native <label> + visually-hidden (never display:none) inputs work reliably on iOS Safari & Android WebViews. */}
    <div className={s.actions}>
      <label className={s.filePrimary}>
        <input
          type="file"
          className={s.srOnly}
          accept="image/*"
          capture="environment"
          aria-label="카메라로 안내문 찍기"
          onChange={e => { onFilePicked(e.target.files); e.target.value = ""; }}
        />
        <Icon name="photo" />
        <span>{photo ? "카메라로 다시 찍기" : "카메라로 안내문 찍기"}</span>
      </label>

      <label className={s.fileSecondary}>
        <input
          type="file"
          className={s.srOnly}
          accept="image/png,image/jpeg,image/webp,image/*"
          aria-label="앨범에서 사진 고르기"
          onChange={e => { onFilePicked(e.target.files); e.target.value = ""; }}
        />
        <Icon name="book" />
        <span>{photo ? "앨범에서 다른 사진 고르기" : "앨범에서 사진 고르기"}</span>
      </label>
    </div>

    {photo && <>
      {/* Local blob only. Never route a selected file through an optimizer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={preview} className={s.preview} alt="선택한 사진 미리보기" />
      <div ref={reading} className={s.photoWork} tabIndex={-1}>
        {input.checking ? <p role="status">사진을 확인하고 있어요.</p> : input.matchedPhoto ? <>
          <p role="status">제공된 연습용 사진과 일치해요.</p>
          {confirm}
        </> : !supportsOnDeviceOcr() ? <>
          <p role="alert" className={s.warning}>이 브라우저에서는 사진 속 글자를 읽을 수 없어요.</p>
          <Button onClick={() => choose(send, "text")}>글자로 확인하기</Button>
        </> : currentOcr.status === "running" ? (
          <SeniorProgress title={info.title} reason={info.reason} percent={currentOcr.progress?.percent}
            steps={info.steps} stopLabel="글자 읽기 멈추기"
            onStop={() => { generation.current++; cancelOcr(); setOcrState({ revision, status: "idle", text: "" }); }} />
        ) : <>
          {currentOcr.status === "idle" && <p role="status">사진을 잘 불러왔어요</p>}
          {currentOcr.status === "error" && <p role="alert" className={s.warning}>글자를 읽지 못했어요. 밝은 곳에서 다시 찍거나 글자를 직접 넣어 주세요.</p>}
          {currentOcr.status === "done" && <>
            <label className={s.label}>
              사진에서 읽은 글자
              <textarea rows={5} value={currentOcr.text} autoComplete="off" spellCheck={false}
                autoCorrect="off" autoCapitalize="none" aria-describedby="photo-hint"
                onChange={e => setOcrState({ revision, status: "done", text: e.target.value, edit: (ocrState.edit ?? 0) + 1 })} />
            </label>
            <p className={s.muted} id="photo-hint">원본과 비교하고 틀린 글자를 고쳐 주세요.</p>
            {!currentOcr.text.trim() ? <p className={s.warning} role="alert">읽은 글자가 없어요. 다시 읽거나 위에 글자를 넣으세요.</p>
              : tooLong ? <p className={s.warning} role="alert">글자를 4,000자 이하로 줄여 주세요.</p> : <>
                <AiAnalysisBox key={ocrState.edit ?? 0} text={currentOcr.text} method="photo" />
                <ReadAloud text={currentOcr.text} label="읽은 글자 소리로 듣기" />
                <GlossaryBox source={currentOcr.text} />
              </>}
          </>}
          <Button variant={currentOcr.status === "done" ? "plain" : "primary"} onClick={() => startOcr(photo, revision)}>
            <Icon name="text" />{currentOcr.status === "done" ? "사진 속 글자 다시 읽기" : "사진 속 글자 읽어 주기"}
          </Button>
          {currentOcr.status === "error" && <Button onClick={() => choose(send, "text")}>글자로 확인하기</Button>}
        </>}
      </div>
    </>}

    <section className={s.actions} aria-labelledby="sample-ocr-title">
      <h2 id="sample-ocr-title">예시 사진으로 연습하기</h2>
      <p className={s.muted}>가상 안내문을 고르면 글자를 바로 읽어요.</p>
      <div className={s.samples}>
        {ocrSamples.map(sample => (
          <button
            key={sample.id}
            type="button"
            className={s.sample}
            disabled={loadingSample !== null}
            onClick={() => pickSample(sample)}
          >
            <strong>{sample.label}</strong>
            {loadingSample === sample.id ? <span role="status">불러오는 중…</span> : <Icon name="next" />}
          </button>
        ))}
      </div>
      <details className={s.disclosure}>
        <summary>예시 사진 내려받기</summary>
        <div className={s.actions}>
          {ocrSamples.map(sample => (
            <a key={sample.id} href={sample.path} download>{sample.label} 사진 내려받기</a>
          ))}
          <a href="/examples/synthetic-notice.png" download>기본 연습용 안내문 사진 내려받기</a>
        </div>
      </details>
    </section>
  </>;
}
