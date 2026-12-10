import { expect } from '@playwright/test';
import { test } from '../fixtures/orderTest';
import { deleteOrder, getOrder } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';

test.describe('Store orders', () => {
  test('STORE-001 creates an order @smoke', async ({ createOrder: { order, response } }) => {
    await test.step('Verify the order creation response', async () => {
      expect(await response.json()).toMatchObject(order);
    });
  });

  test('STORE-002 retrieves an order @smoke', async ({ request, createOrder: { order } }) => {
    await test.step('Retrieve the order and verify its details', async () => {
      const response = await getOrder(request, order.id, 'application/json');
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(order);
    });
  });

  test('STORE-003 deletes an order @smoke', async ({ request, createOrder: { order } }) => {
    await test.step('Delete the order and verify the response', async () => {
      await expectStatus(await deleteOrder(request, order.id), 200);
    });
  });

  test('STORE-004 returns 404 for a deleted order @smoke', async ({ request, createOrder: { order } }) => {
    await test.step('Delete the order', async () => {
      await expectStatus(await deleteOrder(request, order.id), 200);
    });

    await test.step('Verify the deleted order returns 404', async () => {
      await expectStatus(await getOrder(request, order.id), 404);
    });
  });
});
