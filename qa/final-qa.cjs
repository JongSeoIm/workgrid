const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const baseUrl = "http://127.0.0.1:5056";
const qaDir = __dirname;

async function getState() {
  const response = await fetch(`${baseUrl}/api/state`);
  assert.equal(response.ok, true, `GET state failed: ${response.status}`);
  return response.json();
}

async function putState(state) {
  const response = await fetch(`${baseUrl}/api/state`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state),
  });
  assert.equal(response.ok, true, `PUT state failed: ${response.status}`);
}

(async () => {
  await putState({
    schedules: [{
      id: "qa-delete-schedule",
      title: "삭제 확인 일정",
      date: "2026-07-03",
      endDate: "2026-07-03",
      time: "10:00",
      repeatUntil: "",
      type: "personal",
      priority: "normal",
      repeat: "none",
      isMilestone: false,
      projectId: "",
      completed: false,
      attendees: "",
      resource: "",
      note: "삭제 확인용",
    }],
    projects: [],
    ledgerEntries: [],
    ledgerBudget: 0,
    memo: "",
  });

  const browser = await chromium.launch({
    headless: true,
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  });
  const page = await browser.newPage({ viewport: { width: 2048, height: 1024 } });
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(qaDir, "01-desktop-2048x1024.png") });

  const desktopMetrics = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    viewportHeight: document.documentElement.clientHeight,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  assert.equal(desktopMetrics.viewportWidth, 2048);
  assert.equal(desktopMetrics.viewportHeight, 1024);
  assert.equal(desktopMetrics.scrollWidth, 2048, "desktop horizontal overflow");

  await page.locator("#editSelectedBtn").click();
  await page.locator("#scheduleDialog").waitFor({ state: "visible" });
  await page.screenshot({ path: path.join(qaDir, "03-delete-dialog-2048x1024.png") });

  const deleteDialog = page.waitForEvent("dialog").then(async (dialog) => {
    assert.equal(dialog.type(), "confirm");
    assert.match(dialog.message(), /삭제/);
    await dialog.accept();
  });
  await Promise.all([deleteDialog, page.locator("#deleteScheduleBtn").click()]);
  await page.waitForFunction(() => !document.body.innerText.includes("삭제 확인 일정"));
  await page.locator("#saveStatus").filter({ hasText: "저장됨" }).waitFor();

  const deletedState = await getState();
  assert.equal(deletedState.schedules.length, 0, "deleted schedule persisted");

  const restoreDialog = page.waitForEvent("dialog").then(async (dialog) => {
    assert.equal(dialog.type(), "confirm");
    assert.match(dialog.message(), /백업/);
    await dialog.accept();
  });
  await Promise.all([
    restoreDialog,
    page.locator("#importFile").setInputFiles(path.join(qaDir, "restore-fixture.json")),
  ]);
  await page.locator("#saveStatus").filter({ hasText: "복원 완료" }).waitFor();
  await page.locator(".event-title", { hasText: "복원 확인 일정" }).waitFor({ state: "visible" });
  await page.screenshot({ path: path.join(qaDir, "04-restored-2048x1024.png") });

  const restoredState = await getState();
  assert.equal(restoredState.schedules.length, 1);
  assert.equal(restoredState.schedules[0].title, "복원 확인 일정");
  assert.equal(restoredState.memo, "복원 확인 메모");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await page.screenshot({ path: path.join(qaDir, "02-mobile-390x844.png") });
  const mobileMetrics = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    viewportHeight: document.documentElement.clientHeight,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  assert.equal(mobileMetrics.viewportWidth, 390);
  assert.equal(mobileMetrics.viewportHeight, 844);
  assert.equal(mobileMetrics.scrollWidth, 390, "mobile horizontal overflow");
  await browser.close();
  assert.deepEqual(consoleErrors, []);
  process.stdout.write(JSON.stringify({
    desktopMetrics,
    mobileMetrics,
    deleteConfirmed: true,
    restoreConfirmed: true,
    restoredTitle: restoredState.schedules[0].title,
    screenshots: [
      "01-desktop-2048x1024.png",
      "02-mobile-390x844.png",
      "03-delete-dialog-2048x1024.png",
      "04-restored-2048x1024.png",
    ],
  }, null, 2));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
