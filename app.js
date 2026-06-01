const CLASSES_KEY = "acadence-classes-v1";
const ASSIGNMENTS_KEY = "acadence-assignments-v1";
const APP_DATA_KEYS = [CLASSES_KEY, ASSIGNMENTS_KEY];

const dayOrder = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const weekDayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

let classes = loadData(CLASSES_KEY, []);
let assignments = loadData(ASSIGNMENTS_KEY, []);

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

document.addEventListener("DOMContentLoaded", () => {
  bindNavigation();
  bindModals();
  bindForms();
  bindButtons();
  render();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Service worker registration failed:", error);
    });
  });
}

function loadData(key, fallback) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function saveData() {
  localStorage.setItem(CLASSES_KEY, JSON.stringify(classes));
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
}

function uid(prefix) {
  if (crypto && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function todayDateKey() {
  return toDateKey(new Date());
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(dateKey) {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function formatTime(time) {
  if (!time) return "";
  const [hourRaw, minute] = time.split(":");
  const hour = Number(hourRaw);
  const suffix = hour >= 12 ? "PM" : "AM";
  const twelveHour = hour % 12 || 12;
  return `${twelveHour}:${minute} ${suffix}`;
}

function getCurrentDayName() {
  return dayOrder[new Date().getDay()];
}

function getClassById(classId) {
  return classes.find((item) => item.id === classId);
}

function getAssignmentDateTime(assignment) {
  return new Date(`${assignment.dueDate}T${assignment.dueTime || "23:59"}`);
}

function isAssignmentOverdue(assignment) {
  if (assignment.completed) return false;
  return getAssignmentDateTime(assignment) < new Date();
}

function isDueToday(assignment) {
  return assignment.dueDate === todayDateKey();
}

function getMonday(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = copy.getDate() - day + (day === 0 ? -6 : 1);
  copy.setDate(diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function getWeekDates() {
  const monday = getMonday(new Date());
  return weekDayOrder.map((_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return date;
  });
}

function bindNavigation() {
  $$(".nav-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const viewId = button.dataset.view;

      $$(".nav-btn").forEach((btn) => btn.classList.remove("active"));
      $$(".view").forEach((view) => view.classList.remove("active"));

      button.classList.add("active");
      $(`#${viewId}`).classList.add("active");

      render();
    });
  });
}

function bindModals() {
  $$(".close-modal").forEach((button) => {
    button.addEventListener("click", () => {
      const dialogId = button.dataset.close;
      $(`#${dialogId}`).close();
    });
  });
}

function bindForms() {
  $("#classForm").addEventListener("submit", handleClassSubmit);
  $("#assignmentForm").addEventListener("submit", handleAssignmentSubmit);
}

function bindButtons() {
  $("#addClassBtn").addEventListener("click", () => openClassDialog());
  $("#addAssignmentBtn").addEventListener("click", () => openAssignmentDialog());
  $("#addAssignmentWeekBtn").addEventListener("click", () => openAssignmentDialog());
  $("#quickAssignmentBtn").addEventListener("click", () => openAssignmentDialog());

  $("#exportBtn").addEventListener("click", exportBackup);
  $("#settingsExportBtn").addEventListener("click", exportBackup);

  $("#importInput").addEventListener("change", importBackup);
  $("#settingsImportInput").addEventListener("change", importBackup);

  $("#resetBtn").addEventListener("click", resetAllData);

  $("#assignmentClassFilter").addEventListener("change", renderAssignments);
  $("#assignmentStatusFilter").addEventListener("change", renderAssignments);
}

function openClassDialog(classId = null) {
  const form = $("#classForm");
  form.reset();

  $$("input[name='classDays']").forEach((input) => {
    input.checked = false;
  });

  $("#classId").value = "";
  $("#classColor").value = "#3b82f6";

  if (classId) {
    const classItem = getClassById(classId);
    if (!classItem) return;

    $("#classDialogTitle").textContent = "Edit Class";
    $("#classId").value = classItem.id;
    $("#className").value = classItem.name;
    $("#classProfessor").value = classItem.professor || "";
    $("#classLocation").value = classItem.location || "";
    $("#classStartDate").value = classItem.startDate || "";
    $("#classEndDate").value = classItem.endDate || "";
    $("#classStartTime").value = classItem.startTime;
    $("#classEndTime").value = classItem.endTime;
    $("#classColor").value = classItem.color || "#3b82f6";

    $$("input[name='classDays']").forEach((input) => {
      input.checked = classItem.days.includes(input.value);
    });
  } else {
    $("#classDialogTitle").textContent = "Add Class";
  }

  $("#classDialog").showModal();
}

function openAssignmentDialog(assignmentId = null) {
  if (classes.length === 0) {
    alert("Add at least one class before creating assignments.");
    openClassDialog();
    return;
  }

  const form = $("#assignmentForm");
  form.reset();

  populateAssignmentClassSelect();

  $("#assignmentId").value = "";
  $("#assignmentDueDate").value = todayDateKey();
  $("#assignmentDueTime").value = "23:59";
  $("#assignmentEstimate").value = 60;

  if (assignmentId) {
    const assignment = assignments.find((item) => item.id === assignmentId);
    if (!assignment) return;

    $("#assignmentDialogTitle").textContent = "Edit Assignment";
    $("#assignmentId").value = assignment.id;
    $("#assignmentTitle").value = assignment.title;
    $("#assignmentClass").value = assignment.classId;
    $("#assignmentDueDate").value = assignment.dueDate;
    $("#assignmentDueTime").value = assignment.dueTime || "23:59";
    $("#assignmentPriority").value = assignment.priority || "normal";
    $("#assignmentEstimate").value = assignment.estimatedMinutes || 0;
    $("#assignmentNotes").value = assignment.notes || "";
  } else {
    $("#assignmentDialogTitle").textContent = "Add Assignment";
  }

  $("#assignmentDialog").showModal();
}

function handleClassSubmit(event) {
  event.preventDefault();

  const selectedDays = $$("input[name='classDays']:checked").map((input) => input.value);

  if (selectedDays.length === 0) {
    alert("Pick at least one class day.");
    return;
  }

  const startDate = $("#classStartDate").value;
  const endDate = $("#classEndDate").value;

  if (startDate && endDate && startDate > endDate) {
    alert("The first class date cannot be after the last class date.");
    return;
  }

  const classId = $("#classId").value;

  const classPayload = {
    id: classId || uid("class"),
    name: $("#className").value.trim(),
    professor: $("#classProfessor").value.trim(),
    location: $("#classLocation").value.trim(),
    startDate: $("#classStartDate").value,
    endDate: $("#classEndDate").value,
    days: selectedDays,
    startTime: $("#classStartTime").value,
    endTime: $("#classEndTime").value,
    color: $("#classColor").value
  };

  if (classId) {
    classes = classes.map((item) => item.id === classId ? classPayload : item);
  } else {
    classes.push(classPayload);
  }

  saveData();
  $("#classDialog").close();
  render();
}

function handleAssignmentSubmit(event) {
  event.preventDefault();

  const assignmentId = $("#assignmentId").value;
  const existingAssignment = assignments.find((item) => item.id === assignmentId);

  const assignmentPayload = {
    id: assignmentId || uid("assignment"),
    classId: $("#assignmentClass").value,
    title: $("#assignmentTitle").value.trim(),
    dueDate: $("#assignmentDueDate").value,
    dueTime: $("#assignmentDueTime").value || "23:59",
    priority: $("#assignmentPriority").value,
    estimatedMinutes: Number($("#assignmentEstimate").value || 0),
    notes: $("#assignmentNotes").value.trim(),
    completed: existingAssignment?.completed || false,
    completedAt: existingAssignment?.completedAt || null,
    createdAt: existingAssignment?.createdAt || new Date().toISOString()
  };

  if (assignmentId) {
    assignments = assignments.map((item) => item.id === assignmentId ? assignmentPayload : item);
  } else {
    assignments.push(assignmentPayload);
  }

  saveData();
  $("#assignmentDialog").close();
  render();
}

function populateAssignmentClassSelect() {
  const select = $("#assignmentClass");
  select.innerHTML = "";

  classes.forEach((classItem) => {
    const option = document.createElement("option");
    option.value = classItem.id;
    option.textContent = classItem.name;
    select.appendChild(option);
  });
}

function render() {
  renderFilters();
  renderToday();
  renderClasses();
  renderAssignments();
  renderWeek();
}

function renderToday() {
  const today = new Date();
  const todayName = getCurrentDayName();

  $("#todayTitle").textContent = today.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  const todaysClasses = classes
    .filter((classItem) => classItem.days.includes(todayName))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const dueToday = assignments
    .filter((assignment) => !assignment.completed && isDueToday(assignment) && !isAssignmentOverdue(assignment))
    .sort(sortAssignments);

  const overdue = assignments
    .filter(isAssignmentOverdue)
    .sort(sortAssignments);

  const weekDates = getWeekDates().map(toDateKey);
  const weekWorkMinutes = assignments
    .filter((assignment) => !assignment.completed && weekDates.includes(assignment.dueDate))
    .reduce((sum, assignment) => sum + Number(assignment.estimatedMinutes || 0), 0);

  $("#statClassesToday").textContent = todaysClasses.length;
  $("#statDueToday").textContent = dueToday.length;
  $("#statOverdue").textContent = overdue.length;
  $("#statWeekLoad").textContent = `${roundHours(weekWorkMinutes)}h`;

  renderClassList($("#todayClassesList"), todaysClasses);
  renderAssignmentList($("#dueTodayList"), dueToday);
  renderAssignmentList($("#overdueList"), overdue);
}

function renderClasses() {
  const container = $("#classesList");
  container.innerHTML = "";

  if (classes.length === 0) {
    renderEmpty(container, "No classes yet. Add your first class.");
    return;
  }

  classes
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((classItem) => {
      const card = document.createElement("article");
      card.className = "class-card";
      card.style.setProperty("--class-color", classItem.color || "#3b82f6");

      const activeAssignments = assignments.filter(
        (assignment) => assignment.classId === classItem.id && !assignment.completed
      );

      card.innerHTML = `
        <h3>${escapeHtml(classItem.name)}</h3>
        <p class="meta">Professor: ${escapeHtml(classItem.professor || "Not set")}</p>
        <p class="meta">Schedule: ${classItem.days.join(", ")} · ${formatTime(classItem.startTime)} - ${formatTime(classItem.endTime)}</p>
        <p class="meta">Location: ${escapeHtml(classItem.location || "Not set")}</p>
        <p class="meta">Dates: ${formatDateRange(classItem.startDate, classItem.endDate)}</p>
        <p class="meta">Active assignments: ${activeAssignments.length}</p>

        <div class="class-actions">
          <button class="small-btn" data-edit-class="${classItem.id}">Edit</button>
          <button class="small-btn danger-text" data-delete-class="${classItem.id}">Delete</button>
        </div>
      `;

      container.appendChild(card);
    });

  $$("[data-edit-class]").forEach((button) => {
    button.addEventListener("click", () => openClassDialog(button.dataset.editClass));
  });

  $$("[data-delete-class]").forEach((button) => {
    button.addEventListener("click", () => deleteClass(button.dataset.deleteClass));
  });
}

function renderClassList(container, classItems) {
  container.innerHTML = "";

  if (classItems.length === 0) {
    renderEmpty(container, "No classes here.");
    return;
  }

  classItems.forEach((classItem) => {
    const card = document.createElement("article");
    card.className = "class-card";
    card.style.setProperty("--class-color", classItem.color || "#3b82f6");

    card.innerHTML = `
      <h3>${escapeHtml(classItem.name)}</h3>
      <p class="meta">${formatTime(classItem.startTime)} - ${formatTime(classItem.endTime)}</p>
      <p class="meta">${escapeHtml(classItem.professor || "Professor not set")}</p>
      <p class="meta">${escapeHtml(classItem.location || "Location not set")}</p>
    `;

    container.appendChild(card);
  });
}

function renderAssignments() {
  const container = $("#assignmentsList");
  let list = assignments.slice();

  const classFilter = $("#assignmentClassFilter").value || "all";
  const statusFilter = $("#assignmentStatusFilter").value || "active";

  if (classFilter !== "all") {
    list = list.filter((assignment) => assignment.classId === classFilter);
  }

  if (statusFilter === "active") {
    list = list.filter((assignment) => !assignment.completed);
  }

  if (statusFilter === "completed") {
    list = list.filter((assignment) => assignment.completed);
  }

  if (statusFilter === "overdue") {
    list = list.filter(isAssignmentOverdue);
  }

  list.sort(sortAssignments);

  renderAssignmentList(container, list);
}

function renderAssignmentList(container, list) {
  container.innerHTML = "";

  if (list.length === 0) {
    renderEmpty(container, "Nothing here.");
    return;
  }

  list.forEach((assignment) => {
    const classItem = getClassById(assignment.classId);
    const overdue = isAssignmentOverdue(assignment);

    const card = document.createElement("article");
    card.className = `assignment-card ${assignment.completed ? "completed" : ""}`;

    card.innerHTML = `
      <input 
        class="assignment-check" 
        type="checkbox" 
        ${assignment.completed ? "checked" : ""} 
        data-toggle-assignment="${assignment.id}" 
        aria-label="Mark assignment complete"
      />

      <div class="assignment-main">
        <h3>${escapeHtml(assignment.title)}</h3>
        <p class="meta">${escapeHtml(classItem?.name || "Deleted class")}</p>
        <p class="meta">Due: ${formatDate(assignment.dueDate)} · ${formatTime(assignment.dueTime)}</p>
        ${assignment.notes ? `<p class="meta">${escapeHtml(assignment.notes)}</p>` : ""}

        <div class="badge-row">
          <span class="badge priority-${assignment.priority || "normal"}">${capitalize(assignment.priority || "normal")}</span>
          <span class="badge">${roundHours(assignment.estimatedMinutes || 0)}h est.</span>
          ${overdue ? `<span class="badge overdue">Overdue</span>` : ""}
        </div>
      </div>

      <div class="assignment-actions">
        <button class="small-btn" data-edit-assignment="${assignment.id}">Edit</button>
        <button class="small-btn danger-text" data-delete-assignment="${assignment.id}">Delete</button>
      </div>
    `;

    container.appendChild(card);
  });

  $$("[data-toggle-assignment]").forEach((input) => {
    input.addEventListener("change", () => toggleAssignment(input.dataset.toggleAssignment));
  });

  $$("[data-edit-assignment]").forEach((button) => {
    button.addEventListener("click", () => openAssignmentDialog(button.dataset.editAssignment));
  });

  $$("[data-delete-assignment]").forEach((button) => {
    button.addEventListener("click", () => deleteAssignment(button.dataset.deleteAssignment));
  });
}

function renderWeek() {
  const container = $("#weekGrid");
  container.innerHTML = "";

  const weekDates = getWeekDates();

  weekDates.forEach((date, index) => {
    const dayName = weekDayOrder[index];
    const dateKey = toDateKey(date);

    const dayClasses = classes
      .filter((classItem) => classItem.days.includes(dayName))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    const dayAssignments = assignments
      .filter((assignment) => assignment.dueDate === dateKey)
      .sort(sortAssignments);

    const column = document.createElement("section");
    column.className = "day-column";

    column.innerHTML = `
      <h3>${dayName}</h3>
      <p class="date-label">${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</p>
    `;

    dayClasses.forEach((classItem) => {
      const item = document.createElement("div");
      item.className = "week-item";
      item.style.setProperty("--item-color", classItem.color || "#3b82f6");

      item.innerHTML = `
        <strong>${escapeHtml(classItem.name)}</strong>
        <p>${formatTime(classItem.startTime)} - ${formatTime(classItem.endTime)}</p>
        <p>${escapeHtml(classItem.location || "")}</p>
      `;

      column.appendChild(item);
    });

    dayAssignments.forEach((assignment) => {
      const classItem = getClassById(assignment.classId);
      const item = document.createElement("div");
      item.className = "week-item";
      item.style.setProperty("--item-color", classItem?.color || "#3b82f6");

      item.innerHTML = `
        <strong>${assignment.completed ? "Done: " : ""}${escapeHtml(assignment.title)}</strong>
        <p>${escapeHtml(classItem?.name || "Deleted class")}</p>
        <p>Due ${formatTime(assignment.dueTime)}</p>
      `;

      column.appendChild(item);
    });

    if (dayClasses.length === 0 && dayAssignments.length === 0) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Clear.";
      column.appendChild(empty);
    }

    container.appendChild(column);
  });
}

function renderFilters() {
  const filter = $("#assignmentClassFilter");
  const currentValue = filter.value || "all";

  filter.innerHTML = `<option value="all">All Classes</option>`;

  classes.forEach((classItem) => {
    const option = document.createElement("option");
    option.value = classItem.id;
    option.textContent = classItem.name;
    filter.appendChild(option);
  });

  if (classes.some((classItem) => classItem.id === currentValue)) {
    filter.value = currentValue;
  } else {
    filter.value = "all";
  }
}

function renderEmpty(container, message) {
  const empty = document.createElement("div");
  empty.className = "empty-message";
  empty.textContent = message;
  container.appendChild(empty);
}

function sortAssignments(a, b) {
  if (a.completed !== b.completed) {
    return a.completed ? 1 : -1;
  }

  const aDate = getAssignmentDateTime(a);
  const bDate = getAssignmentDateTime(b);

  if (aDate.getTime() !== bDate.getTime()) {
    return aDate - bDate;
  }

  const priorityRank = {
    critical: 0,
    important: 1,
    normal: 2
  };

  return (priorityRank[a.priority] ?? 2) - (priorityRank[b.priority] ?? 2);
}

function toggleAssignment(assignmentId) {
  assignments = assignments.map((assignment) => {
    if (assignment.id !== assignmentId) return assignment;

    const completed = !assignment.completed;

    return {
      ...assignment,
      completed,
      completedAt: completed ? new Date().toISOString() : null
    };
  });

  saveData();
  render();
}

function deleteClass(classId) {
  const classItem = getClassById(classId);
  if (!classItem) return;

  const linkedAssignments = assignments.filter((assignment) => assignment.classId === classId);

  const confirmed = confirm(
    `Delete "${classItem.name}"? This will also delete ${linkedAssignments.length} linked assignment(s).`
  );

  if (!confirmed) return;

  classes = classes.filter((item) => item.id !== classId);
  assignments = assignments.filter((assignment) => assignment.classId !== classId);

  saveData();
  render();
}

function deleteAssignment(assignmentId) {
  const assignment = assignments.find((item) => item.id === assignmentId);
  if (!assignment) return;

  const confirmed = confirm(`Delete "${assignment.title}"?`);
  if (!confirmed) return;

  assignments = assignments.filter((item) => item.id !== assignmentId);

  saveData();
  render();
}

function exportBackup() {
  saveData();

  const backup = {
    app: "acadence",
    version: 2,
    exportedAt: new Date().toISOString(),
    includes: [
      "classes",
      "class start dates",
      "class end dates",
      "class days",
      "class times",
      "professors",
      "locations",
      "assignments",
      "assignment due dates",
      "assignment completion status",
      "notes",
      "all Acadence localStorage data"
    ],
    classes,
    assignments,
    localStorageSnapshot: getAcadenceStorageSnapshot()
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `acadence-full-backup-${todayDateKey()}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);

      if (!Array.isArray(backup.classes) || !Array.isArray(backup.assignments)) {
        throw new Error("Invalid backup format.");
      }

      const confirmed = confirm("Importing will replace your current Acadence data in this browser. Continue?");
      if (!confirmed) return;

      classes = backup.classes;
      assignments = backup.assignments;

      if (backup.localStorageSnapshot && typeof backup.localStorageSnapshot === "object") {
        restoreAcadenceStorageSnapshot(backup.localStorageSnapshot);
      }

      saveData();
      render();

      alert("Backup imported.");
    } catch (error) {
      alert("Could not import backup. Make sure it is a valid JSON backup file.");
    } finally {
      event.target.value = "";
    }
  };

  reader.readAsText(file);
}

function getAcadenceStorageSnapshot() {
  return APP_DATA_KEYS.reduce((snapshot, key) => {
    snapshot[key] = localStorage.getItem(key);
    return snapshot;
  }, {});
}

function restoreAcadenceStorageSnapshot(snapshot) {
  APP_DATA_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(snapshot, key)) {
      const value = snapshot[key];

      if (typeof value === "string") {
        localStorage.setItem(key, value);
      } else if (value === null) {
        localStorage.removeItem(key);
      }
    }
  });
}

function formatDateRange(startDate, endDate) {
  if (startDate && endDate) return `${formatDate(startDate)} - ${formatDate(endDate)}`;
  if (startDate) return `Starts ${formatDate(startDate)}`;
  if (endDate) return `Ends ${formatDate(endDate)}`;
  return "Not set";
}

function resetAllData() {
  const confirmed = confirm("Reset all classes and assignments? This cannot be undone.");
  if (!confirmed) return;

  classes = [];
  assignments = [];

  APP_DATA_KEYS.forEach((key) => localStorage.removeItem(key));

  render();
}

function roundHours(minutes) {
  const hours = Number(minutes || 0) / 60;
  return Math.round(hours * 10) / 10;
}

function capitalize(value) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
