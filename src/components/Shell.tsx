import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import mark from "../../app/icon.svg";
import type { Method } from "../domain/documents";
import type { Send } from "./useSession";
import { Icon, NoticeDrawing } from "./Artwork";
import s from "./ui.module.css";

export function Shell({ children, screen }: { children: ReactNode; screen: string }) {
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [screen]);
  return <div className={s.shell}>
    <header className={s.header}>
      <span><Image src={mark} width={35} height={35} alt="" priority />쉬운생활</span>
      <span>합성 자료 데모</span>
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

export function Home({ send }: { send: Send }) {
  return <div className={s.home}>
    <NoticeDrawing />
    <Title>안내문을 이해해 볼까요?</Title>
    <p>누가, 언제까지, 무엇을 해야 하는지<br />원문과 함께 살펴보세요.</p>
    <div className={s.choices}>
      <Button variant="primary" onClick={() => choose(send, "practice")}><Icon name="book" />연습용 안내문 보기<Icon name="next" /></Button>
      <Button onClick={() => choose(send, "photo")}><Icon name="photo" />사진으로 확인하기<Icon name="next" /></Button>
      <Button onClick={() => choose(send, "text")}><Icon name="text" />글자로 확인하기<Icon name="next" /></Button>
    </div>
    <div className={s.safety}><Icon name="shield" /><p>연습용 가상 안내문만 사용해요.<br />실제 개인정보는 넣지 마세요.</p></div>
    <Button variant="plain" onClick={() => send({ type: "HELP" })}><Icon name="help" />도움이 필요해요</Button>
  </div>;
}
