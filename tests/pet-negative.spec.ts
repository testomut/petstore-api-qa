import { qase } from 'playwright-qase-reporter/playwright';
import { randomInt } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('PET-002 GET /pet/{petId} returns 404 for an unknown numeric ID', async ({ request }) => {
  qase.id(2);
  // Use a separate range from the IDs allocated by the lifecycle test.
  const unknownId = randomInt(2_000_000_000, 2_100_000_000);
  const response = await request.get('/api/v3/pet/' + unknownId);
  expect(response.status(), await response.text()).toBe(404);
});

test('PET-003 GET /pet/findByStatus rejects a status outside the documented enum', async ({ request }) => {
  qase.id(3);
  const response = await request.get('/api/v3/pet/findByStatus', {
    params: { status: 'qa-unsupported-status' },
  });
  expect(response.status(), await response.text()).toBe(400);
});
