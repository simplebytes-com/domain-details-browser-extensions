import { storage } from 'wxt/utils/storage';
import { HISTORY_LIMIT_PER_DOMAIN } from './config';
import type { HistoryChange, HistorySnapshot, LookupResponse } from './types';

type HistoryStore = Record<string, HistorySnapshot[]>;

const historyItem = storage.defineItem<HistoryStore>('local:domain-lookup-history', {
  fallback: {},
});

const SUMMARY_KEYS = [
  'Registrar',
  'Important Dates',
  'Status',
  'Nameservers',
  'DNSSEC',
  'registrar',
  'creationDate',
  'expirationDate',
  'updatedDate',
  'status',
  'nameservers',
  'dnssec',
];

function printableValue(value: unknown): string | string[] | null {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => (typeof item === 'string' || typeof item === 'number' ? [String(item)] : []))
      .sort();
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const flattened = Object.entries(record)
      .filter(([, item]) => item != null && item !== '')
      .map(([key, item]) => `${key}: ${String(item)}`);
    return flattened.length > 0 ? flattened : null;
  }
  return null;
}

export function summarizeLookup(response: LookupResponse): Record<string, string | string[]> {
  const summary: Record<string, string | string[]> = {};
  for (const field of response.fields) {
    if (!SUMMARY_KEYS.includes(field.key)) continue;
    const value = printableValue(field.value);
    if (value != null) summary[field.key] = value;
  }
  if (typeof response.available === 'boolean') summary.Availability = response.available ? 'Available' : 'Registered';
  return summary;
}

function stableStringify(value: Record<string, string | string[]>): string {
  return JSON.stringify(
    Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right))),
  );
}

export async function saveHistorySnapshot(response: LookupResponse): Promise<boolean> {
  const store = await historyItem.getValue();
  const existing = store[response.domain] ?? [];
  const summary = summarizeLookup(response);
  const fingerprint = stableStringify(summary);
  if (existing[0]?.fingerprint === fingerprint) return false;

  const snapshot: HistorySnapshot = {
    domain: response.domain,
    lookedUpAt: response.lookedUpAt,
    method: response.method,
    fingerprint,
    summary,
  };
  await historyItem.setValue({
    ...store,
    [response.domain]: [snapshot, ...existing].slice(0, HISTORY_LIMIT_PER_DOMAIN),
  });
  return true;
}

export async function getHistory(domain: string): Promise<HistorySnapshot[]> {
  const store = await historyItem.getValue();
  return store[domain] ?? [];
}

export function diffSnapshots(current: HistorySnapshot, previous?: HistorySnapshot): HistoryChange[] {
  if (!previous) return [];
  const keys = new Set([...Object.keys(current.summary), ...Object.keys(previous.summary)]);
  const changes: HistoryChange[] = [];
  for (const key of keys) {
    const before = previous.summary[key];
    const after = current.summary[key];
    if (JSON.stringify(before) === JSON.stringify(after)) continue;
    changes.push({ key, ...(before !== undefined ? { before } : {}), ...(after !== undefined ? { after } : {}) });
  }
  return changes;
}

export async function clearHistory(domain: string): Promise<void> {
  const store = await historyItem.getValue();
  const next = { ...store };
  delete next[domain];
  await historyItem.setValue(next);
}
