import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from 'wagmi';

import { ConnectWallet } from '@/components/ConnectWallet';
import { InstallPrompt } from '@/components/InstallPrompt';
import { GamiFooter } from '@/components/gami/GamiFooter';
import { StateBadge } from '@/components/gami/StateBadge';
import { checkInToday, hasCheckedInToday, markReferralShared, useQuestStore } from '@/lib/quests';

const REFERRAL_BASE_URL = 'https://gamiprotocol.io/waitlist';

function QuestCard({
  title,
  xp,
  done,
  children,
}: {
  title: string;
  xp: number;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`border-2 p-6 neo-border transition-colors ${
        done ? 'border-green-400/60 bg-green-400/5' : 'border-white/10 bg-black/40'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold uppercase text-white">{title}</h2>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-gami-accent">+{xp} XP</span>
          {done ? (
            <span className="inline-flex items-center gap-1.5 border-2 border-green-400 bg-green-400/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-green-300">
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              Done
            </span>
          ) : null}
        </div>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

export function QuestsPage() {
  const store = useQuestStore();
  const { isConnected } = useAccount();
  const [copied, setCopied] = useState(false);
  const checkedInToday = hasCheckedInToday(store);

  return (
    <>
      <div className="mx-auto max-w-3xl px-6 pb-20 pt-36">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.22em] text-gami-accent">
          Quests
        </p>
        <h1 className="font-display text-4xl font-bold sm:text-5xl">Quest preview</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-gray-400">
          A look at the quest loop before the live rules engine is connected here. Progress below
          is saved to this browser only — it doesn't mint real XP yet, and it won't follow you to
          another device.
        </p>
        <div className="mt-4">
          <StateBadge state="roadmap" />
        </div>

        <div className="mt-6 flex items-center gap-4 border-2 border-primary/40 bg-primary/5 px-5 py-4">
          <span className="font-display text-3xl font-black text-gami-accent">
            {store.checkinStreak}
          </span>
          <div>
            <p className="font-display text-sm font-bold uppercase text-white">Day streak</p>
            <p className="font-mono text-xs text-muted">Check in daily to keep it alive</p>
          </div>
        </div>

        <div className="mt-10 space-y-5">
          <QuestCard title="Daily check-in" xp={10} done={checkedInToday}>
            <p>Come back once a day to keep your streak going and bank XP.</p>
            <button
              type="button"
              disabled={checkedInToday}
              onClick={() => checkInToday()}
              className="gami-gradient sticker-shadow flex items-center justify-center gap-2 border-2 border-black px-5 py-2.5 font-display text-sm font-bold uppercase tracking-wide transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkedInToday ? "Checked in — see you tomorrow" : 'Check in today'}
            </button>
          </QuestCard>

          <QuestCard title="Connect your wallet" xp={25} done={isConnected}>
            <p>
              Link a Base smart wallet via Privy (no seed phrase) or connect one you already have.
            </p>
            {!isConnected ? <ConnectWallet /> : <p className="font-mono text-xs text-green-300">Wallet linked.</p>}
          </QuestCard>

          <QuestCard title="Share your referral link" xp={15} done={store.referralShared}>
            <p>Invite someone to the waitlist. Every signup through your link moves you up the leaderboard.</p>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(REFERRAL_BASE_URL);
                } catch {
                  // Clipboard can be unavailable (permissions, insecure context); the
                  // link is still visible below for a manual copy.
                }
                markReferralShared();
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="block border-2 border-primary/50 px-5 py-2.5 font-display text-sm font-bold uppercase text-gami-accent hover:border-primary"
            >
              {copied ? 'Copied!' : 'Copy referral link'}
            </button>
            <p className="font-mono text-[11px] text-gray-500">{REFERRAL_BASE_URL}</p>
          </QuestCard>

          <QuestCard title="Talk to NOVA" xp={10} done={store.novaChatted}>
            <p>Ask NOVA what a quest pays out or why one didn't complete.</p>
            <Link
              to="/nova"
              className="block w-fit border-2 border-primary/50 px-5 py-2.5 font-display text-sm font-bold uppercase text-gami-accent hover:border-primary"
            >
              Open NOVA chat
            </Link>
          </QuestCard>
        </div>

        <div className="mt-12 border-t border-white/10 pt-8">
          <h2 className="font-display text-xl font-bold uppercase text-white">
            Keep this on your home screen
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-gray-400">
            Install the web app so quests are one tap away, and check back for the native mobile
            wallet — it's coming.
          </p>
          <InstallPrompt className="mt-4 max-w-sm" />
        </div>
      </div>
      <GamiFooter />
    </>
  );
}
