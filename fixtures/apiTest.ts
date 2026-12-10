import { expect, test as base, type APIRequestContext, type APIResponse } from '@playwright/test';
import { createPet as postPet, deletePet, getPet } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';

type Cleanup = (request: APIRequestContext) => Promise<APIResponse>;
type Pet = { id: number; name: string; photoUrls: string[]; status: 'available' };

type Fixtures = {
  cleanup: (remove: Cleanup) => void;
  createPet: { pet: Pet; response: APIResponse };
};

export const test = base.extend<Fixtures>({
  createPet: async ({ request, cleanup }, use, { parallelIndex }) => {
    const id = 1_000_000_000 + parallelIndex;
    const pet: Pet = {
      id,
      name: `qa-pet-${id}`,
      photoUrls: ['https://example.com/pet.jpg'],
      status: 'available',
    };

    await test.step(`Precondition: verify pet ID #${id} is free`, async () => {
      await expectStatus(await getPet(request, id), 404);
    });

    cleanup(api => deletePet(api, id));
    const response = await test.step(`Precondition: create pet #${id}`, async () => {
      const created = await postPet(request, pet);
      await expectStatus(created, 200);
      return created;
    });
    await use({ pet, response });
  },

  cleanup: async ({ request }, use) => {
    const removals: Cleanup[] = [];
    try {
      await use(remove => { removals.push(remove); });
    } finally {
      await test.step('Teardown: clean up test data', async () => {
        for (const remove of removals.reverse()) {
          const response = await remove(request);
          expect([200, 404], `Cleanup failed: ${response.url()}`).toContain(response.status());
        }
      });
    }
  },
});
