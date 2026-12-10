import { test } from '@playwright/test';
import { findPetsByStatus, getPet } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

test.describe('Pet API negative cases', () => {
  test('PET-002 returns 404 for an unknown pet ID', qaseCase(2),
    async ({ request }) => {
      const unknownId = 2_000_000_000;

      await test.step('Request an unknown pet and verify 404', async () => {
        const response = await getPet(request, unknownId);
        await expectStatus(response, 404);
      });
    },
  );

  test('PET-003 returns 400 for an unsupported pet status', qaseCase(3),
    async ({ request }) => {
      await test.step('Search with an unsupported status and verify 400', async () => {
        const response = await findPetsByStatus(request, 'qa-unsupported-status');
        await expectStatus(response, 400);
      });
    },
  );
});
