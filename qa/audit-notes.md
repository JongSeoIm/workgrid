# WorkGrid final QA

Date: 2026-07-03

## Scope

- Schedule delete persistence
- JSON backup restore persistence
- Responsive layout at 2048×1024 and 390×844

## Steps and health

1. Desktop 2048×1024 — healthy. The viewport and document are both exactly 2048×1024, with no horizontal or vertical page overflow. Calendar, sidebar, detail panel, and backup controls are visible without clipping.
2. Mobile 390×844 — healthy. Viewport and scroll width are both 390px, so there is no horizontal overflow. Search, save status, backup, and restore controls reflow without overlap.
3. Schedule delete — healthy after fix. The confirmation dialog appeared, acceptance removed the original schedule, and the isolated SQLite state persisted zero schedules.
4. Backup restore — healthy. The restore confirmation appeared, the fixture was accepted, and the restored schedule and memo persisted to SQLite. The visible save state changed to `복원 완료`.

## Defect fixed during QA

- Calendar occurrences use a generated occurrence ID for rendering. The edit dialog previously stored that generated ID, so editing or deleting from the selected calendar detail could not find the original schedule. `openScheduleDialog` now stores `schedule.sourceId` when present.
- Added an explicit favicon link to prevent a browser-generated `/favicon.ico` 404.

## Accepted screenshots

- `01-desktop-2048x1024.png` — populated desktop calendar before deletion.
- `02-mobile-390x844.png` — restored mobile calendar/list entry screen.
- `03-delete-dialog-2048x1024.png` — schedule edit dialog immediately before confirmed deletion.
- `04-restored-2048x1024.png` — restored schedule and `복원 완료` state.

## Accessibility observations

- Visible labels and keyboard-focus styles are present.
- Mobile primary controls remain readable and do not overlap.
- This visual and interaction run does not establish complete screen-reader or WCAG compliance.

## Automated evidence

- `qa/final-qa.cjs`: desktop/mobile metrics, delete persistence, restore persistence, and console error checks passed.
- `python -m unittest discover -s tests -v`: 10 tests passed.
- `node --check app.js`: passed.
- `python -m py_compile server.py tests/test_server.py tests/test_frontend_contract.py`: passed.
