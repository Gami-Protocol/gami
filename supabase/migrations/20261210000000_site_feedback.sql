-- Lightweight in-product feedback collector for gami-site / gami-web.
-- A free-text message and/or a score, plus page context, tied to an email
-- only when the visitor chose to leave one. Either message or score must be
-- present — a bare visit isn't feedback.

CREATE TABLE IF NOT EXISTS public.site_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message TEXT,
  score SMALLINT CHECK (score IS NULL OR (score BETWEEN 1 AND 5)),
  email TEXT,
  page_path TEXT,
  source TEXT NOT NULL DEFAULT 'gami-site',
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT site_feedback_has_content CHECK (message IS NOT NULL OR score IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_site_feedback_created_at ON public.site_feedback (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_feedback_source ON public.site_feedback (source);

ALTER TABLE public.site_feedback ENABLE ROW LEVEL SECURITY;

-- Written only via the service-role key from the /api/feedback route; no
-- anon policy, so nothing is directly writable or readable from the client.
DROP POLICY IF EXISTS site_feedback_service_all ON public.site_feedback;
CREATE POLICY site_feedback_service_all ON public.site_feedback
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

GRANT ALL ON public.site_feedback TO service_role;
