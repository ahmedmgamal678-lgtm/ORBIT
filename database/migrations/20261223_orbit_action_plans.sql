-- ORBIT action history (safe preview-only records).
-- Apply manually to the Neon database after reviewing the schema change.
CREATE TABLE IF NOT EXISTS public.orbit_action_plans (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  tool_id text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('game','work','free','personal','business')),
  status text NOT NULL CHECK (status IN ('blocked','proposed','awaiting_confirmation','cancelled')),
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  input jsonb NOT NULL DEFAULT '{}'::jsonb,
  requires_confirmation boolean NOT NULL DEFAULT true,
  executable boolean NOT NULL DEFAULT false CHECK (executable = false),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orbit_action_plans_user_created_idx
  ON public.orbit_action_plans (user_id, created_at DESC);
