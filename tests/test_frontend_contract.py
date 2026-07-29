from __future__ import annotations

import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class FrontendContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = (ROOT / "index.html").read_text(encoding="utf-8")
        cls.script = (ROOT / "app.js").read_text(encoding="utf-8")

    def test_backup_and_restore_controls_are_wired(self) -> None:
        for control_id in ("exportBtn", "importBtn", "importFile"):
            self.assertIn(f'id="{control_id}"', self.html)
            self.assertIn(f'querySelector("#{control_id}")', self.script)
        self.assertIn('format: "workgrid-backup"', self.script)
        self.assertIn("function validateBackup(payload)", self.script)

    def test_core_crud_handlers_remain_present(self) -> None:
        functions = (
            "saveScheduleFromDialog",
            "deleteCurrentSchedule",
            "saveProjectFromDialog",
            "deleteCurrentProject",
            "saveLedgerEntry",
            "handleLedgerListClick",
            "flushMemoSave",
        )
        for function in functions:
            with self.subTest(function=function):
                self.assertIn(f"function {function}", self.script)

    def test_calendar_occurrence_edits_use_source_schedule_id(self) -> None:
        self.assertIn(
            'scheduleFields.id.value = schedule.sourceId || schedule.id || "";',
            self.script,
        )

    def test_date_selection_clears_stale_schedule_detail(self) -> None:
        select_date = self.script.split("function selectDate(date)", 1)[1].split(
            "function moveMonth", 1
        )[0]
        self.assertIn('state.selectedScheduleId = "";', select_date)

    def test_selected_date_renders_all_schedule_details(self) -> None:
        render_detail = self.script.split("function renderDetail()", 1)[1].split(
            "function renderProjects", 1
        )[0]
        self.assertIn("const schedules = filteredSchedules()", render_detail)
        self.assertIn("schedules.map((schedule)", render_detail)
        self.assertIn('querySelectorAll(".edit-detail")', render_detail)
        self.assertIn('querySelectorAll(".complete-action")', render_detail)


if __name__ == "__main__":
    unittest.main()
