import { expect } from '@playwright/test';
import { test } from '../fixtures/orderTest';
import { deleteOrder, getOrder } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

test.describe('Store orders', () => {
  test('STORE-001 creates an order @smoke', qaseCase(11), async ({ createOrder: { order, response } }) => {
    await test.step('Verify the order creation response', async () => {
      expect(await response.json()).toMatchObject(order);
    });
  });

  test('STORE-002 retrieves an order @smoke', qaseCase(12), async ({ request, createOrder: { order } }) => {
    await test.step('Retrieve the order and verify its details', async () => {
      const response = await getOrder(request, order.id, 'application/json');
      await expectStatus(response, 200);
      expect(await response.json()).toMatchObject(order);
    });
  });

  test('STORE-003 deletes an order @smoke', qaseCase(13), async ({ request, createOrder: { order } }) => {
    await test.step('Delete the order and verify the response', async () => {
      await expectStatus(await deleteOrder(request, order.id), 200);
    });
  });

  test('STORE-004 returns 404 for a deleted order @smoke', qaseCase(14), async ({ request, createOrder: { order } }) => {
    await test.step('Delete the order', async () => {
      await expectStatus(await deleteOrder(request, order.id), 200);
    });

    await test.step('Verify the deleted order returns 404', async () => {
      await expectStatus(await getOrder(request, order.id), 404);
    });
  });
});
