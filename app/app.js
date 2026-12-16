// Copyright (c) 2026 JongSeoIm. All rights reserved.
const API_STATE = "api/state";
const LOCAL_STATE_KEY = "workgrid-state";
let storageMode = "server";

const typeLabels = { personal: "개인", project: "프로젝트", meeting: "회의", study: "학습", holiday: "공휴일" };
const editableTypes = ["personal", "project", "meeting", "study"];
const statusLabels = { active: "진행중", waiting: "대기", done: "완료" };
const projectPalette = ["#4d8062", "#4f83d7", "#7c5ce2", "#e7903c", "#c45f68", "#3d8c91"];

const state = {
  currentMonth: startOfMonth(new Date()),
  selectedDate: toDateKey(new Date()),
  selectedProjectId: "",
  search: "",
  categoryFilters: new Set(editableTypes),
  schedules: [],
  projects: [],
  showAllAgenda: false,
};

let saveQueue = Promise.resolve();
let saveRevision = 0;

const els = Object.fromEntries([
  "rail", "menuBtn", "scheduleNavBtn", "projectNavBtn", "projectSection", "newProjectBtn",
  "allProjectsBtn", "projectList", "saveStatus", "exportBtn", "importBtn", "importFile",
  "searchInput", "agendaPane", "calendarPane", "quickAddForm", "quickTitle",
  "quickDate", "quickTime", "quickType", "quickProject", "quickProjectLabel", "quickDetailsBtn",
  "quickDetails", "openFullScheduleBtn", "showAllBtn", "agendaList", "paneResizer", "prevMonthBtn", "nextMonthBtn",
  "monthLabel", "clearFiltersBtn", "monthGrid", "scheduleDialog", "scheduleForm",
  "dialogTitle", "closeScheduleDialogBtn", "cancelScheduleBtn", "deleteScheduleBtn", "personalOptions",
  "projectFields", "projectDialog", "projectForm", "projectDialogTitle", "closeProjectDialogBtn",
  "cancelProjectBtn", "deleteProjectBtn"
].map((id) => [id, document.querySelector(`#${id}`)]));

const scheduleFields = Object.fromEntries([
  "scheduleId", "scheduleTitle", "scheduleDate", "scheduleTime", "scheduleCompleted", "scheduleType",
  "scheduleRepeat", "scheduleRepeatUntil", "scheduleNote", "scheduleProject", "scheduleEndDate",
  "schedulePriority", "scheduleMilestone"
].map((id) => [id.replace("schedule", "").replace(/^./, (c) => c.toLowerCase()), document.querySelector(`#${id}`)]));

const projectFields = Object.fromEntries([
  "projectId", "projectName", "projectDue", "projectStatus", "projectColor", "projectGoal"
].map((id) => [id.replace("project", "").replace(/^./, (c) => c.toLowerCase()), document.querySelector(`#${id}`)]));

init();

async function init() {
  bindEvents();
  els.quickDate.value = state.selectedDate;
  await loadState();
  render();
}

function bindEvents() {
  els.menuBtn.addEventListener("click", () => els.rail.classList.toggle("is-open"));
  els.scheduleNavBtn.addEventListener("click", () => {
    els.scheduleNavBtn.classList.add("active");
    els.projectNavBtn.classList.remove("active");
    els.rail.classList.remove("is-open");
    document.querySelector(".main-area").scrollIntoView({ behavior: "smooth" });
  });
  els.projectNavBtn.addEventListener("click", () => {
    els.projectNavBtn.classList.add("active");
    els.scheduleNavBtn.classList.remove("active");
    els.projectSection.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.querySelectorAll("[data-mobile-view]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-mobile-view]").forEach((item) => item.classList.toggle("active", item === button));
      document.querySelector(".planner-layout").classList.toggle("show-calendar", button.dataset.mobileView === "calendar");
    });
  });

  els.searchInput.addEventListener("input", () => {
    state.search = els.searchInput.value.trim().toLowerCase();
    render();
  });
  els.prevMonthBtn.addEventListener("click", () => moveMonth(-1));
  els.nextMonthBtn.addEventListener("click", () => moveMonth(1));
  bindPaneResizer();
  els.clearFiltersBtn.addEventListener("click", clearFilters);

  document.querySelectorAll(".filter-list input[type=checkbox]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) state.categoryFilters.add(checkbox.value);
      else state.categoryFilters.delete(checkbox.value);
      render();
    });
  });

  els.allProjectsBtn.addEventListener("click", () => selectProject(""));
  els.projectList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-project-id]");
    if (!button) return;
    if (event.target.closest("[data-edit-project]")) openProjectDialog(getProject(button.dataset.projectId));
    else selectProject(button.dataset.projectId);
  });

  els.quickAddForm.addEventListener("submit", saveQuickSchedule);
  document.querySelectorAll('input[name="quickKind"]').forEach((radio) => radio.addEventListener("change", updateQuickKind));
  els.quickDetailsBtn.addEventListener("click", toggleQuickDetails);
  els.openFullScheduleBtn.addEventListener("click", () => {
    openScheduleDialog({
      title: els.quickTitle.value.trim(), date: els.quickDate.value, time: els.quickTime.value,
      type: els.quickType.value, projectId: els.quickProject.value,
    });
  });
  els.showAllBtn.addEventListener("click", () => {
    state.showAllAgenda = !state.showAllAgenda;
    renderAgenda();
    els.agendaList.scrollTop = 0;
  });

  els.agendaList.addEventListener("click", handleAgendaClick);
  els.monthGrid.addEventListener("click", handleCalendarClick);

  els.newProjectBtn.addEventListener("click", () => openProjectDialog());
  els.scheduleForm.addEventListener("submit", saveScheduleFromDialog);
  els.projectForm.addEventListener("submit", saveProjectFromDialog);
  els.closeScheduleDialogBtn.addEventListener("click", () => els.scheduleDialog.close());
  els.cancelScheduleBtn.addEventListener("click", () => els.scheduleDialog.close());
  els.closeProjectDialogBtn.addEventListener("click", () => els.projectDialog.close());
  els.cancelProjectBtn.addEventListener("click", () => els.projectDialog.close());
  els.deleteScheduleBtn.addEventListener("click", deleteCurrentSchedule);
  els.deleteProjectBtn.addEventListener("click", deleteCurrentProject);
  document.querySelectorAll('input[name="scheduleKind"]').forEach((radio) => radio.addEventListener("change", updateScheduleKind));
  scheduleFields.repeat.addEventListener("change", updateRepeatUntilVisibility);

  els.exportBtn.addEventListener("click", exportData);
  els.importBtn.addEventListener("click", () => els.importFile.click());
  els.importFile.addEventListener("change", importData);
}

function render() {
  updateProjectSelects();
  renderProjects();
  renderAgenda();
  renderCalendar();
}

function updateQuickKind() {
  const isProject = selectedRadioValue("quickKind") === "project";
  els.quickProjectLabel.hidden = !isProject;
  if (isProject) {
    els.quickType.value = "project";
    els.quickDetails.hidden = false;
    els.quickDetailsBtn.setAttribute("aria-expanded", "true");
  } else if (els.quickType.value === "project") {
    els.quickType.value = "personal";
  }
}

function toggleQuickDetails() {
  const willOpen = els.quickDetails.hidden;
  els.quickDetails.hidden = !willOpen;
  els.quickDetailsBtn.setAttribute("aria-expanded", String(willOpen));
}

function clearFilters() {
  state.selectedProjectId = "";
  state.search = "";
  els.searchInput.value = "";
  state.categoryFilters = new Set(editableTypes);
  document.querySelectorAll(".filter-list input[type=checkbox]").forEach((checkbox) => { checkbox.checked = true; });
  render();
}

function selectProject(id) {
  state.selectedProjectId = id;
  els.rail.classList.remove("is-open");
  render();
}

function renderProjects() {
  els.allProjectsBtn.classList.toggle("active", !state.selectedProjectId);
  els.projectList.innerHTML = "";
  state.projects.forEach((project) => {
    const count = state.schedules.filter((schedule) => schedule.projectId === project.id).length;
    const row = document.createElement("div");
    row.className = "project-row";
    row.dataset.projectId = project.id;
    row.innerHTML = `
      <button class="project-filter${state.selectedProjectId === project.id ? " active" : ""}" type="button" data-select-project>
        <span class="project-color" style="background:${escapeHtml(project.color)}"></span><span class="project-name">${escapeHtml(project.name)}</span>
        <small>${escapeHtml(statusLabels[project.status] || "진행중")} · ${count}개 일정</small>
      </button>
      <button class="project-manage" type="button" data-edit-project aria-label="${escapeHtml(project.name)} 관리">관리</button>`;
    els.projectList.appendChild(row);
  });
}

function renderAgenda() {
  const start = parseDateKey(state.selectedDate);
  const rangeDays = state.showAllAgenda ? 365 : 45;
  const end = addDays(start, rangeDays);
  const items = [...scheduleOccurrencesForRange(start, end), ...holidayOccurrencesForRange(start, end)].filter(matchesFilters).sort(compareSchedule);
  els.showAllBtn.textContent = state.showAllAgenda ? "간단히 보기" : "전체보기";
  els.agendaList.innerHTML = "";

  if (!items.length) {
    els.agendaList.innerHTML = `<div class="empty-state"><strong>예정된 일정이 없습니다.</strong><br><span>위 입력창에서 바로 추가해보세요.</span></div>`;
    return;
  }

  const groups = new Map();
  items.slice(0, state.showAllAgenda ? 300 : 60).forEach((item) => {
    if (!groups.has(item.date)) groups.set(item.date, []);
    groups.get(item.date).push(item);
  });

  groups.forEach((schedules, date) => {
    const section = document.createElement("section");
    section.className = "agenda-group";
    section.innerHTML = `<div class="agenda-date"><strong>${formatAgendaDate(date)}</strong><span>${schedules.length}개</span></div>`;
    schedules.forEach((schedule) => {
      const row = document.createElement("div");
      row.className = `agenda-row${schedule.completed ? " is-completed" : ""}${schedule.isHoliday ? " is-holiday" : ""}`;
      const project = getProject(schedule.projectId);
      if (schedule.isHoliday) {
        row.innerHTML = `<span class="holiday-mark" aria-hidden="true">휴</span><time class="agenda-time">종일</time><span class="event-dot holiday"></span><span class="agenda-title">${escapeHtml(schedule.title)}</span><span class="agenda-meta">공휴일</span>`;
      } else {
        row.dataset.scheduleId = schedule.sourceId || schedule.id;
        row.dataset.occurrenceKey = schedule.occurrenceKey || schedule.date;
        row.innerHTML = `
          <input type="checkbox" aria-label="${escapeHtml(schedule.title)} 완료" ${schedule.completed ? "checked" : ""} data-complete-schedule>
          <time class="agenda-time">${escapeHtml(schedule.time || "종일")}</time>
          <span class="event-dot ${escapeHtml(schedule.type)}"></span>
          <button class="agenda-title" type="button" data-edit-schedule>${escapeHtml(schedule.title)}</button>
          <span class="agenda-meta">${project ? escapeHtml(project.name) : escapeHtml(typeLabels[schedule.type] || "개인")}${schedule.repeat !== "none" ? " · 반복" : ""}</span>`;
      }
      section.appendChild(row);
    });
    els.agendaList.appendChild(section);
  });
}

function handleAgendaClick(event) {
  const row = event.target.closest("[data-schedule-id]");
  if (!row) return;
  if (event.target.matches("[data-complete-schedule]")) {
    toggleScheduleCompleted(row.dataset.scheduleId, row.dataset.occurrenceKey, event.target.checked);
  } else if (event.target.closest("[data-edit-schedule]")) {
    openScheduleDialog(getSchedule(row.dataset.scheduleId));
  }
}

function renderCalendar() {
  els.monthLabel.textContent = formatMonth(state.currentMonth);
  els.monthGrid.innerHTML = "";
  const dates = getCalendarDates(state.currentMonth);
  const visible = [...scheduleOccurrencesForRange(dates[0], dates[dates.length - 1]), ...holidayOccurrencesForRange(dates[0], dates[dates.length - 1])].filter(matchesFilters);
  const byDate = new Map();
  visible.forEach((schedule) => {
    if (!byDate.has(schedule.date)) byDate.set(schedule.date, []);
    byDate.get(schedule.date).push(schedule);
  });

  dates.forEach((date) => {
    const key = toDateKey(date);
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day-cell";
    cell.dataset.date = key;
    if (date.getMonth() !== state.currentMonth.getMonth()) cell.classList.add("is-outside");
    if (key === state.selectedDate) cell.classList.add("is-selected");
    if (key === toDateKey(new Date())) cell.classList.add("is-today");
    if (date.getDay() === 0) cell.classList.add("is-sunday");
    const schedules = (byDate.get(key) || []).sort(compareSchedule);
    const holidays = schedules.filter((schedule) => schedule.isHoliday);
    const userSchedules = schedules.filter((schedule) => !schedule.isHoliday);
    if (holidays.length) cell.classList.add("is-holiday");
    const holidayDescription = holidays.length ? `, 공휴일 ${holidays.map((holiday) => holiday.title).join(", ")}` : "";
    cell.setAttribute("aria-label", `${formatAgendaDate(key)}${holidayDescription}, 일정 ${userSchedules.length}개`);
    const holidayLabel = holidays.length ? `<span class="holiday-name">${holidays.map((holiday) => escapeHtml(holiday.title)).join(", ")}</span>` : "";
    cell.innerHTML = `<span class="day-heading"><span class="day-number">${date.getDate()}</span>${holidayLabel}</span><div class="cell-events"></div>`;
    const container = cell.querySelector(".cell-events");
    userSchedules.slice(0, 3).forEach((schedule) => {
      const chip = document.createElement("span");
      chip.className = `event-chip ${schedule.type}${schedule.completed ? " is-completed" : ""}`;
      chip.dataset.scheduleId = schedule.sourceId || schedule.id;
      chip.innerHTML = `<time>${escapeHtml(schedule.time || "종일")}</time><span>${escapeHtml(schedule.title)}</span>`;
      container.appendChild(chip);
    });
    if (userSchedules.length > 3) container.insertAdjacentHTML("beforeend", `<span class="more-count">+${userSchedules.length - 3}개</span>`);
    els.monthGrid.appendChild(cell);
  });

  const calendarCells = [...els.monthGrid.children];
  const weekdayCells = [...document.querySelectorAll(".weekdays span")];
  weekdayCells.forEach((weekday) => weekday.classList.remove("edge-above-holiday"));
  calendarCells.forEach((cell, index) => {
    if (!cell.classList.contains("is-holiday")) return;
    if (index % 7 !== 0) calendarCells[index - 1].classList.add("edge-before-holiday");
    if (index >= 7) calendarCells[index - 7].classList.add("edge-above-holiday");
    else weekdayCells[index]?.classList.add("edge-above-holiday");
  });
}

function handleCalendarClick(event) {
  const chip = event.target.closest("[data-schedule-id]");
  if (chip) {
    event.stopPropagation();
    openScheduleDialog(getSchedule(chip.dataset.scheduleId));
    return;
  }
  const cell = event.target.closest("[data-date]");
  if (!cell) return;
  state.selectedDate = cell.dataset.date;
  state.currentMonth = startOfMonth(parseDateKey(state.selectedDate));
  els.quickDate.value = state.selectedDate;
  renderAgenda();
  renderCalendar();
}

function moveMonth(amount) {
  state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() + amount, 1);
  state.selectedDate = toDateKey(state.currentMonth);
  els.quickDate.value = state.selectedDate;
  render();
}

function bindPaneResizer() {
  const layout = document.querySelector(".planner-layout");
  const storageKey = "workgrid-agenda-width";
  const minAgenda = 400;
  const minCalendar = 560;
  const dividerWidth = 8;

  function limits() {
    const width = layout.getBoundingClientRect().width;
    return { min: minAgenda, max: Math.max(minAgenda, width - minCalendar - dividerWidth) };
  }
  function setAgendaWidth(width, persist = true) {
    const { min, max } = limits();
    const next = Math.round(Math.min(max, Math.max(min, width)));
    layout.style.setProperty("--agenda-width", `${next}px`);
    els.paneResizer.setAttribute("aria-valuemin", String(min));
    els.paneResizer.setAttribute("aria-valuemax", String(Math.round(max)));
    els.paneResizer.setAttribute("aria-valuenow", String(next));
    if (persist) localStorage.setItem(storageKey, String(next));
  }

  const saved = Number(localStorage.getItem(storageKey));
  if (Number.isFinite(saved) && saved > 0) setAgendaWidth(saved, false);
  else setAgendaWidth(layout.getBoundingClientRect().width * .425, false);
  els.paneResizer.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 1120px)").matches) return;
    event.preventDefault();
    els.paneResizer.setPointerCapture(event.pointerId);
    els.paneResizer.classList.add("is-dragging");
  });
  els.paneResizer.addEventListener("pointermove", (event) => {
    if (!els.paneResizer.hasPointerCapture(event.pointerId)) return;
    setAgendaWidth(event.clientX - layout.getBoundingClientRect().left);
  });
  els.paneResizer.addEventListener("pointerup", (event) => {
    if (els.paneResizer.hasPointerCapture(event.pointerId)) els.paneResizer.releasePointerCapture(event.pointerId);
    els.paneResizer.classList.remove("is-dragging");
  });
  els.paneResizer.addEventListener("keydown", (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const { min, max } = limits();
    const current = Number(els.paneResizer.getAttribute("aria-valuenow")) || layout.getBoundingClientRect().width * .425;
    setAgendaWidth(event.key === "Home" ? min : event.key === "End" ? max : current + (event.key === "ArrowLeft" ? -24 : 24));
  });
  els.paneResizer.addEventListener("dblclick", () => setAgendaWidth(layout.getBoundingClientRect().width * .425));
  window.addEventListener("resize", () => {
    const current = Number(els.paneResizer.getAttribute("aria-valuenow"));
    if (current) setAgendaWidth(current, false);
  });
}

function saveQuickSchedule(event) {
  event.preventDefault();
  const title = els.quickTitle.value.trim();
  if (!title || !els.quickDate.value) return;
  const isProject = selectedRadioValue("quickKind") === "project";
  const schedule = normalizeSchedule({
    id: crypto.randomUUID(), title, date: els.quickDate.value, endDate: els.quickDate.value,
    time: els.quickTime.value, type: isProject ? "project" : els.quickType.value,
    projectId: isProject ? els.quickProject.value : "", priority: "normal", repeat: "none",
    repeatUntil: "", milestone: false, completed: false, note: "",
  });
  state.schedules.push(schedule);
  state.selectedDate = schedule.date;
  state.currentMonth = startOfMonth(parseDateKey(schedule.date));
  els.quickTitle.value = "";
  els.quickTime.value = "";
  saveState();
  render();
  els.quickTitle.focus();
}

function openScheduleDialog(schedule = {}) {
  const existing = schedule && schedule.id ? schedule : {};
  const source = existing.sourceId ? getSchedule(existing.sourceId) || existing : existing;
  scheduleFields.id.value = source.sourceId || source.id || "";
  scheduleFields.title.value = source.title || "";
  scheduleFields.date.value = source.date || state.selectedDate;
  scheduleFields.time.value = source.time || "";
  scheduleFields.completed.checked = isScheduleOccurrenceCompleted(source, source.date || state.selectedDate);
  scheduleFields.type.value = source.type || "personal";
  scheduleFields.repeat.value = source.repeat || "none";
  scheduleFields.repeatUntil.value = source.repeatUntil || "";
  scheduleFields.note.value = source.note || "";
  scheduleFields.project.value = source.projectId || "";
  scheduleFields.endDate.value = source.endDate || source.date || state.selectedDate;
  scheduleFields.priority.value = source.priority || "normal";
  scheduleFields.milestone.value = String(Boolean(source.milestone));
  const kind = source.projectId || source.type === "project" ? "project" : "personal";
  setRadioValue("scheduleKind", kind);
  els.dialogTitle.textContent = source.id ? "일정 수정" : "일정 추가";
  els.deleteScheduleBtn.hidden = !source.id;
  els.personalOptions.open = Boolean(source.note || (source.repeat && source.repeat !== "none") || kind === "project");
  updateScheduleKind();
  updateRepeatUntilVisibility();
  els.scheduleDialog.showModal();
  scheduleFields.title.focus();
}

function updateScheduleKind() {
  const isProject = selectedRadioValue("scheduleKind") === "project";
  els.projectFields.hidden = !isProject;
  if (isProject) {
    scheduleFields.type.value = "project";
    els.personalOptions.open = true;
  } else if (scheduleFields.type.value === "project") {
    scheduleFields.type.value = "personal";
  }
}

function updateRepeatUntilVisibility() {
  const field = document.querySelector(".repeat-until-field");
  field.hidden = scheduleFields.repeat.value === "none";
}

function saveScheduleFromDialog(event) {
  event.preventDefault();
  const isProject = selectedRadioValue("scheduleKind") === "project";
  const id = scheduleFields.id.value || crypto.randomUUID();
  const existing = getSchedule(id) || {};
  const repeat = scheduleFields.repeat.value;
  const completedOccurrences = new Set(existing.completedOccurrences || []);
  if (repeat !== "none") {
    if (scheduleFields.completed.checked) completedOccurrences.add(scheduleFields.date.value);
    else completedOccurrences.delete(scheduleFields.date.value);
  }
  const schedule = normalizeSchedule({
    ...existing, id, title: scheduleFields.title.value.trim(), date: scheduleFields.date.value,
    time: scheduleFields.time.value, completed: repeat === "none" && scheduleFields.completed.checked,
    completedOccurrences: [...completedOccurrences],
    type: isProject ? "project" : scheduleFields.type.value,
    repeat, repeatUntil: scheduleFields.repeatUntil.value,
    note: scheduleFields.note.value.trim(), projectId: isProject ? scheduleFields.project.value : "",
    endDate: isProject ? (scheduleFields.endDate.value || scheduleFields.date.value) : scheduleFields.date.value,
    priority: isProject ? scheduleFields.priority.value : "normal",
    milestone: isProject && scheduleFields.milestone.value === "true",
  });
  if (!schedule.title || !schedule.date) return;
  const index = state.schedules.findIndex((item) => item.id === id);
  if (index >= 0) state.schedules[index] = schedule;
  else state.schedules.push(schedule);
  state.selectedDate = schedule.date;
  state.currentMonth = startOfMonth(parseDateKey(schedule.date));
  els.scheduleDialog.close();
  saveState();
  render();
}

function deleteCurrentSchedule() {
  const id = scheduleFields.id.value;
  if (!id || !window.confirm("이 일정을 삭제할까요?")) return;
  state.schedules = state.schedules.filter((schedule) => schedule.id !== id);
  els.scheduleDialog.close();
  saveState();
  render();
}

function toggleScheduleCompleted(id, occurrenceKey, completed) {
  const schedule = getSchedule(id);
  if (!schedule) return;
  if (schedule.repeat === "none") {
    schedule.completed = completed;
  } else {
    const completedOccurrences = new Set(schedule.completedOccurrences || []);
    if (completed) completedOccurrences.add(occurrenceKey);
    else completedOccurrences.delete(occurrenceKey);
    schedule.completedOccurrences = [...completedOccurrences].sort();
    schedule.completed = false;
  }
  saveState();
  render();
}

function openProjectDialog(project = {}) {
  projectFields.id.value = project.id || "";
  projectFields.name.value = project.name || "";
  projectFields.due.value = project.due || "";
  projectFields.status.value = project.status || "active";
  projectFields.color.value = project.color || nextProjectColor();
  projectFields.goal.value = project.goal || "";
  els.projectDialogTitle.textContent = project.id ? "프로젝트 수정" : "프로젝트 추가";
  els.deleteProjectBtn.hidden = !project.id;
  els.projectDialog.showModal();
  projectFields.name.focus();
}

function saveProjectFromDialog(event) {
  event.preventDefault();
  const id = projectFields.id.value || crypto.randomUUID();
  const project = {
    id, name: projectFields.name.value.trim(), due: projectFields.due.value,
    status: projectFields.status.value, color: projectFields.color.value, goal: projectFields.goal.value.trim(),
  };
  if (!project.name) return;
  const index = state.projects.findIndex((item) => item.id === id);
  if (index >= 0) state.projects[index] = project;
  else state.projects.push(project);
  els.projectDialog.close();
  saveState();
  render();
}

function deleteCurrentProject() {
  const id = projectFields.id.value;
  if (!id || !window.confirm("프로젝트를 삭제할까요? 연결된 일정은 개인 일정으로 남습니다.")) return;
  state.projects = state.projects.filter((project) => project.id !== id);
  state.schedules = state.schedules.map((schedule) => schedule.projectId === id ? { ...schedule, projectId: "", type: "personal" } : schedule);
  if (state.selectedProjectId === id) state.selectedProjectId = "";
  els.projectDialog.close();
  saveState();
  render();
}

function updateProjectSelects() {
  const options = [`<option value="">프로젝트 없음</option>`, ...state.projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.name)}</option>`)].join("");
  const currentSchedule = scheduleFields.project.value;
  const currentQuick = els.quickProject.value;
  scheduleFields.project.innerHTML = options;
  els.quickProject.innerHTML = options;
  scheduleFields.project.value = currentSchedule;
  els.quickProject.value = currentQuick;
}

function matchesFilters(schedule) {
  if (schedule.isHoliday) {
    if (state.selectedProjectId) return false;
    return !state.search || schedule.title.toLowerCase().includes(state.search);
  }
  if (!state.categoryFilters.has(schedule.type)) return false;
  if (state.selectedProjectId && schedule.projectId !== state.selectedProjectId) return false;
  if (!state.search) return true;
  const project = getProject(schedule.projectId);
  return [schedule.title, schedule.note, typeLabels[schedule.type], project?.name].filter(Boolean).join(" ").toLowerCase().includes(state.search);
}

function scheduleOccurrencesForRange(firstVisible, lastVisible) {
  const occurrences = [];
  state.schedules.forEach((schedule) => {
    const start = parseDateKey(schedule.date);
    const end = parseDateKey(schedule.endDate || schedule.date);
    const duration = Math.max(0, daysBetween(start, end));
    if (schedule.repeat === "none") {
      datesBetween(start, end).forEach((date) => {
        if (date >= firstVisible && date <= lastVisible) occurrences.push({ ...schedule, date: toDateKey(date), sourceId: schedule.id });
      });
      return;
    }
    const repeatLimit = schedule.repeatUntil ? parseDateKey(schedule.repeatUntil) : lastVisible;
    const hardLimit = repeatLimit < lastVisible ? repeatLimit : lastVisible;
    let cursor = start;
    let guard = 0;
    while (cursor <= hardLimit && guard < 1000) {
      const occurrenceKey = toDateKey(cursor);
      for (let offset = 0; offset <= duration; offset += 1) {
        const date = addDays(cursor, offset);
        if (date >= firstVisible && date <= lastVisible && date <= hardLimit) {
          occurrences.push({
            ...schedule,
            id: `${schedule.id}:${occurrenceKey}:${offset}`,
            sourceId: schedule.id,
            occurrenceKey,
            date: toDateKey(date),
            completed: isScheduleOccurrenceCompleted(schedule, occurrenceKey),
          });
        }
      }
      cursor = nextRepeatDate(cursor, schedule.repeat);
      guard += 1;
    }
  });
  return dedupeOccurrences(occurrences);
}

const holidayCache = new Map();

function holidayOccurrencesForRange(firstVisible, lastVisible) {
  const holidays = [];
  for (let year = firstVisible.getFullYear(); year <= lastVisible.getFullYear(); year += 1) {
    getKoreanHolidays(year).forEach((holiday) => {
      const date = parseDateKey(holiday.date);
      if (date >= firstVisible && date <= lastVisible) holidays.push(holiday);
    });
  }
  return holidays;
}

function getKoreanHolidays(year) {
  if (holidayCache.has(year)) return holidayCache.get(year);
  const entries = new Map();
  const add = (date, title) => {
    const key = typeof date === "string" ? date : toDateKey(date);
    if (!entries.has(key)) entries.set(key, []);
    if (!entries.get(key).includes(title)) entries.get(key).push(title);
  };

  [
    [`${year}-01-01`, "신정"], [`${year}-03-01`, "삼일절"], [`${year}-05-05`, "어린이날"],
    [`${year}-06-06`, "현충일"], [`${year}-08-15`, "광복절"], [`${year}-10-03`, "개천절"],
    [`${year}-10-09`, "한글날"], [`${year}-12-25`, "성탄절"],
  ].forEach(([date, title]) => add(date, title));

  const lunarTargets = [
    { month: 1, day: 1, title: "설날", span: true },
    { month: 4, day: 8, title: "부처님오신날", span: false },
    { month: 8, day: 15, title: "추석", span: true },
  ];
  const lunarGroups = {};
  datesBetween(new Date(year, 0, 1), new Date(year, 11, 31)).forEach((date) => {
    const lunar = getLunarDate(date);
    lunarTargets.forEach((target) => {
      if (lunar.month !== target.month || lunar.day !== target.day || lunar.isLeapMonth) return;
      const dates = target.span ? [addDays(date, -1), date, addDays(date, 1)] : [date];
      lunarGroups[target.title] = dates.map(toDateKey);
      dates.forEach((holidayDate, index) => add(holidayDate, target.span && index !== 1 ? `${target.title} 연휴` : target.title));
    });
  });

  const needsSubstitute = (keys, includeSaturday) => keys.some((key) => {
    const weekday = parseDateKey(key).getDay();
    return weekday === 0 || (includeSaturday && weekday === 6) || (entries.get(key)?.length || 0) > 1;
  });
  const addSubstitute = (keys, title, includeSaturday) => {
    if (!keys?.length || !needsSubstitute(keys, includeSaturday)) return;
    let date = addDays(parseDateKey(keys[keys.length - 1]), 1);
    while (date.getDay() === 0 || date.getDay() === 6 || entries.has(toDateKey(date))) date = addDays(date, 1);
    add(date, `${title} 대체공휴일`);
  };

  addSubstitute(lunarGroups["설날"], "설날", false);
  addSubstitute(lunarGroups["추석"], "추석", false);
  addSubstitute([`${year}-05-05`], "어린이날", true);
  addSubstitute(lunarGroups["부처님오신날"], "부처님오신날", true);
  [
    [`${year}-03-01`, "삼일절"], [`${year}-08-15`, "광복절"], [`${year}-10-03`, "개천절"],
    [`${year}-10-09`, "한글날"], [`${year}-12-25`, "성탄절"],
  ].forEach(([date, title]) => addSubstitute([date], title, true));

  const holidays = [...entries.entries()].flatMap(([date, titles]) => titles.map((title) => ({
    id: `holiday:${date}:${title}`, title, date, endDate: date, time: "", type: "holiday", projectId: "",
    priority: "normal", repeat: "none", repeatUntil: "", milestone: false, completed: false, note: "", isHoliday: true,
  }))).sort(compareSchedule);
  holidayCache.set(year, holidays);
  return holidays;
}

function getLunarDate(date) {
  const formatter = new Intl.DateTimeFormat("en-u-ca-chinese", {
    month: "numeric", day: "numeric", timeZone: "Asia/Seoul",
  });
  const parts = formatter.formatToParts(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 3)));
  const monthPart = parts.find((part) => part.type === "month")?.value || "";
  return {
    month: Number.parseInt(monthPart, 10),
    day: Number(parts.find((part) => part.type === "day")?.value),
    isLeapMonth: /bis|leap/i.test(monthPart),
  };
}

function normalizeProjects(projects) {
  return (Array.isArray(projects) ? projects : []).map((project, index) => ({
    id: String(project.id || crypto.randomUUID()), name: String(project.name || "이름 없는 프로젝트"),
    due: String(project.due || ""), status: ["active", "waiting", "done"].includes(project.status) ? project.status : "active",
    color: /^#[0-9a-f]{6}$/i.test(project.color || "") ? project.color : projectPalette[index % projectPalette.length],
    goal: String(project.goal || ""),
  }));
}

function normalizeSchedules(schedules) {
  return (Array.isArray(schedules) ? schedules : []).map(normalizeSchedule).filter((schedule) => schedule.title && /^\d{4}-\d{2}-\d{2}$/.test(schedule.date));
}

function normalizeSchedule(schedule) {
  const repeat = ["none", "daily", "weekly", "monthly"].includes(schedule.repeat) ? schedule.repeat : "none";
  const date = String(schedule.date || "");
  const completedOccurrences = [...new Set((Array.isArray(schedule.completedOccurrences) ? schedule.completedOccurrences : [])
    .map(String).filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)))].sort();
  if (repeat !== "none" && schedule.completed && /^\d{4}-\d{2}-\d{2}$/.test(date) && !completedOccurrences.length) {
    completedOccurrences.push(date);
  }
  return {
    id: String(schedule.id || crypto.randomUUID()), title: String(schedule.title || ""), date,
    endDate: String(schedule.endDate || schedule.date || ""), time: String(schedule.time || ""),
    type: typeLabels[schedule.type] ? schedule.type : "personal",
    priority: ["normal", "high", "critical"].includes(schedule.priority) ? schedule.priority : "normal",
    repeat,
    repeatUntil: String(schedule.repeatUntil || ""), projectId: String(schedule.projectId || ""),
    completed: repeat === "none" && Boolean(schedule.completed), completedOccurrences,
    milestone: Boolean(schedule.milestone), note: String(schedule.note || ""),
  };
}

function isScheduleOccurrenceCompleted(schedule, occurrenceKey) {
  if (!schedule || schedule.repeat === "none") return Boolean(schedule?.completed);
  return (schedule.completedOccurrences || []).includes(occurrenceKey);
}

async function loadState() {
  try {
    const response = await fetch(API_STATE);
    // 서버 없이 정적 호스팅(GitHub Pages 등)으로 열면 API가 없으므로 브라우저 저장소를 사용
    if (response.status === 404 || response.status === 405) return loadLocalState();
    if (!response.ok) throw new Error("state load failed");
    const payload = await response.json();
    state.projects = normalizeProjects(payload.projects);
    state.schedules = normalizeSchedules(payload.schedules);
  } catch (error) {
    setSaveStatus("is-error", "불러오기 실패");
  }
}

function loadLocalState() {
  storageMode = "local";
  try {
    const payload = JSON.parse(localStorage.getItem(LOCAL_STATE_KEY) || "{}");
    state.projects = normalizeProjects(payload.projects);
    state.schedules = normalizeSchedules(payload.schedules);
    setSaveStatus("is-saved", "이 브라우저에 저장됨");
  } catch (error) {
    setSaveStatus("is-error", "불러오기 실패");
  }
}

function saveState() {
  if (storageMode === "local") {
    try {
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify({ schedules: state.schedules, projects: state.projects }));
      setSaveStatus("is-saved", "이 브라우저에 저장됨");
    } catch (error) {
      setSaveStatus("is-error", "저장 실패");
    }
    return Promise.resolve();
  }
  const revision = ++saveRevision;
  setSaveStatus("is-saving", "저장 중");
  const payload = { schedules: state.schedules, projects: state.projects };
  saveQueue = saveQueue.then(async () => {
    const response = await fetch(API_STATE, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) throw new Error("save failed");
    if (revision === saveRevision) setSaveStatus("is-saved", "저장됨");
  }).catch(() => setSaveStatus("is-error", "저장 실패"));
  return saveQueue;
}

function setSaveStatus(className, message) {
  els.saveStatus.className = `save-status ${className}`;
  els.saveStatus.textContent = message;
}

function exportData() {
  const payload = { format: "workgrid-backup", version: 2, exportedAt: new Date().toISOString(), schedules: state.schedules, projects: state.projects };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workgrid-backup-${toDateKey(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function importData() {
  const file = els.importFile.files?.[0];
  if (!file) return;
  try {
    const payload = validateBackup(JSON.parse(await file.text()));
    if (!window.confirm("현재 일정과 프로젝트를 백업 파일 내용으로 바꿀까요?")) return;
    state.schedules = normalizeSchedules(payload.schedules);
    state.projects = normalizeProjects(payload.projects);
    await saveState();
    render();
    setSaveStatus("is-saved", "복원 완료");
  } catch (error) {
    window.alert(error instanceof Error ? error.message : "백업 파일을 복원하지 못했습니다.");
  } finally {
    els.importFile.value = "";
  }
}

function validateBackup(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("올바른 WorkGrid 백업 파일이 아닙니다.");
  if (!Array.isArray(payload.schedules) || !Array.isArray(payload.projects)) throw new Error("백업 파일의 일정 또는 프로젝트 형식이 올바르지 않습니다.");
  return { schedules: payload.schedules, projects: payload.projects };
}

function getSchedule(id) { return state.schedules.find((schedule) => schedule.id === id); }
function getProject(id) { return state.projects.find((project) => project.id === id); }
function nextProjectColor() { return projectPalette[state.projects.length % projectPalette.length]; }
function selectedRadioValue(name) { return document.querySelector(`input[name="${name}"]:checked`)?.value || "personal"; }
function setRadioValue(name, value) { const radio = document.querySelector(`input[name="${name}"][value="${value}"]`); if (radio) radio.checked = true; }

function getCalendarDates(monthDate) {
  const first = startOfWeek(startOfMonth(monthDate));
  return Array.from({ length: 42 }, (_, index) => addDays(first, index));
}
function startOfMonth(date) { return new Date(date.getFullYear(), date.getMonth(), 1); }
function startOfWeek(date) { const copy = startOfDay(date); return addDays(copy, -copy.getDay()); }
function startOfDay(date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
function toDateKey(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function parseDateKey(key) { const [year, month, day] = String(key).split("-").map(Number); return new Date(year, month - 1, day); }
function addDays(date, amount) { const copy = new Date(date); copy.setDate(copy.getDate() + amount); return copy; }
function daysBetween(start, end) { return Math.round((startOfDay(end) - startOfDay(start)) / 86400000); }
function datesBetween(start, end) { const dates = []; for (let cursor = startOfDay(start); cursor <= end; cursor = addDays(cursor, 1)) dates.push(cursor); return dates; }
function nextRepeatDate(date, repeat) {
  if (repeat === "daily") return addDays(date, 1);
  if (repeat === "weekly") return addDays(date, 7);
  if (repeat === "monthly") return new Date(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return addDays(date, 10000);
}
function dedupeOccurrences(items) { const seen = new Set(); return items.filter((item) => { const key = `${item.sourceId || item.id}:${item.date}`; if (seen.has(key)) return false; seen.add(key); return true; }); }
function compareSchedule(a, b) { return a.date.localeCompare(b.date) || (a.time || "99:99").localeCompare(b.time || "99:99") || a.title.localeCompare(b.title, "ko"); }
function formatMonth(date) { return `${date.getFullYear()}년 ${date.getMonth() + 1}월`; }
function formatAgendaDate(key) {
  const date = parseDateKey(key); const today = toDateKey(new Date()); const tomorrow = toDateKey(addDays(new Date(), 1));
  const prefix = key === today ? "오늘" : key === tomorrow ? "내일" : `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return `${prefix} ${new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date)}`;
}
function escapeHtml(value = "") { return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char])); }
