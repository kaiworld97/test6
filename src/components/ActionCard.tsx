import { useEffect, useRef } from "react";
import { Icon } from "./Artwork";
import { Button } from "./Shell";
import s from "./ui.module.css";

export type ActionCardData = {
  place: string;
  what: string;
  when: string;
  bring: string;
};

/** Large-print memory-only card to show at a counter. No storage, no sharing, no real submission. */
export function ActionCardModal({ data, onClose, reference = false }: { data: ActionCardData; reference?: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className={s.modalBackdrop} aria-labelledby="action-card-title" onCancel={onClose}>
      <div className={s.actionCard}>
        <p className={s.actionPlace}>{data.place}</p>
        <h2 id="action-card-title">할 일 카드</h2>
        <dl className={s.actionList}>
          <div>
            <dt>무엇을</dt>
            <dd>{data.what}</dd>
          </div>
          <div>
            <dt>언제까지</dt>
            <dd>{data.when} {!reference && <span className={s.badge}>가상 날짜</span>}</dd>
          </div>
          <div>
            <dt>챙길 것 · 할 일</dt>
            <dd>{data.bring}</dd>
          </div>
        </dl>
        <p className={s.muted}>{reference ? "참고용이에요. 날짜와 조건을 원본과 비교하세요." : "연습용 가상 안내문 카드예요."} 실제 신청이나 예약이 완료된 것은 아니며 기기에 저장되지 않아요.</p>
        <Button variant="primary" onClick={onClose}><Icon name="back" />카드 닫기</Button>
      </div>
    </dialog>
  );
}
