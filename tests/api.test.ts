import { examples } from '../contracts/domain-v1.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing';
import { lookupDomain, resetEdgeTokenStateForTests, searchMarketplaces } from '../lib/api';

const marketplaceBody = JSON.stringify({
  directSale: { status: 'advertised', prices: [{ currency: 'USD', amount: '123.00' }] },
  checked: ['afternic', 'sedo'],
  marketplaces: {
    afternic: { success: true, listing: { price: 2500, currency: 'USD' } },
    sedo: { success: false },
  },
});

const marketplaceResponse = () =>
  new Response(marketplaceBody, { status: 200, headers: { 'Content-Type': 'application/json' } });

const edgeTokenResponse = (token: string) =>
  new Response(
    JSON.stringify({ token, expiresAt: Math.floor(Date.now() / 1000) + 3600, lane: 'ext' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );

const isEdgeTokenUrl = (url: unknown) => String(url).endsWith('/edge-token');

beforeEach(() => {
  fakeBrowser.reset();
  resetEdgeTokenStateForTests();
});

afterEach(() => vi.restoreAllMocks());

describe('extension API clients', () => {
  it('normalizes the lookup endpoint response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            domain: 'example.com',
            actualSource: 'rdap',
            standardizedData: [{ key: 'Registrar', value: 'Example Registrar' }],
            rawData: '{}',
            lookedUpAt: '2026-07-13T12:00:00.000Z',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(lookupDomain('example.com')).resolves.toMatchObject({
      domain: 'example.com',
      method: 'RDAP',
      fields: [{ key: 'Registrar', value: 'Example Registrar' }],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://ext.domaindetails.com/v1/lookup',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ domain: 'example.com' }) }),
    );
  });

  it('normalizes marketplace listings and identifies the extension client', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: unknown) =>
        isEdgeTokenUrl(url) ? edgeTokenResponse('token-1') : marketplaceResponse(),
      ),
    );

    await expect(searchMarketplaces('example.com')).resolves.toMatchObject({
      directSale: { status: 'advertised', prices: [{ currency: 'USD', amount: '123.00' }] },
      checked: ['afternic', 'sedo'],
      listings: [
        { marketplace: 'afternic', found: true, price: 2500, currency: 'USD' },
        { marketplace: 'sedo', found: false },
      ],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.domaindetails.com/api/marketplace/search?domain=example.com',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-Extension-Client': expect.any(String) }),
      }),
    );
  });

  it('attaches the edge token to marketplace searches when minting succeeds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: unknown) =>
        isEdgeTokenUrl(url) ? edgeTokenResponse('token-1') : marketplaceResponse(),
      ),
    );

    await expect(searchMarketplaces('example.com')).resolves.toMatchObject({
      checked: ['afternic', 'sedo'],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.domaindetails.com/edge-token',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(fetch).toHaveBeenCalledWith(
      'https://api.domaindetails.com/api/marketplace/search?domain=example.com',
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-DD-Token': 'token-1',
          'X-Extension-Client': expect.any(String),
        }),
      }),
    );
  });

  it('still completes marketplace searches when the edge token mint fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: unknown) => {
        if (isEdgeTokenUrl(url)) throw new Error('network down');
        return marketplaceResponse();
      }),
    );

    await expect(searchMarketplaces('example.com')).resolves.toMatchObject({
      checked: ['afternic', 'sedo'],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.domaindetails.com/api/marketplace/search?domain=example.com',
      expect.objectContaining({
        headers: expect.not.objectContaining({ 'X-DD-Token': expect.anything() }),
      }),
    );
  });

  it('mints a fresh token and retries once when the gateway rejects the token', async () => {
    let mintedTokens = 0;
    let marketplaceCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: unknown) => {
        if (isEdgeTokenUrl(url)) {
          mintedTokens += 1;
          return edgeTokenResponse(`token-${mintedTokens}`);
        }
        marketplaceCalls += 1;
        return marketplaceCalls === 1 ? new Response(null, { status: 401 }) : marketplaceResponse();
      }),
    );

    await expect(searchMarketplaces('example.com')).resolves.toMatchObject({
      checked: ['afternic', 'sedo'],
    });
    expect(mintedTokens).toBe(2);
    expect(marketplaceCalls).toBe(2);
    expect(fetch).toHaveBeenLastCalledWith(
      'https://api.domaindetails.com/api/marketplace/search?domain=example.com',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-DD-Token': 'token-2' }),
      }),
    );
  });

  it('preserves rate-limit retry timing', async () => {
    // A fresh Response per call: the edge-token mint also hits this stub, and
    // a shared Response's body can only be consumed once.
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => new Response(
      JSON.stringify({ error: 'Lookup limit reached.' }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '60' } },
    )));

    await expect(searchMarketplaces('example.com')).rejects.toThrow(
      'Lookup limit reached. Try again in 60 seconds.',
    );
  });
});

it.each(examples)('preserves availability evidence for $domain', async ({ domain, available, method }) => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ domain, available, actualSource: method })));
  expect((await lookupDomain(domain)).available).toBe(available ?? undefined);
});

it('separates unknown providers from negative evidence and rejects contradictory listings', async () => {
  const { normalizeMarketplaceListings } = await import('../lib/api');
  expect(normalizeMarketplaceListings({
    checked: ['sedo', 'atom', 'dynadot'],
    marketplaces: {
      sedo: { success: false, listing: { url: 'https://example.com' } },
      atom: { listing: { price: 240, currency: 'EUR', url: 'javascript:noop()' } },
    },
    providerOutcomes: { afternic: { status: 'unknown' }, namesilo: { status: 'listed' } },
  })).toEqual([
    { marketplace: 'sedo', found: false, outcome: 'unknown' },
    { marketplace: 'atom', found: true, outcome: 'listed', price: 240, currency: 'EUR' },
    { marketplace: 'afternic', found: false, outcome: 'unknown' },
    { marketplace: 'namesilo', found: false, outcome: 'unknown' },
    { marketplace: 'dynadot', found: false, outcome: 'not_listed' },
  ]);
});

it('preserves a positive result without price or URL', async () => {
  const { normalizeMarketplaceListings } = await import('../lib/api');
  expect(normalizeMarketplaceListings({
    checked: ['sedo'], results: { sedo: { found: true, status: 'Make offer' } },
  })).toEqual([{ marketplace: 'sedo', found: true, outcome: 'listed', status: 'Make offer' }]);
});

it('does not present conflicting listing evidence as a verified absence', async () => {
  const { normalizeMarketplaceListings } = await import('../lib/api');
  expect(normalizeMarketplaceListings({
    checked: ['sedo', 'atom'],
    results: { sedo: { found: true }, atom: { found: false, price: 250 } },
    providerOutcomes: { sedo: { status: 'not_listed' }, atom: { status: 'listed' } },
  })).toEqual([
    { marketplace: 'sedo', found: false, outcome: 'unknown' },
    { marketplace: 'atom', found: false, outcome: 'unknown' },
  ]);
});
