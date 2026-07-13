import { getDomain } from 'tldts';
import type { DomainContext, DomainSource } from './types';

const MARKETPLACE_HOSTS: Array<{ provider: string; hosts: string[] }> = [
  { provider: 'afternic', hosts: ['afternic.com'] },
  { provider: 'godaddy', hosts: ['godaddy.com', 'dan.com'] },
  { provider: 'sedo', hosts: ['sedo.com', 'sedoparking.com'] },
  { provider: 'atom', hosts: ['atom.com', 'squadhelp.com'] },
  { provider: 'hugedomains', hosts: ['hugedomains.com'] },
  { provider: 'sav', hosts: ['sav.com'] },
  { provider: 'namesilo', hosts: ['namesilo.com'] },
  { provider: 'namecheap', hosts: ['namecheap.com'] },
  { provider: 'brandbucket', hosts: ['brandbucket.com'] },
  { provider: 'saw', hosts: ['saw.com'] },
];

const PRIORITY_QUERY_KEYS = [
  'domain',
  'name',
  'target',
  'url',
  'redirect',
  'redirect_url',
  'q',
];

const DOMAIN_TOKEN = /(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?/giu;

function marketplaceProvider(hostname: string): string | undefined {
  const normalized = hostname.toLowerCase().replace(/^www\./, '');
  return MARKETPLACE_HOSTS.find(({ hosts }) =>
    hosts.some((host) => normalized === host || normalized.endsWith(`.${host}`)),
  )?.provider;
}

function safeDecode(value: string): string {
  let decoded = value;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const next = decodeURIComponent(decoded.replace(/\+/g, ' '));
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  return decoded;
}

export function normalizeDomainCandidate(value: string): string | null {
  const decoded = safeDecode(value.trim()).toLowerCase();
  if (!decoded) return null;

  const urlCandidate = decoded.includes('://') ? decoded : `https://${decoded}`;
  let hostname: string | null = null;
  try {
    hostname = new URL(urlCandidate).hostname;
  } catch {
    const match = decoded.match(DOMAIN_TOKEN)?.[0];
    hostname = match ?? null;
  }
  if (!hostname) return null;

  let ascii: string;
  try {
    ascii = new URL(`https://${hostname.replace(/^www\./, '').replace(/\.$/, '')}`).hostname;
  } catch {
    return null;
  }
  if (!ascii || ascii.length > 253) return null;

  const registrable = getDomain(ascii, { allowPrivateDomains: true });
  return registrable?.toLowerCase() ?? null;
}

function candidatesFromValue(value: string): string[] {
  const decoded = safeDecode(value);
  const direct = normalizeDomainCandidate(decoded);
  const matches = decoded.match(DOMAIN_TOKEN) ?? [];
  return [...new Set([direct, ...matches.map(normalizeDomainCandidate)].filter(Boolean))] as string[];
}

function chooseCandidate(
  values: string[],
  provider: string | undefined,
  source: DomainSource,
): DomainContext | null {
  const providerDomains = new Set(
    MARKETPLACE_HOSTS.flatMap(({ hosts }) => hosts.map((host) => normalizeDomainCandidate(host))),
  );
  for (const value of values) {
    for (const domain of candidatesFromValue(value)) {
      if (provider && providerDomains.has(domain)) continue;
      return {
        domain,
        source,
        ...(provider ? { landerProvider: provider } : {}),
        sourceLabel: provider
          ? `Detected from ${provider[0]!.toUpperCase()}${provider.slice(1)} lander`
          : 'Detected from this page',
      };
    }
  }
  return null;
}

export interface PageMetadata {
  canonicalUrl?: string;
  ogUrl?: string;
  title?: string;
  heading?: string;
}

export function extractDomainContext(rawUrl: string, metadata?: PageMetadata): DomainContext | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  if (!['http:', 'https:'].includes(url.protocol)) return null;
  const provider = marketplaceProvider(url.hostname);

  if (provider) {
    const priorityQueryValues = PRIORITY_QUERY_KEYS.flatMap((key) => url.searchParams.getAll(key));
    const queryResult = chooseCandidate(priorityQueryValues, provider, 'marketplace_query');
    if (queryResult) return queryResult;

    const pathResult = chooseCandidate(
      url.pathname.split('/').filter(Boolean).reverse(),
      provider,
      'marketplace_path',
    );
    if (pathResult) return pathResult;

    const remainingQueryResult = chooseCandidate(
      [...url.searchParams.values()],
      provider,
      'marketplace_query',
    );
    if (remainingQueryResult) return remainingQueryResult;

    const fragmentResult = chooseCandidate([url.hash.slice(1)], provider, 'marketplace_fragment');
    if (fragmentResult) return fragmentResult;
  }

  const currentDomain = normalizeDomainCandidate(url.hostname);
  if (currentDomain && !provider) {
    return {
      domain: currentDomain,
      source: 'current_site',
      sourceLabel: 'Current site',
    };
  }

  if (metadata) {
    const metadataResult = chooseCandidate(
      [metadata.canonicalUrl, metadata.ogUrl, metadata.heading, metadata.title].filter(Boolean) as string[],
      provider,
      'page_metadata',
    );
    if (metadataResult) return metadataResult;
  }

  return null;
}

export function contextFromManualInput(value: string, source: DomainSource = 'manual'): DomainContext | null {
  const domain = normalizeDomainCandidate(value);
  if (!domain) return null;
  return {
    domain,
    source,
    sourceLabel: source === 'context_menu' ? 'Context menu' : 'Entered manually',
  };
}

export function getMarketplaceProvider(hostname: string): string | undefined {
  return marketplaceProvider(hostname);
}
