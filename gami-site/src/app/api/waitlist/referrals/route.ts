import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';

const TIERS = [
  { min: 500, name: 'Exclusive NFT' },
  { min: 100, name: 'Founder Role' },
  { min: 25, name: 'Genesis Badge' },
  { min: 5, name: 'Early Access' },
  { min: 0, name: 'Member' },
] as const;

function tierFor(referrals: number) {
  const tier = TIERS.find((t) => referrals >= t.min) ?? TIERS[TIERS.length - 1];
  const next = [...TIERS].reverse().find((t) => t.min > referrals);
  return {
    rewardTier: tier.name,
    nextTier: next?.name ?? null,
    nextThreshold: next?.min ?? null,
  };
}

/** Public referral-progress lookup for the success/share screen. Reads the
 * `waitlist_referral_leaderboard` view (not directly grantable to anon), so
 * this goes through the service-role client like the rest of this route
 * group. `code` is the only input and it only ever selects a count. */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get('code')?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ ok: false, error: 'Missing code' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Backend not configured' }, { status: 503 });
  }

  // Exclude the code's own owner: an identity with no referrer yet can end
  // up with referred_by equal to its own referral_code (see the identity
  // RPC), which would otherwise count as a self-referral.
  const { count, error } = await supabase
    .from('waitlist')
    .select('id', { count: 'exact', head: true })
    .eq('referred_by', code)
    .neq('referral_code', code);

  if (error) {
    console.error('waitlist referrals count failed', error);
    return NextResponse.json(
      { ok: false, error: 'Unable to load referral progress' },
      { status: 500 },
    );
  }

  const referrals = count ?? 0;
  return NextResponse.json({ ok: true, referrals, ...tierFor(referrals) });
}
