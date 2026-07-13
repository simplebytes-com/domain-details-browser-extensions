import { describe, expect, it } from 'vitest';
import { diffSnapshots, summarizeLookup } from '../lib/history';
import type { HistorySnapshot, LookupResponse } from '../lib/types';

describe('observed lookup history', () => {
  it('keeps only useful, printable fields in snapshots', () => {
    const response: LookupResponse = {
      domain: 'example.com',
      method: 'RDAP',
      fields: [
        { key: 'Registrar', value: 'Example Registrar' },
        { key: 'Nameservers', value: ['NS2.EXAMPLE.COM', 'NS1.EXAMPLE.COM'] },
        { key: 'Registrant Details', value: { email: 'private@example.com' } },
      ],
      rawData: 'raw data is never stored in observed history',
      lookedUpAt: '2026-07-13T12:00:00.000Z',
    };

    expect(summarizeLookup(response)).toEqual({
      Registrar: 'Example Registrar',
      Nameservers: ['NS1.EXAMPLE.COM', 'NS2.EXAMPLE.COM'],
    });
  });

  it('reports field-level changes between snapshots', () => {
    const previous: HistorySnapshot = {
      domain: 'example.com',
      lookedUpAt: '2026-07-12T12:00:00.000Z',
      method: 'WHOIS',
      fingerprint: 'old',
      summary: { Registrar: 'Old Registrar', Status: ['clientTransferProhibited'] },
    };
    const current: HistorySnapshot = {
      domain: 'example.com',
      lookedUpAt: '2026-07-13T12:00:00.000Z',
      method: 'RDAP',
      fingerprint: 'new',
      summary: { Registrar: 'New Registrar', Status: ['ok'] },
    };

    expect(diffSnapshots(current, previous)).toEqual([
      { key: 'Registrar', before: 'Old Registrar', after: 'New Registrar' },
      { key: 'Status', before: ['clientTransferProhibited'], after: ['ok'] },
    ]);
  });
});
