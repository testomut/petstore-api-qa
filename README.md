# Petstore QA: API checks

This suite covers the pet API and the core Store order flow rather than attempting to cover all of Petstore.

- **Lifecycle:** create, retrieve and check stored fields, delete, then expect 404.
  The test uses its own ID and cleans up the pet it creates.
- **Invalid input:** an unknown numeric pet ID returns 404; an unsupported
  status filter returns 400.
- **Contract:** the successful JSON response for the status filter is validated
  with Ajv against the OpenAPI response schema, including the referenced Pet schema.
- **Store order:** place, retrieve and cancel an order, then confirm it is gone.

The priority is to catch broken writes, silent success on bad requests, and
response-shape changes that can break clients. User and XML endpoints are outside this suite.


## Run locally

Requires Docker and Node.js 22+ (npm included). In one terminal:

```sh
docker run --rm -p 127.0.0.1:8080:8080 swaggerapi/petstore3@sha256:7013040e865d642be5ddafd113116710acdb16addb0c4c59d29f0a6d68d2aa93
```

Once the service is ready, run in another terminal from this project directory:

```sh
npm ci
npm run contract:save
npm run typecheck
npm test
```

No browser install is required. `contract:save` saves the running service's
OpenAPI document at `contracts/petstore-v3.json`. If the service uses a
different port, set `PETSTORE_BASE_URL` to its origin for both commands
(PowerShell example: `$env:PETSTORE_BASE_URL = 'http://localhost:8081'`).
Run against a disposable local instance, not a shared environment.

## Local Git checks

After installing dependencies, run `git config --local core.hooksPath .githooks`
once per clone. The pre-push hook checks the current working tree with ESLint
and TypeScript; a failure stops the push. Run it from a clean working tree so
the local checks reflect the commit being pushed. It does not need Docker.
GitHub Actions still runs its own checks and smoke tests on pull requests.

## CI and test selection

| Trigger | Test set | Workers |
| --- | --- | --- |
| Pull request | Pet lifecycle and Store order smoke scenarios | 1 |
| Daily at 02:17 UTC | Full regression | 3 |
| Run workflow | Smoke, full regression, or selected IDs | Input, default 3 |

GitHub needs the workflow on the default branch for scheduled and manual triggers. For a demo, use an internal draft PR and leave the deliberate failure unmerged.

For manual runs, choose `suite` (`regression` by default, or `smoke`).
Leave `test_ids` blank to run the selected suite; use IDs to narrow a regression run.
With Qase configured, leaving `qase_run_id` blank creates a new run named after
the suite and GitHub run number. Enter an existing open Qase Run ID to append
without closing it. The ID is not a test case ID. An invalid, closed or inaccessible
run is rejected rather than silently replaced. Automatic PR smoke never publishes.
Nightly regression creates a fresh run; set the repository variable
`QASE_KEEP_NIGHTLY_OPEN=true` to leave nightly runs open for a manual retest.
If using that option, close runs in Qase when done to stay within the plan's
concurrent-run limit.

Local commands after preparing the service:

```sh
npm run lint
npm run typecheck
npm run test:smoke
npm run test:all
npm run test:selected -- PET-004,STORE-001
```

Stable test IDs: PET-001 create, PET-005 retrieve, PET-006 delete, PET-007 verify
404 after deletion; PET-002 unknown ID; PET-003 invalid status; PET-004 response schema;
STORE-001 create, STORE-002 retrieve, STORE-003 delete,
and STORE-004 check that a deleted order returns 404. PET-008 documents that
the pinned image replaces a pet on duplicate POST; OpenAPI does not specify
that duplicate-ID behavior. PET-008 runs in regression, not smoke.
An invalid or unknown ID fails before executing tests. Copy .env.example to
.env for local overrides. Existing shell variables take precedence.

## Known limitations

- **Merge enforcement:** Smoke runs automatically on PRs and failed checks
  are visible. GitHub rejected branch protection on the current Free plan for
  this private repository, so a failed run does not technically block merging.
  Until enforcement is available, merge only when **Petstore checks** is green.
  On a supported plan, require that check on `main`.
- **AI:** The optional AI failure analysis and test review are implemented but
  not enabled or verified in this repository. The rules-based fallback for
  failures was verified on a draft PR. It is advisory and does not change
  the test result.

## Reports and optional integrations

- GitHub always attempts to retain the HTML and JSON reports; on failure it
  collects local container logs too (7 days, synthetic fixtures only).
- Use a dedicated Qase project. Set QASE_TESTOPS_PROJECT as a repository
  variable and QASE_TESTOPS_API_TOKEN as a secret. PET-002 through PET-004
  retain their Qase case IDs. The split Pet lifecycle and Store order
  scenarios use PETSTORE-6 through PETSTORE-14; the old combined cases
  are retained for history only.
  Reporting is enabled for default-branch nightly/manual runs, never on PRs.
  Rerun without those settings to isolate any Qase-side issue.
- An internal PR with failing checks gets an advisory comment after the
  workflow has been seeded on its base branch. The separate triage job
  validates a small structured artifact (test IDs, categories and HTTP
  statuses), and does not send logs, payloads or source code to the model.
  OPENAI_API_KEY (secret) and OPENAI_MODEL (variable) enable the optional AI
  suggestion; otherwise rules provide a fallback.
- A successful internal PR can also get a separate, non-blocking QA code
  review. Set QA_AI_REVIEW_ENABLED=true only for code approved for sharing
  with the configured provider. The job scans the test diff before sending
  selected patches; it does not execute PR code, edit tests, or merge.
- Do not share logs, source code or test artifacts containing real customer
  data in this demo. Draft PR validation in GitHub requires a private repo;
  activating Qase or AI requires credentials supplied through repository secrets.
