import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Cookie } from "lucide-react";
import "./cookieNotice.css";
import { analyticsConfigured, ANALYTICS_CONSENT_EVENT, getAnalyticsConsent, setAnalyticsConsent } from "./analytics";

const NOTICE_KEY = "arcade-gambit-storage-notice-v1";

function hasSeenNotice() {
  try { return localStorage.getItem(NOTICE_KEY) === "acknowledged"; }
  catch { return false; }
}

export function CookieNotice({ resetRequest = 0 }: { resetRequest?: number }) {
  const [view, setView] = useState<"closed" | "summary" | "details">(() =>
    !hasSeenNotice() || (analyticsConfigured && getAnalyticsConsent() === null) ? "summary" : "closed");
  const [analyticsConsent, setConsent] = useState(getAnalyticsConsent);
  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const detailPane = useRef<HTMLDivElement>(null);
  const open = view !== "closed";
  const details = view === "details";

  useEffect(() => {
    const changed = () => setConsent(getAnalyticsConsent());
    window.addEventListener(ANALYTICS_CONSENT_EVENT, changed);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, changed);
  }, []);

  useEffect(() => {
    if (resetRequest === 0) return;
    try { localStorage.removeItem(NOTICE_KEY); }
    catch { /* Still allow previewing the notice when storage is unavailable. */ }
    setView("summary");
    const frame = requestAnimationFrame(focusNotice);
    return () => cancelAnimationFrame(frame);
  }, [resetRequest]);

  function focusNotice() {
    if (detailPane.current) detailPane.current.scrollTop = 0;
    panel.current?.focus({ preventScroll: true });
  }

  function dismiss(choice?: boolean) {
    const restoreFocus = panel.current?.contains(document.activeElement);
    setView("closed");
    try { localStorage.setItem(NOTICE_KEY, "acknowledged"); }
    catch { /* The notice can still be dismissed for this visit. */ }
    if (analyticsConfigured && (choice !== undefined || getAnalyticsConsent() === null)) {
      setAnalyticsConsent(choice ?? false);
    }
    if (restoreFocus) launcher.current?.focus({ preventScroll: true });
  }

  return <>
    <button ref={launcher} className="cookie-notice-launcher" type="button"
      aria-controls={open ? "cookie-notice" : undefined} aria-expanded={open}
      onClick={() => { setView("details"); requestAnimationFrame(focusNotice); }}>
      <Cookie size={13} aria-hidden="true" /> Cookies & storage
    </button>
    {open && createPortal(
      <aside ref={panel} id="cookie-notice" className="cookie-notice" tabIndex={-1}
        aria-labelledby="cookie-notice-title" aria-describedby="cookie-notice-summary"
        onKeyDown={event => { if (event.key === "Escape") dismiss(); }}>
        <div className="cookie-notice-summary">
          <h2 id="cookie-notice-title"><Cookie size={22} aria-hidden="true" /> Cookies &amp; storage</h2>
          <p id="cookie-notice-summary">We use browser storage to remember your progress, settings and sign-in.</p>
          {analyticsConfigured && <p id="cookie-analytics-choice">Google Analytics cookies are optional. Let’s play uses necessary storage only.</p>}
        </div>
        <div className="cookie-notice-actions">
          <button type="button" className="cookie-notice-more" aria-expanded={details}
            aria-controls={details ? "cookie-notice-details" : undefined}
            onClick={() => setView(details ? "summary" : "details")}>
            {details ? "Less detail" : "The details"}
          </button>
          <button type="button" className="cookie-notice-choice"
            aria-describedby={analyticsConfigured ? "cookie-analytics-choice" : undefined} onClick={() => dismiss(false)}>
            Let’s play
          </button>
          {analyticsConfigured && <button type="button" className="cookie-notice-choice" onClick={() => dismiss(true)}>Allow analytics</button>}
        </div>
        {details && <div ref={detailPane} id="cookie-notice-details" className="cookie-notice-details" tabIndex={0}
          role="region" aria-label="Storage details">
          <p><strong>What stays on your device?</strong> Guest saves, game history, preferences,
            sign-in sessions when you log in, and your acknowledgement of this notice.
            Guest saves use local storage.</p>
          <p>Signing in enables cloud progress through Supabase. Your login provider may use
            cookies on its own site. Clearing this site's browser data removes local saves,
            settings and this acknowledgement. You can revisit this notice from the footer.</p>
          {analyticsConfigured && <>
            <p><strong>Google Analytics: {analyticsConsent === "granted" ? "on" : "off"}.</strong> It receives usage and device information when you agree. We do not send names, emails, chat messages, game IDs or sign-in tokens. Advertising features are disabled.</p>
            <p>You can change your choice here at any time. Choosing Let’s play stops analytics and clears its cookies while keeping your saves and sign-in.
              {" "}<a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">How Google uses information</a>.</p>
          </>}
        </div>}
      </aside>, document.body)}
  </>;
}
