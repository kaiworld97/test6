import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "쉬운생활 · 안내문 읽기 연습",
  description: "가상 안내문에서 대상과 기한, 해야 할 일을 원문과 함께 확인해 보세요.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <footer data-statistics="" aria-label="이용 통계 설정">
          <p>동의하면 페이지 방문과 연습 진행 단계만 Google Analytics에 보내요. 입력한 글, 사진, 해설 내용은 보내지 않아요.</p>
          <div>
            <button type="button" value="allow" aria-pressed="false">이용 통계 허용</button>
            <button type="button" value="deny" aria-pressed="false">이용 통계 끄기</button>
          </div>
          <nav className="policy-links" aria-label="서비스 안내">
            <a href="/notice/policy.html#terms">이용약관</a>
            <a href="/notice/policy.html#privacy">개인정보 안내</a>
            <a href="/notice/contact.html">문의하기</a>
          </nav>
        </footer>
        <Script src="/notice/consent.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
