import { API_ORIGIN, LOOKUP_ORIGIN } from './config';
import type { LookupResponse, MarketplaceListing, MarketplaceResponse } from './types';
import { storage } from 'wxt/utils/storage';

interface ExtensionLookupApiResponse {
  domain: string;
  available?: boolean;
  message?: string;
  actualSource?: string;
  dataSources?: Array<{ type?: string }>;
  standardizedData?: Array<{ key: string; value: unknown }>;
  rawData?: string;
  lookedUpAt?: string;
}

const lookupClientIdItem = storage.defineItem<string>('local:lookup-client-id', {
  init: () => crypto.randomUUID(),
});

const edgeTokenItem = storage.defineItem<{ token: string; expiresAt: number } | null>('local:edge-token', {
  fallback: null,
});

/** Refresh the token when it expires within this window (seconds). */
const EDGE_TOKEN_REFRESH_MARGIN_SECONDS = 10 * 60;
/** After a failed mint, do not try again for this long (ms). */
const EDGE_TOKEN_MINT_BACKOFF_MS = 60_000;

let edgeTokenMintBackoffUntil = 0;
let edgeTokenMintInFlight: Promise<string | null> | null = null;

/** Test-only: clear module-level mint state (backoff + single-flight). */
export function resetEdgeTokenStateForTests(): void {
  edgeTokenMintBackoffUntil = 0;
  edgeTokenMintInFlight = null;
}

async function mintEdgeToken(): Promise<string | null> {
  try {
    const response = await fetch(`${API_ORIGIN}/edge-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lane: 'ext', extensionClient: await lookupClientIdItem.getValue() }),
    });
    const data = await parseJsonResponse<{ token?: string; expiresAt?: number }>(response);
    if (typeof data.token !== 'string' || typeof data.expiresAt !== 'number') {
      throw new Error('Malformed edge token response');
    }
    await edgeTokenItem.setValue({ token: data.token, expiresAt: data.expiresAt });
    return data.token;
  } catch {
    edgeTokenMintBackoffUntil = Date.now() + EDGE_TOKEN_MINT_BACKOFF_MS;
    return null;
  }
}

/**
 * Returns a signed edge token for the gateway, minting one when needed.
 * Never throws: any failure returns null so lookups degrade to tokenless requests.
 */
export async function getEdgeToken(): Promise<string | null> {
  try {
    const stored = await edgeTokenItem.getValue();
    if (stored && stored.expiresAt - Date.now() / 1000 > EDGE_TOKEN_REFRESH_MARGIN_SECONDS) {
      return stored.token;
    }
    if (Date.now() < edgeTokenMintBackoffUntil) return null;
    edgeTokenMintInFlight ??= mintEdgeToken().finally(() => {
      edgeTokenMintInFlight = null;
    });
    return await edgeTokenMintInFlight;
  } catch {
    return null;
  }
}

function sourceFromResponse(response: ExtensionLookupApiResponse): LookupResponse['method'] {
  const source = response.actualSource ?? response.dataSources?.[0]?.type ?? '';
  const normalized = source.toUpperCase();
  if (normalized.includes('RDAP')) return 'RDAP';
  if (normalized.includes('WHOIS')) return 'WHOIS';
  return 'UNKNOWN';
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => null)) as (T & { error?: string; message?: string }) | null;
  if (!response.ok) {
    const retryAfter = response.headers.get('Retry-After');
    const message = body?.error ?? body?.message ?? `Request failed (${response.status})`;
    throw new Error(response.status === 429 && retryAfter
      ? `${message} Try again in ${retryAfter} seconds.`
      : message);
  }
  if (!body) throw new Error('The server returned an empty response');
  return body;
}

export async function lookupDomain(domain: string, signal?: AbortSignal): Promise<LookupResponse> {
  const response = await fetch(`${LOOKUP_ORIGIN}/v1/lookup`, {
    method: 'POST',
    signal: signal ?? null,
    headers: {
      'Content-Type': 'application/json',
      'X-Extension-Client': await lookupClientIdItem.getValue(),
    },
    body: JSON.stringify({ domain }),
  });
  const data = await parseJsonResponse<ExtensionLookupApiResponse>(response);
  return {
    domain: data.domain,
    ...(typeof data.available === 'boolean' ? { available: data.available } : {}),
    ...(data.message ? { message: data.message } : {}),
    method: sourceFromResponse(data),
    fields: data.standardizedData ?? [],
    rawData: data.rawData ?? '',
    lookedUpAt: data.lookedUpAt ?? new Date().toISOString(),
  };
}

interface RawMarketplaceListing {
  success?: boolean;
  available?: boolean;
  found?: boolean;
  listing?: {
    price?: number;
    currency?: string;
    url?: string;
    status?: string;
  } | null;
  price?: number;
  currency?: string;
  url?: string;
  status?: string;
}

interface RawMarketplaceResponse {
  directSale?: MarketplaceResponse['directSale'];
  checked?: string[];
  checkedAt?: string;
  providerOutcomes?: Record<string, { status: 'listed' | 'not_listed' | 'unknown' }>;
  marketplaces?: Record<string, RawMarketplaceListing>;
  results?: Record<string, RawMarketplaceListing>;
}

export function normalizeMarketplaceListings(data: RawMarketplaceResponse): MarketplaceListing[] {
  const results = data.marketplaces ?? data.results ?? {};
  const providers = new Set([...Object.keys(results), ...Object.keys(data.providerOutcomes ?? {}), ...data.checked ?? []]);
  return Array.from(providers, (marketplace): MarketplaceListing => {
    const result = results[marketplace];
    const listing = result?.listing ?? result;
    const explicit = data.providerOutcomes?.[marketplace]?.status;
    const evidence = result?.found === true || result?.listing != null || result?.price != null || Boolean(result?.url);
    if (explicit === 'unknown' || result?.success === false ||
        (explicit === 'listed' && (!evidence || result?.found === false)) ||
        (evidence && (explicit === 'not_listed' || result?.found === false))) {
      return { marketplace, found: false, outcome: 'unknown' };
    }
    if (explicit === 'not_listed' || !evidence || result?.found === false || !listing) {
      const confirmed = explicit === 'not_listed' || data.checked?.includes(marketplace);
      return { marketplace, found: false, outcome: confirmed ? 'not_listed' : 'unknown' };
    }
    return {
      marketplace, found: true, outcome: 'listed',
      ...(typeof listing.price === 'number' && listing.price > 0 ? { price: listing.price } : {}),
      ...(listing.currency ? { currency: listing.currency } : {}),
      ...(listing.url?.startsWith('https://') ? { url: listing.url } : {}),
      ...(listing.status ? { status: listing.status } : {}),
    };
  });
}

export async function searchMarketplaces(
  domain: string,
  signal?: AbortSignal,
): Promise<MarketplaceResponse> {
  const url = `${API_ORIGIN}/api/marketplace/search?domain=${encodeURIComponent(domain)}`;
  const clientId = await lookupClientIdItem.getValue();
  const request = (token: string | null): Promise<Response> =>
    fetch(url, {
      signal: signal ?? null,
      headers: {
        'X-Extension-Client': clientId,
        ...(token ? { 'X-DD-Token': token } : {}),
      },
    });

  const token = await getEdgeToken();
  let response = await request(token);
  if (response.status === 401 && token) {
    // The gateway rejected the token we sent: drop it, mint a fresh one, retry once.
    await edgeTokenItem.setValue(null);
    edgeTokenMintBackoffUntil = 0;
    response = await request(await getEdgeToken());
  }
  const raw = await parseJsonResponse<RawMarketplaceResponse>(response);
  return {
    ...(raw.directSale ? { directSale: raw.directSale } : {}),
    checked: raw.checked ?? Object.keys(raw.marketplaces ?? raw.results ?? {}),
    ...(raw.checkedAt && Number.isFinite(Date.parse(raw.checkedAt)) ? { checkedAt: raw.checkedAt } : {}),
    listings: normalizeMarketplaceListings(raw),
    raw,
  };
}
