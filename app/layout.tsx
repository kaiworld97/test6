import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "쉬운생활 · 안내문 읽기 연습",
  description: "가상 안내문에서 대상과 기한, 해야 할 일을 원문과 함께 확인해 보세요.",
  robots: { index: false, follow: false },
};

// 운영 주소에서만 GTM을 불러와요. 로컬 개발과 브라우저 시험에서는 외부 요청이 없어요.
const gtm = `if (location.hostname === "easy-life-mini2.vercel.app") {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtm.js?id=GTM-PZ2SCVFL";
  document.head.appendChild(s);
}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <Script id="gtm" strategy="afterInteractive">{gtm}</Script>
      </body>
    </html>
  );
}
