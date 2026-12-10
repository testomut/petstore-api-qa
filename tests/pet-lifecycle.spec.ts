import { expect } from '@playwright/test';
import { test } from '../fixtures/apiTest';
import { createPet as postPet, deletePet, getPet } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

test.describe('Pet lifecycle', () => {
  test('PET-001 creates a pet @smoke', qaseCase(6), async ({ createPet: { pet, response } }) => {
    await test.step('Verify the pet creation response', async () => {
      expect(await response.json()).toMatchObject(pet);
    });
  });

  test('PET-005 retrieves a pet @smoke', qaseCase(7), async ({ request, createPet: { pet } }) => {
    await test.step('Retrieve the pet and verify its details', async () => {
      const response = await getPet(request, pet.id);
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(pet);
    });
  });

  test('PET-006 deletes a pet @smoke', qaseCase(8), async ({ request, createPet: { pet } }) => {
    await test.step('Delete the pet and verify the response', async () => {
      await expectStatus(await deletePet(request, pet.id), 200);
    });
  });

  test('PET-007 returns 404 for a deleted pet @smoke', qaseCase(9), async ({ request, createPet: { pet } }) => {
    await test.step('Delete the pet', async () => {
      await expectStatus(await deletePet(request, pet.id), 200);
    });

    await test.step('Verify the deleted pet returns 404', async () => {
      await expectStatus(await getPet(request, pet.id), 404);
    });
  });

  test('PET-008 duplicate POST replaces the existing pet', qaseCase(10), async ({ request, createPet: { pet } }) => {
    const replacement = { ...pet, name: `${pet.name}-replacement` };

    await test.step('Post another pet with the same ID', async () => {
      const response = await postPet(request, replacement);
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(replacement);
    });

    await test.step('Retrieve the pet and verify the replacement was saved', async () => {
      const response = await getPet(request, pet.id);
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(replacement);
    });
  });
});
