'use client';

import { useEffect, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';

const POLL_INTERVAL_MS = 15_000;
const POLL_MAX_ATTEMPTS = 20; // ~5 minutes, long enough to catch a friend joining right after

const SITE_URL = 'https://gamiprotocol.io';
const SHARE_COPY =
  "I just joined the Gami Protocol developer waitlist — one SDK adds XP, quests and stablecoin-settled rewards to any app. Early SDK access + a Base Sepolia sandbox.";

export function WaitlistReferralShare({ code, handle }: { code: string; handle?: string | null }) {
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState<{
    referrals: number;
    rewardTier: string;
    nextTier: string | null;
    nextThreshold: number | null;
  } | null>(null);

  const shareUrl = `${SITE_URL}/waitlist?ref=${encodeURIComponent(code)}`;

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let nextSeq = 0;
    let lastAppliedSeq = -1;
    let inFlight = false;

    function load() {
      // Never have two requests racing — the simplest way to keep
      // "issued later" equivalent to "reflects a later DB read".
      if (inFlight) return;
      inFlight = true;
      const seq = nextSeq++;
      fetch(`/api/waitlist/referrals?code=${encodeURIComponent(code)}`)
        .then((res) => res.json())
        .then((data) => {
          // Apply any response newer than the last one we actually used —
          // not just the most recently issued request, so a later poll
          // failing (network error) doesn't strand an earlier success.
          if (!cancelled && data.ok && seq > lastAppliedSeq) {
            lastAppliedSeq = seq;
            setProgress(data);
          }
        })
        .catch(() => undefined)
        .finally(() => {
          inFlight = false;
        });
    }

    load();
    // Bounded polling so a friend joining while this page is still open
    // shows up without a manual refresh, without polling forever.
    const interval = setInterval(() => {
      attempts += 1;
      if (attempts >= POLL_MAX_ATTEMPTS) {
        clearInterval(interval);
        return;
      }
      load();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [code]);

  function copyLink() {
    void navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const tweetHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    SHARE_COPY,
  )}&url=${encodeURIComponent(shareUrl)}`;
  const linkedinHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    shareUrl,
  )}`;

  return (
    <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-6">
      <p className="text-xs font-medium uppercase tracking-[0.24em] text-secondary">
        Your invite link
      </p>
      {handle ? (
        <p className="mt-2 text-sm text-zinc-400">
          Signed up as <span className="font-mono text-accent">{handle}</span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <code className="flex-1 truncate rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-zinc-300">
          {shareUrl}
        </code>
        <Button type="button" variant="secondary" onClick={copyLink} className="shrink-0">
          {copied ? 'Copied ✓' : 'Copy link'}
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <ButtonLink href={tweetHref} target="_blank" rel="noreferrer" variant="primary" size="sm">
          Share on X
        </ButtonLink>
        <ButtonLink
          href={linkedinHref}
          target="_blank"
          rel="noreferrer"
          variant="secondary"
          size="sm"
        >
          Share on LinkedIn
        </ButtonLink>
      </div>

      {progress ? (
        <p className="mt-5 text-sm text-zinc-400">
          <span className="font-semibold text-white">{progress.referrals}</span> referral
          {progress.referrals === 1 ? '' : 's'} so far — current tier{' '}
          <span className="text-accent">{progress.rewardTier}</span>
          {progress.nextTier && progress.nextThreshold != null
            ? `. ${progress.nextThreshold - progress.referrals} more to unlock ${progress.nextTier}.`
            : '.'}
        </p>
      ) : null}
    </div>
  );
}
