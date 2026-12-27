import { useEffect, useState } from 'react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    // iOS Safari's non-standard flag for an already-installed PWA.
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * "Add to Home Screen" for the web app. Chrome/Edge/Android fire
 * `beforeinstallprompt` and we can trigger the native install sheet directly.
 * iOS Safari never fires that event — there is no programmatic install there,
 * so we show the manual Share → Add to Home Screen steps instead.
 */
export function InstallPrompt({ className = '' }: { className?: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [showIosSteps, setShowIosSteps] = useState(false);

  useEffect(() => {
    function onBeforeInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }
    function onInstalled() {
      setInstalled(true);
      setDeferredPrompt(null);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <div
        className={`flex items-center gap-2 border-2 border-green-400 bg-green-400/10 px-4 py-3 font-mono text-[11px] font-bold uppercase tracking-widest text-green-300 ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
        Installed on this device
      </div>
    );
  }

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await deferredPrompt.prompt();
          const choice = await deferredPrompt.userChoice;
          if (choice.outcome === 'accepted') setInstalled(true);
          setDeferredPrompt(null);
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
