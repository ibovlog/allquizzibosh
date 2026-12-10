ALTER TABLE public.code_submissions
  ADD COLUMN attempt_number integer NOT NULL DEFAULT 1;

CREATE INDEX code_submissions_attempt_idx ON public.code_submissions (assessment_id, attempt_number, question_id, created_at DESC);