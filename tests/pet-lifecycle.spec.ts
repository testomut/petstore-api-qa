import { qase } from 'playwright-qase-reporter/playwright';
import { randomInt } from 'node:crypto';
import { expect, test } from '@playwright/test';

const PETS = '/api/v3/pet';

test('PET-001 a created pet can be retrieved and then removed @smoke', async ({ request }) => {
  qase.id(1);
  const id = randomInt(1_000_000_000, 2_000_000_000);
  const pet = {
    id,
    name: `qa-pet-${id}`,
    photoUrls: ['https://example.com/pet.jpg'],
    status: 'available',
  };
  let created = false;

  async function removePet() {
    const response = await request.delete(`${PETS}/${id}`);
    expect(response.status(), await response.text()).toBe(200);
  }

  try {
    await test.step('Create a pet and verify the returned details', async () => {
      const response = await request.post(PETS, { data: pet });
      expect(response.status(), await response.text()).toBe(200);
      created = true;
      expect(await response.json()).toMatchObject(pet);
    });

    await test.step('Fetch the pet independently and verify persisted fields', async () => {
      const response = await request.get(`${PETS}/${id}`);
      expect(response.status(), await response.text()).toBe(200);
      expect(await response.json()).toMatchObject(pet);
    });
  } catch (error) {
    // eslint-disable-next-line playwright/no-conditional-in-test
    if (created) {
      // Preserve the original test failure if cleanup also fails.
      await removePet().catch(async (cleanupError: unknown) => {
        await test.info().attach('cleanup-error', {
          body: String(cleanupError),
          contentType: 'text/plain',
        });
      });
    }
    throw error;
  }

  await test.step('Delete the pet', removePet);

  await test.step('Verify the deleted pet can no longer be fetched', async () => {
    const response = await request.get(`${PETS}/${id}`);
    expect(response.status(), await response.text()).toBe(404);
  });
});
