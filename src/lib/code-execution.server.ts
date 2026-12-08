import type { ProgrammingLanguage } from "@/lib/code-runner";

const COMPILERS: Record<ProgrammingLanguage, { id: string; lang: string }> = {
  python: { id: "python312", lang: "python" },
  java: { id: "java2100", lang: "java" },
  cpp: { id: "g132", lang: "c++" },
};

type OutputLine = { text?: string };
type ExecutionResponse = {
  code?: number;
  stdout?: OutputLine[];
  stderr?: OutputLine[];
  didExecute?: boolean;
  timedOut?: boolean;
  buildResult?: {
    code?: number;
    timedOut?: boolean;
    stdout?: OutputLine[];
    stderr?: OutputLine[];
  };
};

export type ExecutedCode = {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  compileFailed: boolean;
};

function lines(value: OutputLine[] | undefined): string {
  return (value ?? []).map((line) => line.text ?? "").join("\n").slice(0, 12000);
}

// Compiler Explorer offers free, keyless educational code execution. Java's
// runner uses example.java, so Main must be package-private rather than public.
export async function executeCode(
  language: ProgrammingLanguage,
  sourceCode: string,
  stdin: string,
  timeoutMs: number,
): Promise<ExecutedCode> {
  const compiler = COMPILERS[language];
  const source = language === "java"
    ? sourceCode.replace(/\bpublic\s+class\s+Main\b/g, "class Main")
    : sourceCode;
  const controller = new AbortController();
  const abort = setTimeout(() => controller.abort(), Math.min(45000, Math.max(10000, timeoutMs + 15000)));
  try {
    const response = await fetch(`https://godbolt.org/api/compiler/${compiler.id}/compile`, {
      method: "POST",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "QuizAppEducational/1.0",
      },
      body: JSON.stringify({
        source,
        compiler: compiler.id,
        lang: compiler.lang,
        allowStoreCodeDebug: false,
        options: {
          userArguments: language === "cpp" ? "-std=c++17" : "",
          executeParameters: { args: [], stdin },
          compilerOptions: { executorRequest: true },
          filters: { execute: true },
          tools: [],
          libraries: [],
        },
      }),
    });
    if (!response.ok) {
      const body = (await response.text()).slice(0, 500);
      console.error(`Code execution provider failed [${response.status}]: ${body}`);
      throw new Error("CODE_EXECUTION_UNAVAILABLE");
    }
    const payload = await response.json() as ExecutionResponse;
    const build = payload.buildResult;
    const compileFailed = payload.didExecute === false || (build?.code ?? 0) !== 0;
    const compileError = lines(build?.stderr) || lines(build?.stdout);
    return {
      stdout: compileFailed ? "" : lines(payload.stdout),
      stderr: compileFailed ? compileError || lines(payload.stderr) : lines(payload.stderr),
      exitCode: compileFailed ? (build?.code ?? payload.code ?? 1) : (payload.code ?? 1),
      timedOut: Boolean(payload.timedOut || build?.timedOut),
      compileFailed,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "CODE_EXECUTION_UNAVAILABLE") throw error;
    console.error("Code execution request failed", error instanceof Error ? error.message : "unknown");
    throw new Error("CODE_EXECUTION_UNAVAILABLE");
  } finally {
    clearTimeout(abort);
  }
}
