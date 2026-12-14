import type { Metadata } from "next";
import "@fontsource-variable/noto-sans-kr";
import "./globals.css";

export const metadata: Metadata = {
  title: "쉬운생활 · 안내문 읽기 연습",
  description: "가상 안내문에서 대상과 기한, 해야 할 일을 원문과 함께 확인해 보세요.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko"><body>{children}</body></html>;
}
