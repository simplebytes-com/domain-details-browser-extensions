import { fakeBrowser } from 'wxt/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { recordReferral, setShareReferrals } from '../lib/referrals';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  fakeBrowser.reset();
});

it('requires separate consent, rotates the identifier and stops on withdrawal', async () => {
  const send = vi.fn().mockResolvedValue({});
  vi.stubGlobal('fetch', send);
  vi.useFakeTimers();
  const click = () => recordReferral('example.org', 'sedo');
  await click();
  expect(send).not.toHaveBeenCalled();
  await setShareReferrals(true);
  await click();
  await click();
  expect(send).toHaveBeenCalledTimes(2);
  const body = (index: number) => JSON.parse(send.mock.calls[index]![1].body);
  expect(body(0)).toEqual({ domain: 'example.org', marketplace: 'sedo', surface: 'extension', browser: expect.any(String) });
  expect(body(0)).toEqual(body(1));
  vi.advanceTimersByTime(31 * 86400_000);
  await click();
  expect(body(0).browser).not.toEqual(body(2).browser);
  await setShareReferrals(false);
  await click();
  expect(send).toHaveBeenCalledTimes(3);
});

it('clears a pending identifier and skips reporting when consent is withdrawn during creation', async () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  await setShareReferrals(true);
  let withdrawal: Promise<void> | undefined;
  const uuid = vi.spyOn(crypto, 'randomUUID').mockImplementationOnce(() => {
    withdrawal = setShareReferrals(false);
    return '00000000-0000-4000-8000-000000000001';
  });
  try {
    await recordReferral('example.org', 'sedo');
    expect(uuid).toHaveBeenCalled();
    await withdrawal;
    expect(send).not.toHaveBeenCalled();
    expect((await fakeBrowser.storage.local.get('referral-key'))['referral-key'] ?? null).toBeNull();
  } finally {
    uuid.mockRestore();
  }
});
