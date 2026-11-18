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
  checked?: string[];
  marketplaces?: Record<string, RawMarketplaceListing>;
  results?: Record<string, RawMarketplaceListing>;
}

function normalizeMarketplaceListings(data: RawMarketplaceResponse): MarketplaceListing[] {
  const entries = Object.entries(data.marketplaces ?? data.results ?? {});
  return entries.map(([marketplace, result]) => {
    const listing = result.listing ?? result;
    const hasListing = result.listing != null || result.price != null || Boolean(result.url);
    const found = Boolean(result.found ?? hasListing);
    return {
      marketplace,
      found,
      ...(typeof listing.price === 'number' ? { price: listing.price } : {}),
      ...(listing.currency ? { currency: listing.currency } : {}),
      ...(listing.url ? { url: listing.url } : {}),
      ...(listing.status ? { status: listing.status } : {}),
    };
  });
}

export async function searchMarketplaces(
  domain: string,
  signal?: AbortSignal,
): Promise<MarketplaceResponse> {
  const response = await fetch(
    `${API_ORIGIN}/api/marketplace/search?domain=${encodeURIComponent(domain)}`,
    {
      signal: signal ?? null,
      headers: {
        'X-Extension-Client': await lookupClientIdItem.getValue(),
      },
    },
  );
  const raw = await parseJsonResponse<RawMarketplaceResponse>(response);
  return {
    checked: raw.checked ?? Object.keys(raw.marketplaces ?? raw.results ?? {}),
    listings: normalizeMarketplaceListings(raw),
    raw,
  };
}
