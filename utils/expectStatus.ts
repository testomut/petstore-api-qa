import { expect, type APIResponse } from '@playwright/test';

export async function expectStatus(response: APIResponse, expected: number): Promise<void> {
  const actual = response.status();
  const details = actual === expected ? undefined : await response.text().catch(() => undefined);
  expect(actual, details).toBe(expected);
}
