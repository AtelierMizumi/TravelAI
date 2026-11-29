# PR #78 corrective intake evidence

This record separates verified corrective behavior from the fork self-audit. Public source history is preserved. Tests on historical self-audit commits were added after implementation; neither commit count nor the governance test-presence heuristic is TDD evidence.

## Locked source state

- Main/base: `4b1ae47486a8b6a5df0d31a16553a459cef99a40`.
- Original PR #78 head: `dbc1a789f3bcc71a0b18f71f47c740db357b280c`.
- Đức fork main: `d11ce858e09eb6c3dd76a94256a3d93bb53e712d`.
- Ancestry: base is ancestor of original PR; original PR is ancestor of fork main. Corrective branch starts at original PR and selects relevant changes; it does not merge fork main.
- Review: https://github.com/AtelierMizumi/TravelAI/pull/78#issuecomment-7257426580 ; all four current issue comments read, no inline review comments returned at intake.
- Engineer: Hoàng Văn Đức; configured email matches. Date: 2026-11-30, after Sprint 6 deadline 2026-11-29; corrective intake is behind schedule. No date/history adjustments.
- Runtime lacks Neon High / Hydrogen High. User accepted sequential implementation and verification with available runtime; no independent two-worker sign-off is claimed.

## Findings and evidence

| Finding | Root cause | Change | Regression evidence | Disposition |
|---|---|---|---|---|
| A: empty booking bodies | Nullable controller input reaches immutable allowlist/dereference/Map.of in real service | Required body at HTTP boundary, service guards before mutation, explicit reason/status contract, Problem Details | Three HTTP–real-service tests RED with NPE; GREEN body/field/auth/owner/not-found/valid matrix. Database snapshot unchanged on rejected requests | Implemented |
| B: recognition bypass | Client controls consume; edge/service can call paid provider directly | Authenticated backend gateway, atomic per-user admission with durable retry outcome, server-only token at AI, private AI port, edge deny | AI direct/forged token RED 200→403 before provider; backend real PostgreSQL + fake HTTP provider covers last-slot/same-key races, exhausted quota, failure/timeout/replay/conflict and cross-provider chat–recognition races/refund idempotency; real mobile uploader uses session/backend | Implemented; Compose runtime NOT RUN without daemon |
| C: fee copy | UI says original price although backend uses historical discounted initial paid amount | Return feeBasis, display server fee and explicit waiver flag with matching copy in payment/form/policy; retain historical amount | Backend FREE 500000→100000, PLUS 475000→95000, VIP first 0 and second 90000 from paid 450000; catalog later 9000000, charge history unchanged. Eight rendered component cases | Implemented |
| D: self-audit scope | Unrelated behaviors bound to #77; production precedes source tests | Inventory below; keep monetization fixes only, split verified groups and quarantine unsupported behavior | Diff reviewed against original PR and fork; no unrelated auth/catalog/review/social/legacy controllers in integration delta | Separate issues; PR disposition recorded in handoff |

Recognition policy and retry semantics are in `docs/architecture/api_contract.md`. Guest sign-in is the review-authorized CR-04 choice; the original SRS guest-recognition statement must not be mistaken for an unmetered provider policy. No live Google Vision call is used for test evidence.

## Inventory of the 26 self-audit commits

| Source SHA | Behavior | Module | Correct WBS / tracking issue | Test protection / limitation | Monetization disposition |
|---|---|---|---|---|---|
| `c62582c17bc3fe7ca4913ab1ceeea8e374cf57dd` | remove dead default-package test controller | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `76b59a85600e73381bed49862314b1132b140628` | preserve default role and status in user builder | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `ed331f9ced056d6fcf1b162013748f14b7a73efa` | guard null registration payload and bound display name length | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `c6df436efd91c91f862392d4370faa0c872500a6` | validate null bodies and profile field bounds | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `17639b40094a211b979e75b18a91adc292ffaa2f` | prevent admin self-lockout, normalize emails and revoke sessions | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `924a40789f990d3c3da6af35f2287c7f72d4090d` | enforce explicit admin guard and injected clock in stats | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `00cf9f9c4d99451a247752e4ad59f3f06b486dda` | add defense-in-depth admin check on system settings controller | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `fd191ac150aef044146c862c2d1a7a05786f9577` | map malformed date parse exceptions to 400 bad request | legacy | 1.5.1 / 1.7.5 / https://github.com/AtelierMizumi/TravelAI/issues/101 | legacy portion of BookingAndMonetizationGuardTest (source), bypasses HTTP 409; insufficient supported-path evidence | Quarantine; do not integrate without required evidence |
| `79faa04256fe3203968cb59d0eab8fc8e250a14e` | preserve tour fields on partial update and validate numeric bounds | catalog | 1.4.2 / 1.4.3 / 1.7.2 / https://github.com/AtelierMizumi/TravelAI/issues/98 | CatalogValidationIntegrationTest (source; tests added after implementation) | Separate PR after verification |
| `5b5b3f10e65c556a7bfddcd29a22a12398ee50d9` | preserve hotel fields on partial update and validate room bounds | catalog | 1.4.2 / 1.4.3 / 1.7.2 / https://github.com/AtelierMizumi/TravelAI/issues/98 | CatalogValidationIntegrationTest (source; tests added after implementation) | Separate PR after verification |
| `6c08780157c887fd47b1521c38c958b2edfc07cd` | validate place name and return 404 when deleting missing place | catalog | 1.4.2 / 1.4.3 / 1.7.2 / https://github.com/AtelierMizumi/TravelAI/issues/98 | CatalogValidationIntegrationTest (source; tests added after implementation) | Separate PR after verification |
| `f10adab45d14a00d53c48f70827a419812676f9e` | allow rating completed rescheduled reservations and sanitize comments | review | 1.6.1 / https://github.com/AtelierMizumi/TravelAI/issues/99 | RescheduledRatingIntegrationTest (source) manually seeds unsupported state; insufficient lifecycle evidence | Quarantine; do not integrate without required evidence |
| `63b3b185e1960644cab2fae1edc938822fda8c01` | guard null chat requests and save only unread incoming messages | social | 1.6.3 / 1.6.2 / https://github.com/AtelierMizumi/TravelAI/issues/100 | ChatAndSocialGuardTest (source) mostly mocks; independent HTTP/concurrency evidence required | Quarantine; do not integrate without required evidence |
| `16f7197e4fc1e2141e770b3f0babd06736881703` | guard null follow payload and make follow toggle transactional | social | 1.6.3 / 1.6.2 / https://github.com/AtelierMizumi/TravelAI/issues/100 | ChatAndSocialGuardTest (source) mostly mocks; independent HTTP/concurrency evidence required | Quarantine; do not integrate without required evidence |
| `99a19934929a54df0c7694e2a3c037330df70c5b` | bound people search query length and reject non-positive ids | social | 1.6.3 / 1.6.2 / https://github.com/AtelierMizumi/TravelAI/issues/100 | ChatAndSocialGuardTest (source) mostly mocks; independent HTTP/concurrency evidence required | Quarantine; do not integrate without required evidence |
| `86738597bfa8573b1b976c690b556c4920db45b0` | return 404 on missing notification delete and validate create input | social | 1.6.3 / 1.6.2 / https://github.com/AtelierMizumi/TravelAI/issues/100 | ChatAndSocialGuardTest (source) mostly mocks; independent HTTP/concurrency evidence required | Quarantine; do not integrate without required evidence |
| `12574d6b207fad2702f93d2602ee45549a855cc1` | guard null card status body, cancel input and idempotency keys | monetization | 1.5.3 CR-04; 12574d6 directly implicated in intake A / #77 | MonetizationIntegrationTest HTTP→real service; VisionGateIntegrationTest; relevant source probes replaced/extended | Keep only direct corrective behavior |
| `4eaa21d8117cefd62ef0a31fe45125116be79d4c` | enforce idempotency key length bounds on monetization purchases | monetization | 1.5.3 CR-04; 12574d6 directly implicated in intake A / #77 | MonetizationIntegrationTest HTTP→real service; VisionGateIntegrationTest; relevant source probes replaced/extended | Keep only direct corrective behavior |
| `473e62ef738141c13add7a9fa0daf185c8c1905e` | guard null prices and request payloads in tour booking controller | legacy | 1.5.1 / 1.7.5 / https://github.com/AtelierMizumi/TravelAI/issues/101 | legacy portion of BookingAndMonetizationGuardTest (source), bypasses HTTP 409; insufficient supported-path evidence | Quarantine; do not integrate without required evidence |
| `30e4fd62500b68b4758141263446b02cf35007ad` | guard null dates and safe unit pricing in hotel booking controller | legacy | 1.5.1 / 1.7.5 / https://github.com/AtelierMizumi/TravelAI/issues/101 | legacy portion of BookingAndMonetizationGuardTest (source), bypasses HTTP 409; insufficient supported-path evidence | Quarantine; do not integrate without required evidence |
| `53795a380b9a2b7fd3b17a63ce745f7c779ef6be` | reject non-positive ad target ids and strip control characters | monetization | 1.5.3 CR-04; 12574d6 directly implicated in intake A / #77 | MonetizationIntegrationTest HTTP→real service; VisionGateIntegrationTest; relevant source probes replaced/extended | Keep only direct corrective behavior |
| `42a335ff1f7bb2b10a3d6e4c1083dbce781c45b2` | cover user builder defaults, profile bounds and admin self-lockout | auth | 1.2.1 / 1.7.4 / https://github.com/AtelierMizumi/TravelAI/issues/97 | AuthAndUserAdminIntegrationTest (source; tests added after implementation); clock/settings guards need further focused evidence | Separate PR after verification |
| `783441b94debd7f375a8341996a5714703608ebe` | verify partial update preservation and bounds across catalog apis | catalog | 1.4.2 / 1.4.3 / 1.7.2 / https://github.com/AtelierMizumi/TravelAI/issues/98 | CatalogValidationIntegrationTest (source; tests added after implementation) | Separate PR after verification |
| `41e3a0003faaeec59a661d916cfcf07059c4178e` | verify completed rescheduled reservations can submit ratings | review | 1.6.1 / https://github.com/AtelierMizumi/TravelAI/issues/99 | RescheduledRatingIntegrationTest (source) manually seeds unsupported state; insufficient lifecycle evidence | Quarantine; do not integrate without required evidence |
| `c102129a6ff3df2e2ca34b69b8c3f46fd3101a8b` | cover unread message filtering and social input guards | social | 1.6.3 / 1.6.2 / https://github.com/AtelierMizumi/TravelAI/issues/100 | ChatAndSocialGuardTest (source) mostly mocks; independent HTTP/concurrency evidence required | Quarantine; do not integrate without required evidence |
| `3f9f781f84c9d9a0a208fb0b2aaa32e999238388` | cover idempotency header bounds and null-safe booking guards | mixed | 1.5.3 / 1.5.1 / #77 | Null forwarding probes rejected; real controller–service matrix replaces them; legacy portion quarantined in #101 | Split tests; no mock-only null evidence |

## Verification results on corrective source

| Check | Executed result |
|---|---|
| Backend default suite | 135 run / 134 passed / 0 failed or errored / 1 pre-existing environment-gated browser skip; isolated PostgreSQL 18.6, JDK 21 |
| Mobile Node | 82 passed / 0 failed / 0 skipped |
| Mobile rendered components and uploader | 30 passed / 0 failed / 0 skipped |
| AI mocked-provider tests | 37 passed / 0 failed / 0 skipped |
| Mobile lint / typecheck / Expo web export | PASS |
| Edge/release Compose config, secret generation, Compose secrets, deploy-agent tests | PASS (configuration/script checks, not container runtime proof) |
| Seed dataset / fake-backend seed regression | 7 + 21 passed, no skips |
| Governance / secret scan / diff whitespace | PASS |
| Actual Compose/proxy smoke | NOT RUN locally: no Docker daemon |
| Optional browser journey explicitly enabled | FAIL: pre-existing runner file absent, not an application pass |
| Neon/Hydrogen independent review | NOT RUN: requested models unavailable, sequential fallback accepted |

Additional RED evidence: chat allowed recognition to dispatch when it was already using the last slot (expected 429, actual 200); failed-chat in-flight quota remained 9 instead of 10 before reservation. Corrected shared ledger commits admission before all provider I/O and refunds chat/voice failure only once under a row lock. Recognition retains its distinct dispatch-attempt counting policy. Four actual-uploader tests cover session, no guest dispatch, stable key after network failure, fresh key after success and session-expiry callback; eight rendered fee cases distinguish a zero amount from an explicit server waiver. Historical source guard changes retained from 4eaa21d/53795a3 have real HTTP/database regression assertions for key bounds, positive target IDs, text canonicalization and transaction rollback.

## Reviewer reproduction

- Backend: `bash scripts/test-backend.sh -Dtest=MonetizationIntegrationTest,VisionGateIntegrationTest` with a compatible JDK and PostgreSQL tools. HTTP tests do not mock BookingService; Vision tests mock only the external HTTP provider.
- Mobile: from `apps/mobile`, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:components -- --runInBand`, and `npx expo export -p web`.
- AI: from `ai-service`, run `python -m unittest discover -s tests -v` in an environment with declared dependencies. Provider is mocked; test clients carry synthetic server credentials only for authorized-path tests.
- Governance: `bash scripts/governance-check.sh origin/main`, `bash scripts/scan-secrets.sh`, `git diff --check`.
- Boundary: `docker compose -f docker-compose.yml -f docker-compose.edge.yml config --quiet`; then run the stack and `SEEDED=0 bash scripts/smoke-edge.sh <origin>`. Actual runtime smoke requires a Docker daemon and remains mandatory before release.

The initial CI run on `6d92f37319d9ff2a73c78aba68fb52fe81c5e670` passed backend/mobile/AI/governance/secrets/scripts and the real empty-database edge smoke (private AI route, blocked public detect and anonymous gateway). Its seed step then reproduced a first-party caller still sending free-text cancellation reason. Commit `03f02c9575e7abd4cb2a426446de22e455db13db` corrects the caller to VOLUNTARY and strengthens the fake backend. The seeder contract regression was RED with HTTP 400, then all 21 seed tests passed. Current-head CI, linked from PR #78, is authoritative for the completed container/seed smoke result.

## Verification limitations

The standard backend suite contains one pre-existing environment-gated browser journey. Enabling `TRAVELAI_BUSINESS_UI_TESTS=1` exposes a missing tracked `apps/mobile/e2e/backend-cancellation-audit.cjs` runner. This is an execution failure, not a passing or silently waived check. The default suite's skip is reported explicitly. No new skip/xfail or weakened assertion was added.

Docker CLI/Compose are installed, but no daemon socket exists. Compose configuration validation is not runtime proxy proof. CI results from original PR head are not evidence for this corrective branch. Merge, issue closure and Done transitions remain at the Tech Lead gate; use a merge commit, never squash.
