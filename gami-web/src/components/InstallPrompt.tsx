import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/**
 * `beforeinstallprompt` can fire on any route, long before a user lands on
 * one that renders <InstallPrompt />, and a same-document navigation between
 * routes unmounts/remounts the component without the browser redispatching
 * the event. A listener scoped to the component's own effect would only see
 * the event if it happened to already be mounted at that exact moment, and
 * would lose a captured event on every route change in between. So this is
 * tracked at module (app-lifetime) scope instead, once, and every mounted
 * instance of the component subscribes to the same state.
 */
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = typeof window !== 'undefined' && isStandalone();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    notify();
  });
}

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return true;
  // iPadOS Safari in its default "desktop site" mode sends a plain Macintosh
  // user agent with no iPad token. An actual Mac reports maxTouchPoints 0;
  // an iPad in that mode still reports a touch-capable screen, so this tells
  // the two apart without a UA token to match on.
  return /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    // iOS Safari's non-standard flag for an already-installed PWA.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function useInstallState() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return { deferredPrompt, installed };
}

/**
 * "Add to Home Screen" for the web app. Chrome/Edge/Android fire
 * `beforeinstallprompt` and we can trigger the native install sheet directly.
 * iOS Safari never fires that event — there is no programmatic install there,
 * so we show the manual Share → Add to Home Screen steps instead.
 */
export function InstallPrompt({ className = '' }: { className?: string }) {
  const state = useInstallState();
  const [showIosSteps, setShowIosSteps] = useState(false);

  if (state.installed) {
    return (
      <div
        className={`flex items-center gap-2 border-2 border-green-400 bg-green-400/10 px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-green-300 ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
        Installed on this device
      </div>
    );
  }

  if (state.deferredPrompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          const prompt = deferredPrompt;
          if (!prompt) return;
          await prompt.prompt();
          const choice = await prompt.userChoice;
          if (choice.outcome === 'accepted') installed = true;
          deferredPrompt = null;
          notify();
        }}
        className={`gami-gradient sticker-shadow flex w-full items-center justify-center gap-2 border-2 border-black py-3 font-display font-bold uppercase tracking-wide transition-transform hover:-translate-y-0.5 ${className}`}
      >
        Add Gami to home screen
      </button>
    );
  }

  if (isIos()) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setShowIosSteps((v) => !v)}
          className="block w-full border-2 border-primary/50 py-3 font-display font-bold uppercase text-gami-accent hover:border-primary"
        >
          Add to home screen (iOS)
        </button>
        {showIosSteps ? (
          <ol className="mt-3 space-y-2 border-2 border-white/10 bg-black/40 p-4 text-left font-mono text-xs leading-relaxed text-muted">
            <li>1. Tap the Share icon in Safari's toolbar.</li>
            <li>2. Scroll down and tap "Add to Home Screen."</li>
            <li>3. Tap "Add" — the Gami icon now opens full-screen like an app.</li>
          </ol>
        ) : null}
      </div>
    );
  }

  // No install signal yet (unsupported browser, or criteria not met). Fail quiet.
  return null;
}
