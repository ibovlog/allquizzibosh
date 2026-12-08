import { Loader2, Play, Send, CheckCircle2, XCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LANGUAGE_LABELS, type CodeRunResult, type ProgrammingLanguage, type PublicCodingTest } from "@/lib/code-runner";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  passed: "Keçdi",
  wrong_answer: "Yanlış nəticə",
  runtime_error: "İcra xətası",
  compile_error: "Kompilyasiya xətası",
  timeout: "Vaxt limiti",
  service_error: "Xidmət xətası",
};

export function CodeQuestion({ questionId, language, code, publicTests, result, running, onCodeChange, onRun }: {
  questionId: string;
  language: ProgrammingLanguage;
  code: string;
  publicTests: PublicCodingTest[];
  result?: CodeRunResult;
  running: "test" | "submit" | null;
  onCodeChange: (code: string) => void;
  onRun: (mode: "test" | "submit") => void;
}) {
  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{LANGUAGE_LABELS[language]}</span>
        <span className="text-xs text-muted-foreground">İcra limiti: 20 saniyə · Pulsuz xidmət</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border bg-muted/60 px-4 py-2">
          <span className="text-xs font-semibold text-muted-foreground">{language === "python" ? "main.py" : language === "java" ? "Main.java" : "main.cpp"}</span>
          <span className="text-xs text-muted-foreground">Tab ilə boşluq · Ctrl+Enter ilə test</span>
        </div>
        <textarea
          aria-label={`${LANGUAGE_LABELS[language]} kod redaktoru`}
          value={code}
          onChange={(event) => onCodeChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              event.preventDefault();
              const target = event.currentTarget;
              const start = target.selectionStart;
              const end = target.selectionEnd;
              const next = `${code.slice(0, start)}    ${code.slice(end)}`;
              onCodeChange(next);
              requestAnimationFrame(() => { target.selectionStart = target.selectionEnd = start + 4; });
            }
            if (event.key === "Enter" && event.ctrlKey) {
              event.preventDefault();
              onRun("test");
            }
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          rows={16}
          className="min-h-80 w-full resize-y bg-background p-4 font-mono text-sm leading-6 text-foreground outline-none"
          placeholder="Kodunuzu buraya yazın…"
        />
      </div>
      <p className="text-xs text-muted-foreground">Kodunuz avtomatik yadda saxlanılır. Gizli testlərin giriş və gözlənilən cavabları göstərilmir.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" onClick={() => onRun("test")} disabled={running !== null || publicTests.length === 0} className="h-11 rounded-xl">
          {running === "test" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
          Test et ({publicTests.length} açıq test)
        </Button>
        <Button onClick={() => onRun("submit")} disabled={running !== null} className="h-11 rounded-xl">
          {running === "submit" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Təhvil ver və balı hesabla
        </Button>
      </div>
      {result && (
        <div className="rounded-2xl border border-border bg-card p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">
              {result.mode === "submit" ? "Yekun kod balı" : "Açıq test nəticəsi"}: {result.passed_tests}/{result.total_tests}
            </p>
            <span className={cn("rounded-lg px-2.5 py-1 text-sm font-bold", result.score_percent === 100 ? "bg-success/10 text-success" : "bg-secondary text-foreground")}>
              {result.score_percent}%
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {result.results.map((test) => (
              <details key={`${questionId}-${test.index}-${result.created_at ?? "result"}`} className="rounded-xl border border-border bg-background p-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-foreground">
                  {test.passed ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <XCircle className="h-4 w-4 shrink-0 text-destructive" />}
                  {test.is_hidden ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                  <span>{test.is_hidden ? "Gizli" : "Açıq"} test {test.index + 1}</span>
                  <span className={cn("ml-auto text-xs", test.passed ? "text-success" : "text-destructive")}>{STATUS_LABELS[test.status]}</span>
                </summary>
                {!test.is_hidden && (
                  <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
                    <OutputBlock label="Giriş" value={test.input ?? ""} />
                    <OutputBlock label="Gözlənilən" value={test.expected_output ?? ""} />
                    <OutputBlock label="Sizin nəticə" value={test.actual_output ?? ""} />
                    {test.error && <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-destructive/10 p-3 text-destructive sm:col-span-3">{test.error}</pre>}
                  </div>
                )}
                {test.is_hidden && test.error && <p className="mt-2 text-xs text-destructive">{test.error}</p>}
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function OutputBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 font-semibold text-muted-foreground">{label}</p>
      <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-2 font-mono text-foreground">{value || "—"}</pre>
    </div>
  );
}
