import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "../../src/components/Artwork";
import mark from "../icon.svg";
import s from "./notice.module.css";

const title = "이 안내문, 언제까지 뭘 해야 하죠?";
const description = "어려운 생활 안내문을 쉬운 말로 읽어 보세요. 가상 안내문에서 신청 기한과 준비할 것을 원문과 함께 확인할 수 있어요.";

export const metadata: Metadata = {
  title: `${title} | 쉬운생활`,
  description,
};

export default function NoticeLanding() {
  return (
    <div className={s.landing}>
      <header className={s.header}>
        <div className={s.brand}>
          <Image src={mark} width={36} height={36} alt="" />
          쉬운생활
        </div>
      </header>
      <main className={s.hero}>
        <div className={s.intro}>
          <p className={s.eyebrow}>생활 안내문 읽기 연습</p>
          <h1>이 안내문,{" "}<span>언제까지 뭘 <span className={s.phrase}>해야 하죠?</span></span></h1>
          <p className={s.description}>
            어려운 생활 안내문을 쉬운 말로 읽어 보세요. 가상 안내문에서 <strong>신청 기한</strong>과 <strong>준비할 것</strong>을 원문과 함께 확인할 수 있어요.
          </p>
          <div className={s.actions}>
            <Link className={s.cta} href="/#practice" prefetch={false}>
              연습용 안내문 보기 <Icon name="next" />
            </Link>
            <p className={s.note}>개인정보 입력 없이 체험할 수 있어요.</p>
          </div>
        </div>
        <div className={s.photo} aria-hidden="true">
          <Image src="/notice-campaign.jpg" alt="" width={1024} height={1280} fetchPriority="high" />
        </div>
      </main>
    </div>
  );
}
