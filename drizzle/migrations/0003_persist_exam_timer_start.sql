ALTER TABLE public.participants ADD COLUMN timer_started_at timestamptz;
ALTER TABLE public.access_keys ADD COLUMN timer_started_at timestamptz;
COMMENT ON COLUMN public.participants.timer_started_at IS 'Server-authoritative start time for the current timed attempt; preserved across re-login.';
COMMENT ON COLUMN public.access_keys.timer_started_at IS 'Server-authoritative start time for the current timed attempt; preserved across re-login.';