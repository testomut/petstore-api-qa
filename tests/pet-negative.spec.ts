import { expect } from '@playwright/test';
import { test } from '../fixtures/apiTest';
import { createPet, deletePet, findPetsByStatus, getPet } from '../utils/ApiRequests';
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

  test('PET-009 rejects a pet without the required name', qaseCase(15), async ({ request, cleanup }, { parallelIndex }) => {
    const id = 1_100_000_000 + parallelIndex;

    await test.step('Verify the pet ID is free and register cleanup', async () => {
      await expectStatus(await getPet(request, id), 404);
      cleanup(api => deletePet(api, id));
    });

    await test.step('Submit a pet without a name and verify the API rejects it', async () => {
      const response = await createPet(request, { id, photoUrls: ['https://example.com/pet.jpg'], status: 'available' });
      test.fail(true, 'Known missing-name bug: docs/petstore-findings.md#confirmed-bugs');
      expect.soft(response.status(), 'A missing required name should return a client error').toBeGreaterThanOrEqual(400);
      expect.soft(response.status()).toBeLessThan(500);
    });

    await test.step('Verify no pet was saved', async () => {
      await expectStatus(await getPet(request, id), 404);
    });
  });
});
