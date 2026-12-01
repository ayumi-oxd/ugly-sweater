// Cloudflare Turnstile loader. Renders a widget into a container element and
// resolves with the token once the user solves it. If no site key is configured
// (VITE_TURNSTILE_SITE_KEY), it resolves with null and the UI treats the
// generate button as usable without a captcha (e.g. during development).

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id: string) => void;
    };
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (window.turnstile) return resolve();
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Turnstile"));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export interface TurnstileHandle {
  token: string | null;
  reset: () => void;
  remove: () => void;
}

export async function renderTurnstile(
  container: HTMLElement,
  siteKey: string | undefined,
  onToken: (token: string) => void,
): Promise<TurnstileHandle | null> {
  if (!siteKey) return null;
  await loadScript();
  if (!window.turnstile) return null;
  const id = window.turnstile.render(container, {
    sitekey: siteKey,
    theme: "light",
    callback: onToken,
  });
  return {
    token: null,
    reset: () => window.turnstile?.reset(id),
    remove: () => {
      container.innerHTML = "";
    },
  };
}
