export type DiffStatus = "added" | "removed" | "modified" | "matched";

export interface DiffEntry {
  id: string;
  path: string;
  status: DiffStatus;
  leftValue?: unknown;
  rightValue?: unknown;
}

export interface DiffSummary {
  totalLeft: number;
  totalRight: number;
  matched: number;
  added: number;
  removed: number;
  modified: number;
  isIdentical: boolean;
}

export interface DiffResult {
  entries: DiffEntry[];
  summary: DiffSummary;
}

export const SAMPLE_LEFT = JSON.stringify(
  {
    service: "billing-api",
    version: "2.1.0",
    active: true,
    regions: ["us-east-1", "eu-west-1", "ap-south-1"],
    limits: {
      requestsPerMinute: 1200,
      burst: 300,
    },
    users: [
      { id: 1, name: "Alice", role: "admin" },
      { id: 2, name: "Bob", role: "editor" },
    ],
  },
  null,
  2
);

export const SAMPLE_RIGHT = JSON.stringify(
  {
    version: "2.1.0",
    active: true,
    service: "billing-api",
    regions: ["ap-south-1", "us-east-1", "eu-west-1"],
    limits: {
      burst: 300,
      requestsPerMinute: 1500,
    },
    users: [
      { role: "editor", name: "Bob", id: 2 },
      { role: "admin", name: "Alice", id: 1 },
      { id: 3, name: "Charlie", role: "viewer" },
    ],
  },
  null,
  2
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Produces a canonical JSON string where object keys are sorted recursively.
 * Used for position-independent equality and multiset matching.
 */
export function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(",")}]`;
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort();
    const pairs = keys.map(
      (k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`
    );
    return `{${pairs.join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Counts leaf entries in a JSON value (for summary metrics).
 */
export function countEntries(value: unknown): number {
  if (Array.isArray(value)) {
    if (value.length === 0) return 1;
    return value.length;
  }
  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return 1;
    return keys.length;
  }
  return 1;
}

export function formatValue(value: unknown): string {
  if (value === undefined) return "-";
  if (typeof value === "string") return JSON.stringify(value);
  return JSON.stringify(value, null, 2);
}

function formatCompact(value: unknown): string {
  if (value === undefined) return "-";
  return JSON.stringify(value);
}

function diffValues(
  left: unknown,
  right: unknown,
  path: string,
  ignoreOrder: boolean,
  entries: DiffEntry[]
): void {
  // Identical primitives or null
  if (Object.is(left, right)) {
    entries.push({
      id: `${path}-${entries.length}`,
      path,
      status: "matched",
      leftValue: left,
      rightValue: right,
    });
    return;
  }

  // Both are plain objects
  if (isPlainObject(left) && isPlainObject(right)) {
    const allKeys = Array.from(
      new Set([...Object.keys(left), ...Object.keys(right)])
    );
    const orderedKeys = ignoreOrder ? allKeys.sort() : allKeys;

    if (orderedKeys.length === 0) {
      entries.push({
        id: `${path}-${entries.length}`,
        path,
        status: "matched",
        leftValue: {},
        rightValue: {},
      });
      return;
    }

    for (const key of orderedKeys) {
      const nextPath = path === "$" ? `$.${key}` : `${path}.${key}`;
      const hasLeft = Object.prototype.hasOwnProperty.call(left, key);
      const hasRight = Object.prototype.hasOwnProperty.call(right, key);

      if (hasLeft && !hasRight) {
        entries.push({
          id: `${nextPath}-${entries.length}`,
          path: nextPath,
          status: "removed",
          leftValue: left[key],
        });
      } else if (!hasLeft && hasRight) {
        entries.push({
          id: `${nextPath}-${entries.length}`,
          path: nextPath,
          status: "added",
          rightValue: right[key],
        });
      } else {
        diffValues(left[key], right[key], nextPath, ignoreOrder, entries);
      }
    }
    return;
  }

  // Both are arrays
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length === 0 && right.length === 0) {
      entries.push({
        id: `${path}-${entries.length}`,
        path,
        status: "matched",
        leftValue: [],
        rightValue: [],
      });
      return;
    }

    if (ignoreOrder) {
      // Multiset comparison: match entries regardless of array position
      const rightBuckets = new Map<string, unknown[]>();
      for (const item of right) {
        const key = canonicalStringify(item);
        const list = rightBuckets.get(key) ?? [];
        list.push(item);
        rightBuckets.set(key, list);
      }

      const unmatchedLeft: unknown[] = [];
      for (const item of left) {
        const key = canonicalStringify(item);
        const list = rightBuckets.get(key);
        if (list && list.length > 0) {
          const matchedRight = list.shift()!;
          entries.push({
            id: `${path}-match-${entries.length}`,
            path: `${path}[*]`,
            status: "matched",
            leftValue: item,
            rightValue: matchedRight,
          });
        } else {
          unmatchedLeft.push(item);
        }
      }

      const unmatchedRight: unknown[] = [];
      for (const list of rightBuckets.values()) {
        unmatchedRight.push(...list);
      }

      for (const item of unmatchedLeft) {
        entries.push({
          id: `${path}-rem-${entries.length}`,
          path: `${path}[*]`,
          status: "removed",
          leftValue: item,
        });
      }

      for (const item of unmatchedRight) {
        entries.push({
          id: `${path}-add-${entries.length}`,
          path: `${path}[*]`,
          status: "added",
          rightValue: item,
        });
      }
      return;
    }

    // Strict positional array comparison
    const maxLen = Math.max(left.length, right.length);
    for (let i = 0; i < maxLen; i++) {
      const nextPath = `${path}[${i}]`;
      if (i >= left.length) {
        entries.push({
          id: `${nextPath}-${entries.length}`,
          path: nextPath,
          status: "added",
          rightValue: right[i],
        });
      } else if (i >= right.length) {
        entries.push({
          id: `${nextPath}-${entries.length}`,
          path: nextPath,
          status: "removed",
          leftValue: left[i],
        });
      } else {
        diffValues(left[i], right[i], nextPath, ignoreOrder, entries);
      }
    }
    return;
  }

  // Different types or different primitive values
  entries.push({
    id: `${path}-${entries.length}`,
    path,
    status: "modified",
    leftValue: left,
    rightValue: right,
  });
}

export function compareJson(
  left: unknown,
  right: unknown,
  ignoreOrder: boolean
): DiffResult {
  const entries: DiffEntry[] = [];
  diffValues(left, right, "$", ignoreOrder, entries);

  let matched = 0;
  let added = 0;
  let removed = 0;
  let modified = 0;

  for (const entry of entries) {
    if (entry.status === "matched") matched++;
    else if (entry.status === "added") added++;
    else if (entry.status === "removed") removed++;
    else if (entry.status === "modified") modified++;
  }

  return {
    entries,
    summary: {
      totalLeft: countEntries(left),
      totalRight: countEntries(right),
      matched,
      added,
      removed,
      modified,
      isIdentical: added === 0 && removed === 0 && modified === 0,
    },
  };
}

export function tryParseJson(
  raw: string
): { ok: true; value: unknown } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Empty JSON input" };
  }
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export { formatCompact };
