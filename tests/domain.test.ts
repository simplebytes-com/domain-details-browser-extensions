import { describe, expect, it } from 'vitest';
import { contextFromManualInput, extractDomainContext, normalizeDomainCandidate } from '../lib/domain';

describe('extractDomainContext', () => {
  it('extracts the domain from the exact Afternic forsale URL shape', () => {
    const context = extractDomainContext(
      'https://www.afternic.com/forsale/seocourse.com?utm_source=TDFS_DASLNC&utm_medium=parkedpages&utm_campaign=x_corp_tdfs-daslnc_base&traffic_type=TDFS_DASLNC&traffic_id=daslnc&',
    );

    expect(context).toEqual({
      domain: 'seocourse.com',
      source: 'marketplace_path',
      landerProvider: 'afternic',
      sourceLabel: 'Detected from Afternic lander',
    });
  });

  it('prefers an explicit marketplace domain query parameter', () => {
    expect(extractDomainContext('https://sedo.com/search?domain=example.co.uk'))?.toMatchObject({
      domain: 'example.co.uk',
      source: 'marketplace_query',
      landerProvider: 'sedo',
    });
  });

  it('extracts a domain from the loose ampersand path example', () => {
    expect(extractDomainContext('https://afternic.com/&domain.com'))?.toMatchObject({
      domain: 'domain.com',
      source: 'marketplace_path',
    });
  });

  it('uses the registrable domain for ordinary websites', () => {
    expect(extractDomainContext('https://docs.example.co.uk/path?q=one')).toEqual({
      domain: 'example.co.uk',
      source: 'current_site',
      sourceLabel: 'Current site',
    });
  });

  it('does not mistake the marketplace host for the researched domain', () => {
    expect(extractDomainContext('https://www.afternic.com/forsale/')).toBeNull();
  });

  it('falls back to page metadata for a marketplace URL without a domain', () => {
    expect(
      extractDomainContext('https://www.afternic.com/forsale/', {
        title: 'Example.ai is for sale',
      }),
    )?.toMatchObject({
      domain: 'example.ai',
      source: 'page_metadata',
    });
  });
});

describe('normalizeDomainCandidate', () => {
  it.each([
    ['https://www.Example.com/path', 'example.com'],
    ['subdomain.example.com', 'example.com'],
    ['https%3A%2F%2Fexample.dev%2Foffer', 'example.dev'],
    ['münich.de', 'xn--mnich-kva.de'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeDomainCandidate(input)).toBe(expected);
  });

  it('rejects invalid manual input', () => {
    expect(contextFromManualInput('not a domain')).toBeNull();
  });
});
