export function remainingExamSeconds(
  startedAt: string | null | undefined,
  timeLimitMinutes: number,
  now: Date = new Date(),
): number | null {
  if (!startedAt || timeLimitMinutes <= 0) return null;
  const startedMs = new Date(startedAt).getTime();
  if (!Number.isFinite(startedMs)) return null;
  return Math.max(0, Math.ceil((startedMs + timeLimitMinutes * 60_000 - now.getTime()) / 1000));
}

export function earliestStartedAt(values: Array<string | null | undefined>): string | null {
  const valid = values.filter(
    (value): value is string =>
      Boolean(value) && Number.isFinite(new Date(value as string).getTime()),
  );
  if (valid.length === 0) return null;
  return valid.reduce((earliest, value) =>
    new Date(value).getTime() < new Date(earliest).getTime() ? value : earliest,
  );
}
