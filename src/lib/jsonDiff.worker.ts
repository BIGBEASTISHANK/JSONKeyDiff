import { compareJson, tryParseJson, type DiffResult } from "./jsonDiff";

export interface WorkerRequest {
  id: number;
  leftText: string;
  rightText: string;
  ignoreOrder: boolean;
}

export interface WorkerResponse {
  id: number;
  leftError: string | null;
  rightError: string | null;
  result: DiffResult | null;
  durationMs: number;
  leftTopEntries: number;
  rightTopEntries: number;
}

function getTopEntries(value: unknown): number {
  if (Array.isArray(value)) return value.length === 0 ? 1 : value.length;
  if (typeof value === "object" && value !== null) {
    const len = Object.keys(value).length;
    return len === 0 ? 1 : len;
  }
  return 1;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, leftText, rightText, ignoreOrder } = event.data;
  const start = performance.now();

  const leftParsed = tryParseJson(leftText);
  const rightParsed = tryParseJson(rightText);

  const response: WorkerResponse = {
    id,
    leftError: leftParsed.ok ? null : leftParsed.error,
    rightError: rightParsed.ok ? null : rightParsed.error,
    result:
      leftParsed.ok && rightParsed.ok
        ? compareJson(leftParsed.value, rightParsed.value, ignoreOrder)
        : null,
    durationMs: Math.round(performance.now() - start),
    leftTopEntries: leftParsed.ok ? getTopEntries(leftParsed.value) : 0,
    rightTopEntries: rightParsed.ok ? getTopEntries(rightParsed.value) : 0,
  };

  self.postMessage(response);
};
