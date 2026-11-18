import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookupDomain, searchMarketplaces } from '../lib/api';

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

  it('normalizes marketplace listings', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            checked: ['afternic', 'sedo'],
            marketplaces: {
              afternic: { success: true, listing: { price: 2500, currency: 'USD' } },
              sedo: { success: false },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(searchMarketplaces('example.com')).resolves.toMatchObject({
      checked: ['afternic', 'sedo'],
      listings: [
        { marketplace: 'afternic', found: true, price: 2500, currency: 'USD' },
        { marketplace: 'sedo', found: false },
      ],
    });
    expect(fetch).toHaveBeenCalledWith(
      'https://api.domaindetails.com/api/marketplace/search?domain=example.com',
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-Extension-Client': expect.any(String),
        }),
      }),
    );
  });

  it('preserves rate-limit retry timing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ error: 'Lookup limit reached.' }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': '60' } },
    )));

    await expect(searchMarketplaces('example.com')).rejects.toThrow(
      'Lookup limit reached. Try again in 60 seconds.',
    );
  });
});
