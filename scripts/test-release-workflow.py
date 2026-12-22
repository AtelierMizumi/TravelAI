#!/usr/bin/env python3
"""Contract tests for .github/workflows/release-android.yml and CI wiring."""

import json
import subprocess
import tempfile
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
RELEASE_WF = ROOT / ".github" / "workflows" / "release-android.yml"
DESKTOP_WF = ROOT / ".github" / "workflows" / "release-desktop.yml"
CI_WF = ROOT / ".github" / "workflows" / "ci.yml"
AUTO_WF = ROOT / ".github" / "workflows" / "release.yml"
WEB_DOCKER_WF = ROOT / ".github" / "workflows" / "release-web-docker.yml"


def load_yaml(path: Path) -> dict:
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    # PyYAML 1.1 parses bare `on:` as boolean True
    if True in data and "on" not in data:
        data["on"] = data.pop(True)
    return data


class ReleaseWorkflowContractTest(unittest.TestCase):
    def setUp(self) -> None:
        self.release = load_yaml(RELEASE_WF)
        self.ci = load_yaml(CI_WF)

    def test_triggers_cover_release_call_manual_dispatch_and_main_ci(self) -> None:
        triggers = self.release["on"]
        self.assertNotIn("push", triggers, "a pushed tag must not publish outside release.yml")
        self.assertIn("workflow_dispatch", triggers)
        self.assertIn("workflow_run", triggers)

        wf_run = triggers["workflow_run"]
        self.assertIn("CI", wf_run["workflows"])
        self.assertIn("completed", wf_run["types"])
        self.assertEqual(wf_run["branches"], ["main"])

    def test_all_jobs_checkout_workflow_run_head_sha(self) -> None:
        jobs = self.release["jobs"]
        for job_name in ("prepare", "build-android", "smoke-android", "publish-release"):
            steps = jobs[job_name]["steps"]
            checkout_steps = [s for s in steps if str(s.get("uses", "")).startswith("actions/checkout@")]
            self.assertTrue(checkout_steps, f"{job_name} must checkout repository")
            ref_expr = checkout_steps[0].get("with", {}).get("ref", "")
            self.assertIn("workflow_run.head_sha", ref_expr, f"{job_name} checkout must pin workflow_run.head_sha")

    def test_build_android_runs_component_tests_and_conditional_image_check(self) -> None:
        steps = self.release["jobs"]["build-android"]["steps"]
        gate_step = next(s for s in steps if s.get("name") == "Install mobile dependencies and run quality gate")
        run_cmd = gate_step["run"]
        self.assertIn("npm run lint", run_cmd)
        self.assertIn("npm test", run_cmd)
        self.assertIn("npm run test:components", run_cmd)
        self.assertIn("tsc --noEmit", run_cmd)
        self.assertIn("check:images", run_cmd)

    def test_setup_android_does_not_request_removed_tools_package(self) -> None:
        # android-actions/setup-android@v3 defaults to "tools platform-tools"; sdkmanager
        # no longer ships "tools", so the default makes the job fail ("Failed to find package 'tools'").
        steps = self.release["jobs"]["build-android"]["steps"]
        setup = [s for s in steps if str(s.get("uses", "")).startswith("android-actions/setup-android")]
        self.assertEqual(len(setup), 1)
        packages = str(setup[0].get("with", {}).get("packages", "")).split()
        self.assertTrue(packages, "packages must be set explicitly")
        self.assertNotIn("tools", packages)

    def test_debug_signed_files_never_reach_a_public_stable_release(self) -> None:
        steps = self.release["jobs"]["publish-release"]["steps"]
        run_cmd = next(s for s in steps if s.get("name") == "Create or update GitHub Release")["run"]
        versioned = run_cmd.split("# Versioned release", 1)[1].split("\n", 1)[1]
        cases = [  # signing mode, release state, upload expected
            ("debug", '{"isDraft":false,"isPrerelease":false}', False),
            ("debug", '{"isDraft":true,"isPrerelease":false}', True),
            ("debug", '{"isDraft":false,"isPrerelease":true}', True),
            ("release", '{"isDraft":false,"isPrerelease":false}', True),
        ]
        for mode, state, uploads in cases:
            with self.subTest(mode=mode, state=state), tempfile.TemporaryDirectory() as tmp:
                script = versioned.replace("${{ needs.build-android.outputs.signing_mode }}", mode)
                stub = f"""gh() {{
                  echo "$*" >> {tmp}/calls
                  [ "$1 $2" = "release view" ] || return 0
                  while [ $# -gt 0 ]; do [ "$1" = "--jq" ] && {{ jq -r "$2" <<<'{state}'; return; }}; shift; done
                }}
                TAG=v9.9.9; UPLOAD_FILES=(a.apk)
                """
                result = subprocess.run(["bash", "-e", "-o", "pipefail", "-c", stub + script], text=True, capture_output=True)
                uploaded = "release upload" in (Path(tmp) / "calls").read_text(encoding="utf-8")
                self.assertEqual(uploaded, uploads, result.stdout + result.stderr)
                self.assertEqual(result.returncode == 0, uploads)

    def test_preview_never_builds_code_from_a_pull_request(self) -> None:
        # The branch filter matches names only: a fork's pull request from a branch called main also passes it,
        # and this run has the signing keys and a write token.
        for name in ("prepare", "build-android", "publish-release"):
            cond = self.release["jobs"][name]["if"]
            self.assertIn("github.event.workflow_run.event == 'push'", cond, name)
            self.assertIn("github.event.workflow_run.head_repository.full_name == github.repository", cond, name)

    def test_apk_is_launched_before_it_is_published(self) -> None:
        jobs = self.release["jobs"]
        self.assertIn("smoke-android", jobs["publish-release"]["needs"])
        self.assertIn("smoke-android", jobs["notify-failure"]["needs"])
        smoke = jobs["smoke-android"]
        self.assertEqual(smoke["if"], jobs["build-android"]["if"], "a skipped launch check would skip publishing")
        emulator = next(s for s in smoke["steps"] if "android-emulator-runner" in str(s.get("uses", "")))
        self.assertRegex(emulator["uses"], r"@[0-9a-f]{40}$", "third-party action must be pinned to a commit")
        self.assertIn("scripts/android-smoke.sh", emulator["with"]["script"])
        self.assertNotIn("secrets.", str(smoke), "the APK under test must not run next to secrets")

    def test_release_signer_is_pinned(self) -> None:
        # Another key means every user has to uninstall the app before updating.
        smoke = self.release["jobs"]["smoke-android"]
        self.assertRegex(smoke["env"]["RELEASE_SIGNER_SHA256"], r"^[0-9a-f]{64}$")
        app = json.loads((ROOT / "apps/mobile/app.json").read_text(encoding="utf-8"))
        self.assertEqual(app["expo"]["android"]["package"], "com.anonymous.travelai")

    def test_headings_the_launch_check_waits_for_exist_in_the_app(self) -> None:
        script = (ROOT / "scripts/android-smoke.sh").read_text(encoding="utf-8")
        for heading, source in {
            "Khám phá Việt Nam": "app/(tabs)/explore.tsx",
            "Khám phá qua hình ảnh": "screens/recognition.tsx",
            "Hồ sơ của bạn": "app/(tabs)/profile.tsx",
            "Trang này gặp sự cố": "components/route-error.tsx",
        }.items():
            self.assertIn(heading, script)
            self.assertIn(heading, (ROOT / "apps/mobile/src" / source).read_text(encoding="utf-8"))

    def test_only_the_preview_is_published_directly(self) -> None:
        steps = self.release["jobs"]["publish-release"]["steps"]
        run_cmd = next(s for s in steps if s.get("name") == "Create or update GitHub Release")["run"]
        preview, versioned = run_cmd.split("# Versioned release", 1)
        self.assertIn('"$TAG" == "android-preview"', preview)
        self.assertEqual(preview.count('--target "$TARGET_SHA"'), 2)
        self.assertIn("gh release upload", versioned)
        self.assertNotIn("gh release edit", versioned)
        self.assertNotIn("--latest", run_cmd)
        self.assertIn("--draft", versioned)

    def test_ci_scripts_job_runs_release_workflow_contract_tests(self) -> None:
        steps = self.ci["jobs"]["scripts"]["steps"]
        cmds = "\n".join(str(s.get("run", "")) for s in steps)
        self.assertIn("scripts/test-release-workflow.py", cmds)


class FailureNotificationContractTest(unittest.TestCase):
    """Every workflow that can break the pipeline reports the failure through scripts/ci-notify.sh."""

    def _check(self, path: Path) -> None:
        wf = load_yaml(path)
        jobs = wf["jobs"]
        self.assertIn("notify-failure", jobs, f"{path.name} has no notify-failure job")
        job = jobs["notify-failure"]
        # A job that hits timeout-minutes ends as "cancelled", which failure() does not see.
        self.assertIn("always()", job["if"])
        self.assertIn("contains(needs.*.result, 'failure')", job["if"])
        self.assertIn("contains(needs.*.result, 'cancelled')", job["if"])
        others = sorted(name for name in jobs if name != "notify-failure")
        self.assertEqual(sorted(job["needs"]), others)
        self.assertEqual(job["permissions"].get("issues"), "write")
        script_step = " ".join(str(step.get("run", "")) for step in job["steps"])
        self.assertIn("scripts/ci-notify.sh", script_step)

    def test_ci_reports_failures(self) -> None:
        self._check(CI_WF)

    def test_release_android_reports_failures(self) -> None:
        self._check(RELEASE_WF)

    def test_release_desktop_reports_failures(self) -> None:
        self._check(DESKTOP_WF)

    def test_auto_release_reports_failures(self) -> None:
        self._check(AUTO_WF)

    def test_release_web_docker_reports_failures(self) -> None:
        self._check(WEB_DOCKER_WF)

    def test_launch_checks_report_failures(self) -> None:
        self._check(ROOT / ".github" / "workflows" / "launch-checks.yml")

    def test_ci_never_reports_pull_request_runs(self) -> None:
        cond = load_yaml(CI_WF)["jobs"]["notify-failure"]["if"]
        self.assertTrue(cond.rstrip(" }").endswith("&& github.event_name != 'pull_request'"), cond)

    def test_ci_does_not_cancel_runs_on_main(self) -> None:
        cancel = str(load_yaml(CI_WF)["concurrency"]["cancel-in-progress"])
        self.assertIn("pull_request", cancel)

    def test_uptime_workflow_is_scheduled_and_reports(self) -> None:
        wf = load_yaml(ROOT / ".github" / "workflows" / "uptime.yml")
        self.assertIn("schedule", wf["on"])
        self.assertIn("workflow_dispatch", wf["on"])
        steps = " ".join(str(s.get("run", "")) for job in wf["jobs"].values() for s in job["steps"])
        self.assertIn("scripts/check-uptime.sh", steps)
        self.assertIn("scripts/ci-notify.sh", steps)


class BrowserTestsContractTest(unittest.TestCase):
    def setUp(self) -> None:
        self.job = load_yaml(CI_WF)["jobs"]["compose-smoke"]
        self.steps = self.job["steps"]

    def _index(self, text: str) -> int:
        found = [i for i, s in enumerate(self.steps) if text in str(s.get("run", ""))]
        self.assertEqual(len(found), 1, f"expected exactly one step running: {text}")
        return found[0]

    def test_browser_suite_runs_on_the_seeded_stack_before_tear_down(self) -> None:
        run = self._index("npx playwright test")
        self.assertLess(self._index("playwright install"), run)
        self.assertLess(self._index("SEEDED=1"), run)
        self.assertLess(run, self._index("down -v"))

    def test_browser_suite_cannot_be_skipped_or_ignored(self) -> None:
        step = self.steps[self._index("npx playwright test")]
        self.assertNotIn("if", step)
        self.assertNotIn("continue-on-error", step)
        self.assertNotIn("||", step["run"])
        self.assertIn("compose-smoke", load_yaml(CI_WF)["jobs"]["publish"]["needs"])

    def test_browser_traces_are_kept_when_the_suite_fails(self) -> None:
        upload = [s for s in self.steps if "upload-artifact" in str(s.get("uses", ""))]
        self.assertEqual(len(upload), 1)
        self.assertEqual(upload[0]["if"], "failure()")
        self.assertIn("test-results", upload[0]["with"]["path"])


class DesktopReleaseContractTest(unittest.TestCase):
    def setUp(self) -> None:
        self.wf = load_yaml(DESKTOP_WF)

    def test_triggers_are_release_call_and_manual(self) -> None:
        on = self.wf["on"]
        self.assertNotIn("push", on)
        self.assertIn("workflow_dispatch", on)

    def test_build_matrix_covers_linux_and_windows(self) -> None:
        oses = sorted(item["os"] for item in self.wf["jobs"]["build"]["strategy"]["matrix"]["include"])
        self.assertEqual(oses, ["ubuntu-latest", "windows-latest"])

    def test_packages_are_launched_before_they_are_published(self) -> None:
        steps = self.wf["jobs"]["build"]["steps"]
        upload = next(i for i, s in enumerate(steps) if str(s.get("uses", "")).startswith("actions/upload-artifact"))
        launches = [s for s in steps[:upload] if "apps/desktop/scripts/smoke-" in str(s.get("run", ""))]
        self.assertEqual({s["if"] for s in launches}, {"matrix.target == 'linux'", "matrix.target == 'win'"})
        # The same steps run on pull requests, outside CI: the deploy agent only takes commits with a green CI run.
        checks = load_yaml(ROOT / ".github" / "workflows" / "launch-checks.yml")["jobs"]["desktop"]["steps"]
        for step in launches:
            self.assertIn(step, checks)
        linux = (ROOT / "apps/desktop/scripts/smoke-linux.sh").read_text(encoding="utf-8")
        installed = next(line for line in linux.splitlines() if "/opt/TravelAI/" in line)
        self.assertNotIn("--no-sandbox", installed, "users start the installed app with its sandbox")

    def test_checksums_come_from_the_publish_job_only(self) -> None:
        jobs = self.wf["jobs"]
        self.assertIn("build", jobs["publish"]["needs"])
        text = lambda job: " ".join(str(s.get("run", "")) for s in job["steps"])
        self.assertIn("scripts/merge-checksums.sh", text(jobs["publish"]))
        self.assertNotIn("merge-checksums", text(jobs["build"]))
        self.assertEqual(jobs["publish"]["permissions"].get("contents"), "write")

    def test_desktop_checksums_do_not_clobber_the_android_file(self) -> None:
        publish = " ".join(str(s.get("run", "")) for s in self.wf["jobs"]["publish"]["steps"])
        self.assertIn("SHA256SUMS-desktop.txt", publish)


class AutoReleaseContractTest(unittest.TestCase):
    """release.yml turns Conventional Commits on main into a tag, a release and both binary builds."""

    def setUp(self) -> None:
        self.wf = load_yaml(AUTO_WF)
        self.jobs = self.wf["jobs"]

    def _run(self, job: str) -> str:
        return " ".join(str(s.get("run", "")) for s in self.jobs[job]["steps"])

    def test_triggers_are_main_ci_and_manual(self) -> None:
        on = self.wf["on"]
        self.assertEqual(on["workflow_run"]["workflows"], ["CI"])
        self.assertEqual(on["workflow_run"]["branches"], ["main"])
        self.assertEqual(on["workflow_dispatch"]["inputs"]["dry_run"]["default"], True)

    def test_automatic_runs_need_green_ci_and_explicit_opt_in(self) -> None:
        cond = self.jobs["plan"]["if"]
        self.assertIn("conclusion == 'success'", cond)
        self.assertIn("vars.AUTO_RELEASE == 'true'", cond)

    def test_plan_is_read_only_and_decides_from_commits(self) -> None:
        self.assertEqual(self.wf["permissions"], {"contents": "read"})
        self.assertIn("scripts/next-release-bump.sh", self._run("plan"))
        self.assertIn("scripts/compute-release-version.sh", self._run("plan"))

    def test_release_job_never_runs_on_dry_run_or_without_a_release(self) -> None:
        cond = self.jobs["release"]["if"]
        self.assertIn("needs.plan.outputs.release == 'true'", cond)
        self.assertIn("!inputs.dry_run", cond)
        for name in ("android", "desktop", "web-docker", "promote"):
            self.assertIn("release", self.jobs[name]["needs"], name)
        self.assertEqual(self.jobs["release"]["needs"], ["plan"])

    def test_jobs_have_only_the_scopes_they_need(self) -> None:
        self.assertEqual(self.jobs["release"]["permissions"], {"contents": "write"})
        self.assertEqual(self.jobs["promote"]["permissions"], {"contents": "write", "packages": "write"})

    def test_release_starts_as_a_draft_on_the_planned_commit(self) -> None:
        run = self._run("release")
        self.assertIn("git/refs", run, "a draft does not create its tag")
        self.assertIn("sha=${SHA}", run)
        self.assertIn("--draft", run)
        self.assertNotIn("gh workflow run", run)

    def test_platforms_are_built_from_the_new_tag(self) -> None:
        files = {"android": "release-android.yml", "desktop": "release-desktop.yml", "web-docker": "release-web-docker.yml"}
        for name, file in files.items():
            job = self.jobs[name]
            self.assertEqual(job["uses"], f"./.github/workflows/{file}")
            self.assertEqual(job["with"]["release_tag"], "${{ needs.plan.outputs.tag }}")
            self.assertEqual(job["secrets"], "inherit")

    def test_callers_grant_every_scope_the_called_jobs_ask_for(self) -> None:
        # GitHub refuses to start the run when a called job asks for more than its caller grants.
        rank = {"none": 0, "read": 1, "write": 2}
        for name in ("android", "desktop", "web-docker"):
            called = load_yaml(ROOT / self.jobs[name]["uses"])
            granted = self.jobs[name]["permissions"]
            for scopes in [called["permissions"], *(j.get("permissions", {}) for j in called["jobs"].values())]:
                for scope, level in scopes.items():
                    self.assertGreaterEqual(rank[granted.get(scope, "none")], rank[level], f"{name}: {scope}")

    def test_called_workflows_check_out_the_release_tag(self) -> None:
        # A called workflow sees the caller's event and ref, so the default checkout is the wrong commit.
        for path in (RELEASE_WF, DESKTOP_WF, WEB_DOCKER_WF):
            wf = load_yaml(path)
            self.assertTrue(wf["on"]["workflow_call"]["inputs"]["release_tag"]["required"], path.name)
            self.assertIn("inputs.release_tag", str(wf["concurrency"]["group"]), path.name)
            for name, job in wf["jobs"].items():
                if name == "notify-failure":
                    self.assertIn("!inputs.release_tag", job["if"], f"{path.name}: the caller reports")
                    continue
                for step in job["steps"]:
                    if str(step.get("uses", "")).startswith("actions/checkout@"):
                        self.assertIn("inputs.release_tag", str(step.get("with", {}).get("ref", "")), f"{path.name}:{name}")

    def test_manual_platform_builds_use_the_named_tag_not_the_branch(self) -> None:
        # Running from main with tag=v2.2.2 must not attach main's build to v2.2.2.
        for path in (DESKTOP_WF, WEB_DOCKER_WF):
            for name, job in load_yaml(path)["jobs"].items():
                for step in job["steps"]:
                    if name != "notify-failure" and str(step.get("uses", "")).startswith("actions/checkout@"):
                        self.assertEqual(step["with"]["ref"], "${{ format('refs/tags/{0}', inputs.release_tag || inputs.tag) }}")

    def test_called_workflows_never_create_a_public_release(self) -> None:
        for path in (DESKTOP_WF, WEB_DOCKER_WF):
            run = " ".join(str(s.get("run", "")) for s in load_yaml(path)["jobs"]["publish"]["steps"])
            self.assertIn("--draft", run, path.name)
            self.assertNotIn("inputs.draft", path.read_text(encoding="utf-8"), path.name)

    def test_release_is_promoted_only_after_every_platform(self) -> None:
        job = self.jobs["promote"]
        self.assertEqual(sorted(job["needs"]), ["android", "desktop", "plan", "release", "web-docker"])
        self.assertNotIn("if", job, "the default condition requires every platform to succeed")
        run = self._run("promote")
        self.assertLess(run.index("scripts/verify-release-assets.sh"), run.index("--draft=false"))
        self.assertIn("linux/arm64", run)
        self.assertIn(":latest", run)

    def test_debug_signed_apk_is_never_a_stable_release(self) -> None:
        run = self._run("release")
        self.assertIn("prerelease=true", run)
        self.assertIn("ANDROID_KEYSTORE_BASE64", str(self.jobs["release"]["env"]["HAS_KEYSTORE"]))
        self.assertIn("debug_signing", self.jobs["android"]["with"]["allow_debug_signing"])
        self.assertIn("--prerelease", self._run("promote"))
        steps = load_yaml(RELEASE_WF)["jobs"]["build-android"]["steps"]
        signing = next(s for s in steps if s.get("id") == "signing")
        self.assertIn('"$IS_PREVIEW" == "true"', signing["run"])
        self.assertIn("!inputs.release_tag", str(signing["env"]["IS_PREVIEW"]))

    def test_release_candidate_can_be_requested_and_does_not_block_the_final(self) -> None:
        self.assertIn("version", self.wf["on"]["workflow_dispatch"]["inputs"])
        run = self._run("plan")
        self.assertIn("compute-release-version.sh custom", run)
        self.assertIn("""--points-at "$SHA" | grep -qE '^v[0-9]+\\.[0-9]+\\.[0-9]+$'""", run)

    def test_concurrent_releases_are_queued_not_cancelled(self) -> None:
        self.assertEqual(self.wf["concurrency"], {"group": "release", "cancel-in-progress": False})

    def test_ci_runs_the_android_launch_check_tests(self) -> None:
        self.assertIn("scripts/test-android-smoke.sh", CI_WF.read_text(encoding="utf-8"))

    def test_ci_runs_the_bump_script_tests(self) -> None:
        cmds = "\n".join(str(s.get("run", "")) for s in load_yaml(CI_WF)["jobs"]["scripts"]["steps"])
        self.assertIn("scripts/test-next-release-bump.sh", cmds)
        self.assertIn("scripts/test-verify-release-assets.sh", cmds)

    def test_android_dispatch_guard_allows_a_tag_on_the_built_commit(self) -> None:
        steps = load_yaml(RELEASE_WF)["jobs"]["prepare"]["steps"]
        guard = next(s for s in steps if str(s.get("name", "")).startswith("Guard against duplicate tag"))
        self.assertIn("different commit", guard["run"])
        self.assertIn("rev-parse HEAD", guard["run"])

    def test_android_builds_both_apk_and_aab(self) -> None:
        steps = load_yaml(RELEASE_WF)["jobs"]["build-android"]["steps"]
        build_step = next(s for s in steps if "Build Android" in str(s.get("name", "")))
        self.assertIn("assembleRelease", build_step["run"])
        self.assertIn("bundleRelease", build_step["run"])
        pkg_step = next(s for s in steps if str(s.get("name", "")).startswith("Package, checksum"))
        self.assertIn(".aab", pkg_step["run"])


class WebAndMultiArchDockerReleaseContractTest(unittest.TestCase):
    def setUp(self) -> None:
        self.wf = load_yaml(WEB_DOCKER_WF)

    def test_triggers_and_failure_notification(self) -> None:
        on = self.wf["on"]
        self.assertNotIn("push", on)
        self.assertIn("workflow_dispatch", on)
        self.assertIn("notify-failure", self.wf["jobs"])

    def test_web_bundle_tarball_and_multi_arch_docker(self) -> None:
        jobs = self.wf["jobs"]
        web_run = " ".join(str(s.get("run", "")) for s in jobs["build-web"]["steps"])
        self.assertIn("expo export", web_run)
        self.assertIn("-web.tar.gz", web_run)

        docker_steps = jobs["publish-docker"]["steps"]
        uses_list = [str(s.get("uses", "")) for s in docker_steps]
        self.assertTrue(any(u.startswith("docker/setup-qemu-action") for u in uses_list))
        self.assertTrue(any(u.startswith("docker/setup-buildx-action") for u in uses_list))
        platforms = [str(s.get("with", {}).get("platforms", "")) for s in docker_steps if "platforms" in s.get("with", {})]
        self.assertTrue(platforms and all("linux/amd64" in p and "linux/arm64" in p for p in platforms))

    def test_each_image_builds_on_its_own(self) -> None:
        job = self.wf["jobs"]["publish-docker"]
        self.assertFalse(job["strategy"]["fail-fast"])
        images = {i["image"]: i["file"] for i in job["strategy"]["matrix"]["include"]}
        self.assertEqual(images, {"backend": "backend/Dockerfile", "ai": "ai-service/Dockerfile", "web": "deploy/web/Dockerfile"})

    def test_platform_build_never_moves_latest(self) -> None:
        self.assertNotIn(":latest", WEB_DOCKER_WF.read_text(encoding="utf-8"))

    def test_web_bundle_does_not_wait_for_docker(self) -> None:
        self.assertEqual(self.wf["jobs"]["publish"]["needs"], ["build-web"])

    def test_arch_independent_build_stages_run_natively(self) -> None:
        # npm ci for arm64 under QEMU hung for 35 minutes; the bundle and the jar are the same on every CPU.
        for name in ("deploy/web/Dockerfile", "backend/Dockerfile"):
            lines = (ROOT / name).read_text(encoding="utf-8").splitlines()
            build = next(line for line in lines if line.startswith("FROM") and line.endswith("AS build"))
            self.assertIn("--platform=$BUILDPLATFORM", build, name)

    def test_publish_merges_web_checksums(self) -> None:
        publish_run = " ".join(str(s.get("run", "")) for s in self.wf["jobs"]["publish"]["steps"])
        self.assertIn("scripts/merge-checksums.sh", publish_run)
        self.assertIn("SHA256SUMS-web.txt", publish_run)


if __name__ == "__main__":
    unittest.main()
