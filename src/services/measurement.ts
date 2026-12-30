import type { PracticeEvent } from "../domain/practice-measurement";

const gtmId = process.env.NEXT_PUBLIC_EASY_LIFE_GTM_ID;
const gaId = process.env.NEXT_PUBLIC_EASY_LIFE_GA4_ID;
export const measurementEnabled = /^GTM-[A-Z0-9]+$/.test(gtmId ?? "") && /^G-[A-Z0-9]+$/.test(gaId ?? "");

const preferenceKey = "easy-life-analytics";
const demoSeenKey = "easy-life-demo-seen";
let memoryPreference: "allow" | "deny" | null = null;
let demoSeen = false;
let containerStarted = false;
let analyticsGranted = false;

type AnalyticsWindow = Window & { dataLayer?: unknown[] };

export function getAnalyticsPreference() {
  try {
    const value = localStorage.getItem(preferenceKey);
    return value === "allow" || value === "deny" ? value : null;
  } catch {
    return memoryPreference;
  }
}

export function subscribeToAnalyticsPreference(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== preferenceKey && event.key !== null) return;
    if (getAnalyticsPreference() !== "allow") stopAnalytics();
    listener();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(preferenceKey, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(preferenceKey, listener);
  };
}

export function setAnalyticsPreference(value: "allow" | "deny") {
  memoryPreference = value;
  try { localStorage.setItem(preferenceKey, value); } catch {}
  if (value === "deny") stopAnalytics();
  window.dispatchEvent(new Event(preferenceKey));
}

function layer() {
  return ((window as AnalyticsWindow).dataLayer ??= []);
}

function googleCommand(type: "consent", command: "default" | "update", settings: Record<string, string>): void;
function googleCommand(type: "set", settings: Record<string, string | boolean>): void;
function googleCommand() {
  // eslint-disable-next-line prefer-rest-params -- Google tag commands use the Arguments format.
  layer().push(arguments);
}

function consent(command: "default" | "update", granted: boolean) {
  googleCommand("consent", command, {
    analytics_storage: granted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
}

function stopAnalytics() {
  if (!analyticsGranted) return;
  analyticsGranted = false;
  Reflect.set(window, `ga-disable-${gaId}`, true);
  consent("update", false);
}

function pageLocation(path: string) {
  const url = new URL(path, window.location.origin);
  const query = new URLSearchParams(window.location.search);
  if (query.get("utm_source") === "kakao" && query.get("utm_medium") === "referral" &&
      query.get("utm_campaign") === "easy_life_mvp") {
    url.search = "utm_source=kakao&utm_medium=referral&utm_campaign=easy_life_mvp";
    if (query.get("utm_content") === "family_intro") url.searchParams.set("utm_content", "family_intro");
  }
  return url.href;
}

export function startAnalytics(path: string) {
  if (!measurementEnabled || getAnalyticsPreference() !== "allow") return;
  const location = pageLocation(path);
  if (window.location.href !== location) {
    window.history.replaceState(window.history.state, "", location);
  }
  if (!containerStarted) {
    consent("default", false);
    googleCommand("set", { page_location: location, page_referrer: "", send_page_view: false });
    layer().push({ "gtm.allowlist": ["googtag", "gaawc", "gaawe", "e", "v"],
      page_location: location, page_referrer: "" });
  } else {
    googleCommand("set", { page_location: location, page_referrer: "" });
  }
  if (!analyticsGranted) {
    Reflect.set(window, `ga-disable-${gaId}`, false);
    consent("update", true);
    analyticsGranted = true;
  }
  if (containerStarted) return;
  containerStarted = true;
  layer().push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = `https://www.googletagmanager.com/gtm.js?id=${gtmId}`;
  script.addEventListener("error", () => {
    containerStarted = false;
    script.remove();
  }, { once: true });
  document.head.append(script);
}

function track(event: PracticeEvent | { event: "page_view" | "demo_view" }, path: string) {
  if (!analyticsGranted || getAnalyticsPreference() !== "allow") return;
  layer().push({
    event: event.event,
    mode: "mock",
    path_type: event.event === "task_complete" ? event.path_type : undefined,
    page_location: pageLocation(path),
    page_referrer: "",
  });
}

export function trackPageView(path: string) {
  track({ event: "page_view" }, path);
  if (path !== "/" || demoSeen) return;
  demoSeen = true;
  try {
    if (sessionStorage.getItem(demoSeenKey)) return;
    sessionStorage.setItem(demoSeenKey, "1");
  } catch {}
  track({ event: "demo_view" }, path);
}

export function trackPracticeEvent(event: PracticeEvent) {
  track(event, "/");
}
