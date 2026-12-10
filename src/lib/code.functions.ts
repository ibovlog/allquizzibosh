import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  calculateCodeScore,
  outputsMatch,
  type CodeTestResult,
  type CodeTestStatus,
  type ProgrammingLanguage,
} from "@/lib/code-runner";

const tokenSchema = z.string().min(1).max(4000);

async function saveDraft(
  supabaseAdmin: typeof import("@/integrations/supabase/client.server").supabaseAdmin,
  session: { participantId: string | null; accessKeyId: string | null },
  questionId: string,
  sourceCode: string,
) {
  for (const [table, id] of [["participants", session.participantId], ["access_keys", session.accessKeyId]] as const) {
    if (!id) continue;
    const { data: row } = await supabaseAdmin.from(table).select("answers").eq("id", id).maybeSingle();
    const current = row?.answers && typeof row.answers === "object" && !Array.isArray(row.answers)
      ? row.answers as Record<string, unknown>
      : {};
    await supabaseAdmin.from(table).update({ answers: { ...current, [questionId]: sourceCode } } as never).eq("id", id);
  }
}

export const runCodeQuestion = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    student_token: tokenSchema,
    question_id: z.string().uuid(),
    source_code: z.string().max(50000),
    mode: z.enum(["test", "submit"]),
  }).parse(input))
  .handler(async ({ data }) => {
    const { verifyStudentToken } = await import("@/lib/auth.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const session = await verifyStudentToken(data.student_token);
    const [{ data: question }, { data: participant }, { data: key }] = await Promise.all([
      supabaseAdmin.from("questions")
        .select("id, assessment_id, course_id, question_type, programming_language, execution_timeout_ms")
        .eq("id", data.question_id).eq("assessment_id", session.assessmentId).maybeSingle(),
      session.participantId
        ? supabaseAdmin.from("participants").select("id, seat_number, blocked, completed, attempt_count").eq("id", session.participantId).maybeSingle()
        : Promise.resolve({ data: null }),
      session.accessKeyId
        ? supabaseAdmin.from("access_keys").select("id, key_code, blocked, completed, attempt_count").eq("id", session.accessKeyId).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    if (!question || question.question_type !== "coding" || !question.programming_language) throw new Error("Kod sualı tapılmadı.");
    if (participant?.blocked || key?.blocked) throw new Error("Girişiniz bloklanıb.");
    if (participant?.completed || key?.completed) throw new Error("Bu cəhd artıq tamamlanıb.");
    if (!data.source_code.trim()) throw new Error("Əvvəlcə kodunuzu yazın.");

    const { data: allTests, error } = await supabaseAdmin.from("coding_test_cases")
      .select("id, input, expected_output, is_hidden, position")
      .eq("question_id", question.id).order("position", { ascending: true });
    if (error) throw new Error("Testlər yüklənmədi.");
    const tests = (allTests ?? []).filter((test) => data.mode === "submit" || !test.is_hidden);
    if (tests.length === 0) throw new Error(data.mode === "test" ? "Bu sualın açıq testi yoxdur." : "Bu sualın testi yoxdur.");

    await saveDraft(supabaseAdmin, session, question.id, data.source_code);
    const results: CodeTestResult[] = [];
    let compileFailed = false;
    for (let index = 0; index < tests.length; index++) {
      const test = tests[index]!;
      let status: CodeTestStatus = "service_error";
      let actual = "";
      let errorMessage = "";
      if (compileFailed) {
        status = "compile_error";
        errorMessage = "Kompilyasiya xətası səbəbilə bu test işə salınmadı.";
      } else {
        try {
          const { executeCode } = await import("@/lib/code-execution.server");
          const execution = await executeCode(
            question.programming_language as ProgrammingLanguage,
            data.source_code,
            test.input,
            question.execution_timeout_ms,
          );
          actual = execution.stdout;
          compileFailed = execution.compileFailed;
          if (execution.compileFailed) status = "compile_error";
          else if (execution.timedOut) status = "timeout";
          else if (execution.exitCode !== 0) status = "runtime_error";
          else status = outputsMatch(actual, test.expected_output) ? "passed" : "wrong_answer";
          errorMessage = execution.stderr;
        } catch {
          status = "service_error";
          errorMessage = "Pulsuz icra xidməti müvəqqəti əlçatmazdır. Bir az sonra yenidən cəhd edin.";
        }
      }
      const passed = status === "passed";
      const safe: CodeTestResult = { index, is_hidden: test.is_hidden, passed, status };
      if (!test.is_hidden) {
        safe.input = test.input;
        safe.expected_output = test.expected_output;
        safe.actual_output = actual;
        if (errorMessage) safe.error = errorMessage;
      } else if (status === "service_error") {
        safe.error = errorMessage;
      }
      results.push(safe);
    }
    const passedTests = results.filter((result) => result.passed).length;
    const scorePercent = calculateCodeScore(passedTests, results.length);
    const createdAt = new Date().toISOString();
    const { data: inserted, error: insertError } = await supabaseAdmin.from("code_submissions").insert({
      question_id: question.id,
      assessment_id: question.assessment_id,
      course_id: question.course_id,
      participant_id: session.participantId,
      access_key_id: session.accessKeyId,
      seat_number: participant?.seat_number ?? 0,
      access_key: key?.key_code ?? null,
      attempt_number: Math.max((participant?.attempt_count ?? 0) + 1, (key?.attempt_count ?? 0) + 1),
      source_code: data.source_code,
      mode: data.mode,
      passed_tests: passedTests,
      total_tests: results.length,
      score_percent: scorePercent,
      results,
    } as never).select("id").single();
    if (insertError) throw new Error("Nəticə yadda saxlanılmadı. Yenidən cəhd edin.");
    return {
      ok: true as const,
      submission_id: inserted.id,
      mode: data.mode,
      passed_tests: passedTests,
      total_tests: results.length,
      score_percent: scorePercent,
      results,
      created_at: createdAt,
    };
  });
