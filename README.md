# Petstore API QA

## What’s implemented

This project tests the Swagger Petstore API with Playwright and TypeScript against a pinned Docker image. It focuses on operations that change data, invalid requests, and response changes that could break API clients.

| Area | Coverage |
| --- | --- |
| Pet lifecycle | Create, retrieve and verify saved fields, delete, and verify that a deleted pet returns 404. |
| Negative cases | An unknown pet ID returns 404; an unsupported status filter returns 400. A separate regression test documents that the pinned image replaces a pet on duplicate POST. OpenAPI does not specify that behavior. |
| OpenAPI contract | Check that `findByStatus` returns HTTP 200 and JSON, validate the response with Ajv, and verify that the fixture-created pet is present so an empty array cannot pass. |
| Store orders | Create, retrieve, delete, and verify that a deleted order returns 404. |

Tests use independent data and Playwright fixtures for cleanup. HTTP requests are kept separate from assertions. User endpoints and XML responses are outside the scope.

## Why this scope

Pet and Store were prioritized because broken writes and reads can leave incorrect data behind. Negative checks cover invalid requests, and validating a non-empty JSON response against OpenAPI catches changes that can break clients. User endpoints and XML responses were left out to keep the assignment focused on those risks. CI separates quick PR feedback from full regression, and Qase records the results. AI feedback is optional and not enabled.

## Exploratory findings

These observations apply to the pinned Petstore image. Contract mismatches are separated from risks that require a product decision.

| Finding | Observed result | Assessment |
| --- | --- | --- |
| `POST /store/order` with `status: "bogus"` | HTTP 200; the order was saved with that status. | **Contract violation.** OpenAPI allows only `placed`, `approved`, and `delivered`. |
| `POST /pet` without `name` | HTTP 200; the pet was saved without a name. | **Contract violation.** OpenAPI marks `name` and `photoUrls` as required. |
| `POST /store/order` with `quantity: -5` | HTTP 200. | **Business risk.** The schema defines an integer but does not specify a minimum. |
| `POST /store/order` referencing a nonexistent `petId` | HTTP 200. | **Data integrity risk.** The schema defines the ID type but does not require the referenced pet to exist. |
| Repeat `POST /pet` with the same ID and a different name | HTTP 200; the pet's name was replaced. | **Observed behavior (PET-008).** OpenAPI does not define duplicate-ID handling. |

### Negative regression checks

On the pinned image, the default run has 16 passes, five expected failures for [known bugs](docs/petstore-findings.md#confirmed-bugs), and seven skipped checks for [unconfirmed business rules](docs/petstore-findings.md#requirements-to-clarify). Expected failures still run the original assertions. If a known bug is fixed, Playwright flags the unexpected pass so the `test.fail()` annotation can be removed. Smoke is unchanged. The new checks are linked to Qase cases PETSTORE-15 through PETSTORE-30.

## Install and run locally

You need Git, Docker, and Node.js 22+ with npm. No browser install is required.

```sh
git clone https://github.com/testomut/petstore-api-qa.git
cd petstore-api-qa
npm ci
```

Start Petstore in a separate terminal:

```sh
docker run --rm -p 127.0.0.1:8080:8080 swaggerapi/petstore3@sha256:7013040e865d642be5ddafd113116710acdb16addb0c4c59d29f0a6d68d2aa93
```

Once Petstore is ready, run from the project directory:

```sh
npm run contract:save
npm test -- --workers=1
```

`contract:save` saves the running service's OpenAPI document to `contracts/petstore-v3.json`. To use another port, set `PETSTORE_BASE_URL` for both commands, for example `$env:PETSTORE_BASE_URL = 'http://localhost:8081'` in PowerShell. Use a disposable local instance. Copy `.env.example` to `.env` for local overrides; existing shell variables take precedence.

The default run exits successfully with known failures marked as expected. To run only the seven unconfirmed business-rule checks, opt in explicitly in PowerShell. These checks are expected to fail on the pinned image until the product rules are agreed and the service meets them:

```powershell
$env:PETSTORE_CHECK_BUSINESS_RULES = '1'
npm run test:selected -- 'STORE-005,STORE-007,STORE-008,STORE-009,STORE-010,STORE-011,STORE-013'
Remove-Item Env:PETSTORE_CHECK_BUSINESS_RULES
```

Other commands:

```sh
npm run test:smoke
npm run test:selected -- PET-004,STORE-001
npm run lint
npm run typecheck
```

An invalid or unknown test ID stops the run before tests execute. After installing dependencies, run `git config --local core.hooksPath .githooks` once per clone to enable the pre-push hook. It runs lint and type checking on the working tree and stops a push if either fails. Run it from a clean working tree so it checks what you are pushing. It does not need Docker.

## GitHub Actions

The workflow is configured in this repository. Open [Petstore API checks](https://github.com/testomut/petstore-api-qa/actions/workflows/petstore-pr.yml) to inspect checks, logs, and reports. Before the input-validation checks were added, the [verified regression from main](https://github.com/testomut/petstore-api-qa/actions/runs/48613122917) passed all 12 tests; all 12 results were also confirmed in [Qase run #2](https://app.qase.io/run/PETSTORE/dashboard/2).

| Trigger | What runs | Workers |
| --- | --- | --- |
| Pull request | Smoke tests for pets and Store orders; no Qase publishing | 1 |
| Nightly at 02:17 UTC | Default regression; publishes to Qase when configured | 3 |
| Actions → Run workflow | Smoke, full regression, or selected regression tests | Configurable, default 3 |

The workflow scans for committed secrets, runs ESLint and TypeScript checks, waits for the Petstore container to be ready, saves its OpenAPI document, and runs the selected tests. HTML and JSON reports are uploaded when available; on failure, container logs are collected as well. Artifacts are retained for seven days. [Draft PR #1](https://github.com/testomut/petstore-api-qa/pull/1) shows an intentional CI failure and its recovery; it is not intended for merge.

### Manual runs and Qase

Choose `suite` (`regression` or `smoke`). For regression, leave `test_ids` empty to run the default suite, or enter one or more comma-separated IDs from the test names. Leave `test_ids` empty for smoke.

Qase publishing is enabled for manual and scheduled runs from the default branch when `QASE_TESTOPS_PROJECT` (repository variable) and `QASE_TESTOPS_API_TOKEN` (repository secret) are configured. Each automated test maps to its own Qase case. On a manual run, leave `qase_run_id` blank to create a new run, or provide an existing **open run ID** to append results without closing it. Invalid, closed, or inaccessible runs are rejected. Nightly runs are closed on completion by default; `QASE_KEEP_NIGHTLY_OPEN=true` leaves them open for manual retests.

## Known limitations

- **Merge rules:** the agreed criteria are a green `Petstore checks` smoke run and at least one approval from someone other than the PR author. GitHub rejected branch protection on the current Free plan for this private repository, so these rules are followed manually rather than enforced by GitHub.
- **AI feedback:** the optional failure analysis and test review are implemented but not enabled or verified with an AI provider in this repository. The rules-based failure comment was verified on the draft PR. Feedback is advisory: it does not block a merge or count as a human approval.

## Future improvements

- **Create Qase cases from new automated tests.** Use a stable test key to identify missing cases and avoid duplicates, then propose the assigned Qase IDs in a PR for review. For this assignment, cases were created and linked manually so the end-to-end results flow could be verified first.
- **Enforce the merge rules on GitHub** when the repository plan supports required checks and independent approvals.
- **Verify advisory AI feedback** separately from the required checks, starting with analysis of failed test results.
