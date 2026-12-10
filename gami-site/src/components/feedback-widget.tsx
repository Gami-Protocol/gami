'use client';

import { useState, type FormEvent } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const SCORES = [1, 2, 3, 4, 5] as const;

export function FeedbackWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');

  // Keeps the widget off the waitlist success/share screen — that moment
  // already has its own CTAs and shouldn't compete for attention.
  if (pathname?.startsWith('/waitlist/success')) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setStatus('loading');
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: message.trim(),
        score: score ?? undefined,
        email: email.trim() || undefined,
        pagePath: pathname,
      }),
    });
    if (!res.ok) {
      setStatus('error');
      return;
    }
    setStatus('sent');
    setMessage('');
    setScore(null);
    setEmail('');
    setTimeout(() => {
      setOpen(false);
      setStatus('idle');
    }, 1800);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="mb-3 w-80 rounded-2xl border border-white/10 bg-black/90 p-5 shadow-2xl backdrop-blur">
          {status === 'sent' ? (
            <p className="py-6 text-center text-sm text-emerald-400">Thanks — got it. ✓</p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3">
              <p className="text-sm font-semibold text-white">Quick feedback</p>
              <div className="flex gap-1.5">
                {SCORES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScore(s)}
                    aria-label={`Rate ${s} out of 5`}
                    className={cn(
                      'h-8 w-8 rounded-full border text-xs transition',
                      score === s
                        ? 'border-primary bg-primary/30 text-white'
                        : 'border-white/15 text-zinc-500 hover:border-white/30',
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What's working, what's not?"
                rows={3}
                className="field w-full resize-none text-sm"
                required
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (optional, for a reply)"
                className="field w-full text-sm"
              />
              {status === 'error' ? (
                <p className="text-xs text-red-300">Could not send — try again.</p>
              ) : null}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {status === 'loading' ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Give feedback"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-[0_0_30px_rgba(108,59,255,0.4)] transition hover:scale-105"
      >
        💬
      </button>
    </div>
  );
}
