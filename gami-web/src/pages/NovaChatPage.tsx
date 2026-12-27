import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { GamiFooter } from '@/components/gami/GamiFooter';
import { StateBadge } from '@/components/gami/StateBadge';
import { markNovaChatted } from '@/lib/quests';

type ChatMessage = { role: 'user' | 'nova'; text: string };

const GREETING: ChatMessage = {
  role: 'nova',
  text:
    "I'm NOVA. I read protocol state and simulate quest outcomes — I can't move funds, " +
    'grant XP, or change rules. Try asking what a quest pays, or why one might not complete.',
};

/**
 * A small set of canned, rule-based answers that mirror what the real NOVA
 * (described on /agents) is scoped to do. This page has no live connection to
 * protocol state yet — it's a preview of the read-and-simulate interface, not
 * a production LLM integration, and says so up front rather than pretending
 * otherwise.
 */
const RULES: { match: RegExp; reply: string }[] = [
  {
    match: /quest|xp|earn|reward/i,
    reply:
      'Quests pay XP for a verified action — connecting a wallet, a daily check-in, a referral ' +
      'signup. The rules engine decides eligibility and amount; I can only explain or simulate ' +
      'that, not grant it myself.',
  },
  {
    match: /wallet|connect|privy|seed/i,
    reply:
      'The Gami Wallet is a Base smart wallet created with an email or passkey through Privy — ' +
      'no seed phrase. You can also link an existing wallet like Coinbase Wallet or MetaMask.',
  },
  {
    match: /referr|invite|share/i,
    reply:
      'Referral quests credit the referrer once the invited signup completes. Check the ' +
      'leaderboard on the waitlist page to see where you rank.',
  },
  {
    match: /badge/i,
    reply:
      'Badges are issued by the rules engine when a quest or milestone completes. I can look one ' +
      'up and explain why it did or didn\'t trigger, once that read path is connected here.',
  },
  {
    match: /mobile|app|home ?screen|install/i,
    reply:
      "The native mobile wallet app is coming soon. For now, add this web app to your phone's " +
      'home screen from the Wallet or Quests page — it opens full-screen like an app.',
  },
  {
    match: /can'?t|cannot|move funds|sign|spend/i,
    reply:
      "Correct — I hold no keys and have no write path to the protocol. I can't move funds, sign " +
      "transactions, or change quest rules. That's enforced in the architecture, not a setting.",
  },
];

const FALLBACK_REPLY =
  "I'm scoped to protocol questions — quests, XP, wallets, badges. Try asking one of those, or " +
  'see what I can and can\'t do on the NOVA overview page.';

function novaReply(input: string): string {
  const rule = RULES.find((r) => r.match.test(input));
  return rule?.reply ?? FALLBACK_REPLY;
}

export function NovaChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  function send() {
    const text = draft.trim();
    if (!text) return;
    markNovaChatted();
    setMessages((prev) => [
      ...prev,
      { role: 'user', text },
      { role: 'nova', text: novaReply(text) },
    ]);
    setDraft('');
  }

  return (
    <>
      <div className="mx-auto max-w-2xl px-6 pb-20 pt-36">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-gami-accent">NOVA</p>
          <StateBadge state="roadmap" />
        </div>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Chat with NOVA</h1>
        <p className="mt-4 text-sm leading-relaxed text-gray-400">
          Preview mode — these replies are a local, rule-based stand-in for NOVA's scope, not a
          live model reading real protocol data yet. See{' '}
          <Link to="/agents" className="text-gami-accent underline">
            what NOVA can and can't do
          </Link>
          .
        </p>

        <div
          ref={scrollRef}
          className="mt-8 h-[420px] space-y-4 overflow-y-auto border-2 border-white/10 bg-black/40 p-5 neo-border"
        >
          {messages.map((message, index) => (
            <div
              key={index}
              className={`max-w-[85%] px-4 py-3 text-sm leading-relaxed ${
                message.role === 'nova'
                  ? 'border-2 border-primary/40 bg-primary/5 text-white'
                  : 'ml-auto border-2 border-white/15 bg-white/5 text-right text-white'
              }`}
            >
              {message.text}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="mt-4 flex gap-3"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about quests, XP, wallets, badges…"
            className="flex-1 border-2 border-white/15 bg-black/40 px-4 py-3 text-sm text-white outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="gami-gradient sticker-shadow border-2 border-black px-6 py-3 font-display text-sm font-bold uppercase tracking-wide transition-transform hover:-translate-y-0.5"
          >
            Send
          </button>
        </form>
      </div>
      <GamiFooter />
    </>
  );
}
