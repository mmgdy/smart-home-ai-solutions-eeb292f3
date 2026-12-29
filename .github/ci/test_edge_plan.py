import unittest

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


if __name__ == "__main__":
    unittest.main()
