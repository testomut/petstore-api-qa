import { qase } from 'playwright-qase-reporter/playwright';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';
import { expect, test } from '@playwright/test';

test('PET-004 GET /pet/findByStatus returns JSON matching its OpenAPI 200 schema', async ({ request }) => {
  qase.id(4);
  const contract = JSON.parse(readFileSync('contracts/petstore-v3.json', 'utf8'));
  const documentedResponse = contract.paths['/pet/findByStatus'].get.responses['200'];
  const schema = documentedResponse.content['application/json'].schema;
  const ajv = new Ajv({ allErrors: true });
  // OpenAPI XML metadata does not constrain JSON. JS cannot check full int64 precision.
  ajv.addKeyword('xml').addKeyword('example').addKeyword('components').addFormat('int64', true);
  const validate = ajv.compile({ ...schema, components: contract.components });

  const response = await request.get('/api/v3/pet/findByStatus', {
    params: { status: 'available' },
    headers: { Accept: 'application/json' },
  });
  expect(response.status(), await response.text()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^application\/json(?:\s*;|$)/i);
  const valid = validate(await response.json());
  expect(valid, ajv.errorsText(validate.errors)).toBe(true);
});
