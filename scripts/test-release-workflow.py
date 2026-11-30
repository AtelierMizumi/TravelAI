#!/usr/bin/env python3
"""Contract tests for .github/workflows/release-android.yml and CI wiring."""

import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
RELEASE_WF = ROOT / ".github" / "workflows" / "release-android.yml"
CI_WF = ROOT / ".github" / "workflows" / "ci.yml"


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


if __name__ == "__main__":
    unittest.main()
