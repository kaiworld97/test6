import { useState } from "react";
import { scamDrills, type ScamDrill } from "../domain/scam-drills";
import { Icon } from "./Artwork";
import { GlossaryBox } from "./GlossaryBox";
import { Button, Title } from "./Shell";
import s from "./ui.module.css";

type Props = {
  selectedId: string | null;
  completedIds: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onComplete: (id: string) => void;
  onBackToList: () => void;
  onHome: () => void;
};

function DrillPlay({ drill, onComplete, onBackToList, onHome }: {
  drill: ScamDrill;
  onComplete: (id: string) => void;
  onBackToList: () => void;
  onHome: () => void;
}) {
  const [pickedCard, setPickedCard] = useState<"A" | "B" | null>(null);
  const [pickedClue, setPickedClue] = useState<string | null>(null);

  const cardRight = pickedCard === drill.suspiciousCardId;
  const selectedClue = drill.clueOptions.find(item => item.id === pickedClue);
  const clueRight = !!selectedClue?.correct;

  function chooseClue(id: string) {
    setPickedClue(id);
    if (drill.clueOptions.find(item => item.id === id)?.correct) {
      onComplete(drill.id);
    }
  }

  return <>
    <div className={s.status}>사기 구별 연습 · 가상 사례</div>
    <Title>{drill.title}</Title>
    <p className={s.muted}>{drill.summary}</p>
    <div className={s.options}>
      {drill.cards.map(card => (
        <section key={card.id} className={s.card} aria-label={card.heading}>
          <h2>{card.heading}</h2>
          <p className={s.source}>{card.body}</p>
        </section>
      ))}
    </div>
    <div className={s.actions}>
      <p><strong>1단계. 어느 안내문이 의심스러운가요?</strong></p>
      {drill.cards.map(card => (
        <Button
          key={card.id}
          variant={pickedCard === card.id && cardRight ? "primary" : "secondary"}
          pressed={pickedCard === card.id}
          onClick={() => setPickedCard(card.id)}
        >
          안내 {card.id}가 의심스러워요
        </Button>
      ))}
    </div>
    {pickedCard && !cardRight && (
      <div role="status" aria-live="polite" className={s.warning}>
        <strong>다른 안내문을 다시 살펴보세요.</strong>
        <p>안내 {pickedCard}는 일반적인 안내 예시예요. 계좌·인증 정보를 묻거나 너무 급하게 재촉하는 쪽을 골라 보세요.</p>
      </div>
    )}
    {cardRight && (
      <div className={s.actions}>
        <div role="status" aria-live="polite" className={s.brief}>
          <h2><Icon name="check" />잘 찾았어요! 안내 {drill.suspiciousCardId}가 의심 사례예요.</h2>
          <p><strong>2단계. 왜 의심스러운지 골라 보세요.</strong></p>
        </div>
        {drill.clueOptions.map(option => (
          <Button
            key={option.id}
            variant={pickedClue === option.id && option.correct ? "primary" : "secondary"}
            pressed={pickedClue === option.id}
            onClick={() => chooseClue(option.id)}
          >
            {option.label}
          </Button>
        ))}
        {pickedClue && !clueRight && (
          <div role="status" aria-live="polite" className={s.warning}>
            <strong>조금만 더 살펴볼까요?</strong>
            <p>상대방이 무엇을 요구하는지(계좌, 비밀번호, 인증 정보, 출처 모를 주소 등)를 찾아보세요.</p>
          </div>
        )}
        {clueRight && (
          <section className={s.brief} aria-label="안전 안내 해설">
            <h2><Icon name="shield" />정확하게 구별했어요!</h2>
            <p>{drill.explanation}</p>
            <p><strong>안전한 대처:</strong> {drill.safeAction}</p>
          </section>
        )}
      </div>
    )}
    <GlossaryBox source={drill.cards.map(c => c.body).join(" ")} />
    <p className={s.muted}>모두 연습용 가상 사례이며 실제 기관 연락처나 인터넷 주소는 없어요.</p>
    <div className={s.actions}>
      <Button variant={clueRight ? "primary" : "secondary"} onClick={onBackToList}><Icon name="back" />다른 사기 구별 연습하기</Button>
      <Button variant="plain" onClick={onHome}>처음으로 돌아가기</Button>
    </div>
  </>;
}

export function ScamDrillFlow({ selectedId, completedIds, onSelect, onComplete, onBackToList, onHome }: Props) {
  const drill = selectedId ? scamDrills.find(item => item.id === selectedId) : undefined;
  if (drill) {
    return <DrillPlay key={drill.id} drill={drill} onComplete={onComplete} onBackToList={onBackToList} onHome={onHome} />;
  }

  return <>
    <Title>사기 안내 구별 연습</Title>
    <div className={s.status} role="status">
      연습 진행 · {scamDrills.length}개 중 {completedIds.size}개 완료
    </div>
    <p className={s.muted}>정상 안내문과 의심 안내문을 나란히 비교해 위험 신호를 찾는 연습이에요. 진행 기록은 새로고침하면 초기화돼요.</p>
    <div className={s.fields}>
      {scamDrills.map(item => {
        const done = completedIds.has(item.id);
        return (
          <button key={item.id} type="button" className={s.field} onClick={() => onSelect(item.id)}>
            <span>가상 비교 연습{done ? " · 연습함" : ""}</span>
            <strong>{item.title}</strong>
            <span className={s.read}>{done ? "다시 보기" : "연습하기"}<Icon name="next" /></span>
          </button>
        );
      })}
    </div>
    <Button variant="plain" onClick={onHome}><Icon name="back" />처음으로 돌아가기</Button>
  </>;
}
