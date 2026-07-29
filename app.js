const API_STATE = "/api/state";

const typeLabels = {
  study: "학습",
  project: "프로젝트",
  meeting: "회의",
  personal: "개인",
};

const statusLabels = {
  active: "진행",
  waiting: "대기",
  done: "완료",
};

const projectPalette = ["#10b981", "#2563eb", "#e6a52d", "#8b5cf6", "#ef4444", "#0ea5e9"];
const ledgerCategories = {
  expense: ["식비", "카페", "교통", "쇼핑", "생활", "주거", "통신", "의료", "문화", "교육", "기타"],
  income: ["월급", "용돈", "장학금", "부수입", "환급", "기타"],
  transfer: ["저축", "투자", "계좌이동", "카드대금", "기타"],
};

const state = {
  currentMonth: startOfMonth(new Date()),
  ledgerMonth: startOfMonth(new Date()),
  selectedDate: toDateKey(new Date()),
  selectedScheduleId: "",
  search: "",
  priorityFilter: null,
  view: "month",
  mode: "calendar",
  ledgerView: "list",
  selectedProjectId: "",
  visibleTypes: new Set(["study", "project", "meeting", "personal"]),
  schedules: [],
  projects: [],
  ledgerEntries: [],
  ledgerBudget: 0,
  memo: "",
  loaded: false,
};

let saveQueue = Promise.resolve();
let saveRevision = 0;
let memoSaveTimer = null;

const els = {
  sidebar: document.querySelector("#sidebar"),
  workspace: document.querySelector(".workspace"),
  menuBtn: document.querySelector("#menuBtn"),
  searchInput: document.querySelector("#searchInput"),
  saveStatus: document.querySelector("#saveStatus"),
  exportBtn: document.querySelector("#exportBtn"),
  importBtn: document.querySelector("#importBtn"),
  importFile: document.querySelector("#importFile"),
  calendarModeBtn: document.querySelector("#calendarModeBtn"),
  ledgerModeBtn: document.querySelector("#ledgerModeBtn"),
  calendarPage: document.querySelector("#calendarPage"),
  calendarDetailPage: document.querySelector("#calendarDetailPage"),
  ledgerPage: document.querySelector("#ledgerPage"),
  ledgerDetailPage: document.querySelector("#ledgerDetailPage"),
  calendarSidebarSections: document.querySelectorAll(".calendar-sidebar-only"),
  ledgerSidebarSections: document.querySelectorAll(".ledger-sidebar-only"),
  miniMonthLabel: document.querySelector("#miniMonthLabel"),
  miniGrid: document.querySelector("#miniGrid"),
  monthLabel: document.querySelector("#monthLabel"),
  monthGrid: document.querySelector("#monthGrid"),
  monthView: document.querySelector("#monthView"),
  listView: document.querySelector("#listView"),
  boardView: document.querySelector("#boardView"),
  viewButtons: document.querySelectorAll(".view-btn"),
  prevMonthBtn: document.querySelector("#prevMonthBtn"),
  nextMonthBtn: document.querySelector("#nextMonthBtn"),
  todayBtn: document.querySelector("#todayBtn"),
  todayMetric: document.querySelector("#todayMetric"),
  weekMetric: document.querySelector("#weekMetric"),
  dueMetric: document.querySelector("#dueMetric"),
  openMetric: document.querySelector("#openMetric"),
  quickAddForm: document.querySelector("#quickAddForm"),
  quickTitle: document.querySelector("#quickTitle"),
  quickDate: document.querySelector("#quickDate"),
  quickTime: document.querySelector("#quickTime"),
  quickType: document.querySelector("#quickType"),
  prevMiniBtn: document.querySelector("#prevMiniBtn"),
  nextMiniBtn: document.querySelector("#nextMiniBtn"),
  selectedDateLabel: document.querySelector("#selectedDateLabel"),
  selectedCount: document.querySelector("#selectedCount"),
  visibleCount: document.querySelector("#visibleCount"),
  sideProjectCount: document.querySelector("#sideProjectCount"),
  sideProjectList: document.querySelector("#sideProjectList"),
  allProjectsBtn: document.querySelector("#allProjectsBtn"),
  agendaList: document.querySelector("#agendaList"),
  detailContent: document.querySelector("#detailContent"),
  projectList: document.querySelector("#projectList"),
  projectProgress: document.querySelector("#projectProgress"),
  progressBar: document.querySelector("#progressBar"),
  sharedCount: document.querySelector("#sharedCount"),
  sharedList: document.querySelector("#sharedList"),
  milestoneCount: document.querySelector("#milestoneCount"),
  milestoneList: document.querySelector("#milestoneList"),
  memoInput: document.querySelector("#memoInput"),
  clearMemoBtn: document.querySelector("#clearMemoBtn"),
  scheduleDialog: document.querySelector("#scheduleDialog"),
  projectDialog: document.querySelector("#projectDialog"),
  scheduleForm: document.querySelector("#scheduleForm"),
  projectForm: document.querySelector("#projectForm"),
  closeScheduleDialogBtn: document.querySelector("#closeScheduleDialogBtn"),
  cancelScheduleBtn: document.querySelector("#cancelScheduleBtn"),
  closeProjectDialogBtn: document.querySelector("#closeProjectDialogBtn"),
  cancelProjectBtn: document.querySelector("#cancelProjectBtn"),
  dialogTitle: document.querySelector("#dialogTitle"),
  projectDialogTitle: document.querySelector("#projectDialogTitle"),
  deleteScheduleBtn: document.querySelector("#deleteScheduleBtn"),
  deleteProjectBtn: document.querySelector("#deleteProjectBtn"),
  newScheduleBtn: document.querySelector("#newScheduleBtn"),
  newProjectBtn: document.querySelector("#newProjectBtn"),
  scheduleProject: document.querySelector("#scheduleProject"),
  ledgerMonthLabel: document.querySelector("#ledgerMonthLabel"),
  prevLedgerMonthBtn: document.querySelector("#prevLedgerMonthBtn"),
  nextLedgerMonthBtn: document.querySelector("#nextLedgerMonthBtn"),
  ledgerTodayBtn: document.querySelector("#ledgerTodayBtn"),
  ledgerIncomeMetric: document.querySelector("#ledgerIncomeMetric"),
  ledgerExpenseMetric: document.querySelector("#ledgerExpenseMetric"),
  ledgerBalanceMetric: document.querySelector("#ledgerBalanceMetric"),
  ledgerBudgetMetric: document.querySelector("#ledgerBudgetMetric"),
  ledgerForm: document.querySelector("#ledgerForm"),
  ledgerId: document.querySelector("#ledgerId"),
  ledgerDate: document.querySelector("#ledgerDate"),
  ledgerKind: document.querySelector("#ledgerKind"),
  ledgerAmount: document.querySelector("#ledgerAmount"),
  ledgerCategory: document.querySelector("#ledgerCategory"),
  ledgerMemo: document.querySelector("#ledgerMemo"),
  ledgerFixed: document.querySelector("#ledgerFixed"),
  ledgerResetBtn: document.querySelector("#ledgerResetBtn"),
  ledgerViewButtons: document.querySelectorAll("[data-ledger-view]"),
  ledgerListView: document.querySelector("#ledgerListView"),
  ledgerAnalysisView: document.querySelector("#ledgerAnalysisView"),
  ledgerListTitle: document.querySelector("#ledgerListTitle"),
  ledgerCount: document.querySelector("#ledgerCount"),
  ledgerList: document.querySelector("#ledgerList"),
  ledgerBars: document.querySelector("#ledgerBars"),
  topCategoryLabel: document.querySelector("#topCategoryLabel"),
  noSpendLabel: document.querySelector("#noSpendLabel"),
  ledgerInsights: document.querySelector("#ledgerInsights"),
  ledgerBudgetInput: document.querySelector("#ledgerBudgetInput"),
  saveBudgetBtn: document.querySelector("#saveBudgetBtn"),
  budgetRateLabel: document.querySelector("#budgetRateLabel"),
  budgetProgressBar: document.querySelector("#budgetProgressBar"),
  budgetHint: document.querySelector("#budgetHint"),
  todayExpenseCount: document.querySelector("#todayExpenseCount"),
  todayLedgerList: document.querySelector("#todayLedgerList"),
  fixedExpenseTotal: document.querySelector("#fixedExpenseTotal"),
  fixedExpenseList: document.querySelector("#fixedExpenseList"),
  categoryCount: document.querySelector("#categoryCount"),
  categoryChipList: document.querySelector("#categoryChipList"),
  sideLedgerMonth: document.querySelector("#sideLedgerMonth"),
  sideLedgerDonut: document.querySelector("#sideLedgerDonut"),
  sideLedgerDonutLabel: document.querySelector("#sideLedgerDonutLabel"),
  sideLedgerDonutLegend: document.querySelector("#sideLedgerDonutLegend"),
};

const scheduleFields = {
  id: document.querySelector("#scheduleId"),
  title: document.querySelector("#scheduleTitle"),
  date: document.querySelector("#scheduleDate"),
  endDate: document.querySelector("#scheduleEndDate"),
  time: document.querySelector("#scheduleTime"),
  repeatUntil: document.querySelector("#scheduleRepeatUntil"),
  type: document.querySelector("#scheduleType"),
  priority: document.querySelector("#schedulePriority"),
  repeat: document.querySelector("#scheduleRepeat"),
  milestone: document.querySelector("#scheduleMilestone"),
  projectId: document.querySelector("#scheduleProject"),
  completed: document.querySelector("#scheduleCompleted"),
  attendees: document.querySelector("#scheduleAttendees"),
  resource: document.querySelector("#scheduleResource"),
  note: document.querySelector("#scheduleNote"),
};

const projectFields = {
  id: document.querySelector("#projectId"),
  name: document.querySelector("#projectName"),
  due: document.querySelector("#projectDue"),
  status: document.querySelector("#projectStatus"),
  color: document.querySelector("#projectColor"),
  goal: document.querySelector("#projectGoal"),
};

init();

async function init() {
  bindEvents();
  await loadState();
  if (window.matchMedia("(max-width: 620px)").matches) state.view = "list";
  render();
}

function bindEvents() {
  els.menuBtn.addEventListener("click", () => {
    if (window.matchMedia("(max-width: 900px)").matches) {
      els.sidebar.classList.toggle("is-open");
    } else {
      els.sidebar.classList.toggle("is-collapsed");
      els.workspace.classList.toggle("sidebar-collapsed");
    }
  });

  els.prevMonthBtn.addEventListener("click", () => moveMonth(-1));
  els.nextMonthBtn.addEventListener("click", () => moveMonth(1));
  els.prevMiniBtn.addEventListener("click", () => moveMonth(-1));
  els.nextMiniBtn.addEventListener("click", () => moveMonth(1));
  els.todayBtn.addEventListener("click", () => {
    state.currentMonth = startOfMonth(new Date());
    state.selectedDate = toDateKey(new Date());
    state.selectedScheduleId = "";
    render();
  });

  els.calendarModeBtn.addEventListener("click", () => switchMode("calendar"));
  els.ledgerModeBtn.addEventListener("click", () => switchMode("ledger"));

  els.quickDate.value = state.selectedDate;
  els.quickAddForm.addEventListener("submit", saveQuickSchedule);

  els.searchInput.addEventListener("input", () => {
    state.search = els.searchInput.value.trim().toLowerCase();
    state.priorityFilter = null;
    render();
  });

  document.querySelectorAll(".calendar-filter input").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) state.visibleTypes.add(checkbox.value);
      else state.visibleTypes.delete(checkbox.value);
      render();
    });
  });

  document.querySelectorAll(".tool-row").forEach((button) => {
    button.addEventListener("click", () => handleQuickAction(button.dataset.quick));
  });

  els.viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      render();
    });
  });

  els.prevLedgerMonthBtn.addEventListener("click", () => moveLedgerMonth(-1));
  els.nextLedgerMonthBtn.addEventListener("click", () => moveLedgerMonth(1));
  els.ledgerTodayBtn.addEventListener("click", () => {
    const today = new Date();
    state.ledgerMonth = startOfMonth(today);
    state.currentMonth = startOfMonth(today);
    state.selectedDate = toDateKey(today);
    els.ledgerDate.value = state.selectedDate;
    renderLedger();
  });
  els.ledgerForm.addEventListener("submit", saveLedgerEntry);
  els.ledgerKind.addEventListener("change", () => updateLedgerCategorySelect());
  els.ledgerAmount.addEventListener("input", formatLedgerAmountInput);
  els.ledgerResetBtn.addEventListener("click", resetLedgerForm);
  els.saveBudgetBtn.addEventListener("click", saveLedgerBudget);
  els.ledgerViewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.ledgerView = button.dataset.ledgerView;
      renderLedger();
    });
  });
  els.ledgerList.addEventListener("click", handleLedgerListClick);
  els.todayLedgerList.addEventListener("click", handleLedgerListClick);
  els.categoryChipList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    state.mode = "ledger";
    els.ledgerKind.value = "expense";
    updateLedgerCategorySelect(button.dataset.category);
    els.ledgerMemo.focus();
    renderMode();
  });

  document.querySelectorAll(".ledger-kind-shortcut").forEach((button) => {
    button.addEventListener("click", () => {
      state.mode = "ledger";
      els.ledgerKind.value = button.dataset.ledgerKind;
      updateLedgerCategorySelect();
      els.ledgerAmount.focus();
      render();
    });
  });

  els.allProjectsBtn.addEventListener("click", () => {
    state.selectedProjectId = "";
    render();
  });

  els.sideProjectList.addEventListener("click", (event) => {
    const button = event.target.closest(".side-project");
    if (!button) return;
    state.selectedProjectId = button.dataset.projectId;
    render();
  });

  els.newScheduleBtn.addEventListener("click", () => openScheduleDialog());
  els.newProjectBtn.addEventListener("click", () => openProjectDialog());
  els.scheduleForm.addEventListener("submit", saveScheduleFromDialog);
  els.projectForm.addEventListener("submit", saveProjectFromDialog);
  els.closeScheduleDialogBtn.addEventListener("click", () => els.scheduleDialog.close());
  els.cancelScheduleBtn.addEventListener("click", () => els.scheduleDialog.close());
  els.closeProjectDialogBtn.addEventListener("click", () => els.projectDialog.close());
  els.cancelProjectBtn.addEventListener("click", () => els.projectDialog.close());
  els.deleteScheduleBtn.addEventListener("click", deleteCurrentSchedule);
  els.deleteProjectBtn.addEventListener("click", deleteCurrentProject);

  els.agendaList.addEventListener("click", (event) => {
    const item = event.target.closest(".agenda-item");
    if (item) {
      state.selectedScheduleId = item.dataset.id;
      renderDetail();
    }
  });

  els.projectList.addEventListener("click", (event) => {
    const item = event.target.closest(".project-item");
    if (!item) return;
    const project = state.projects.find((entry) => entry.id === item.dataset.id);
    if (project) openProjectDialog(project);
  });

  els.listView.addEventListener("click", (event) => {
    const toggle = event.target.closest(".complete-toggle");
    if (toggle) {
      toggleScheduleCompleted(toggle.dataset.id);
      return;
    }

    const edit = event.target.closest(".edit-list-item");
    if (edit) {
      const schedule = state.schedules.find((entry) => entry.id === edit.dataset.id);
      if (schedule) openScheduleDialog(schedule);
      return;
    }

    const item = event.target.closest(".list-item");
    if (!item) return;
    state.selectedScheduleId = item.dataset.id;
    state.selectedDate = item.dataset.date || state.selectedDate;
    render();
  });

  els.boardView.addEventListener("click", (event) => {
    const card = event.target.closest(".board-card");
    if (!card) return;
    const project = state.projects.find((entry) => entry.id === card.dataset.id);
    if (project) openProjectDialog(project);
  });

  els.memoInput.addEventListener("input", () => {
    state.memo = els.memoInput.value;
    clearTimeout(memoSaveTimer);
    setSaveStatus("is-saving", "저장 대기…");
    memoSaveTimer = window.setTimeout(() => {
      memoSaveTimer = null;
      saveState();
    }, 500);
  });

  els.memoInput.addEventListener("blur", flushMemoSave);

  els.clearMemoBtn.addEventListener("click", () => {
    if (!state.memo || !window.confirm("빠른 메모를 삭제할까요?")) return;
    clearTimeout(memoSaveTimer);
    memoSaveTimer = null;
    state.memo = "";
    els.memoInput.value = "";
    saveState();
  });

  els.exportBtn.addEventListener("click", exportData);
  els.importBtn.addEventListener("click", () => els.importFile.click());
  els.importFile.addEventListener("change", importData);
}

function render() {
  renderMode();
  renderMonthLabels();
  renderMiniCalendar();
  renderSummary();
  renderView();
  renderAgenda();
  renderDetail();
  renderProjects();
  renderSidebarProjects();
  renderSharedCalendar();
  renderMilestones();
  renderLedger();
  updateProjectSelect();
  if (!els.quickDate.value) els.quickDate.value = state.selectedDate;
  if (!els.ledgerDate.value) els.ledgerDate.value = toDateKey(new Date());
}

function renderMode() {
  const isLedger = state.mode === "ledger";
  els.calendarModeBtn.classList.toggle("active", !isLedger);
  els.ledgerModeBtn.classList.toggle("active", isLedger);
  els.calendarPage.classList.toggle("active", !isLedger);
  els.calendarDetailPage.classList.toggle("active", !isLedger);
  els.ledgerPage.classList.toggle("active", isLedger);
  els.ledgerDetailPage.classList.toggle("active", isLedger);
  els.calendarSidebarSections.forEach((section) => section.classList.toggle("is-hidden", isLedger));
  els.ledgerSidebarSections.forEach((section) => section.classList.toggle("is-hidden", !isLedger));
}

function switchMode(mode) {
  state.mode = mode;
  render();
}

function renderMonthLabels() {
  const label = formatMonth(state.currentMonth);
  els.monthLabel.textContent = label;
  els.miniMonthLabel.textContent = label;
}

function renderMiniCalendar() {
  els.miniGrid.innerHTML = "";
  getCalendarDates(state.currentMonth).forEach((date) => {
    const button = document.createElement("button");
    button.className = "mini-day";
    button.type = "button";
    button.textContent = date.getDate();
    if (date.getMonth() !== state.currentMonth.getMonth()) button.classList.add("muted");
    if (toDateKey(date) === toDateKey(new Date())) button.classList.add("today");
    if (toDateKey(date) === state.selectedDate) button.classList.add("selected");
    button.addEventListener("click", () => selectDate(date));
    els.miniGrid.append(button);
  });
}

function renderSummary() {
  const todayKey = toDateKey(new Date());
  const weekStart = startOfWeek(new Date());
  const weekEnd = addDays(weekStart, 6);
  const occurrences = scheduleOccurrencesForRange(weekStart, weekEnd);
  const todayCount = occurrences.filter((item) => item.date === todayKey && !item.completed).length;
  const weekCount = occurrences.filter((item) => {
    const date = parseDateKey(item.date);
    return date >= weekStart && date <= weekEnd && !item.completed;
  }).length;
  const dueSoon = state.projects.filter((project) => {
    if (!project.due || project.status === "done") return false;
    const due = parseDateKey(project.due);
    const days = daysBetween(new Date(), due);
    return days >= 0 && days <= 7;
  }).length;
  const openCount = state.schedules.filter((schedule) => !schedule.completed).length;

  els.todayMetric.textContent = todayCount;
  els.weekMetric.textContent = weekCount;
  els.dueMetric.textContent = dueSoon;
  els.openMetric.textContent = openCount;
}

function renderView() {
  els.viewButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === state.view);
  });

  els.monthView.classList.toggle("active", state.view === "month");
  els.listView.classList.toggle("active", state.view === "list");
  els.boardView.classList.toggle("active", state.view === "board");

  if (state.view === "month") renderMonthGrid();
  if (state.view === "list") renderListView();
  if (state.view === "board") renderBoardView();
}

function renderMonthGrid() {
  const dayTemplate = document.querySelector("#dayTemplate");
  const eventTemplate = document.querySelector("#eventTemplate");
  els.monthGrid.innerHTML = "";

  getCalendarDates(state.currentMonth).forEach((date) => {
    const key = toDateKey(date);
    const cell = dayTemplate.content.firstElementChild.cloneNode(true);
    cell.dataset.date = key;
    cell.querySelector(".day-number").textContent = date.getDate();

    if (date.getMonth() !== state.currentMonth.getMonth()) cell.classList.add("outside");
    if (date.getDay() === 0) cell.classList.add("sunday");
    if (key === toDateKey(new Date())) cell.classList.add("today");
    if (key === state.selectedDate) cell.classList.add("selected");

    const dayEvents = filteredSchedules()
      .filter((item) => item.date === key)
      .sort(compareScheduleTime);
    const container = cell.querySelector(".day-events");

    dayEvents.slice(0, 4).forEach((item) => {
      const chip = eventTemplate.content.firstElementChild.cloneNode(true);
      chip.classList.add(item.type);
      if (item.completed) chip.classList.add("completed");
      applyProjectAccent(chip, item.projectId);
      chip.querySelector(".event-time").textContent = item.time || "종일";
      chip.querySelector(".event-title").textContent = `${item.isMilestone ? "◆ " : ""}${item.isMultiDay ? "↔ " : ""}${item.title}`;
      container.append(chip);
    });

    if (dayEvents.length > 4) {
      const more = document.createElement("span");
      more.className = "more-chip";
      more.textContent = `+${dayEvents.length - 4} more`;
      container.append(more);
    }

    cell.addEventListener("click", () => selectDate(date));
    cell.addEventListener("dblclick", () => openScheduleDialog({ date: key }));
    els.monthGrid.append(cell);
  });
}

function renderListView() {
  const first = startOfMonth(state.currentMonth);
  const last = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() + 1, 0);
  const items = filteredSchedules()
    .filter((item) => {
      const date = parseDateKey(item.date);
      return date >= first && date <= last;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || compareScheduleTime(a, b));

  els.listView.innerHTML = "";

  if (items.length === 0) {
    els.listView.innerHTML = '<div class="empty wide">이번 달 조건에 맞는 일정이 없습니다.</div>';
    return;
  }

  const groups = new Map();
  items.forEach((item) => {
    if (!groups.has(item.date)) groups.set(item.date, []);
    groups.get(item.date).push(item);
  });

  groups.forEach((dayItems, date) => {
    const group = document.createElement("section");
    group.className = "list-day";
    group.innerHTML = `<h3>${escapeHtml(formatListDate(date))}</h3>`;

    dayItems.forEach((item) => {
      const row = document.createElement("article");
      row.className = `list-item ${item.type}`;
      if (item.completed) row.classList.add("completed");
      row.dataset.id = item.sourceId || item.id;
      row.dataset.date = item.date;
      applyProjectAccent(row, item.projectId);
      row.innerHTML = `
        <div class="list-time">${escapeHtml(item.time || "종일")}</div>
        <div class="list-body">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml([
            typeLabels[item.type],
            getProjectName(item.projectId),
            item.repeat && item.repeat !== "none" ? repeatLabel(item.repeat) : "",
            item.isMultiDay ? "기간 일정" : "",
            item.isMilestone ? "마일스톤" : "",
          ].filter(Boolean).join(" · "))}</p>
        </div>
        <button class="small-text-btn edit-list-item" type="button" data-id="${escapeHtml(item.sourceId || item.id)}">수정</button>
        <button class="complete-toggle" type="button" data-id="${escapeHtml(item.sourceId || item.id)}" aria-label="완료 전환">${item.completed ? "✓" : ""}</button>
      `;
      group.append(row);
    });

    els.listView.append(group);
  });
}

function renderBoardView() {
  const columns = [
    { key: "active", title: "진행중" },
    { key: "waiting", title: "대기" },
    { key: "done", title: "완료" },
  ];
  const projects = visibleProjects();

  els.boardView.innerHTML = "";

  columns.forEach((column) => {
    const col = document.createElement("section");
    const columnProjects = projects.filter((project) => project.status === column.key);
    col.className = "board-column";
    col.innerHTML = `
      <div class="board-head">
        <h3>${column.title}</h3>
        <span>${columnProjects.length}</span>
      </div>
    `;

    if (columnProjects.length === 0) {
      col.insertAdjacentHTML("beforeend", '<div class="empty">프로젝트 없음</div>');
    }

    columnProjects.forEach((project) => {
      const related = state.schedules
        .filter((schedule) => schedule.projectId === project.id)
        .sort((a, b) => a.date.localeCompare(b.date) || compareScheduleTime(a, b))
        .slice(0, 3);
      const allRelated = state.schedules.filter((schedule) => schedule.projectId === project.id);
      const completedCount = allRelated.filter((schedule) => schedule.completed).length;
      const card = document.createElement("article");
      card.className = "board-card";
      card.dataset.id = project.id;
      card.style.setProperty("--project-color", project.color || projectPalette[0]);
      card.innerHTML = `
        <strong>${escapeHtml(project.name)}</strong>
        <p>${escapeHtml(project.goal || "목표 미입력")}</p>
        <div class="board-meta">
          <span>${project.due ? `마감 ${escapeHtml(project.due)}` : "마감일 없음"}</span>
          <span>${completedCount}/${allRelated.length} 완료</span>
        </div>
        <ul>
          ${related.map((schedule) => `<li class="${schedule.completed ? "done" : ""}">${escapeHtml(schedule.date)} · ${escapeHtml(schedule.title)}</li>`).join("")}
        </ul>
      `;
      col.append(card);
    });

    els.boardView.append(col);
  });
}

function renderAgenda() {
  const agendaTemplate = document.querySelector("#agendaTemplate");
  const selected = filteredSchedules()
    .filter((item) => item.date === state.selectedDate)
    .sort(compareScheduleTime);

  els.selectedDateLabel.textContent = formatSelectedDate(state.selectedDate);
  els.selectedCount.textContent = selected.length;
  els.visibleCount.textContent = filteredSchedules().length;
  els.agendaList.innerHTML = "";

  if (selected.length === 0) {
    els.agendaList.innerHTML = '<div class="empty">선택한 날짜에 등록된 일정이 없습니다.</div>';
    return;
  }

  selected.forEach((item) => {
    const node = agendaTemplate.content.firstElementChild.cloneNode(true);
    node.classList.add("agenda-index-item");
    node.dataset.id = item.sourceId || item.id;
    if ((item.sourceId || item.id) === state.selectedScheduleId) node.classList.add("is-selected");
    if (item.completed) node.classList.add("completed");
    node.querySelector(".agenda-marker").classList.add(item.type);
    applyProjectAccent(node.querySelector(".agenda-marker"), item.projectId);
    node.querySelector("strong").textContent = item.title;
    node.querySelector(".agenda-top span").textContent = [
      item.time || "종일",
      typeLabels[item.type],
      item.repeat && item.repeat !== "none" ? repeatLabel(item.repeat) : "",
      item.isMilestone ? "마일스톤" : "",
    ].filter(Boolean).join(" · ");
    els.agendaList.append(node);
  });
}

function renderDetail() {
  const schedules = filteredSchedules()
    .filter((item) => item.date === state.selectedDate)
    .sort(compareScheduleTime);

  if (schedules.length === 0) {
    state.selectedScheduleId = "";
    els.detailContent.innerHTML = '<div class="empty compact">일정을 선택하면 상세 정보가 표시됩니다.</div>';
    return;
  }

  const visibleIds = schedules.map((item) => item.sourceId || item.id);
  if (!visibleIds.includes(state.selectedScheduleId)) state.selectedScheduleId = visibleIds[0];

  els.detailContent.innerHTML = schedules.map((schedule) => {
    const sourceId = schedule.sourceId || schedule.id;
    const project = getProjectById(schedule.projectId);
    return `
      <article class="detail-entry ${sourceId === state.selectedScheduleId ? "is-selected" : ""}" data-id="${escapeHtml(sourceId)}">
        <div class="detail-title">
          <span class="detail-dot" style="background:${escapeHtml(project?.color || typeColor(schedule.type))}"></span>
          <strong class="${schedule.completed ? "done" : ""}">${escapeHtml(schedule.title)}</strong>
        </div>
        <dl class="detail-grid">
          <div><dt>일시</dt><dd>${escapeHtml(schedule.date)} ${schedule.time ? escapeHtml(schedule.time) : "종일"}</dd></div>
          <div><dt>분류</dt><dd>${escapeHtml(typeLabels[schedule.type])}</dd></div>
          <div><dt>프로젝트</dt><dd>${escapeHtml(project?.name || "프로젝트 없음")}</dd></div>
          <div><dt>상태</dt><dd>${schedule.completed ? "완료" : "진행중"}</dd></div>
          <div><dt>참석자</dt><dd>${escapeHtml(schedule.attendees || "-")}</dd></div>
          <div><dt>장소/설비</dt><dd>${escapeHtml(schedule.resource || "-")}</dd></div>
        </dl>
        <p class="detail-note">${escapeHtml(schedule.note || "메모 없음")}</p>
        <div class="detail-actions">
          <button class="small-text-btn edit-detail" type="button" data-id="${escapeHtml(sourceId)}">수정</button>
          <button class="complete-action" type="button" data-id="${escapeHtml(sourceId)}">${schedule.completed ? "완료 취소" : "완료 처리"}</button>
        </div>
      </article>
    `;
  }).join("");

  els.detailContent.querySelectorAll(".edit-detail").forEach((button) => {
    button.addEventListener("click", () => {
      const schedule = state.schedules.find((item) => item.id === button.dataset.id);
      if (schedule) openScheduleDialog(schedule);
    });
  });

  els.detailContent.querySelectorAll(".complete-action").forEach((button) => {
    button.addEventListener("click", () => toggleScheduleCompleted(button.dataset.id));
  });
}

function renderProjects() {
  const projectTemplate = document.querySelector("#projectTemplate");
  els.projectList.innerHTML = "";

  if (state.projects.length === 0) {
    els.projectList.innerHTML = '<div class="empty">진행 중인 프로젝트가 없습니다.</div>';
  } else {
    state.projects.forEach((project) => {
      const node = projectTemplate.content.firstElementChild.cloneNode(true);
      node.dataset.id = project.id;
      node.style.setProperty("--project-color", project.color || projectPalette[0]);
      node.querySelector("strong").textContent = project.name;
      node.querySelector("p").textContent = project.due
        ? `마감 ${project.due} · ${project.goal || "목표 미입력"}`
        : project.goal || "목표 미입력";
      const status = node.querySelector(".status-btn");
      status.textContent = statusLabels[project.status];
      status.classList.add(project.status);
      els.projectList.append(node);
    });
  }

  const done = state.projects.filter((project) => project.status === "done").length;
  const rate = state.projects.length ? Math.round((done / state.projects.length) * 100) : 0;
  els.projectProgress.textContent = `${rate}%`;
  els.progressBar.style.width = `${rate}%`;
}

function renderSidebarProjects() {
  els.sideProjectList.innerHTML = "";
  els.sideProjectCount.textContent = state.projects.length;
  els.allProjectsBtn.classList.toggle("active", state.selectedProjectId === "");

  if (state.projects.length === 0) {
    els.sideProjectList.innerHTML = '<div class="empty compact">등록된 프로젝트가 없습니다.</div>';
    return;
  }

  state.projects.forEach((project) => {
    const scheduleCount = state.schedules.filter((schedule) => schedule.projectId === project.id).length;
    const button = document.createElement("button");
    button.className = "side-project";
    button.type = "button";
    button.dataset.projectId = project.id;
    button.style.setProperty("--project-color", project.color || projectPalette[0]);
    button.classList.toggle("active", project.id === state.selectedProjectId);
    button.innerHTML = `
      <strong>${escapeHtml(project.name)}</strong>
      <span>${statusLabels[project.status]} · ${scheduleCount}개 일정</span>
    `;
    els.sideProjectList.append(button);
  });
}

function renderSharedCalendar() {
  const projectScheduleMap = new Map();
  state.schedules.forEach((schedule) => {
    const projectName = getProjectName(schedule.projectId) || "개인 일정";
    if (!projectScheduleMap.has(projectName)) {
      projectScheduleMap.set(projectName, { count: 0, members: new Set(), nextDate: "" });
    }
    const row = projectScheduleMap.get(projectName);
    row.count += 1;
    if (!row.nextDate || schedule.date < row.nextDate) row.nextDate = schedule.date;
    splitPeople(schedule.attendees).forEach((name) => row.members.add(name));
  });

  els.sharedList.innerHTML = "";
  els.sharedCount.textContent = projectScheduleMap.size;

  if (projectScheduleMap.size === 0) {
    els.sharedList.innerHTML = '<div class="empty">공유할 프로젝트 캘린더가 없습니다.</div>';
    return;
  }

  [...projectScheduleMap.entries()].forEach(([name, data]) => {
    const item = document.createElement("article");
    item.className = "shared-item";
    item.innerHTML = `
      <strong>${escapeHtml(name)}</strong>
      <p>${data.count}개 일정 · ${data.members.size ? [...data.members].join(", ") : "참석자 미지정"}</p>
    `;
    els.sharedList.append(item);
  });
}

function renderMilestones() {
  const milestones = scheduleOccurrences()
    .filter((schedule) => schedule.isMilestone)
    .sort((a, b) => a.date.localeCompare(b.date) || compareScheduleTime(a, b))
    .slice(0, 6);

  els.milestoneList.innerHTML = "";
  els.milestoneCount.textContent = milestones.length;

  if (milestones.length === 0) {
    els.milestoneList.innerHTML = '<div class="empty">등록된 마일스톤이 없습니다.</div>';
    return;
  }

  milestones.forEach((schedule) => {
    const item = document.createElement("article");
    item.className = "milestone-item";
    item.innerHTML = `
      <span>${escapeHtml(schedule.date)}</span>
      <strong>${escapeHtml(schedule.title)}</strong>
      <p>${escapeHtml(getProjectName(schedule.projectId) || typeLabels[schedule.type])}</p>
    `;
    els.milestoneList.append(item);
  });
}

function renderLedger() {
  if (!els.ledgerPage) return;

  renderLedgerMonthLabel();
  updateLedgerCategorySelect(els.ledgerCategory.value);
  renderLedgerSummary();
  renderLedgerViews();
  renderLedgerList();
  renderLedgerAnalysis();
  renderLedgerSidePanel();
  renderLedgerSidebar();
}

function renderLedgerMonthLabel() {
  els.ledgerMonthLabel.textContent = formatMonth(state.ledgerMonth);
}

function renderLedgerSummary() {
  const entries = ledgerEntriesForMonth();
  const income = sumLedger(entries, "income");
  const expense = sumLedger(entries, "expense");
  const balance = income - expense;
  const budgetLeft = Number(state.ledgerBudget || 0) - expense;

  els.ledgerIncomeMetric.textContent = formatNumber(income);
  els.ledgerExpenseMetric.textContent = formatNumber(expense);
  els.ledgerBalanceMetric.textContent = formatNumber(balance);
  els.ledgerBudgetMetric.textContent = state.ledgerBudget ? formatNumber(budgetLeft) : "미설정";
}

function renderLedgerViews() {
  els.ledgerViewButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.ledgerView === state.ledgerView);
  });
  els.ledgerListView.classList.toggle("active", state.ledgerView === "list");
  els.ledgerAnalysisView.classList.toggle("active", state.ledgerView === "analysis");
}

function renderLedgerList() {
  const entries = ledgerEntriesForSelectedDate().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  els.ledgerList.innerHTML = "";
  els.ledgerListTitle.textContent = `${formatSelectedDate(state.selectedDate)} 거래 내역`;
  els.ledgerCount.textContent = `${entries.length}건`;

  if (entries.length === 0) {
    els.ledgerList.innerHTML = '<div class="empty wide">선택한 날짜의 가계부 내역이 없습니다.</div>';
    return;
  }

  entries.forEach((entry) => {
    els.ledgerList.append(createLedgerItem(entry));
  });
}

function renderLedgerAnalysis() {
  const entries = ledgerEntriesForMonth();
  const expenseEntries = entries.filter((entry) => entry.kind === "expense");
  const totalExpense = expenseEntries.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  const byCategory = new Map();

  expenseEntries.forEach((entry) => {
    byCategory.set(entry.category, (byCategory.get(entry.category) || 0) + Number(entry.amount || 0));
  });

  const rows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  els.ledgerBars.innerHTML = "";
  els.topCategoryLabel.textContent = rows[0] ? rows[0][0] : "-";

  if (rows.length === 0) {
    els.ledgerBars.innerHTML = '<div class="empty">분석할 지출 내역이 없습니다.</div>';
  } else {
    rows.forEach(([category, amount]) => {
      const percent = totalExpense ? Math.round((amount / totalExpense) * 100) : 0;
      const row = document.createElement("div");
      row.className = "ledger-bar-row";
      row.innerHTML = `
        <div><strong>${escapeHtml(category)}</strong><span>${formatWon(amount)} · ${percent}%</span></div>
        <div class="ledger-bar"><span style="width:${percent}%"></span></div>
      `;
      els.ledgerBars.append(row);
    });
  }

  const noSpendDays = countNoSpendDays(expenseEntries);
  els.noSpendLabel.textContent = `${noSpendDays}일`;
  els.ledgerInsights.innerHTML = "";
  [
    state.ledgerBudget
      ? `월 예산 대비 ${Math.min(999, Math.round((totalExpense / state.ledgerBudget) * 100))}% 사용했습니다.`
      : "월 예산을 설정하면 예산 대비 지출을 바로 볼 수 있습니다.",
    rows[0] ? `가장 큰 지출 카테고리는 ${rows[0][0]}입니다.` : "아직 지출 패턴을 판단할 내역이 부족합니다.",
    `이번 달 무지출일은 ${noSpendDays}일입니다.`,
  ].forEach((text) => {
    const item = document.createElement("p");
    item.textContent = text;
    els.ledgerInsights.append(item);
  });
}

function renderLedgerSidePanel() {
  const entries = ledgerEntriesForMonth();
  const todayKey = toDateKey(new Date());
  const todayEntries = state.ledgerEntries
    .filter((entry) => entry.date === todayKey && entry.kind === "expense")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const fixed = entries.filter((entry) => entry.fixed && entry.kind === "expense");
  const fixedTotal = fixed.reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  const expense = sumLedger(entries, "expense");
  const rate = state.ledgerBudget ? Math.min(100, Math.round((expense / state.ledgerBudget) * 100)) : 0;
  const rankedCategories = getRankedExpenseCategories(entries);

  els.ledgerBudgetInput.value = state.ledgerBudget || "";
  els.budgetRateLabel.textContent = state.ledgerBudget ? `${rate}%` : "0%";
  els.budgetProgressBar.style.width = `${rate}%`;
  els.budgetHint.textContent = state.ledgerBudget
    ? `이번 달 ${formatWon(expense)} 사용 · ${formatWon(Math.max(0, state.ledgerBudget - expense))} 남음`
    : "이번 달 지출 목표를 설정해보세요.";

  els.todayExpenseCount.textContent = todayEntries.length;
  els.todayLedgerList.innerHTML = "";
  if (todayEntries.length === 0) {
    els.todayLedgerList.innerHTML = '<div class="empty">오늘 등록된 지출이 없습니다.</div>';
  } else {
    todayEntries.slice(0, 5).forEach((entry) => els.todayLedgerList.append(createLedgerItem(entry, true)));
  }

  els.fixedExpenseTotal.textContent = formatWon(fixedTotal);
  els.fixedExpenseList.innerHTML = "";
  if (fixed.length === 0) {
    els.fixedExpenseList.innerHTML = '<div class="empty compact">고정비로 표시한 내역이 없습니다.</div>';
  } else {
    fixed.slice(0, 5).forEach((entry) => {
      const item = document.createElement("article");
      item.className = "ledger-side-item";
      item.innerHTML = `<strong>${escapeHtml(entry.category)}</strong><span>${formatWon(entry.amount)} · ${escapeHtml(entry.memo || entry.date)}</span>`;
      els.fixedExpenseList.append(item);
    });
  }

  els.categoryCount.textContent = ledgerCategories.expense.length;
  els.categoryChipList.innerHTML = "";
  rankedCategories.forEach(({ category, amount }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.category = category;
    button.innerHTML = `<strong>${escapeHtml(category)}</strong><span>${amount ? formatWon(amount) : "0원"}</span>`;
    els.categoryChipList.append(button);
  });
}

function renderLedgerSidebar() {
  const entries = ledgerEntriesForMonth();
  const rankedCategories = getRankedExpenseCategories(entries).filter((item) => item.amount > 0);
  const totalExpense = rankedCategories.reduce((sum, item) => sum + item.amount, 0);
  const chartColors = ["#d94f4f", "#e4a22d", "#67b87a", "#4f66e6", "#8a5ce6", "#3aa6b9", "#6b7280"];

  els.sideLedgerMonth.textContent = formatMonth(state.ledgerMonth);
  els.sideLedgerDonutLegend.innerHTML = "";

  if (!totalExpense) {
    els.sideLedgerDonut.style.background = "conic-gradient(#eef2f6 0 100%)";
    els.sideLedgerDonutLabel.textContent = "지출 없음";
    els.sideLedgerDonutLegend.innerHTML = '<p class="side-ledger-empty">이번 달 지출 내역이 없습니다.</p>';
  } else {
    let cursor = 0;
    const gradientParts = rankedCategories.map((item, index) => {
      const ratio = (item.amount / totalExpense) * 100;
      const start = cursor;
      cursor += ratio;
      return `${chartColors[index % chartColors.length]} ${start}% ${cursor}%`;
    });
    const topCategory = rankedCategories[0];
    const topRatio = Math.round((topCategory.amount / totalExpense) * 100);

    els.sideLedgerDonut.style.background = `conic-gradient(${gradientParts.join(", ")})`;
    els.sideLedgerDonutLabel.innerHTML = `${topRatio}%<small>${escapeHtml(topCategory.category)}</small>`;

    rankedCategories.slice(0, 5).forEach((item, index) => {
      const ratio = Math.round((item.amount / totalExpense) * 100);
      const legend = document.createElement("div");
      legend.className = "side-ledger-legend-row";
      legend.innerHTML = `
        <i class="side-ledger-color" style="background:${chartColors[index % chartColors.length]}"></i>
        <span>${escapeHtml(item.category)}</span>
        <strong>${ratio}%</strong>
      `;
      els.sideLedgerDonutLegend.append(legend);
    });
  }

  document.querySelectorAll(".ledger-kind-shortcut").forEach((button) => {
    button.classList.toggle("active", button.dataset.ledgerKind === els.ledgerKind.value);
  });
}

function getRankedExpenseCategories(entries = ledgerEntriesForMonth()) {
  return ledgerCategories.expense
    .map((category, index) => ({
      category,
      index,
      amount: entries
        .filter((entry) => entry.kind === "expense" && entry.category === category)
        .reduce((sum, entry) => sum + Number(entry.amount || 0), 0),
    }))
    .sort((a, b) => b.amount - a.amount || a.index - b.index);
}

function createLedgerItem(entry, compact = false) {
  const item = document.createElement("article");
  item.className = `ledger-item ${entry.kind}`;
  item.dataset.id = entry.id;
  item.innerHTML = `
    <div class="ledger-kind">${entry.kind === "income" ? "수입" : entry.kind === "transfer" ? "이체" : "지출"}</div>
    <div class="ledger-main">
      <strong>${escapeHtml(entry.memo || entry.category)}</strong>
      <p>${escapeHtml(entry.date)} · ${escapeHtml(entry.category)}${entry.fixed ? " · 고정비" : ""}</p>
    </div>
    <div class="ledger-amount">${entry.kind === "expense" ? "-" : "+"}${formatWon(entry.amount)}</div>
    ${compact ? "" : '<button class="small-text-btn edit-ledger" type="button">수정</button><button class="small-text-btn delete-ledger" type="button">삭제</button>'}
  `;
  return item;
}

function saveLedgerEntry(event) {
  event.preventDefault();
  const amount = parseWonInput(els.ledgerAmount.value);
  if (!els.ledgerDate.value || amount <= 0) return;

  const id = els.ledgerId.value || crypto.randomUUID();
  const existing = state.ledgerEntries.find((entry) => entry.id === id);
  const next = {
    id,
    date: els.ledgerDate.value,
    kind: els.ledgerKind.value,
    amount,
    category: els.ledgerCategory.value,
    memo: els.ledgerMemo.value.trim(),
    fixed: els.ledgerFixed.checked,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };

  state.ledgerEntries = state.ledgerEntries.some((entry) => entry.id === id)
    ? state.ledgerEntries.map((entry) => (entry.id === id ? next : entry))
    : [...state.ledgerEntries, next];

  state.ledgerMonth = startOfMonth(parseDateKey(next.date));
  state.currentMonth = startOfMonth(parseDateKey(next.date));
  state.selectedDate = next.date;
  resetLedgerForm();
  render();
  saveState();
}

function handleLedgerListClick(event) {
  const item = event.target.closest(".ledger-item");
  if (!item) return;
  const entry = state.ledgerEntries.find((row) => row.id === item.dataset.id);
  if (!entry) return;

  if (event.target.closest(".delete-ledger")) {
    if (!window.confirm("이 거래 내역을 삭제할까요?")) return;
    state.ledgerEntries = state.ledgerEntries.filter((row) => row.id !== entry.id);
    renderLedger();
    saveState();
    return;
  }

  if (event.target.closest(".edit-ledger") || item.closest("#ledgerList")) {
    fillLedgerForm(entry);
  }
}

function fillLedgerForm(entry) {
  state.mode = "ledger";
  els.ledgerId.value = entry.id;
  els.ledgerDate.value = entry.date;
  els.ledgerKind.value = entry.kind;
  updateLedgerCategorySelect(entry.category);
  els.ledgerAmount.value = formatInputAmount(entry.amount);
  els.ledgerMemo.value = entry.memo || "";
  els.ledgerFixed.checked = Boolean(entry.fixed);
  renderMode();
  els.ledgerAmount.focus();
}

function resetLedgerForm() {
  els.ledgerId.value = "";
  els.ledgerDate.value = state.selectedDate;
  els.ledgerKind.value = "expense";
  updateLedgerCategorySelect();
  els.ledgerAmount.value = "";
  els.ledgerMemo.value = "";
  els.ledgerFixed.checked = false;
}

function formatLedgerAmountInput() {
  const raw = els.ledgerAmount.value;
  const amount = parseWonInput(raw);
  els.ledgerAmount.value = amount ? formatInputAmount(amount) : "";
}

function saveLedgerBudget() {
  state.ledgerBudget = Number(els.ledgerBudgetInput.value || 0);
  renderLedger();
  saveState();
}

function updateLedgerCategorySelect(preferred = "") {
  const kind = els.ledgerKind.value || "expense";
  const current = preferred || els.ledgerCategory.value;
  const categories = ledgerCategories[kind] || ledgerCategories.expense;
  els.ledgerCategory.innerHTML = "";
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    els.ledgerCategory.append(option);
  });
  els.ledgerCategory.value = categories.includes(current) ? current : categories[0];
}

function moveLedgerMonth(amount) {
  state.ledgerMonth = new Date(state.ledgerMonth.getFullYear(), state.ledgerMonth.getMonth() + amount, 1);
  state.currentMonth = startOfMonth(state.ledgerMonth);
  state.selectedDate = toDateKey(state.ledgerMonth);
  els.ledgerDate.value = state.selectedDate;
  render();
}

function ledgerEntriesForMonth() {
  const year = state.ledgerMonth.getFullYear();
  const month = state.ledgerMonth.getMonth();
  return state.ledgerEntries.filter((entry) => {
    const date = parseDateKey(entry.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });
}

function ledgerEntriesForSelectedDate() {
  return state.ledgerEntries.filter((entry) => entry.date === state.selectedDate);
}

function sumLedger(entries, kind) {
  return entries
    .filter((entry) => entry.kind === kind)
    .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
}

function countNoSpendDays(expenseEntries) {
  const year = state.ledgerMonth.getFullYear();
  const month = state.ledgerMonth.getMonth();
  const today = new Date();
  const lastDay = year === today.getFullYear() && month === today.getMonth()
    ? today.getDate()
    : new Date(year, month + 1, 0).getDate();
  const spendDays = new Set(expenseEntries.map((entry) => entry.date));
  let count = 0;
  for (let day = 1; day <= lastDay; day += 1) {
    const date = toDateKey(new Date(year, month, day));
    if (!spendDays.has(date)) count += 1;
  }
  return count;
}

function openScheduleDialog(schedule = {}) {
  els.dialogTitle.textContent = schedule.id ? "일정 수정" : "일정 추가";
  scheduleFields.id.value = schedule.sourceId || schedule.id || "";
  scheduleFields.title.value = schedule.title || "";
  scheduleFields.date.value = schedule.date || state.selectedDate;
  scheduleFields.endDate.value = schedule.endDate || schedule.date || state.selectedDate;
  scheduleFields.time.value = schedule.time || "";
  scheduleFields.repeatUntil.value = schedule.repeatUntil || "";
  scheduleFields.type.value = schedule.type || "study";
  scheduleFields.priority.value = schedule.priority || "normal";
  scheduleFields.repeat.value = schedule.repeat || "none";
  scheduleFields.milestone.value = String(Boolean(schedule.isMilestone));
  scheduleFields.projectId.value = schedule.projectId || "";
  scheduleFields.completed.checked = Boolean(schedule.completed);
  scheduleFields.attendees.value = schedule.attendees || "";
  scheduleFields.resource.value = schedule.resource || "";
  scheduleFields.note.value = schedule.note || "";
  els.deleteScheduleBtn.style.visibility = schedule.id ? "visible" : "hidden";
  els.scheduleDialog.showModal();
}

function openProjectDialog(project = {}) {
  els.projectDialogTitle.textContent = project.id ? "프로젝트 수정" : "프로젝트 추가";
  projectFields.id.value = project.id || "";
  projectFields.name.value = project.name || "";
  projectFields.due.value = project.due || "";
  projectFields.status.value = project.status || "active";
  projectFields.color.value = project.color || nextProjectColor();
  projectFields.goal.value = project.goal || "";
  els.deleteProjectBtn.style.visibility = project.id ? "visible" : "hidden";
  els.projectDialog.showModal();
}

function saveScheduleFromDialog(event) {
  event.preventDefault();

  if (!scheduleFields.title.value.trim() || !scheduleFields.date.value) return;

  const startDate = scheduleFields.date.value;
  const endDate = scheduleFields.endDate.value || startDate;
  const repeatUntil = scheduleFields.repeatUntil.value;

  if (endDate < startDate) {
    alert("종료일은 시작일보다 빠를 수 없습니다.");
    scheduleFields.endDate.focus();
    return;
  }

  if (repeatUntil && repeatUntil < startDate) {
    alert("반복 종료일은 시작일보다 빠를 수 없습니다.");
    scheduleFields.repeatUntil.focus();
    return;
  }

  const id = scheduleFields.id.value || crypto.randomUUID();
  const next = {
    id,
    title: scheduleFields.title.value.trim(),
    date: startDate,
    endDate,
    time: scheduleFields.time.value,
    repeatUntil,
    type: scheduleFields.type.value,
    priority: scheduleFields.priority.value,
    repeat: scheduleFields.repeat.value,
    isMilestone: scheduleFields.milestone.value === "true",
    projectId: scheduleFields.projectId.value,
    completed: scheduleFields.completed.checked,
    attendees: scheduleFields.attendees.value.trim(),
    resource: scheduleFields.resource.value.trim(),
    note: scheduleFields.note.value.trim(),
  };

  state.schedules = state.schedules.some((item) => item.id === id)
    ? state.schedules.map((item) => (item.id === id ? next : item))
    : [...state.schedules, next];

  state.selectedDate = next.date;
  state.currentMonth = startOfMonth(parseDateKey(next.date));
  els.scheduleDialog.close();
  render();
  saveState();
}

function saveQuickSchedule(event) {
  event.preventDefault();
  const title = els.quickTitle.value.trim();
  if (!title || !els.quickDate.value) return;

  const id = crypto.randomUUID();
  const next = {
    id,
    title,
    date: els.quickDate.value,
    endDate: els.quickDate.value,
    time: els.quickTime.value,
    repeatUntil: "",
    type: els.quickType.value,
    priority: "normal",
    repeat: "none",
    isMilestone: false,
    projectId: "",
    completed: false,
    attendees: "",
    resource: "",
    note: "",
  };

  state.schedules = [...state.schedules, next];
  state.selectedScheduleId = id;
  state.selectedDate = next.date;
  state.currentMonth = startOfMonth(parseDateKey(next.date));
  els.quickTitle.value = "";
  els.quickTime.value = "";
  render();
  saveState();
}

function saveProjectFromDialog(event) {
  event.preventDefault();
  if (event.submitter?.value === "cancel") {
    els.projectDialog.close();
    return;
  }

  const id = projectFields.id.value || crypto.randomUUID();
  const next = {
    id,
    name: projectFields.name.value.trim(),
    due: projectFields.due.value,
    status: projectFields.status.value,
    color: projectFields.color.value || nextProjectColor(),
    goal: projectFields.goal.value.trim(),
  };

  state.projects = state.projects.some((item) => item.id === id)
    ? state.projects.map((item) => (item.id === id ? next : item))
    : [...state.projects, next];

  els.projectDialog.close();
  render();
  saveState();
}

function deleteCurrentSchedule() {
  const id = scheduleFields.id.value;
  if (!id || !window.confirm("이 일정을 삭제할까요?")) return;
  state.schedules = state.schedules.filter((item) => item.id !== id);
  if (state.selectedScheduleId === id) state.selectedScheduleId = "";
  els.scheduleDialog.close();
  render();
  saveState();
}

function deleteCurrentProject() {
  const id = projectFields.id.value;
  if (!id || !window.confirm("이 프로젝트를 삭제할까요? 연결된 일정은 프로젝트 없음으로 변경됩니다.")) return;
  state.projects = state.projects.filter((item) => item.id !== id);
  if (state.selectedProjectId === id) state.selectedProjectId = "";
  state.schedules = state.schedules.map((item) =>
    item.projectId === id ? { ...item, projectId: "" } : item
  );
  els.projectDialog.close();
  render();
  saveState();
}

function toggleScheduleCompleted(id) {
  state.schedules = state.schedules.map((schedule) =>
    schedule.id === id ? { ...schedule, completed: !schedule.completed } : schedule
  );
  state.selectedScheduleId = id;
  render();
  saveState();
}

function updateProjectSelect() {
  const value = scheduleFields.projectId.value;
  els.scheduleProject.innerHTML = '<option value="">프로젝트 없음</option>';
  state.projects.forEach((project) => {
    const option = document.createElement("option");
    option.value = project.id;
    option.textContent = project.name;
    els.scheduleProject.append(option);
  });
  els.scheduleProject.value = value;
}

function selectDate(date) {
  state.selectedDate = toDateKey(date);
  state.currentMonth = startOfMonth(date);
  state.selectedScheduleId = "";
  els.quickDate.value = state.selectedDate;
  if (state.mode === "ledger") {
    state.ledgerMonth = startOfMonth(date);
    els.ledgerDate.value = state.selectedDate;
  }
  render();
}

function moveMonth(amount) {
  state.currentMonth = new Date(state.currentMonth.getFullYear(), state.currentMonth.getMonth() + amount, 1);
  render();
}

function filteredSchedules() {
  return scheduleOccurrences().filter((item) => {
    const matchesType = state.visibleTypes.has(item.type);
    const matchesPriority = !state.priorityFilter || state.priorityFilter.has(item.priority);
    const matchesProject = !state.selectedProjectId || item.projectId === state.selectedProjectId;
    const searchText = [
      item.title,
      item.note,
      item.attendees,
      item.resource,
      item.type,
      item.priority,
      getProjectName(item.projectId),
    ].join(" ").toLowerCase();
    return matchesType && matchesPriority && matchesProject && searchText.includes(state.search);
  });
}

function visibleProjects() {
  return state.projects.filter((project) => {
    const matchesProject = !state.selectedProjectId || project.id === state.selectedProjectId;
    const searchText = [project.name, project.goal, project.status].join(" ").toLowerCase();
    return matchesProject && searchText.includes(state.search);
  });
}

function scheduleOccurrences() {
  const visibleDates = getCalendarDates(state.currentMonth);
  return scheduleOccurrencesForRange(visibleDates[0], visibleDates[visibleDates.length - 1]);
}

function scheduleOccurrencesForRange(firstVisible, lastVisible) {
  const occurrences = [];

  state.schedules.forEach((schedule) => {
    const repeat = schedule.repeat || "none";
    const start = parseDateKey(schedule.date);
    const end = parseDateKey(schedule.endDate || schedule.date);
    const spanDays = Math.max(0, daysBetween(start, end));

    if (repeat === "none") {
      datesBetween(start, end).forEach((date) => {
        if (date >= firstVisible && date <= lastVisible) {
          occurrences.push({
            ...schedule,
            id: `${schedule.id}-${toDateKey(date)}`,
            sourceId: schedule.id,
            date: toDateKey(date),
            isMultiDay: spanDays > 0,
          });
        }
      });
      return;
    }

    let cursor = new Date(start);
    const repeatLimit = schedule.repeatUntil ? parseDateKey(schedule.repeatUntil) : lastVisible;
    const hardLimit = repeatLimit < lastVisible ? repeatLimit : lastVisible;
    let guard = 0;

    while (cursor <= hardLimit && guard < 500) {
      const occurrenceEnd = addDays(cursor, spanDays);
      datesBetween(cursor, occurrenceEnd).forEach((date) => {
        if (date >= firstVisible && date <= lastVisible) {
          const key = toDateKey(date);
          const baseKey = toDateKey(cursor);
          occurrences.push({
            ...schedule,
            id: `${schedule.id}-${baseKey}-${key}`,
            sourceId: schedule.id,
            date: key,
            isMultiDay: spanDays > 0,
          });
        }
      });
      cursor = nextRepeatDate(cursor, repeat);
      guard += 1;
    }
  });

  return dedupeOccurrences(occurrences);
}

function handleQuickAction(action) {
  if (action === "today") {
    state.selectedDate = toDateKey(new Date());
    state.currentMonth = startOfMonth(new Date());
    state.priorityFilter = null;
    state.selectedProjectId = "";
    els.searchInput.value = "";
    state.search = "";
  }

  if (action === "important") {
    els.searchInput.value = "";
    state.search = "";
    state.priorityFilter = new Set(["high", "critical"]);
  }

  if (action === "deadline") {
    const upcoming = state.projects
      .filter((project) => project.due && project.status !== "done")
      .sort((a, b) => a.due.localeCompare(b.due))[0];
    if (upcoming) {
      state.selectedDate = upcoming.due;
      state.currentMonth = startOfMonth(parseDateKey(upcoming.due));
    }
    state.priorityFilter = null;
  }

  render();
}

function exportData() {
  const payload = {
    format: "workgrid-backup",
    version: 1,
    schedules: state.schedules,
    projects: state.projects,
    ledgerEntries: state.ledgerEntries,
    ledgerBudget: state.ledgerBudget,
    memo: state.memo,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `workgrid-planner-${toDateKey(new Date())}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importData() {
  const file = els.importFile.files?.[0];
  if (!file) return;

  try {
    const payload = JSON.parse(await file.text());
    const restored = validateBackup(payload);
    if (!window.confirm("현재 데이터를 선택한 백업으로 교체할까요? 이 작업 전에는 현재 데이터를 먼저 백업하는 것이 안전합니다.")) return;

    state.projects = normalizeProjects(restored.projects);
    state.schedules = normalizeSchedules(restored.schedules);
    state.ledgerEntries = normalizeLedgerEntries(restored.ledgerEntries);
    state.ledgerBudget = restored.ledgerBudget;
    state.memo = restored.memo;
    state.selectedProjectId = "";
    state.selectedScheduleId = "";
    state.search = "";
    state.priorityFilter = null;
    els.searchInput.value = "";
    els.memoInput.value = state.memo;
    resetLedgerForm();
    render();
    await saveState();
    setSaveStatus("is-saved", "복원 완료");
  } catch (error) {
    console.warn("Backup restore failed.", error);
    window.alert(error instanceof Error ? error.message : "백업 파일을 복원하지 못했습니다.");
  } finally {
    els.importFile.value = "";
  }
}

function validateBackup(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("올바른 WorkGrid 백업 파일이 아닙니다.");
  }

  const arrayKeys = ["schedules", "projects", "ledgerEntries"];
  if (arrayKeys.some((key) => !Array.isArray(payload[key]))) {
    throw new Error("백업 파일의 일정, 프로젝트 또는 가계부 데이터가 올바르지 않습니다.");
  }

  const ledgerBudget = Number(payload.ledgerBudget || 0);
  if (!Number.isFinite(ledgerBudget) || ledgerBudget < 0) {
    throw new Error("백업 파일의 예산 값이 올바르지 않습니다.");
  }

  return {
    schedules: payload.schedules,
    projects: payload.projects,
    ledgerEntries: payload.ledgerEntries,
    ledgerBudget,
    memo: typeof payload.memo === "string" ? payload.memo : "",
  };
}

async function loadState() {
  try {
    const response = await fetch(API_STATE);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.projects = normalizeProjects(data.projects || []);
    state.schedules = normalizeSchedules(data.schedules || []);
    state.ledgerEntries = normalizeLedgerEntries(data.ledgerEntries || []);
    state.ledgerBudget = Number(data.ledgerBudget || 0);
    state.memo = data.memo || "";
  } catch (error) {
    console.warn("DB load failed. Using empty local state.", error);
    state.schedules = [];
    state.projects = [];
    state.ledgerEntries = [];
    state.ledgerBudget = 0;
    state.memo = "";
  }
  els.memoInput.value = state.memo;
  resetLedgerForm();
  state.loaded = true;
}

function normalizeProjects(projects) {
  return projects.map((project, index) => ({
    color: projectPalette[index % projectPalette.length],
    status: "active",
    due: "",
    goal: "",
    ...project,
  }));
}

function normalizeSchedules(schedules) {
  return schedules.map((schedule) => ({
    endDate: schedule.date,
    repeatUntil: "",
    repeat: "none",
    priority: "normal",
    type: "study",
    projectId: "",
    completed: false,
    attendees: "",
    resource: "",
    note: "",
    ...schedule,
  }));
}

function normalizeLedgerEntries(entries) {
  return entries.map((entry) => ({
    id: entry.id || crypto.randomUUID(),
    date: entry.date || toDateKey(new Date()),
    kind: entry.kind || "expense",
    amount: Number(entry.amount || 0),
    category: entry.category || "기타",
    memo: entry.memo || "",
    fixed: Boolean(entry.fixed),
    createdAt: entry.createdAt || new Date().toISOString(),
  }));
}

function flushMemoSave() {
  if (!memoSaveTimer) return;
  clearTimeout(memoSaveTimer);
  memoSaveTimer = null;
  saveState();
}

function setSaveStatus(className, message) {
  if (!els.saveStatus) return;
  els.saveStatus.className = `save-status ${className}`;
  els.saveStatus.textContent = message;
}

function saveState() {
  if (!state.loaded) return Promise.resolve();
  const payload = {
    schedules: state.schedules,
    projects: state.projects,
    ledgerEntries: state.ledgerEntries,
    ledgerBudget: state.ledgerBudget,
    memo: state.memo,
  };
  const body = JSON.stringify(payload);
  const revision = ++saveRevision;
  setSaveStatus("is-saving", "저장 중…");

  const operation = saveQueue.catch(() => undefined).then(async () => {
    const response = await fetch(API_STATE, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (revision === saveRevision) setSaveStatus("is-saved", "저장됨");
  });

  saveQueue = operation.catch((error) => {
    console.warn("DB save failed.", error);
    if (revision === saveRevision) setSaveStatus("is-error", "저장 실패");
  });
  return saveQueue;
}

function getProjectName(id) {
  return state.projects.find((project) => project.id === id)?.name || "";
}

function getProjectById(id) {
  return state.projects.find((project) => project.id === id) || null;
}

function nextProjectColor() {
  return projectPalette[state.projects.length % projectPalette.length];
}

function typeColor(type) {
  return {
    study: "#2563eb",
    project: "#5dbb82",
    meeting: "#e6a52d",
    personal: "#8b5cf6",
  }[type] || projectPalette[0];
}

function applyProjectAccent(element, projectId) {
  const project = getProjectById(projectId);
  if (!project?.color) return;
  element.style.setProperty("--project-color", project.color);
  element.classList.add("has-project-color");
}

function getCalendarDates(monthDate) {
  const first = startOfMonth(monthDate);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfWeek(date) {
  const start = startOfDay(date);
  start.setDate(start.getDate() - start.getDay());
  return start;
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(start, end) {
  const dayMs = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(end) - startOfDay(start)) / dayMs);
}

function datesBetween(start, end) {
  const dates = [];
  let cursor = startOfDay(start);
  const last = startOfDay(end);

  while (cursor <= last && dates.length < 370) {
    dates.push(new Date(cursor));
    cursor = addDays(cursor, 1);
  }

  return dates;
}

function dedupeOccurrences(occurrences) {
  const seen = new Set();
  return occurrences.filter((item) => {
    const key = `${item.sourceId || item.id}-${item.date}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function formatMonth(date) {
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatWon(value) {
  return `${Number(value || 0).toLocaleString("ko-KR")}원`;
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("ko-KR");
}

function formatInputAmount(value) {
  return Number(value || 0).toLocaleString("ko-KR");
}

function parseWonInput(value) {
  return Number(String(value || "").replace(/[^\d]/g, ""));
}

function formatSelectedDate(key) {
  const date = parseDateKey(key);
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function formatListDate(key) {
  const date = parseDateKey(key);
  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(date);
}

function compareScheduleTime(a, b) {
  return (a.time || "99:99").localeCompare(b.time || "99:99");
}

function nextRepeatDate(date, repeat) {
  const next = new Date(date);
  if (repeat === "daily") next.setDate(next.getDate() + 1);
  if (repeat === "weekly") next.setDate(next.getDate() + 7);
  if (repeat === "monthly") next.setMonth(next.getMonth() + 1);
  return next;
}

function repeatLabel(repeat) {
  return {
    daily: "매일 반복",
    weekly: "매주 반복",
    monthly: "매월 반복",
  }[repeat] || "";
}

function splitPeople(value = "") {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
