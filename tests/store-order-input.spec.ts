import { expect } from '@playwright/test';
import { test } from '../fixtures/apiTest';
import { createOrder, deleteOrder, getOrder } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

type OrderInput = {
  id?: number | string;
  petId?: number;
  quantity: number;
  status: string;
  complete: boolean;
};

const scenarios: { title: string; qaseId: number; patch: Partial<OrderInput>; storedId?: number }[] = [
  { title: 'STORE-005 rejects a missing order ID [business rule]', qaseId: 22, patch: { id: undefined }, storedId: 0 },
  { title: 'STORE-007 rejects petId -1 [business rule]', qaseId: 24, patch: { petId: -1 } },
  { title: 'STORE-008 rejects petId 0 [business rule]', qaseId: 25, patch: { petId: 0 } },
  { title: 'STORE-009 rejects a missing petId [business rule]', qaseId: 26, patch: { petId: undefined } },
  { title: 'STORE-010 rejects negative quantity [business rule]', qaseId: 27, patch: { quantity: -5 } },
  { title: 'STORE-011 rejects zero quantity [business rule]', qaseId: 28, patch: { quantity: 0 } },
  { title: 'STORE-012 rejects a status outside the OpenAPI enum', qaseId: 29, patch: { status: 'bogus' } },
  { title: 'STORE-013 rejects an unknown positive petId [business rule]', qaseId: 30, patch: { petId: 2_000_000_000 } },
];

test.describe('Store order input checks', () => {
  test('STORE-006 rejects a nonnumeric string order ID', qaseCase(23), async ({ request }) => {
    await test.step('Submit a string ID and verify 400', async () => {
      const order = { id: 'not-an-id', petId: 1, quantity: 1, status: 'placed', complete: false };
      await expectStatus(await createOrder(request, order), 400);
    });
  });

  for (const { title, qaseId, patch, storedId } of scenarios) {
    test(title, qaseCase(qaseId), async ({ request, cleanup }, { parallelIndex }) => {
      const requiresClarification = title.endsWith('[business rule]');
      // eslint-disable-next-line playwright/no-skipped-test -- Proposed rules are opt-in until agreed.
      test.skip(requiresClarification && process.env.PETSTORE_CHECK_BUSINESS_RULES !== '1',
        'Manual check: docs/petstore-findings.md#requirements-to-clarify');

      const order = { id: 180 + parallelIndex, petId: 1, quantity: 1, status: 'placed', complete: false, ...patch };
      const idToCheck = storedId ?? 180 + parallelIndex;

      await test.step('Verify the order ID is free and register cleanup', async () => {
        await expectStatus(await getOrder(request, idToCheck), 404);
        cleanup(api => deleteOrder(api, idToCheck));
      });

      await test.step('Submit invalid data and verify the API rejects it', async () => {
        const response = await createOrder(request, order);
        test.fail(!requiresClarification, 'Known contract violation: docs/petstore-findings.md#confirmed-bugs');
        expect.soft(response.status(), 'Invalid input should return a client error').toBeGreaterThanOrEqual(400);
        expect.soft(response.status()).toBeLessThan(500);
      });

      await test.step('Verify no order was saved', async () => {
        await expectStatus(await getOrder(request, idToCheck), 404);
      });
    });
  }
});
