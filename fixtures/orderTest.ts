import { test as base, type APIResponse } from '@playwright/test';
import { createOrder as postOrder, deleteOrder, getOrder } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';

function orderDataForWorker(parallelIndex: number) {
  return { id: 100 + parallelIndex, petId: 1, quantity: 1, status: 'placed', complete: false };
}

type Order = ReturnType<typeof orderDataForWorker>;

type Fixtures = {
  createOrder: { order: Order; response: APIResponse };
};

export const test = base.extend<Fixtures>({
  createOrder: async ({ request }, use, testInfo) => {
    const order = orderDataForWorker(testInfo.parallelIndex);
    await test.step(`Precondition: verify order ID #${order.id} is free`, async () => {
      await expectStatus(await getOrder(request, order.id), 404);
    });
    try {
      const response = await test.step(`Precondition: create order #${order.id}`, async () => {
        const created = await postOrder(request, order);
        await expectStatus(created, 200);
        return created;
      });
      await use({ order, response });
    } finally {
      await test.step(`Teardown: clean up order #${order.id}`, async () => {
        const existing = await getOrder(request, order.id);
        if (existing.status() !== 404) {
          await expectStatus(existing, 200);
          await expectStatus(await deleteOrder(request, order.id), 200);
        }
      });
    }
  },
});
