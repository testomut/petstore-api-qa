# Petstore findings and open questions

The findings below were reproduced against the Docker image pinned in the README. Paths are relative to `/api/v3`. Reproduce on a disposable container using a fresh ID whenever the request includes one.

## Confirmed bugs

| Test | Reproduction | Expected | Actual |
| --- | --- | --- | --- |
| `PET-009` | `POST /pet` with valid `id`, `photoUrls`, and `status`, but no `name`. | Reject the request and do not save a pet; `name` is required. | HTTP 200; GET confirms the pet was saved without a name. |
| `PET-010` | `POST /pet` with valid `name`, `photoUrls`, and `status`, but no `id`. | A schema-valid request must not cause a server error. The regression test expects a successful response with an assigned ID. | HTTP 500. |
| `PET-012` | `POST /pet` with valid `id`, `name`, and `status`, but no `photoUrls`. | Reject the request and do not save a pet; `photoUrls` is required. An explicit empty array is allowed. | HTTP 200; GET confirms the pet was saved with `photoUrls: []`. |
| `PET-014` | `POST /pet` with `status: "bogus"` and otherwise valid data. | Reject the request; only `available`, `pending`, and `sold` are allowed. | HTTP 200; GET returns the stored `bogus` status. |
| `STORE-012` | `POST /store/order` with `status: "bogus"` and otherwise valid data. | Reject the request; only `placed`, `approved`, and `delivered` are allowed. | HTTP 200; GET returns the stored `bogus` status. |

## Requirements to clarify

The tests labeled **business rule** check proposed validation, not rules defined by OpenAPI. They are skipped by default; see the [README](../README.md#install-and-run-locally) for the manual run.

- **Order ID** (`STORE-005`): should callers supply an ID, or should the service assign a unique one? Omitting it currently saves the order as ID 0.
- **Order pet ID** (`STORE-007`, `STORE-008`, `STORE-009`, `STORE-013`): must an order reference an existing pet? The API accepts negative, zero, omitted, and nonexistent positive IDs.
- **Order quantity** (`STORE-010`, `STORE-011`): must it be at least one? The API accepts negative and zero values; the schema defines no minimum.
- **Duplicate pet ID** (`PET-008`): should a repeated POST reject the duplicate or replace the existing pet? The pinned image replaces it; the schema does not define the behavior.
