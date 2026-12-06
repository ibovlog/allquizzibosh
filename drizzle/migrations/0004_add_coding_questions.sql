ALTER TABLE public.questions
  ADD COLUMN question_type text NOT NULL DEFAULT 'multiple_choice',
  ADD COLUMN programming_language text,
  ADD COLUMN starter_code text,
  ADD COLUMN execution_timeout_ms integer NOT NULL DEFAULT 20000;

ALTER TABLE public.questions
  ADD CONSTRAINT questions_question_type_check CHECK (question_type IN ('multiple_choice', 'coding')),
  ADD CONSTRAINT questions_programming_language_check CHECK (programming_language IS NULL OR programming_language IN ('python', 'java', 'cpp')),
  ADD CONSTRAINT questions_execution_timeout_check CHECK (execution_timeout_ms BETWEEN 1000 AND 20000);

CREATE TABLE public.coding_test_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  input text NOT NULL DEFAULT '',
  expected_output text NOT NULL DEFAULT '',
  is_hidden boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.coding_test_cases TO service_role;
ALTER TABLE public.coding_test_cases ENABLE ROW LEVEL SECURITY;
CREATE INDEX coding_test_cases_question_position_idx ON public.coding_test_cases (question_id, position);
CREATE INDEX coding_test_cases_course_id_idx ON public.coding_test_cases (course_id);

CREATE TABLE public.code_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  participant_id uuid REFERENCES public.participants(id) ON DELETE CASCADE,
  access_key_id uuid REFERENCES public.access_keys(id) ON DELETE CASCADE,
  seat_number integer NOT NULL DEFAULT 0,
  access_key text,
  source_code text NOT NULL,
  mode text NOT NULL,
  passed_tests integer NOT NULL DEFAULT 0,
  total_tests integer NOT NULL DEFAULT 0,
  score_percent numeric(5,2) NOT NULL DEFAULT 0,
  results jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT code_submissions_mode_check CHECK (mode IN ('test', 'submit')),
  CONSTRAINT code_submissions_identity_check CHECK (participant_id IS NOT NULL OR access_key_id IS NOT NULL)
);
GRANT ALL ON public.code_submissions TO service_role;
ALTER TABLE public.code_submissions ENABLE ROW LEVEL SECURITY;
CREATE INDEX code_submissions_question_created_idx ON public.code_submissions (question_id, created_at DESC);
CREATE INDEX code_submissions_course_created_idx ON public.code_submissions (course_id, created_at DESC);
CREATE INDEX code_submissions_participant_idx ON public.code_submissions (participant_id);
CREATE INDEX code_submissions_access_key_idx ON public.code_submissions (access_key_id);

ALTER TABLE public.quiz_results
  ADD COLUMN earned_score numeric(8,2);