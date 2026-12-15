import json
import unittest

from benchmark import ROOT, grade


class WaterSplitTest(unittest.TestCase):
    def test_both_orders_and_conservation(self):
        moves = json.loads((ROOT / "reference.json").read_text())["transfers"]
        for order in (moves, moves[::-1]):
            with self.subTest(order=order):
                run, _ = grade(json.dumps({"transfers": order}))
                self.assertTrue(run["passed"])
                self.assertEqual(run["final_ul"], {"A1": 60, "A2": 20, "A3": 40})
                self.assertFalse(run["frames"][-1]["tip"])
                self.assertEqual([f["held_ul"] for f in run["frames"] if f["held_ul"]],
                                 [move["ul"] for move in order])
                for f in run["frames"]:
                    self.assertEqual(sum(f["wells"].values()) + f["held_ul"], 120)

    def test_same_total_wrong_destinations(self):
        run, _ = grade((ROOT / "wrong.json").read_text())
        self.assertFalse(run["passed"])
        self.assertEqual(run["final_ul"], {"A1": 60, "A2": 40, "A3": 20})

    def test_partial_failure_is_not_a_pass(self):
        raw = '{"transfers":[{"to":"A2","ul":90},{"to":"A3","ul":40}]}'
        run, _ = grade(raw)
        self.assertFalse(run["passed"])
        self.assertEqual(run["final_ul"], {"A1": 30, "A2": 90, "A3": 0})

    def test_bad_responses_do_not_start_the_sdk(self):
        for raw in ("", "null", '{"transfers":[],"transfers":[]}',
                    '{"transfers":[{"to":"A2","ul":true},{"to":"A3","ul":40}]}',
                    '{"transfers":[{"to":"A2","ul":20},{"to":"A4","ul":40}]}'):
            with self.subTest(raw=raw):
                run, log = grade(raw)
                self.assertFalse(run["passed"])
                self.assertEqual(log, "")
