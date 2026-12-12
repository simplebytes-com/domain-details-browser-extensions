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
