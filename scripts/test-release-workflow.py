#!/usr/bin/env python3
"""Contract tests for .github/workflows/release-android.yml and CI wiring."""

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

    def test_triggers_cover_tags_manual_dispatch_and_main_ci(self) -> None:
        triggers = self.release["on"]
        self.assertIn("push", triggers)
        self.assertIn("workflow_dispatch", triggers)
        self.assertIn("workflow_run", triggers)

        wf_run = triggers["workflow_run"]
        self.assertIn("CI", wf_run["workflows"])
        self.assertIn("completed", wf_run["types"])
        self.assertEqual(wf_run["branches"], ["main"])

    def test_all_jobs_checkout_workflow_run_head_sha(self) -> None:
        jobs = self.release["jobs"]
        for job_name in ("prepare", "build-android", "publish-release"):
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

    def test_publish_release_uses_target_sha_for_create_and_edit(self) -> None:
        steps = self.release["jobs"]["publish-release"]["steps"]
        pub_step = next(s for s in steps if s.get("name") == "Create or update GitHub Release")
        run_cmd = pub_step["run"]
        self.assertIn("gh release edit \"$TAG\"", run_cmd)
        self.assertIn("--target \"$TARGET_SHA\"", run_cmd)
        self.assertEqual(run_cmd.count("--target \"$TARGET_SHA\""), 2)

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


class DesktopReleaseContractTest(unittest.TestCase):
    def setUp(self) -> None:
        self.wf = load_yaml(DESKTOP_WF)

    def test_triggers_are_tags_and_manual(self) -> None:
        on = self.wf["on"]
        self.assertEqual(on["push"]["tags"], ["v*"])
        self.assertIn("workflow_dispatch", on)

    def test_build_matrix_covers_linux_and_windows(self) -> None:
        oses = sorted(item["os"] for item in self.wf["jobs"]["build"]["strategy"]["matrix"]["include"])
        self.assertEqual(oses, ["ubuntu-latest", "windows-latest"])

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
        self.assertEqual(self.jobs["release"]["needs"], ["plan"])

    def test_release_job_has_only_the_scopes_it_needs(self) -> None:
        self.assertEqual(self.jobs["release"]["permissions"], {"contents": "write", "actions": "write"})

    def test_release_is_created_at_the_planned_sha_and_builds_start_from_the_tag(self) -> None:
        run = self._run("release")
        self.assertIn('--target "$SHA"', run)
        self.assertIn("gh workflow run release-android.yml", run)
        self.assertIn("gh workflow run release-desktop.yml", run)
        self.assertIn("gh workflow run release-web-docker.yml", run)
        self.assertEqual(run.count('--ref "$TAG"'), 3)

    def test_debug_signed_apk_is_never_a_stable_release(self) -> None:
        run = self._run("release")
        self.assertIn("--prerelease", run)
        self.assertIn("allow_debug_signing", run)
        self.assertIn("ANDROID_KEYSTORE_BASE64", str(self.jobs["release"]["env"]["HAS_KEYSTORE"]))

    def test_concurrent_releases_are_queued_not_cancelled(self) -> None:
        self.assertEqual(self.wf["concurrency"], {"group": "release", "cancel-in-progress": False})

    def test_ci_runs_the_bump_script_tests(self) -> None:
        cmds = "\n".join(str(s.get("run", "")) for s in load_yaml(CI_WF)["jobs"]["scripts"]["steps"])
        self.assertIn("scripts/test-next-release-bump.sh", cmds)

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
        self.assertEqual(on["push"]["tags"], ["v*"])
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
