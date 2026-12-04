# LinkUp master check results

Prepared with Codex assistance on 4 December 2026. These results supplement [the master archive review](master-review.md) for the supplied archive labeled `fe36e21330be0dc6c9ee9517a0b6f90d5b9c7574`. Node.js reported version 24.20.0.

| Executed check | Observed result |
| --- | --- |
| Parse every TypeScript file under `backend/src/` in the archive, including existing test files | 17 files parsed successfully. |
| Run four isolated matching assertions with Node's test runner | 4 passed, 0 failed, 0 skipped. |
| Compare Faisal and Sara's seeded profile vectors | Observed score was 0.5556. |
| Compare identical nonempty vectors | Observed score was 1. |
| Compare a nonempty profile with an empty profile | Observed score was 0. |
| Rank candidates with equal, higher and zero scores | Self and zero scores were excluded. The higher score ranked first, and equal scores were ordered by ascending user ID. |

PowerShell read the files directly from the ZIP using `[IO.Compression.ZipFile]::OpenRead`. For syntax checks, each source was piped to Node with `--experimental-vm-modules`. The harness called `node:module.stripTypeScriptTypes` and constructed a `node:vm.SourceTextModule` from the returned JavaScript. Modules were parsed without linking or evaluation. An initial attempt with `node --input-type=module-typescript --check` treated stdin as CommonJS and rejected the first import. The module-aware rerun parsed all 17 files.

For the matching assertions, the harness streamed the scoring and ranking functions directly from `backend/src/matching.ts` into `node --input-type=module-typescript` with `node:test` and `node:assert/strict`. Faisal and Sara used the vector IDs recorded in `backend/db/seed.sql`. The ranking assertion used in-memory candidates with IDs 1 (viewer), 2 and 5 (Sara's vectors), 3 (empty vectors) and 4 (Faisal's vectors). The expected ordered results were ID 4 with 1, followed by IDs 2 and 5 with 0.5556 each.

**Not executed:** the repository's backend integration suite, frontend build and type checks, and end-to-end tests for sign-up, login, registration, matching eligibility, requests and contact authorization. Those flows require the application and database. The repository test script resets the database, so it was skipped. No dependencies were installed, no application files changed, and no database was accessed.
