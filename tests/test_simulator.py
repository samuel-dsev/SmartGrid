"""Casos de aceitação do roteiro da banca e fronteiras do agendamento."""

import unittest
from wsgiref.util import setup_testing_defaults

from smartgrid.grid import power_flow
from smartgrid.model import CYCLE_W, EXAMPLES, Schedule, simulate_schedule
from smartgrid.server import application


class ScheduleTests(unittest.TestCase):
    def test_flexible_night_matches_manual_bill(self):
        result = simulate_schedule(EXAMPLES["flexivel"][1])
        self.assertEqual(result["best"], 22)
        self.assertEqual(result["usual_cost"], 6.46)
        self.assertEqual(result["best_cost"], 6.10)
        self.assertEqual(result["savings"], 0.36)
        self.assertEqual(result["candidates"][-1]["cost"], 0.252)

    def test_short_window_and_flat_day(self):
        for name in ("curto", "sabado"):
            with self.subTest(name=name):
                result = simulate_schedule(EXAMPLES[name][1])
                self.assertEqual(result["savings"], 0)
                self.assertEqual(result["best"], 18)
        weekend = simulate_schedule(EXAMPLES["sabado"][1])
        self.assertEqual(set(weekend["prices"]), {0.70})
        self.assertEqual(weekend["usual_cost"], 4.20)

    def test_cycle_spanning_two_rates(self):
        result = simulate_schedule(Schedule(earliest=20, deadline=23, usual=20))
        # 21h recebe a primeira hora do ciclo, ainda em tarifa intermediária.
        self.assertEqual(result["best"], 21)
        self.assertAlmostEqual(result["candidates"][1]["cost"], 0.24 * 1.1 + 0.12 * 0.7)

    def test_every_window_keeps_energy_and_selects_first_minimum(self):
        for first in range(23):
            for end in range(first + len(CYCLE_W), 25):
                result = simulate_schedule(Schedule(first, end, first))
                self.assertAlmostEqual(sum(result["before_kw"]), 6)
                self.assertAlmostEqual(sum(result["after_kw"]), 6)
                cost_by_start = {c["start"]: c["cost"] for c in result["candidates"]}
                self.assertEqual(
                    result["best"], min(cost_by_start, key=cost_by_start.get)
                )
                self.assertLessEqual(result["best_cost"], result["usual_cost"])

    def test_impossible_windows_are_rejected(self):
        for args in [(18, 19, 18), (18, 22, 15), (22, 25, 22), (-1, 24, 18)]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                Schedule(*args)


class IntegrationTests(unittest.TestCase):
    def test_actual_power_flow_and_voltage_drop(self):
        result = simulate_schedule(Schedule())
        for name in ("before_kw", "after_kw"):
            grid = power_flow(result[name])
            self.assertEqual(len(grid["volts"]), 24)
            for planned, measured in zip(result[name], grid["kw"], strict=True):
                self.assertAlmostEqual(planned, measured, places=4)
            self.assertGreater(min(grid["volts"]), 219.0)
            self.assertLess(max(grid["volts"]), 220.0)
            peak = result[name].index(max(result[name]))
            self.assertEqual(min(grid["volts"]), grid["volts"][peak])

    def test_api_rejects_invalid_query(self):
        env = {}
        setup_testing_defaults(env)
        env.update(PATH_INFO="/api/simulate", QUERY_STRING="usual=abc")
        statuses = []
        application(env, lambda status, headers: statuses.append(status))
        self.assertEqual(statuses, ["400 Bad Request"])


if __name__ == "__main__":
    unittest.main()
