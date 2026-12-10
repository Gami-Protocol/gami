import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';

const feedbackSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  score: z.number().int().min(1).max(5).optional(),
  email: z.string().trim().email().max(254).optional().or(z.literal('')),
  pagePath: z.string().trim().max(300).optional(),
});

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || 'Invalid input' },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'Backend not configured' }, { status: 503 });
  }

  const { message, score, email, pagePath } = parsed.data;
  const { error } = await supabase.from('site_feedback').insert({
    message,
    score: score ?? null,
    email: email || null,
    page_path: pagePath || null,
    source: 'gami-site',
    user_agent: req.headers.get('user-agent') || null,
  });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
