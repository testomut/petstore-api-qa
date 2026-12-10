import { expect } from '@playwright/test';
import { test } from '../fixtures/apiTest';
import { createPet, deletePet, getPet } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

const petData = { name: 'qa-pet', photoUrls: ['https://example.com/pet.jpg'], status: 'available' };

test.describe('Pet create input checks', () => {
  test('PET-010 assigns an ID when one is omitted', qaseCase(16), async ({ request, cleanup }) => {
    const pet = { ...petData, name: 'qa-generated-id' };

    const id = await test.step('Create without an ID and verify the assigned ID', async () => {
      const response = await createPet(request, pet);
      test.fail(true, 'Known omitted-ID bug: docs/petstore-findings.md#confirmed-bugs');
      await expectStatus(response, 200);
      const { id } = await response.json() as { id: number };
      expect(Number.isSafeInteger(id)).toBe(true);
      cleanup(api => deletePet(api, id));
      return id;
    });

    await test.step('Verify the pet is saved under the assigned ID', async () => {
      const response = await getPet(request, id);
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject({ id, ...pet });
    });
  });

  test('PET-011 rejects a nonnumeric string pet ID', qaseCase(17), async ({ request }) => {
    await test.step('Submit a string ID and verify 400', async () => {
      await expectStatus(await createPet(request, { ...petData, id: 'not-an-id' }), 400);
    });
  });

  for (const { title, qaseId, patch } of [
    { title: 'PET-012 rejects missing required photoUrls', qaseId: 18, patch: { photoUrls: undefined } },
    { title: 'PET-014 rejects a status outside the OpenAPI enum', qaseId: 20, patch: { status: 'bogus' } },
  ]) {
    test(title, qaseCase(qaseId), async ({ request, cleanup }, { parallelIndex }) => {
      const id = 1_200_000_000 + parallelIndex;

      await test.step('Verify the pet ID is free and register cleanup', async () => {
        await expectStatus(await getPet(request, id), 404);
        cleanup(api => deletePet(api, id));
      });

      await test.step('Submit invalid data and verify the API rejects it', async () => {
        const response = await createPet(request, { ...petData, id, ...patch });
        test.fail(true, 'Known contract violation: docs/petstore-findings.md#confirmed-bugs');
        expect.soft(response.status(), 'Invalid input should return a client error').toBeGreaterThanOrEqual(400);
        expect.soft(response.status()).toBeLessThan(500);
      });

      await test.step('Verify no pet was saved', async () => {
        await expectStatus(await getPet(request, id), 404);
      });
    });
  }

  test('PET-013 accepts an empty photoUrls array', qaseCase(19), async ({ request, cleanup }, { parallelIndex }) => {
    const id = 1_200_000_000 + parallelIndex;
    const pet = { ...petData, id, photoUrls: [] };

    await test.step('Verify the pet ID is free and register cleanup', async () => {
      await expectStatus(await getPet(request, id), 404);
      cleanup(api => deletePet(api, id));
    });

    await test.step('Create the pet with no photos', async () => {
      await expectStatus(await createPet(request, pet), 200);
    });

    await test.step('Verify the saved pet still has no photos', async () => {
      const response = await getPet(request, id);
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(pet);
    });
  });

  test('PET-015 keeps pets with the same name and different IDs', qaseCase(21), async ({ request, cleanup }, { parallelIndex }) => {
    const first = 1_300_000_000 + parallelIndex * 2;
    const pets = [first, first + 1].map(id => ({ ...petData, id, name: 'qa-shared-name' }));

    await test.step('Create two pets with the same name', async () => {
      for (const pet of pets) {
        await expectStatus(await getPet(request, pet.id), 404);
        cleanup(api => deletePet(api, pet.id));
        await expectStatus(await createPet(request, pet), 200);
      }
    });

    await test.step('Verify both pets remain retrievable by their own IDs', async () => {
      for (const pet of pets) {
        const response = await getPet(request, pet.id);
        await expectStatus(response, 200);
        expect(await response.json()).toMatchObject(pet);
      }
    });
  });
});
