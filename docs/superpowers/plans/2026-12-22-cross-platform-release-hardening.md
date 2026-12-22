# Cross-Platform Release Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No release becomes public until the Android, Windows, Linux, web and Docker artifacts have all been built and launched, and the bugs found in the 2026-12-22 audit are fixed.

**Architecture:** `release.yml` becomes the only orchestrator: create tag and draft release, call the three platform workflows as reusable workflows, promote the draft only when all of them pass. Each platform workflow gains a runtime smoke test of the artifact it ships. The existing Playwright suite is repaired and becomes a CI gate against the compose stack.

**Tech Stack:** GitHub Actions, Docker Buildx, Expo 58 / React Native 0.88, Electron 45, Playwright 1.65, Spring Boot 3.5, PostgreSQL 16.

**Spec:** The "Audit evidence" section below. It follows on from `2026-12-18-stabilization-deploy-multiplatform-release.md`.

## Audit evidence (2026-12-22, commit `07c1119`)

| Area | Result |
|---|---|
| Backend / lint / types / unit / Jest / AI / scripts / desktop unit | All pass. Backend: 148 run, 1 skipped (#104) |
| Playwright | **23 of 43 fail**, run against a static server with no backend. Not in CI |
| Desktop source smoke (Linux) | Starts, renders, API 200. The packaged builds were never launched |
| Android `v2.2.2` | Built and signed. Never launched. Last runtime evidence is `v2.1.0` on Waydroid |
| Docker `v2.2.1`, `v2.2.2` | Cancelled at 45 min. The web image was not published for either tag |
| Uptime | 15 of 15 runs failed, all with HTTP 403 |

| ID | Root cause | Task |
|---|---|---|
| B1 | A render error blanks the whole app: there is no error boundary. Reproduced with a `/api/monetization/me` body without `aiQuota`; `profile.tsx:337` throws on `usedToday`. The trigger was a test mock; no production occurrence is known | 1 |
| B2 | Web image: `npm ci` for arm64 runs under QEMU and hung for 35 min. Building that stage natively produced a valid arm64 image in 137 s locally; not yet proven on GitHub runners | 2 |
| B3 | Timeouts end as `cancelled`, but `notify-failure` only checks `failure()`, so nobody was told | 2 |
| B4 | Cloudflare Bot Fight Mode challenges GitHub runners, so Uptime always reports DOWN and can never see a real outage | 3 |
| B5 | `release.yml` publishes before building. `v2.2.1` is public with no files; `v2.2.2` has no web bundle | 4 |
| B6 | Signing certificate changed between `v2.1.0` (`a0bcc61f…`) and `v2.2.0`+ (`88d6e7cd…`): existing users cannot update in place | 6 |
| B7 | Electron `SMOKE` always exits 0 | 5 |
| B8 | E2E specs target components that nothing imports since `d95fc88`, for example `[data-immersive-banner]` | 7 |
| B9 | At 390 px the hero tagline touches the "THẮNG CẢNH TIÊU BIỂU" label and tab labels are clipped at the bottom | 8 |
| B10 | Backend fixes in #106 and #107 are not on `main`; #107 conflicts in `PlaceController` | 9 |

Not covered by this plan: iOS and macOS (no target, no signing account), Windows code signing, Spring Boot 4 (PR 127), jest-expo 59 (PR 125).

## Global Constraints

- Commits: `<type>(<scope>): <summary> (#<issue>)`, configured git identity, no attribution trailers, no `--date` or `--author`.
- `main` takes pull requests only: linear history, one approval. Never push to `main`.
- Test first. Never delete, skip or loosen a test to make it pass. A spec that targets removed UI is rewritten for the UI that replaced it, naming the replacing commit.
- No binaries, secrets, keystores or absolute local paths in git.
- No CI gate may call `https://travelai.minhthuan.dev`: Cloudflare challenges it (B4). Use the compose stack or a local stub.
- Do not disable Bot Fight Mode or any other Cloudflare protection.
- Tasks 1, 7, 8 (Ngọc) and 9 (Đức) are cross-scope: say so in the PR body.

## Review Focus

1. An API answers 200 with a missing nested object: the page shows a fallback, not a white screen (Task 1).
2. One platform build fails halfway: the release stays a draft and `latest` does not move (Task 4).
3. The release run is retried after a partial failure: it resumes on the same tag (Task 4).
4. A `v2.1.0` user installs the new APK: the notes tell them to uninstall first (Task 6).
5. The PC is switched off overnight: one alert opens, and it closes on recovery (Task 3).

## Order and pull requests

| PR | Tasks | Can run in parallel with |
|---|---|---|
| A: pipeline | 0, 2, 3, 4 | B, D |
| B: app and E2E | 1, 7, 8 | A, D |
| C: platform gates | 5, 6 | after A |
| D: backend | 9 | A, B |
| Release | 10 | after all |

---

### Task 0: Freeze automatic releases (needs the owner's approval)

`AUTO_RELEASE` is `true`, so every `feat`/`fix` merge would publish another release through the broken flow. Merges to `main` also deploy to production through the pull agent; that stays on because it smoke-tests and rolls back.

- [ ] **Step 1:** Run `gh variable set AUTO_RELEASE --body false -R AtelierMizumi/TravelAI`
- [ ] **Step 2:** Run `gh variable list -R AtelierMizumi/TravelAI`. Expected: `AUTO_RELEASE  false`

### Task 1: No white screen on render errors (B1)

**Files:**
- Create: `apps/mobile/src/components/route-error.tsx`
- Modify: `apps/mobile/src/app/_layout.tsx`, `apps/mobile/src/app/(tabs)/profile.tsx:337`, `apps/mobile/src/app/subscriptions.tsx:285`
- Test: `apps/mobile/tests/components/route-error.test.tsx`, `apps/mobile/e2e/resilience.spec.ts`

**Interfaces:**
- Produces: `RouteError({ error, retry }: { error: Error; retry: () => void })`, re-exported from `_layout.tsx` as `ErrorBoundary` (Expo Router convention).

- [ ] **Step 1: Write the failing tests**

```tsx
// route-error.test.tsx
render(<RouteError error={new Error("secret detail")} retry={retry} />);
expect(screen.getByText("Trang này gặp sự cố")).toBeTruthy();
expect(screen.queryByText(/secret detail/)).toBeNull();
fireEvent.press(screen.getByRole("button", { name: "Thử lại" }));
expect(retry).toHaveBeenCalledTimes(1);
```

```ts
// resilience.spec.ts: syntheticApi + token as in navigation.spec.ts
test("profile survives a membership response without aiQuota", async ({ page }) => {
  await page.route("**/api/monetization/me", r => r.fulfill({ json: {} }));
  await page.goto("/profile");
  await expect(page.getByRole("link", { name: "Cài đặt", exact: true })).toBeVisible();
  await page.waitForTimeout(1500); // the crash came after the first paint
  await expect(page.getByRole("link", { name: "Cài đặt", exact: true })).toBeVisible();
});
```

- [ ] **Step 2:** Run `npx jest route-error` and `npx playwright test e2e/resilience.spec.ts`. Expected: module not found; the second visibility check fails.
- [ ] **Step 3:** Implement `RouteError` with a "Thử lại" button and a link to `/`. Read the quota as `aiQuota?.usedToday`; when it is missing, show "Chưa có dữ liệu hạn mức".
- [ ] **Step 4:** Run both again. Expected: PASS.
- [ ] **Step 5:** Commit `fix(ui): show a recoverable error page instead of a blank app (#72)`

### Task 2: Docker images build in minutes and timeouts are reported (B2, B3)

**Files:**
- Modify: `deploy/web/Dockerfile:4`, `backend/Dockerfile:3`, `.github/workflows/release-web-docker.yml`, `ci.yml`, `release.yml`, `release-android.yml`, `release-desktop.yml`
- Test: `scripts/test-release-workflow.py`

- [ ] **Step 1: Write the failing contract tests**

```python
def test_arch_independent_build_stages_run_natively(self):
    for f in ("deploy/web/Dockerfile", "backend/Dockerfile"):
        first = next(l for l in (ROOT / f).read_text().splitlines() if l.startswith("FROM"))
        self.assertIn("--platform=$BUILDPLATFORM", first, f)

def test_web_bundle_does_not_wait_for_docker(self):
    self.assertEqual(self.wf["jobs"]["publish"]["needs"], ["build-web"])
```

In `FailureNotificationContractTest._check`, replace the `startswith("failure()")` assertion: `job["if"]` must contain `always()`, `contains(needs.*.result, 'failure')` and `contains(needs.*.result, 'cancelled')`. Add a test that calls `self._check(WEB_DOCKER_WF)`.

- [ ] **Step 2:** Run `python3 -I scripts/test-release-workflow.py`. Expected: the new assertions fail.
- [ ] **Step 3:** Use `FROM --platform=$BUILDPLATFORM … AS build` in both Dockerfiles. Set every `notify-failure` condition to `always() && (contains(needs.*.result, 'failure') || contains(needs.*.result, 'cancelled'))`; the status function `cancelled()` is about the whole workflow, not one timed-out job. In `ci.yml`, append `&& github.event_name != 'pull_request'` outside the parentheses. In `release-android.yml`, ignore `cancelled` for `workflow_run` previews, which are cancelled by design when a newer one starts. Split `publish-docker` into a three-entry matrix (backend, ai, web) with `fail-fast: false` and `timeout-minutes: 25`, pushing only `:${TAG}`. Task 4 moves `latest`.
- [ ] **Step 4:** Run the contract tests, then `docker buildx build --platform linux/arm64 -f deploy/web/Dockerfile --build-arg PUBLIC_ORIGIN=https://example.test .`. Expected: both succeed.
- [ ] **Step 5:** Commit `fix(ci): build arch-independent stages natively and report timeouts (#110)`

### Task 3: Uptime that tells the truth (B4)

**Files:**
- Modify: `scripts/check-uptime.sh`, `scripts/ci-notify.sh`, `.github/workflows/uptime.yml`
- Test: `scripts/test-check-uptime.sh`, `scripts/test-ci-notify.sh`

**Interfaces:**
- Produces: `check-uptime.sh <base_url>` exits 0 healthy, 1 down, 2 inconclusive. `ci-notify.sh --resolve <workflow>` closes the open issue.

When Cloudflare answers with the header `cf-mitigated: challenge`, the probe asks the Cloudflare API for the tunnel status instead: `GET /accounts/$CF_ACCOUNT_ID/cfd_tunnel/$CF_TUNNEL_ID`. `healthy` or `degraded` is up; `down` or `inactive` is down.

- [ ] **Step 1: Write the failing tests** with a local stub server and `CF_API_BASE` pointing at it:

| Site answer | Tunnel status | Expected exit |
|---|---|---|
| 403 + `cf-mitigated: challenge` | `healthy` | 0 |
| 403 + `cf-mitigated: challenge` | `down` | 1 |
| 403 + `cf-mitigated: challenge` | no token | 2, prints `INCONCLUSIVE` |
| 403 without that header | any | 1 |

For `ci-notify.sh`, test that `--resolve` closes an open issue and does nothing when none is open.

- [ ] **Step 2:** Run both test scripts. Expected: FAIL.
- [ ] **Step 3:** Implement. The workflow opens an issue on exit 1, only when none is open (no repeat comments). It resolves on exit 0, and on exit 2 it emits `::warning::` and stays green. On the tunnel path, print `UP: tunnel connected, app not verified`: a backend failure behind a live tunnel stays invisible from GitHub.
- [ ] **Step 4:** Run both test scripts. Expected: PASS.
- [ ] **Step 5 (owner):** Create a Cloudflare token limited to `Cloudflare Tunnel: Read`. Save it as secret `CF_TUNNEL_READ_TOKEN`, and set variables `CF_ACCOUNT_ID` and `CF_TUNNEL_ID`.
- [ ] **Step 6:** Commit `fix(ci): stop reporting Cloudflare challenges as downtime (#108)`

### Task 4: Draft, build, verify, then promote (B5)

**Files:**
- Modify: `.github/workflows/release.yml`, `release-android.yml`, `release-desktop.yml`, `release-web-docker.yml`, `docs/deploy/RUNBOOK.md`
- Create: `scripts/verify-release-assets.sh`, `scripts/test-verify-release-assets.sh`
- Test: `scripts/test-release-workflow.py`

**Interfaces:**
- Produces: `verify-release-assets.sh <tag> <file listing asset names>` exits 1 and prints each missing name.
- Each platform workflow gains `on.workflow_call.inputs.tag` (string, required).

Two GitHub behaviours decide the design:
- A draft release does not create its tag. Create `refs/tags/$TAG` through the API first.
- A called workflow sees the **caller's** `github.event_name` and `github.ref`. Every version, checkout, concurrency, job `if` and debug-signing expression must test `inputs.tag` first (today `workflow_run` allows debug signing, which would leak into a stable release) and check out `refs/tags/<tag>`.

- [ ] **Step 1: Write the failing tests.** The asset check requires these names for `v2.3.0`:

```text
TravelAI-v2.3.0-android.apk
TravelAI-v2.3.0-android.aab
SHA256SUMS.txt
TravelAI-2.3.0-linux-x86_64.AppImage
TravelAI-2.3.0-linux-amd64.deb
TravelAI-2.3.0-win-x64.exe
TravelAI-2.3.0-win-x64.zip
SHA256SUMS-desktop.txt
TravelAI-v2.3.0-web.tar.gz
SHA256SUMS-web.txt
```

```python
def test_release_is_promoted_only_after_every_platform(self):
    self.assertEqual(sorted(self.jobs["promote"]["needs"]),
                     ["android", "desktop", "plan", "release", "web-docker"])
    self.assertIn("scripts/verify-release-assets.sh", self._run("promote"))
    self.assertIn("--draft=false", self._run("promote"))
    self.assertIn("--draft", self._run("release"))
```

Update `test_release_is_created_at_the_planned_sha_and_builds_start_from_the_tag` to assert the three `uses: ./.github/workflows/...` jobs, since `gh workflow run` goes away. `test_release_job_has_only_the_scopes_it_needs` and `test_debug_signed_apk_is_never_a_stable_release` also change: keep their intent, that is least privilege and no debug-signed stable release.

- [ ] **Step 2:** Run both test files. Expected: FAIL.
- [ ] **Step 3:** Implement. Grant each calling job the permissions its callee declares (`contents: write`, `packages: write`, `issues: write`) and `secrets: inherit`. When `inputs.tag` is set, the Android job only uploads files; it must not edit the title, notes or `latest`. `promote` moves the three `:latest` image tags with `docker buildx imagetools create`, then publishes.
- [ ] **Step 4:** Add a `version` input to `release.yml` for release candidates such as `2.3.0-rc.1` (always `--prerelease`, never `latest`). Change the "already tagged" check to stable tags only, so an RC commit can still become the final release.
- [ ] **Step 5:** Run the contract tests and `bash scripts/test-release-version.sh`. Expected: PASS.
- [ ] **Step 6:** Document retry ("Re-run failed jobs" keeps the tag and draft) and abandon (delete draft and tag) in the runbook. Commit `feat(ci): publish a release only after every platform passes (#110)`

### Task 5: Launch the packaged desktop app on Windows and Linux (B7)

**Files:**
- Create: `apps/desktop/src/smoke.mjs`, `apps/desktop/tests/smoke.test.mjs`, `apps/desktop/scripts/stub-api.mjs`
- Modify: `apps/desktop/src/main.mjs`, `.github/workflows/release-desktop.yml`, `ci.yml`

**Interfaces:**
- Produces: `smokeVerdict({ title, text, api, errorPage }): { ok: boolean; reason: string }`. `stub-api.mjs` serves `/api/places` with one place on `127.0.0.1:18999` and sends `Access-Control-Allow-Origin`; the shell only rewrites that header when it is present.

- [ ] **Step 1: Write the failing test**

```js
assert.equal(smokeVerdict({ title: "TravelAI", text: 1604, api: "200 1" }).ok, true);
assert.equal(smokeVerdict({ title: "TravelAI", text: 0, api: "200 1" }).ok, false);
assert.equal(smokeVerdict({ title: "TravelAI", text: 1604, api: "blocked: Failed to fetch" }).ok, false);
assert.equal(smokeVerdict({ title: "TravelAI", text: 1604, api: "200 1", errorPage: true }).ok, false);
```

- [ ] **Step 2:** Run `node --test apps/desktop/tests/*.test.mjs`. Expected: module not found.
- [ ] **Step 3:** Implement it. `errorPage` is true when the page text contains "Trang này gặp sự cố" (Task 1). `main.mjs` exits with `ok ? 0 : 1`, and exits 1 after 45 s without a finished load.
- [ ] **Step 4:** After packaging, run the unpacked app with `TRAVELAI_SMOKE=1` and `TRAVELAI_API_ORIGIN=http://127.0.0.1:18999`: `out/linux-unpacked/travelai-desktop --no-sandbox` under `xvfb-run`, and `out/win-unpacked/TravelAI.exe`. On Linux also run `sudo apt-get install -y ./out/*.deb`. On Windows run the installer with `/S` and check that the installed exe exists.
- [ ] **Step 5:** Add a `desktop-package` job to `ci.yml` that packages and smokes both systems on every push to `main`, and on pull requests that touch `apps/desktop/**`, `apps/mobile/**` or the workflow. Add it to `needs` of `publish` and `notify-failure`. It must never be skipped on `main`: a skipped `needs` job skips `publish`, no image is pushed, and the deploy agent waits forever. Pin that with a contract test.
- [ ] **Step 6:** Commit `test(desktop): launch packaged builds before publishing (#108)`

### Task 6: Launch the release APK on an emulator (B6)

**Files:**
- Create: `scripts/android-smoke.sh`, `scripts/test-android-smoke.sh`
- Modify: `.github/workflows/release-android.yml`, `apps/mobile/app.json`, `docs/deploy/RUNBOOK.md`

**Interfaces:**
- Produces: `android-smoke.sh <apk> <expected signer sha256>` (env `ADB`, default `adb`).

- [ ] **Step 1: Write failing tests with a fake `adb`:** passes on a clean launch; fails on `FATAL EXCEPTION` in logcat, on a dead process after 20 s, on `INSTALL_FAILED_*`, on a signer mismatch, and when the `uiautomator dump` contains "Trang này gặp sự cố" (Task 1 keeps the process alive after a render crash).
- [ ] **Step 2:** Run `bash scripts/test-android-smoke.sh`. Expected: FAIL.
- [ ] **Step 3:** Implement: verify the signer, install, launch, wait, open `travelai://explore`, `travelai://detection` and `travelai://profile`, check the process and the crash buffer after each, save a screenshot per screen.
- [ ] **Step 4:** Add a `smoke-android` job (`reactivecircus/android-emulator-runner`, API 36 `google_apis` x86_64, KVM enabled) between build and publish, and upload the screenshots.
- [ ] **Step 5:** Set `android.package` in `app.json` to the ID already shipped, `com.anonymous.travelai`. Renaming it makes a separate app on users' phones; leave that to the owner.
- [ ] **Step 6:** Pin the signer `88d6e7cd07f17d7d9b4189c741afa8b8f995d4d27dd30a83243b716ae7eb71dc` as repository variable `ANDROID_SIGNER_SHA256`, so another key change fails the build. Add to the notes template: "Nếu đang dùng v2.1.0, hãy gỡ bản cũ trước khi cài."
- [ ] **Step 7 (owner):** Install the RC on a real ARM phone and complete sign-in and photo recognition. An x86_64 emulator does not prove ARM. Record the result in #50.
- [ ] **Step 8:** Commit `test(android): launch the signed APK before publishing (#50)`

### Task 7: Repair the E2E suite and make it a gate (B8)

**Files:**
- Modify: the failing specs under `apps/mobile/e2e/`, `.github/workflows/ci.yml` (`compose-smoke`)

Known split of the 23 failures. Confirm each one on the real stack first, then record the verdict in the PR.

| Group | Specs | Expected action |
|---|---|---|
| Real bug B1 | `navigation.spec.ts:24` | Passes after Task 1 and a complete `/monetization/me` fixture |
| No backend in the audit run | `hero-sync.spec.ts:4`, `:175` | Rerun on the compose stack, then judge |
| Removed UI | `immersive-redesign`, `motion-preservation`, `motion-gap`, `scroll`, `ux-polish:6` | Point at the current home and `/explore`, keeping the intent (no overflow, reduced motion, stable layout) |
| To triage | `landmark-poc:13`, `:43` (missing "Khám phá tour →" link), `hydration` (both) | Decide whether the missing tour link on the destination page is a regression |

- [ ] **Step 1:** Run `E2E_PROJECT=travelai-e2e-fix bash scripts/e2e-up.sh`, then the suite. Port 8088 may be held by another worktree's stack: check with `docker ps`, and do not stop it without asking.
- [ ] **Step 2:** Fix product bugs test-first; rewrite stale specs, naming `d95fc88` in the commit.
- [ ] **Step 3:** In `compose-smoke`, after the seeded smoke test, install Chromium and run `npx playwright test`. Upload `test-results` on failure.
- [ ] **Step 4:** Run the suite twice in a row. Expected: 0 failures both times, no skipped tests.
- [ ] **Step 5:** Commit `test(e2e): run the repaired browser suite in CI (#49)`

### Task 8: Bounded UI pass (B9)

**Files:**
- Modify: `apps/mobile/src/hero-journey/style.css` (mobile block from line 452), `apps/mobile/src/app/(tabs)/_layout.tsx:16-19`
- Test: `apps/mobile/e2e/mobile-layout.spec.ts`

- [ ] **Step 1: Write the failing test** at 360×800, 390×844 and 412×915: the bottom of `.hj-line` is at least 8 px above the top of the first `.hj-mrail-group__lbl`, and every tab label has `scrollHeight <= clientHeight` and ends inside the viewport.
- [ ] **Step 2:** Run it. Expected: FAIL at 390×844.
- [ ] **Step 3:** Let the hero text and rails share normal flow on mobile instead of the fixed `top:212px`. Give tab labels a line height that fits Vietnamese marks.
- [ ] **Step 4:** Run the impeccable `audit` on home, explore, detection, booking, payment and profile, in light and dark. Fix only P0/P1 findings here; file the rest as issues.
- [ ] **Step 5:** Commit `fix(ui): stop hero and tab labels from clipping on phones (#72)`

Unused since `d95fc88`: `synchronized-discovery`, `immersive-vietnam-stage`, `destination-deck`, `banner-3d-carousel`, `taste-and-culture`, `Travel3DBanner`. Ask Ngọc before removing them, in a separate PR.

### Task 9: Land the pending backend fixes (B10)

**Files:** those in PRs 106 and 107.

- [ ] **Step 1:** Update #106 on `main` (it merges cleanly). `ApiErrors` turns `ResponseStatusException` into problem JSON; assert that a rejected profile update still carries the Vietnamese text in the `message` field the app shows.
- [ ] **Step 2:** Update #107 on `main`. In `PlaceController`, keep the `CatalogDeleteGuard` constructor argument and the in-use check in `delete` from `44798ef`; the branch version lacks both.
- [ ] **Step 3:** Run `bash scripts/test-backend.sh` on each branch. Expected: 0 failures.
- [ ] **Step 4:** Recommend closing #109 and #111, which `main` supersedes, after moving their only unique content (`docs/deploy/evidence/android*`) in a small PR. #114 has no diff left.

Leave #99, #100 and #101 closed to new code: their own acceptance criteria ask for proof of a reachable bug first.

### Task 10: Release candidate, then the final release

- [ ] **Step 1:** Merge the GitHub Actions bumps (PRs 116, 117, 118, 120) in one PR; the current versions run on the deprecated Node 20. Run `npm audit fix` without `--force` for `cross-spawn` and `ws`. The other high advisories sit in Expo's build tooling, and the suggested fix is a downgrade to Expo 52: do not apply it.
- [ ] **Step 2:** Run `gh workflow run release.yml -f version=2.3.0-rc.1 -f dry_run=false`. Expected: all jobs green and ten assets on a pre-release.
- [ ] **Step 3:** Fill in this table with run links. An empty cell blocks the final release.

| Platform | Built | Launched by CI | Checked by a person |
|---|---|---|---|
| Android APK | | emulator x86_64 | real ARM phone |
| Windows installer | | windows-latest | |
| Linux AppImage / deb | | ubuntu-latest | |
| Web | | Playwright on compose | |
| Docker amd64 / arm64 | | compose / `imagetools inspect` | |

- [ ] **Step 4:** Run `gh workflow run release.yml -f version=2.3.0 -f dry_run=false`, then restore `AUTO_RELEASE=true`.
- [ ] **Step 5:** Mark `v2.2.1` as a broken release in its notes, and close issues 130, 132, 134, 135 and 136 with links to green runs.
