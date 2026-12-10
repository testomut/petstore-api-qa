import { readFileSync } from 'node:fs';
import Ajv from 'ajv';
import { expect } from '@playwright/test';
import { test } from '../fixtures/apiTest';
import { findPetsByStatus } from '../utils/ApiRequests';
import { expectStatus } from '../utils/expectStatus';
import { qaseCase } from '../utils/qaseCase';

test.describe('Pet API contract', () => {
  test('PET-004 findByStatus matches the OpenAPI response schema', qaseCase(4),
    async ({ request, createPet: { pet } }) => {
      const { ajv, validate } = await test.step('Prepare the OpenAPI response schema', () => {
        const contract = JSON.parse(readFileSync('contracts/petstore-v3.json', 'utf8'));
        const documentedResponse = contract.paths['/pet/findByStatus'].get.responses['200'];
        const schema = documentedResponse.content['application/json'].schema;
        const ajv = new Ajv({ allErrors: true });
        // OpenAPI XML metadata does not constrain JSON. JS cannot check full int64 precision.
        ajv.addKeyword('xml').addKeyword('example').addKeyword('components').addFormat('int64', true);
        return { ajv, validate: ajv.compile({ ...schema, components: contract.components }) };
      });

      const response = await test.step('Request available pets and verify a 200 JSON response', async () => {
        const result = await findPetsByStatus(request, 'available', 'application/json');
        await expectStatus(result, 200);
        expect(result.headers()['content-type']).toMatch(/^application\/json(?:\s*;|$)/i);
        return result;
      });

      await test.step('Verify the JSON body matches the OpenAPI schema', async () => {
        const body = await response.json();
        const valid = validate(body);
        expect(valid, ajv.errorsText(validate.errors)).toBe(true);
        expect(body, `Expected fixture pet #${pet.id} in the response`).toContainEqual(
          expect.objectContaining({ id: pet.id }),
        );
      });
    },
  );
});
