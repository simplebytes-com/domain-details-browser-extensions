export type DomainSource =
  | 'current_site'
  | 'marketplace_path'
  | 'marketplace_query'
  | 'marketplace_fragment'
  | 'page_metadata'
  | 'manual'
  | 'context_menu';

export interface DomainContext {
  domain: string;
  source: DomainSource;
  landerProvider?: string;
  sourceLabel: string;
}

export interface LookupField {
  key: string;
  value: unknown;
}

export interface LookupResponse {
  domain: string;
  available?: boolean;
  message?: string;
  method: 'RDAP' | 'WHOIS' | 'UNKNOWN';
  fields: LookupField[];
  rawData: string;
  lookedUpAt: string;
}

export interface MarketplaceListing {
  marketplace: string;
  found: boolean;
  outcome?: 'listed' | 'not_listed' | 'unknown';
  price?: number;
  currency?: string;
  url?: string;
  status?: string;
}

export interface MarketplaceResponse {
  directSale?: {
    status: 'advertised' | 'no_signal' | 'unknown' | 'out_of_scope';
    prices: { currency: string; amount: string }[];
  };
  checked: string[];
  checkedAt?: string;
  listings: MarketplaceListing[];
  raw: unknown;
}

export interface HistorySnapshot {
  domain: string;
  lookedUpAt: string;
  method: LookupResponse['method'];
  fingerprint: string;
  summary: Record<string, string | string[]>;
}

export interface HistoryChange {
  key: string;
  before?: string | string[];
  after?: string | string[];
}
