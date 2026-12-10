import { randomInt } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { qase } from 'playwright-qase-reporter/playwright';

test('STORE-001 places, reads and cancels a store order @smoke', async ({ request }) => {
  qase.id(5);
  // The OpenAPI descriptions overlap for read/cancel on IDs 11..999.
  const id = randomInt(100, 1000);
  const order = { id, petId: 1, quantity: 1, status: 'placed', complete: false };
  const path = '/api/v3/store/order';
  const url = path + '/' + id;
  const existing = await request.get(url);
  expect(existing.status(), 'fixture ID is already in use or lookup failed').toBe(404);
  const created = await request.post(path, { data: order });
  expect(created.status()).toBe(200);
  try {
    expect(await created.json()).toMatchObject(order);
    const fetched = await request.get(url, { headers: { Accept: 'application/json' } });
    expect(fetched.status()).toBe(200);
    expect(await fetched.json()).toMatchObject(order);
  } catch (error) {
    const cleanupStatus = await request.delete(url).then(r => String(r.status()), () => 'request failed');
    await test.info().attach('cleanup-status', { body: cleanupStatus, contentType: 'text/plain' });
    throw error;
  }
  expect((await request.delete(url)).status()).toBe(200);
  expect((await request.get(url)).status()).toBe(404);
});
