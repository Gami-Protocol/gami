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

function readStore(): QuestStore {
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
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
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

/** Live-updating view of quest state for use in components. */
export function useQuestStore(): QuestStore {
  const [store, setStore] = useState<QuestStore>(() => readStore());

  useEffect(() => {
    const refresh = () => setStore(readStore());
    window.addEventListener('gami-quests-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('gami-quests-changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return store;
}

export function hasCheckedInToday(store: QuestStore): boolean {
  return store.lastCheckinDate === todayKey();
}
