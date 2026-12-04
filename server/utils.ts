export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? "{}")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

export function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("500") ||
    msg.includes("INTERNAL")
  );
}

export interface ChatHistoryTurn {
  role: "user" | "model";
  parts: Array<{ text: string }>;
}

export function normalizeAlternatingHistory(rawHistory: unknown): ChatHistoryTurn[] {
  const list = Array.isArray(rawHistory) ? rawHistory.slice(-16) : [];
  const cleanedTurns = list
    .filter(
      (item: unknown): item is { role: "user" | "model"; text: string } =>
        typeof item === "object" &&
        item !== null &&
        ((item as { role?: unknown }).role === "user" ||
          (item as { role?: unknown }).role === "model") &&
        typeof (item as { text?: unknown }).text === "string" &&
        (item as { text: string }).text.trim().length > 0
    )
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 2000),
    }));

  const alternatingHistory: ChatHistoryTurn[] = [];
  for (const turn of cleanedTurns) {
    const expectedRole = alternatingHistory.length % 2 === 0 ? "user" : "model";
    if (turn.role === expectedRole) {
      alternatingHistory.push({ role: turn.role, parts: [{ text: turn.text }] });
    }
  }
  if (alternatingHistory.length % 2 === 1) {
    alternatingHistory.pop();
  }
  return alternatingHistory;
}
