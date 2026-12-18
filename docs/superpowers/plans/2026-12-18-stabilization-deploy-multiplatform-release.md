# TravelAI Stabilization, Deploy Optimization & Multi-Platform CI/CD Release Plan

> **For agentic workers:** Executing in AFK + `/goal` mode on worktree `/home/thuanc177/Projects/School/TravelAI-afk` (branch `afk/2026-12-18` off `origin/main` `110bcb7`).

**Goal:** Stabilize TravelAI for the specialized project defense by auditing and fixing functional and obvious UI/UX bugs across the rushed UI merge (`d95fc88`) and backend/AI services via TDD, hardening PC-as-VPS deployment, and integrating + upgrading the automated multi-platform SemVer CI/CD release pipeline (Android APK/AAB, Web, Multi-Arch Docker, Electron Desktop Windows/Linux).

**Architecture:** Continuous execution across 6 phases: (1) Clean AFK worktree + tool & baseline verification, (2) Wide code/E2E/prod-log bug audit concentrated on `d95fc88` UI merge & backend/AI contracts, (3) TDD bug fixes (one atomic commit per fix), (4) PC-as-VPS deployment hardening (JVM/Docker memory caps, log rotation, Caddy SPA caching, `deploy-agent.sh` image pruning), (5) Integrating `#109`/`#111` desktop + SemVer auto-release and upgrading to full multi-platform (Android APK+AAB, Web tarball, Desktop Win/Linux, Multi-arch GHCR Docker, Keystore wizard), (6) Full CI verification loop & AFK report.

**Tech Stack:** Java 25 / Spring Boot 3.5 (`backend/`), Expo 58 / React Native Web (`apps/mobile/`), Electron + electron-builder (`apps/desktop/`), Python 3.12 / FastAPI (`ai-service/`), PostgreSQL 16, Docker Compose + Caddy + Cloudflare Tunnel, GitHub Actions + GHCR.

## Global Constraints

- **Stay reversible:** Never touch or reset the user's dirty root checkout; work only in `/home/thuanc177/Projects/School/TravelAI-afk` on `afk/2026-12-18`. Do not `git push`, merge to `main`, or mutate prod DB/containers.
- **Source hygiene & quarantine (TAGF-v2.0):** Never `git add` or commit binaries (`*.zip`, `*.pdf`, `*.docx`, `*.xlsx`, `*.pptx`, `*.csv`, `*.mp4`), `local_references/`, `.env`, or secrets.
- **Git identity:** Commit under real identity (`Minh Thuận Trần <thuanc177@gmail.com>`), no `Co-Authored-By` trailers, Conventional Commits `<type>(<scope>): <summary> (#<issue>)`.
- **Strict TDD (RED → GREEN → REFACTOR):** Every bug fix starts with a failing test, minimal fix, and full suite pass without deleting/skipping/relaxing assertions.
- **Running notes:** Maintained in `.afk/2026-12-18.md` (excluded via `.git/info/exclude`).

## Phases

1. **Workspace Setup & Baseline Verification:** Clean worktree off `origin/main` (`110bcb7`), verify toolchain, run Backend, Mobile, AI, and prod smoke baselines.
2. **Wide Bug Audit (Code + E2E + Prod Logs):** Inspect `d95fc88`, `110bcb7`, `085c9ac`, open PRs `#114`/`#106`/`#107`; audit `apps/mobile/src/`, `backend/`, `ai-service/`; run Playwright E2E crawl; log all evidenced findings in `.afk/2026-12-18.md`.
3. **TDD Bug Fixes:** Fix confirmed P0/P1/P2 bugs one atomic commit at a time with regression tests and "Try to reject it" verification.
4. **PC-as-VPS Deployment Optimization:** TDD contract tests + implementation for `backend/Dockerfile` JVM RAM flags, `docker-compose*.yml` `mem_limit` + JSON log rotation, `deploy/Caddyfile` SPA cache headers & `X-Frame-Options`, `scripts/deploy-agent.sh` stale image pruning.
5. **Multi-Platform CI/CD Release Pipeline:** Port/integrate `#109` (`apps/desktop`, `release-desktop.yml`, `uptime.yml`, `dependabot.yml`, `ci-notify.sh`, `merge-checksums.sh`) & `#111` (`release.yml`, `next-release-bump.sh`), upgrade Android to APK+AAB, add Web tarball + Multi-Arch (`linux/amd64,linux/arm64`) Docker tag release, add `scripts/setup-release-secrets.sh` keystore wizard, update `docs/deploy/RUNBOOK.md` and `scripts/test-release-workflow.py`.
6. **Full CI Verification Loop & AFK Report:** Run every CI check on `afk/2026-12-18`, verify clean `git status`, leave concise AFK report.
