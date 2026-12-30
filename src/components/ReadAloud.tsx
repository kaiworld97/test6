import { useEffect, useState } from "react";
import { getLocalKoreanVoice, speakText, stopSpeaking, supportsPulipTts, type SpeechStatus } from "../services/speech";
import { Icon } from "./Artwork";
import { Button } from "./Shell";
import s from "./ui.module.css";

/**
 * In-browser local Korean speech button powered by PulipTTS (Pulip voice, Apache-2.0).
 * Explains clearly to seniors why the first run takes a few seconds and keeps all text local.
 */
export function ReadAloud({ text, label = "안내문 소리로 듣기" }: { text: string; label?: string }) {
  const [available, setAvailable] = useState(false);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const check = () => setAvailable(supportsPulipTts() || getLocalKoreanVoice() !== null);
    check();
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.addEventListener?.("voiceschanged", check);
    return () => {
      synth.removeEventListener?.("voiceschanged", check);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [text]);

  if (!available) return null;

  const active = status === "loading" || status === "playing";

  function toggle() {
    if (active) {
      stopSpeaking();
      setStatus("idle");
      return;
    }
    setProgress(0);
    speakText(text, update => {
      setStatus(update.status);
      if (typeof update.progress === "number") setProgress(update.progress);
    });
  }

  return <>
    <Button pressed={active} onClick={toggle}>
      <Icon name="sound" />
      {status === "loading"
        ? `목소리 준비 중… (${progress}%)`
        : status === "playing"
          ? "읽기 멈추기"
          : label}
    </Button>
    {status === "loading" && (
      <div role="status" aria-live="polite" className={s.progressPanel}>
        <div className={s.progressHead}>
          <span className={s.spinner} aria-hidden="true" />
          <strong>목소리를 준비하고 있어요 ({progress}%)</strong>
        </div>
        <progress className={s.meter} value={progress} max={100} aria-label="목소리 준비 진행률" />
        <p className={s.progressReason}>
          처음 한 번만 준비하면 다음부터는 바로 읽어 드려요. 안내문 글자는 기기 밖으로 나가지 않아요.
        </p>
      </div>
    )}
    {status === "playing" && (
      <p role="status" aria-live="polite" className={s.muted}>
        지금 소리 내어 읽고 있어요. 멈추려면 위 버튼을 눌러 주세요.
      </p>
    )}
    {status === "error" && (
      <p role="alert" className={s.warning}>
        지금은 소리로 읽지 못했어요. 글자로 확인해 주세요.
      </p>
    )}
  </>;
}
