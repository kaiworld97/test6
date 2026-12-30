import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import mark from "../../app/icon.svg";
import type { Method } from "../domain/documents";
import { practiceLibrary } from "../domain/practice-library";
import { scamDrills } from "../domain/scam-drills";
import { stopSpeaking } from "../services/speech";
import type { Send } from "./useSession";
import { Icon, NoticeDrawing } from "./Artwork";
import s from "./ui.module.css";

export type TextSize = "normal" | "large" | "xlarge";
const sizeLabels: Record<TextSize, string> = { normal: "보통", large: "크게", xlarge: "아주 크게" };
const nextSize: Record<TextSize, TextSize> = { normal: "large", large: "xlarge", xlarge: "normal" };

export function Shell({ children, screen, textSize, onTextSize }: {
  children: ReactNode;
  screen: string;
  textSize: TextSize;
  onTextSize: (next: TextSize) => void;
}) {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    stopSpeaking();
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [screen]);
  return <div className={s.shell} data-text-size={textSize}>
    <header className={s.header}>
      <span className={s.brand}><Image src={mark} width={35} height={35} alt="" priority />쉬운생활</span>
      <div className={s.headerTools}>
        {screen !== "HOME" && <span className={s.mode}>{screen === "INPUT:text" || screen === "INPUT:photo" ? "참고용" : "연습용"}</span>}
        <button
          type="button"
          className={s.sizeBtn}
          aria-label={`글자 ${sizeLabels[textSize]} · 크기 바꾸기`}
          onClick={() => onTextSize(nextSize[textSize])}
        >
          글자 {sizeLabels[textSize]}
        </button>
      </div>
    </header>
    <main ref={main} className={s.main}>{children}</main>
  </div>;
}

export function Title({ children }: { children: ReactNode }) {
  return <h1 tabIndex={-1}>{children}</h1>;
}

export function Button({ children, onClick, variant = "secondary", disabled, pressed }: {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "plain";
  disabled?: boolean;
  pressed?: boolean;
}) {
  return <button type="button" className={s[variant]} disabled={disabled} aria-pressed={pressed} onClick={onClick}>{children}</button>;
}

export function choose(send: Send, method: Method) {
  send({ type: "SELECT", method, sessionId: crypto.randomUUID(), revision: crypto.randomUUID() });
}

export function Home({ send, onOpenCoach, onOpenScam, completedNotices, completedScams }: {
  send: Send;
  onOpenCoach: () => void;
  onOpenScam: () => void;
  completedNotices: number;
  completedScams: number;
}) {
  const hasProgress = completedNotices > 0 || completedScams > 0;
  return <div className={s.home}>
    <NoticeDrawing />
    <Title>안내문을 이해해 볼까요?</Title>
    <p>누가, 언제까지, 무엇을 해야 하는지<br />안내문에서 함께 찾아봐요.</p>
    <div className={s.choices}>
      <Button variant="primary" onClick={() => choose(send, "photo")}>
        <Icon name="photo" />
        <span className={s.choiceText}>
          <strong>사진으로 확인하기</strong>
          <span>카메라 또는 앨범</span>
        </span>
        <Icon name="next" />
      </Button>
      <Button onClick={() => choose(send, "text")}>
        <Icon name="text" />
        <span className={s.choiceText}>
          <strong>글자로 확인하기</strong>
          <span>문자·카톡 붙여넣기</span>
        </span>
        <Icon name="next" />
      </Button>
    </div>
    <div className={s.safety}><Icon name="shield" /><p>이 기기에서만 읽어요.<br />개인정보는 넣지 마세요.</p></div>
    {hasProgress && (
      <div className={s.progress} role="status">
        오늘 연습 · 안내문 {completedNotices}/{practiceLibrary.length} · 사기 구별 {completedScams}/{scamDrills.length}
        <span>(새로고침하면 초기화돼요)</span>
      </div>
    )}
    <details className={`${s.disclosure} ${s.practiceBox}`}>
      <summary>처음이신가요? 예제로 연습하기</summary>
      <div className={s.actions}>
        <Button onClick={() => choose(send, "practice")}><Icon name="book" />연습 시작하기</Button>
        <Button onClick={onOpenCoach}><Icon name="card" />생활 안내문 9종 스스로 찾기</Button>
        <Button onClick={onOpenScam}><Icon name="shield" />사기 안내 구별 연습</Button>
      </div>
    </details>
    <Button variant="plain" onClick={() => send({ type: "HELP" })}><Icon name="help" />도움이 필요해요</Button>
  </div>;
}
