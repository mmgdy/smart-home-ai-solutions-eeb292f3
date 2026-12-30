import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from edge_plan import ROOT, affected


class DeploymentPlan(unittest.TestCase):
    def setUp(self):
        self.files = {
            ROOT + "a/index.ts": 'import {x} from "../_shared/middle.ts"',
            ROOT + "b/index.ts": 'import("./local.ts")',
            ROOT + "b/local.ts": 'import "../_shared/leaf.ts"',
            ROOT + "c/index.ts": "",
            ROOT + "_shared/middle.ts": 'export {x} from "./leaf.ts"',
            ROOT + "_shared/leaf.ts": 'import "./middle.ts"',
        }

    def test_direct(self):
        self.assertEqual(affected(self.files, {ROOT+"b/local.ts"}, {}, {}), ["b"])

    def test_transitive_shared_cycle(self):
        self.assertEqual(affected(self.files, {ROOT+"_shared/leaf.ts"}, {}, {}), ["a", "b"])

    def test_removed_and_unrelated(self):
        self.assertEqual(affected(self.files, {ROOT+"old/index.ts", "supabase/migrations/old.sql",
                                              ".github/workflows/deploy-functions.yml"}, {}, {}), [])

    def test_config(self):
        self.assertEqual(affected(self.files, set(), {}, {"c": {"verify_jwt": True}}), ["c"])

    def test_manual(self):
        self.assertEqual(affected(self.files, set(), {}, {}, "c"), ["c"])
        for name in ("_shared", "unknown", "a b", "../a"):
            with self.assertRaises(ValueError):
                affected(self.files, set(), {}, {}, name)


class SideUpRegression(unittest.TestCase):
    def test_sideup_shared_file_push(self):
        # Run the real CLI and Git diff without changing the Actions checkout.
        repo = Path(__file__).resolve().parents[2]
        planner = repo / ".github/ci/edge_plan.py"
        with tempfile.TemporaryDirectory() as tmp:
            def git(*args):
                return subprocess.check_output(["git", *args], cwd=tmp, text=True).strip()

            git("init", "-q")
            git("config", "user.name", "Deployment test")
            git("config", "user.email", "test@example.invalid")
            tracked = subprocess.check_output(
                ["git", "ls-files", "-z", "--", ROOT], cwd=repo, text=True
            )
            for name in tracked.split("\0"):
                if name:
                    path = Path(tmp, name)
                    path.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(repo / name, path)
            git("add", "-f", ROOT)
            git("commit", "-qm", "Baseline")
            before = git("rev-parse", "HEAD")
            shared = Path(tmp, ROOT, "_shared/sideup.ts")
            self.assertTrue(shared.is_file())
            with shared.open("a", encoding="utf-8") as source:
                source.write("\n// Simulate a shared SideUp change.\n")
            git("commit", "-qam", "Change only the shared SideUp module")
            selected = subprocess.check_output(
                [sys.executable, "-B", str(planner), before, ""], cwd=tmp, text=True
            ).split()
            self.assertEqual(sorted(selected), [
                "admin-write",
                "sideup-poll",  # Transitive via _shared/sideup-operations.ts
                "sideup-sync",
                "sideup-webhook",
                "xpay-webhook",
            ])


if __name__ == "__main__":
    unittest.main()
