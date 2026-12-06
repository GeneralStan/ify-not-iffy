/**
 * PostHog analytics for the live site only. Loaded after first paint, and only when
 * PUBLIC_POSTHOG_KEY and PUBLIC_POSTHOG_HOST are set at build time. See docs/analytics.md.
 */
const KEY = import.meta.env.PUBLIC_POSTHOG_KEY;
const HOST = import.meta.env.PUBLIC_POSTHOG_HOST;

const LIVE = new Set(['www.ifynotiffy.com', 'ifynotiffy.com']);

type OpenedDetail = { slug: string };
type ClosedDetail = { slug: string; time_open_ms: number; scroll_depth_percent: number };

type CaptureFn = (event: string, properties?: Record<string, unknown>) => void;

declare global {
  interface Window {
    posthog?: { capture: CaptureFn };
  }
}

let capture: CaptureFn = () => undefined;
const queued: Array<[string, Record<string, unknown> | undefined]> = [];

function shouldLoad() {
  if (!KEY || !HOST) return false;
  if (LIVE.has(location.hostname)) return true;
  // Dev-only override so a local session can be checked without pointing a host at this machine.
  return import.meta.env.DEV && new URLSearchParams(location.search).get('ph_debug') === '1';
}

function whenIdle(run: () => void) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => run(), { timeout: 3000 });
  } else {
    window.setTimeout(run, 1);
  }
}

function onCaseOpened(event: Event) {
  const { slug } = (event as CustomEvent<OpenedDetail>).detail;
  capture('case_study_opened', { slug });
}

function onCaseClosed(event: Event) {
  const { slug, time_open_ms, scroll_depth_percent } = (event as CustomEvent<ClosedDetail>).detail;
  capture('case_study_closed', { slug, time_open_ms, scroll_depth_percent });
}

window.addEventListener('ify:case-study-opened', onCaseOpened);
window.addEventListener('ify:case-study-closed', onCaseClosed);

if (shouldLoad()) {
  capture = (event, properties) => {
    queued.push([event, properties]);
  };

  const start = () => {
    whenIdle(() => {
      void import('posthog-js').then(({ default: posthog }) => {
        if (!shouldLoad() || !KEY || !HOST) return;
        posthog.init(KEY, {
          api_host: HOST,
          defaults: '2026-08-30',
          person_profiles: 'identified_only',
          autocapture: true,
          capture_pageview: 'history_change',
          capture_pageleave: true,
          capture_heatmaps: true,
          session_recording: { maskAllInputs: true },
        });
        // So the PostHog toolbar can attach on the live site.
        window.posthog = posthog;
        capture = (event, properties) => {
          posthog.capture(event, properties);
        };
        for (const [event, properties] of queued) posthog.capture(event, properties);
        queued.length = 0;
      });
    });
  };

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

export {};
