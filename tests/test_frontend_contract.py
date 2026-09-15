from __future__ import annotations

import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
APP_DIR = ROOT / "app"


class FrontendContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.html = (APP_DIR / "index.html").read_text(encoding="utf-8")
        cls.script = (APP_DIR / "app.js").read_text(encoding="utf-8")
        cls.styles = (APP_DIR / "styles.css").read_text(encoding="utf-8")

    def test_ledger_feature_is_removed(self) -> None:
        combined = self.html + self.script
        for term in ("ledgerEntry", "ledgerBudget", "ledgerPage", "가계부", "지출", "수입"):
            with self.subTest(term=term):
                self.assertNotIn(term, combined)

    def test_focused_schedule_layout_is_present(self) -> None:
        for control_id in ("agendaPane", "calendarPane", "quickAddForm", "monthGrid", "paneResizer"):
            self.assertIn(f'id="{control_id}"', self.html)
        self.assertIn("다가오는 일정", self.html)
        self.assertNotIn('data-view="board"', self.html)
        self.assertNotIn('data-view="list"', self.html)

    def test_personal_and_project_schedule_modes_are_wired(self) -> None:
        self.assertIn('name="scheduleKind"', self.html)
        self.assertIn('id="projectFields"', self.html)
        self.assertIn("function updateScheduleKind()", self.script)
        self.assertIn('selectedRadioValue("scheduleKind")', self.script)

    def test_backup_and_restore_keep_schedule_data_only(self) -> None:
        for control_id in ("exportBtn", "importBtn", "importFile"):
            self.assertIn(f'id="{control_id}"', self.html)
        self.assertIn('format: "workgrid-backup"', self.script)
        self.assertIn("function validateBackup(payload)", self.script)

    def test_core_crud_handlers_remain_present(self) -> None:
        for function in (
            "saveQuickSchedule",
            "saveScheduleFromDialog",
            "deleteCurrentSchedule",
            "saveProjectFromDialog",
            "deleteCurrentProject",
        ):
            with self.subTest(function=function):
                self.assertIn(f"function {function}", self.script)

    def test_mobile_has_explicit_agenda_calendar_switch(self) -> None:
        self.assertIn('data-mobile-view="agenda"', self.html)
        self.assertIn('data-mobile-view="calendar"', self.html)
        self.assertIn("@media (max-width: 1120px)", self.styles)

    def test_month_navigation_is_compact_and_beside_label(self) -> None:
        self.assertIn('class="month-title-nav"', self.html)
        self.assertIn('aria-label="이전 달"', self.html)
        self.assertIn('aria-label="다음 달"', self.html)
        self.assertNotIn('id="todayBtn"', self.html)

    def test_resizable_split_keeps_generous_minimum_widths(self) -> None:
        self.assertIn('role="separator"', self.html)
        self.assertIn("function bindPaneResizer()", self.script)
        self.assertIn("const minAgenda = 400", self.script)
        self.assertIn("const minCalendar = 560", self.script)

    def test_korean_public_holidays_are_generated(self) -> None:
        self.assertIn("function getKoreanHolidays(year)", self.script)
        for holiday in ("신정", "설날", "삼일절", "부처님오신날", "추석", "한글날"):
            with self.subTest(holiday=holiday):
                self.assertIn(holiday, self.script)

    def test_visual_language_uses_nearly_square_corners(self) -> None:
        self.assertIn("--radius: 5px", self.styles)

    def test_component_scale_is_consistent(self) -> None:
        self.assertIn("font-size: 14px", self.styles)
        self.assertIn("min-height: 40px", self.styles)
        self.assertIn("--rail: 200px", self.styles)

    def test_project_management_and_delete_are_discoverable(self) -> None:
        self.assertIn("data-edit-project", self.script)
        self.assertIn("프로젝트 삭제", self.html)
        self.assertIn("function deleteCurrentProject()", self.script)

    def test_redundant_topbar_schedule_button_is_removed(self) -> None:
        self.assertNotIn('id="newScheduleBtn"', self.html)
        self.assertNotIn('"newScheduleBtn"', self.script)
        self.assertIn('id="quickAddForm"', self.html)
        self.assertIn('id="openFullScheduleBtn"', self.html)

    def test_full_agenda_scrolls_inside_fixed_desktop_layout(self) -> None:
        self.assertIn("@media (min-width: 1121px)", self.styles)
        self.assertIn(".agenda-list { flex: 1 1 auto; min-height: 0; overflow-y: auto", self.styles)
        self.assertIn("scrollbar-width: none", self.styles)
        self.assertIn(".agenda-list::-webkit-scrollbar", self.styles)
        self.assertIn("els.agendaList.scrollTop = 0", self.script)

    def test_calendar_event_text_is_more_readable(self) -> None:
        self.assertIn(".event-chip { min-width: 0", self.styles)
        self.assertIn("font-size: 13px", self.styles)

    def test_holiday_cells_recolor_existing_grid_lines_and_align_labels(self) -> None:
        self.assertNotIn(".day-cell.is-holiday:not(.is-selected) { outline", self.styles)
        self.assertNotIn("outline-offset: -2px", self.styles)
        self.assertIn(".day-cell.is-holiday { border-right-color: #d39a94; border-bottom-color: #d39a94", self.styles)
        self.assertIn(".day-cell.edge-before-holiday { border-right-color: #d39a94", self.styles)
        self.assertIn(".day-cell.edge-above-holiday { border-bottom-color: #d39a94", self.styles)
        self.assertNotIn(".event-chip.holiday", self.styles)
        self.assertIn("const userSchedules = schedules.filter((schedule) => !schedule.isHoliday)", self.script)
        self.assertIn("userSchedules.slice(0, 3)", self.script)
        self.assertIn('class="holiday-name"', self.script)
        self.assertIn('class="day-heading"', self.script)
        self.assertIn(".day-heading { flex: 0 0 28px; display: flex; align-items: center", self.styles)
        self.assertIn("display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start", self.styles)
        self.assertIn("font-size: 14px", self.styles)
        self.assertIn(".holiday-name { min-width: 0; overflow: hidden; color: #8e342f; font-size: 11px", self.styles)

    def test_recurring_schedule_completion_is_occurrence_specific(self) -> None:
        self.assertIn("completedOccurrences", self.script)
        self.assertIn("function isScheduleOccurrenceCompleted(schedule, occurrenceKey)", self.script)
        self.assertIn("row.dataset.occurrenceKey", self.script)
        self.assertIn("completed: isScheduleOccurrenceCompleted(schedule, occurrenceKey)", self.script)


if __name__ == "__main__":
    unittest.main()
