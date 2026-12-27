import { useEffect, useState } from 'react';

/**
 * Pre-launch quest tracking, stored client-side only.
 *
 * There is no live XP/quest backend wired into gami-web yet (the real rules
 * engine lives behind the protocol API described on /agents). Until that's
 * connected, quest progress here is a local preview: it survives reloads on
 * this device via localStorage, but does not sync across devices or mint any
 * real XP. Treat it as "try the loop," not "earn real rewards."
 */

const STORAGE_KEY = 'gami.quests.v1';

export type QuestId = 'daily-checkin' | 'referral-share' | 'connect-wallet' | 'nova-chat';

type QuestStore = {
  checkinStreak: number;
  lastCheckinDate: string | null;
  referralShared: boolean;
  novaChatted: boolean;
};

const DEFAULT_STORE: QuestStore = {
  checkinStreak: 0,
  lastCheckinDate: null,
  referralShared: false,
  novaChatted: false,
};

// If localStorage.setItem throws (private browsing, quota, disabled storage),
// the mutation that triggered it would otherwise propagate the exception and
// stop whatever UI flow called it — e.g. the chat page never clearing its
// draft because recording "NOVA chatted" blew up first. Keep the in-memory
// value as a same-session fallback so the preview still works; it just won't
// survive a reload on a browser that can't persist it.
let memoryFallback: QuestStore | null = null;

function readStore(): QuestStore {
  if (memoryFallback) return memoryFallback;
  if (typeof window === 'undefined') return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    return { ...DEFAULT_STORE, ...(JSON.parse(raw) as Partial<QuestStore>) };
  } catch {
    return DEFAULT_STORE;
  }
}

function writeStore(store: QuestStore) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    memoryFallback = null;
  } catch {
    memoryFallback = store;
  }
  window.dispatchEvent(new CustomEvent('gami-quests-changed'));
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / msPerDay);
}

/** Call when the user taps "check in" for today. Idempotent per calendar day. */
export function checkInToday(): QuestStore {
  const store = readStore();
  const today = todayKey();
  if (store.lastCheckinDate === today) return store;

  const gap = store.lastCheckinDate ? daysBetween(store.lastCheckinDate, today) : null;
  const nextStreak = gap === 1 || gap === null ? store.checkinStreak + 1 : 1;

  const next: QuestStore = { ...store, checkinStreak: nextStreak, lastCheckinDate: today };
  writeStore(next);
  return next;
}

export function markReferralShared(): void {
  const store = readStore();
  if (store.referralShared) return;
  writeStore({ ...store, referralShared: true });
}

export function markNovaChatted(): void {
  const store = readStore();
  if (store.novaChatted) return;
  writeStore({ ...store, novaChatted: true });
}

function msUntilNextUtcMidnight(): number {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return next - now.getTime();
}

/** Live-updating view of quest state for use in components. */
export function useQuestStore(): QuestStore {
  const [store, setStore] = useState<QuestStore>(() => readStore());

  useEffect(() => {
    const refresh = () => setStore(readStore());

    // localStorage writes (even from this tab) and the day rolling over are
    // the two ways "today" can change under a mounted page. Neither storage
    // nor gami-quests-changed fires on their own at midnight — nothing
    // writes anything then — so a tab left open across UTC midnight would
    // otherwise keep showing yesterday's "already checked in" state. A
    // suspended/backgrounded tab can also miss a setTimeout firing exactly
    // on time, so re-check on visibility too.
    let midnightTimer: ReturnType<typeof setTimeout>;
    function scheduleMidnightRefresh() {
      midnightTimer = setTimeout(() => {
        refresh();
        scheduleMidnightRefresh();
      }, msUntilNextUtcMidnight());
    }
    scheduleMidnightRefresh();

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') refresh();
    }

    window.addEventListener('gami-quests-changed', refresh);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(midnightTimer);
      window.removeEventListener('gami-quests-changed', refresh);
      window.removeEventListener('storage', refresh);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return store;
}

export function hasCheckedInToday(store: QuestStore): boolean {
  return store.lastCheckinDate === todayKey();
}

/**
 * The streak to *display* right now, as distinct from the raw saved value:
 * `checkinStreak` only resets to 1 the next time the user actually checks
 * in, so a streak from days ago would otherwise still render as if it were
 * current. A streak from today or yesterday is still live (yesterday's can
 * still be extended by checking in today); anything older has lapsed.
 */
export function currentStreak(store: QuestStore): number {
  if (!store.lastCheckinDate) return 0;
  const gap = daysBetween(store.lastCheckinDate, todayKey());
  return gap <= 1 ? store.checkinStreak : 0;
}
