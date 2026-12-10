import type { APIRequestContext } from '@playwright/test';

const pets = '/api/v3/pet';
const orders = '/api/v3/store/order';

export function createPet(request: APIRequestContext, data: object) {
  return request.post(pets, { data });
}

export function getPet(request: APIRequestContext, id: number) {
  return request.get(`${pets}/${id}`);
}

export function deletePet(request: APIRequestContext, id: number) {
  return request.delete(`${pets}/${id}`);
}

export function findPetsByStatus(request: APIRequestContext, status: string, accept?: string) {
  return request.get(`${pets}/findByStatus`, {
    params: { status },
    headers: accept ? { Accept: accept } : undefined,
  });
}

export function createOrder(request: APIRequestContext, data: object) {
  return request.post(orders, { data });
}

export function getOrder(request: APIRequestContext, id: number, accept?: string) {
  return request.get(`${orders}/${id}`, { headers: accept ? { Accept: accept } : undefined });
}

export function deleteOrder(request: APIRequestContext, id: number) {
  return request.delete(`${orders}/${id}`);
}
