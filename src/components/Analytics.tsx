"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  getAnalyticsPreference, setAnalyticsPreference, startAnalytics,
  subscribeToAnalyticsPreference, trackPageView,
} from "../services/measurement";
import s from "./analytics.module.css";

export function Analytics() {
  const path = usePathname() === "/" ? "/" : "/notice/";
  const preference = useSyncExternalStore(subscribeToAnalyticsPreference, getAnalyticsPreference, () => null);
  const lastPage = useRef<string | null>(null);

  useEffect(() => {
    if (preference !== "allow") {
      lastPage.current = null;
      return;
    }
    startAnalytics(path);
    if (lastPage.current === path) return;
    lastPage.current = path;
    trackPageView(path);
  }, [path, preference]);

  return (
    <footer className={s.footer} aria-label="이용 통계 설정">
      <div className={s.settings}>
        <p>동의하면 페이지 방문과 연습 진행 단계만 Google Analytics에 보내요. 입력한 글, 사진, 해설 내용은 보내지 않아요.</p>
        <div className={s.actions}>
          <button type="button" aria-pressed={preference === "allow"} onClick={() => setAnalyticsPreference("allow")}>
            이용 통계 허용
          </button>
          <button type="button" aria-pressed={preference === "deny"} onClick={() => setAnalyticsPreference("deny")}>
            이용 통계 끄기
          </button>
        </div>
      </div>
    </footer>
  );
}
