const STORAGE_KEY = "weekly_works_data_v1";
const THEME_KEY = "weekly_works_theme";
const API_STATE_URL = "/api/state";

const STATUSES = ["Done", "In progress", "patchy", "Not started", "Cancelled"];
const EMOJIS = ["🔍", "🏗️", "🔧", "📢", "📝", "🚀", "💡", "✅", "📚", "⚡", "🎯", "💻"];
const TAG_COLORS = ["amber", "blue", "purple", "pink", "coral", "brown", "green"];

const DEFAULT_DATA = {
  activeWeekId: "week2",
  tagCatalog: {
    "Work 5 hours": "amber",
    "run for 3 km": "blue",
    "wake up at Fajer": "purple",
    "run for 10 km": "coral",
    "300 PushUp": "pink",
    "Planing DarQuran": "brown"
  },
  weeks: [
    {
      id: "week1",
      tabName: "week1",
      number: 1,
      title: "w1: Foundation & Setup",
      days: createSevenDays("2026-11-10").map((d, idx) => ({
        ...d,
        emoji: idx === 0 ? "🎯" : "📝",
        goal: idx === 0 ? "Define weekly workflow" : "",
        notes: "",
        checklist: [],
        status: idx === 0 ? "Done" : "Not started",
        subgoals: idx === 0 ? ["Work 5 hours"] : [],
        rating: idx === 0 ? 4 : 0
      }))
    },
    {
      id: "week2",
      tabName: "week2",
      number: 2,
      title: "w2: The new standards ...",
      days: [
        {
          id: "w2-d1",
          date: "2026-11-17",
          emoji: "🔍",
          goal: "Organizing the week",
          notes: "",
          checklist: [],
          status: "Done",
          subgoals: ["Work 5 hours", "run for 3 km"],
          rating: 5
        },
        {
          id: "w2-d2",
          date: "2026-11-18",
          emoji: "🔍",
          goal: "Standardizing projects logic by (Tauri + CEF)",
          notes: "",
          checklist: [],
          status: "patchy",
          subgoals: ["wake up at Fajer", "Work 5 hours", "run for 3 km"],
          rating: 3
        },
        {
          id: "w2-d3",
          date: "2026-11-19",
          emoji: "🏗️",
          goal: "Build Multi Platform Template (for ufug apps)",
          notes: "",
          checklist: [],
          status: "Done",
          subgoals: ["wake up at Fajer", "Work 5 hours"],
          rating: 4
        },
        {
          id: "w2-d4",
          date: "2026-11-20",
          emoji: "🔧",
          goal: "Work empowerment",
          notes: "",
          checklist: [],
          status: "Done",
          subgoals: ["wake up at Fajer", "Work 5 hours", "run for 10 km"],
          rating: 4
        },
        {
          id: "w2-d5",
          date: "2026-11-21",
          emoji: "🔧",
          goal: "Devlopment in DarQuran website",
          notes: "",
          checklist: [],
          status: "Cancelled",
          subgoals: ["Work 5 hours", "300 PushUp", "Planing DarQuran"],
          rating: 3
        },
        {
          id: "w2-d6",
          date: "2026-11-22",
          emoji: "🏗️",
          goal: "Rebuild Global-Muazzin by the new standards",
          notes: "",
          checklist: [],
          status: "Not started",
          subgoals: ["wake up at Fajer", "Work 5 hours"],
          rating: 0
        },
        {
          id: "w2-d7",
          date: "2026-11-23",
          emoji: "📢",
          goal: "Publish Global-Muazzin",
          notes: "",
          checklist: [],
          status: "Not started",
          subgoals: [],
          rating: 0
        }
      ]
    }
  ]
};

function createSevenDays(startDateStr) {
  const days = [];
  const base = parseISODate(startDateStr);
  for (let i = 0; i < 7; i++) {
    const dt = new Date(base);
    dt.setDate(base.getDate() + i);
    days.push({
      id: `day-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      date: toISODate(dt),
      emoji: "📝",
      goal: "",
      notes: "",
      checklist: [],
      status: "Not started",
      subgoals: [],
      rating: 0
    });
  }
  return days;
}

function parseISODate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toISODate(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(isoStr) {
  if (!isoStr) return "Pick date";
  const dt = parseISODate(isoStr);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.weeks) || parsed.weeks.length === 0) {
      return structuredClone(DEFAULT_DATA);
    }
    return parsed;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

let state = loadState();
let selectedSubgoalColor = "amber";
let activeNotesDay = null;
let syncTimer = null;

async function syncStateToServer() {
  try {
    await fetch(API_STATE_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state),
      keepalive: true
    });
  } catch {
    // Local cache remains in localStorage if offline
  }
}

function scheduleServerSync() {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    syncStateToServer();
  }, 300);
}

function saveState(immediate = false) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (immediate) {
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    syncStateToServer();
  } else {
    scheduleServerSync();
  }
}

async function hydrateFromServer() {
  try {
    const res = await fetch(API_STATE_URL, { cache: "no-store" });
    if (!res.ok) return;
    const remote = await res.json();
    if (remote && Array.isArray(remote.weeks) && remote.weeks.length > 0) {
      state = remote;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      render();
    }
  } catch {
    // Fallback to localStorage state
  }
}

function getActiveWeek() {
  return state.weeks.find((w) => w.id === state.activeWeekId) || state.weeks[0];
}

// Theme
const themeToggleBtn = document.getElementById("themeToggleBtn");
const themeIconSun = document.getElementById("themeIconSun");
const themeIconMoon = document.getElementById("themeIconMoon");

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  themeIconSun.hidden = !isDark;
  themeIconMoon.hidden = isDark;
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

applyTheme(localStorage.getItem(THEME_KEY) || "light");

themeToggleBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

// DOM Refs
const weekBadgeEl = document.getElementById("weekBadge");
const weekTitleInput = document.getElementById("weekTitleInput");
const tabsBarEl = document.getElementById("tabsBar");
const tableBodyEl = document.getElementById("tableBody");
const searchWrap = document.getElementById("searchWrap");
const searchToggleBtn = document.getElementById("searchToggleBtn");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const exportBtn = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");
const deleteWeekBtn = document.getElementById("deleteWeekBtn");
const newWeekBtn = document.getElementById("newWeekBtn");

const weekModal = document.getElementById("weekModal");
const newWeekTitleInput = document.getElementById("newWeekTitle");
const newWeekStartDateInput = document.getElementById("newWeekStartDate");
const cancelWeekModalBtn = document.getElementById("cancelWeekModalBtn");
const confirmWeekModalBtn = document.getElementById("confirmWeekModalBtn");

const notesModal = document.getElementById("notesModal");
const notesDateBadge = document.getElementById("notesDateBadge");
const notesEmoji = document.getElementById("notesEmoji");
const notesGoalTitle = document.getElementById("notesGoalTitle");
const notesBoldBtn = document.getElementById("notesBoldBtn");
const notesAddCheckBtn = document.getElementById("notesAddCheckBtn");
const notesEditor = document.getElementById("notesEditor");
const notesChecklist = document.getElementById("notesChecklist");
const closeNotesBtn = document.getElementById("closeNotesBtn");

const emojiPopover = document.getElementById("emojiPopover");
const statusPopover = document.getElementById("statusPopover");
const subgoalPopover = document.getElementById("subgoalPopover");

function closePopovers() {
  emojiPopover.hidden = true;
  statusPopover.hidden = true;
  subgoalPopover.hidden = true;
}

function positionPopover(popover, anchorEl) {
  const rect = anchorEl.getBoundingClientRect();
  popover.hidden = false;
  const popRect = popover.getBoundingClientRect();
  let left = rect.left;
  let top = rect.bottom + 4;
  if (left + popRect.width > window.innerWidth - 12) {
    left = window.innerWidth - popRect.width - 12;
  }
  if (top + popRect.height > window.innerHeight - 12) {
    top = rect.top - popRect.height - 4;
  }
  popover.style.left = `${Math.max(8, left)}px`;
  popover.style.top = `${Math.max(8, top)}px`;
}

function renderTabs() {
  tabsBarEl.innerHTML = "";
  const activeWeek = getActiveWeek();

  state.weeks.forEach((week) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `week-tab ${week.id === activeWeek.id ? "active" : ""}`;
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="4" width="18" height="16" rx="2"></rect>
        <line x1="3" y1="10" x2="21" y2="10"></line>
        <line x1="9" y1="10" x2="9" y2="20"></line>
      </svg>
      <span>${escapeHtml(week.tabName)}</span>
    `;
    btn.addEventListener("click", () => {
      state.activeWeekId = week.id;
      saveState();
      render();
    });
    tabsBarEl.appendChild(btn);
  });

  const addTabBtn = document.createElement("button");
  addTabBtn.type = "button";
  addTabBtn.className = "add-tab-btn";
  addTabBtn.title = "Add new week";
  addTabBtn.textContent = "+";
  addTabBtn.addEventListener("click", openNewWeekModal);
  tabsBarEl.appendChild(addTabBtn);
}

function dayHasDetails(day) {
  const hasNotes = Boolean(day.notes && day.notes.replace(/<[^>]*>/g, "").trim());
  const hasChecklist = Array.isArray(day.checklist) && day.checklist.length > 0;
  return hasNotes || hasChecklist;
}

function renderTable() {
  const activeWeek = getActiveWeek();
  weekBadgeEl.textContent = activeWeek.number;
  weekTitleInput.value = activeWeek.title;

  const todayISO = toISODate(new Date());
  const query = searchInput.value.trim().toLowerCase();
  const statusVal = statusFilter.value;

  tableBodyEl.innerHTML = "";

  const filteredDays = activeWeek.days.filter((day) => {
    const matchesStatus = statusVal === "all" || day.status === statusVal;
    const matchesQuery =
      !query ||
      day.goal.toLowerCase().includes(query) ||
      day.subgoals.some((s) => s.toLowerCase().includes(query)) ||
      formatDisplayDate(day.date).toLowerCase().includes(query);
    return matchesStatus && matchesQuery;
  });

  filteredDays.forEach((day) => {
    const tr = document.createElement("tr");
    const isToday = day.date === todayISO;
    if (isToday) tr.classList.add("is-today");

    // 1. Date
    const tdDate = document.createElement("td");
    const dateWrap = document.createElement("div");
    dateWrap.className = "date-cell-wrap";

    const dateBtn = document.createElement("button");
    dateBtn.type = "button";
    dateBtn.className = "date-btn";
    dateBtn.textContent = formatDisplayDate(day.date);
    dateBtn.title = day.date;
    dateBtn.addEventListener("click", () => {
      const input = document.createElement("input");
      input.type = "date";
      input.className = "date-input-inline";
      input.value = day.date;
      tdDate.replaceChildren(input);
      input.focus();
      const commit = () => {
        if (input.value) {
          day.date = input.value;
          saveState();
        }
        renderTable();
      };
      input.addEventListener("blur", commit);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") renderTable();
      });
    });

    dateWrap.appendChild(dateBtn);
    if (isToday) {
      const todayBadge = document.createElement("span");
      todayBadge.className = "today-badge";
      todayBadge.textContent = "Today";
      dateWrap.appendChild(todayBadge);
    }
    tdDate.appendChild(dateWrap);

    // 2. Goal of work
    const tdGoal = document.createElement("td");
    const goalWrap = document.createElement("div");
    goalWrap.className = "goal-cell";

    const emojiBtn = document.createElement("button");
    emojiBtn.type = "button";
    emojiBtn.className = "emoji-btn";
    emojiBtn.textContent = day.emoji || "📝";
    emojiBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openEmojiPopover(emojiBtn, day);
    });

    const goalInput = document.createElement("input");
    goalInput.type = "text";
    goalInput.className = "goal-input";
    goalInput.value = day.goal;
    goalInput.placeholder = "Write daily goal...";
    goalInput.addEventListener("input", () => {
      day.goal = goalInput.value;
      saveState();
    });

    const notesBtn = document.createElement("button");
    notesBtn.type = "button";
    notesBtn.className = `notes-open-btn ${dayHasDetails(day) ? "has-notes" : ""}`;
    notesBtn.title = "Open goal details & checklist";
    notesBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="8" y1="13" x2="16" y2="13"></line>
        <line x1="8" y1="17" x2="13" y2="17"></line>
      </svg>
    `;
    notesBtn.addEventListener("click", () => openNotesModal(day));

    goalWrap.appendChild(emojiBtn);
    goalWrap.appendChild(goalInput);
    goalWrap.appendChild(notesBtn);
    tdGoal.appendChild(goalWrap);

    // 3. Status
    const tdStatus = document.createElement("td");
    const statusKey = day.status.replace(/\s+/g, "");
    const statusBtn = document.createElement("button");
    statusBtn.type = "button";
    statusBtn.className = `status-pill status-${statusKey}`;
    statusBtn.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(day.status)}</span>`;
    statusBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openStatusPopover(statusBtn, day);
    });
    tdStatus.appendChild(statusBtn);

    // 4. Subgoals
    const tdSubgoals = document.createElement("td");
    const subWrap = document.createElement("div");
    subWrap.className = "subgoals-wrap";
    subWrap.addEventListener("click", (e) => {
      if (e.target.closest(".subgoal-remove")) return;
      e.stopPropagation();
      openSubgoalPopover(subWrap, day);
    });

    day.subgoals.forEach((tag, idx) => {
      const color = state.tagCatalog[tag] || TAG_COLORS[tag.length % TAG_COLORS.length];
      const chip = document.createElement("span");
      chip.className = `subgoal-chip tag-${color}`;
      chip.innerHTML = `<span>${escapeHtml(tag)}</span><button type="button" class="subgoal-remove" title="Remove">&times;</button>`;
      chip.querySelector(".subgoal-remove").addEventListener("click", (e) => {
        e.stopPropagation();
        day.subgoals.splice(idx, 1);
        saveState();
        renderTable();
      });
      subWrap.appendChild(chip);
    });
    tdSubgoals.appendChild(subWrap);

    // 5. Day rating
    const tdRating = document.createElement("td");
    const ratingTier = day.rating >= 4 ? "high" : day.rating >= 1 ? "mid" : "empty";
    const ratingPill = document.createElement("div");
    ratingPill.className = `rating-pill ${ratingTier}`;

    for (let s = 1; s <= 5; s++) {
      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = `star-btn ${s <= day.rating ? "filled" : ""}`;
      starBtn.textContent = "★";
      starBtn.title = `${s} star${s > 1 ? "s" : ""}`;
      starBtn.addEventListener("click", () => {
        day.rating = day.rating === s ? 0 : s;
        saveState();
        renderTable();
      });
      ratingPill.appendChild(starBtn);
    }
    tdRating.appendChild(ratingPill);

    tr.append(tdDate, tdGoal, tdStatus, tdSubgoals, tdRating);
    tableBodyEl.appendChild(tr);
  });
}

function openEmojiPopover(anchor, day) {
  closePopovers();
  const grid = document.createElement("div");
  grid.className = "emoji-grid";
  EMOJIS.forEach((em) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "emoji-option";
    btn.textContent = em;
    btn.addEventListener("click", () => {
      day.emoji = em;
      saveState();
      closePopovers();
      renderTable();
    });
    grid.appendChild(btn);
  });
  emojiPopover.replaceChildren(grid);
  positionPopover(emojiPopover, anchor);
}

function openStatusPopover(anchor, day) {
  closePopovers();
  const frag = document.createDocumentFragment();
  STATUSES.forEach((st) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "status-option";
    const key = st.replace(/\s+/g, "");
    btn.innerHTML = `<span class="status-pill status-${key}"><span class="status-dot"></span><span>${escapeHtml(st)}</span></span>`;
    btn.addEventListener("click", () => {
      day.status = st;
      saveState();
      closePopovers();
      renderTable();
    });
    frag.appendChild(btn);
  });
  statusPopover.replaceChildren(frag);
  positionPopover(statusPopover, anchor);
}

function openSubgoalPopover(anchor, day) {
  closePopovers();
  subgoalPopover.innerHTML = `
    <div class="subgoal-input-row">
      <input type="text" class="subgoal-text-input" id="newSubgoalInput" placeholder="Add subgoal..." />
      <button type="button" class="primary-btn" id="addSubgoalConfirm">Add</button>
    </div>
    <div class="color-dots" id="colorDots"></div>
    <div class="subgoal-suggestions" id="subgoalSuggestions"></div>
  `;

  const dotsEl = subgoalPopover.querySelector("#colorDots");
  TAG_COLORS.forEach((c) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `color-dot-btn tag-${c} ${selectedSubgoalColor === c ? "selected" : ""}`;
    dot.title = c;
    dot.addEventListener("click", () => {
      selectedSubgoalColor = c;
      dotsEl.querySelectorAll(".color-dot-btn").forEach((b) => b.classList.remove("selected"));
      dot.classList.add("selected");
    });
    dotsEl.appendChild(dot);
  });

  const input = subgoalPopover.querySelector("#newSubgoalInput");
  const addBtn = subgoalPopover.querySelector("#addSubgoalConfirm");
  const suggestionsEl = subgoalPopover.querySelector("#subgoalSuggestions");

  const addTag = (name, colorOverride) => {
    const clean = name.trim();
    if (!clean) return;
    if (!state.tagCatalog[clean]) {
      state.tagCatalog[clean] = colorOverride || selectedSubgoalColor;
    }
    if (!day.subgoals.includes(clean)) {
      day.subgoals.push(clean);
      saveState();
      renderTable();
    }
    input.value = "";
    renderSuggestions();
  };

  const renderSuggestions = () => {
    suggestionsEl.innerHTML = "";
    Object.entries(state.tagCatalog).forEach(([tag, color]) => {
      if (day.subgoals.includes(tag)) return;
      const item = document.createElement("div");
      item.className = `suggestion-item subgoal-chip tag-${color}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "suggestion-btn";
      btn.textContent = tag;
      btn.addEventListener("click", () => addTag(tag, color));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "suggestion-delete-btn";
      delBtn.title = "Delete saved subgoal";
      delBtn.innerHTML = "&times;";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        delete state.tagCatalog[tag];
        saveState();
        renderSuggestions();
      });

      item.append(btn, delBtn);
      suggestionsEl.appendChild(item);
    });
  };

  addBtn.addEventListener("click", () => addTag(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTag(input.value);
    if (e.key === "Escape") closePopovers();
  });

  renderSuggestions();
  positionPopover(subgoalPopover, anchor);
  input.focus();
}

// Notes Modal (Bold + Simple Checklist)
function renderNotesChecklist() {
  if (!activeNotesDay) return;
  if (!Array.isArray(activeNotesDay.checklist)) activeNotesDay.checklist = [];
  notesChecklist.innerHTML = "";

  activeNotesDay.checklist.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "checklist-row";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "checklist-checkbox";
    cb.checked = Boolean(item.done);
    cb.addEventListener("change", () => {
      item.done = cb.checked;
      saveState();
      renderNotesChecklist();
    });

    const input = document.createElement("input");
    input.type = "text";
    input.className = `checklist-input ${item.done ? "done" : ""}`;
    input.value = item.text || "";
    input.placeholder = "Checklist item...";
    input.addEventListener("input", () => {
      item.text = input.value;
      saveState();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addChecklistItem();
      }
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "checklist-remove";
    del.innerHTML = "&times;";
    del.title = "Remove item";
    del.addEventListener("click", () => {
      activeNotesDay.checklist.splice(idx, 1);
      saveState();
      renderNotesChecklist();
    });

    row.append(cb, input, del);
    notesChecklist.appendChild(row);
  });
}

function addChecklistItem() {
  if (!activeNotesDay) return;
  if (!Array.isArray(activeNotesDay.checklist)) activeNotesDay.checklist = [];
  activeNotesDay.checklist.push({ text: "", done: false });
  saveState();
  renderNotesChecklist();
  const inputs = notesChecklist.querySelectorAll(".checklist-input");
  if (inputs.length > 0) inputs[inputs.length - 1].focus();
}

function openNotesModal(day) {
  closePopovers();
  activeNotesDay = day;
  notesDateBadge.textContent = `${formatDisplayDate(day.date)} (${day.date})`;
  notesEmoji.textContent = day.emoji || "📝";
  notesGoalTitle.value = day.goal || "";
  notesEditor.innerHTML = day.notes || "";
  renderNotesChecklist();
  notesModal.hidden = false;
  notesEditor.focus();
}

function closeNotesModal() {
  notesModal.hidden = true;
  activeNotesDay = null;
  renderTable();
}

function openNewWeekModal() {
  closePopovers();
  const nextNum = state.weeks.length + 1;
  const lastWeek = state.weeks[state.weeks.length - 1];
  let suggestedDate = toISODate(new Date());

  if (lastWeek && lastWeek.days.length > 0) {
    const lastDay = lastWeek.days[lastWeek.days.length - 1].date;
    const dt = parseISODate(lastDay);
    dt.setDate(dt.getDate() + 1);
    suggestedDate = toISODate(dt);
  }

  newWeekTitleInput.value = `w${nextNum}: Weekly Goals`;
  newWeekStartDateInput.value = suggestedDate;
  weekModal.hidden = false;
  newWeekTitleInput.focus();
}

function createNewWeek() {
  const nextNum = state.weeks.length + 1;
  const title = newWeekTitleInput.value.trim() || `w${nextNum}: Weekly Goals`;
  const startDate = newWeekStartDateInput.value || toISODate(new Date());
  const id = `week-${Date.now()}`;

  state.weeks.push({
    id,
    tabName: `week${nextNum}`,
    number: nextNum,
    title,
    days: createSevenDays(startDate)
  });
  state.activeWeekId = id;
  saveState(true);
  weekModal.hidden = true;
  render();
}

function normalizeImportedData(parsed) {
  const rawWeeks = Array.isArray(parsed) ? parsed : parsed?.weeks;
  if (!Array.isArray(rawWeeks) || rawWeeks.length === 0) return null;

  const weeks = rawWeeks.map((w, idx) => ({
    id: w.id || `week-${Date.now()}-${idx}`,
    tabName: w.tabName || `week${idx + 1}`,
    number: typeof w.number === "number" ? w.number : idx + 1,
    title: w.title || `w${idx + 1}: Weekly Goals`,
    days: Array.isArray(w.days)
      ? w.days.map((d, dIdx) => ({
          id: d.id || `day-${Date.now()}-${idx}-${dIdx}`,
          date: d.date || toISODate(new Date()),
          emoji: d.emoji || "📝",
          goal: d.goal || "",
          notes: typeof d.notes === "string" ? d.notes : "",
          checklist: Array.isArray(d.checklist) ? d.checklist : [],
          status: STATUSES.includes(d.status) ? d.status : "Not started",
          subgoals: Array.isArray(d.subgoals) ? d.subgoals : [],
          rating: typeof d.rating === "number" ? d.rating : 0
        }))
      : []
  }));

  const mergedCatalog = {
    ...state.tagCatalog,
    ...(parsed && typeof parsed.tagCatalog === "object" ? parsed.tagCatalog : {})
  };

  const activeWeekId =
    parsed?.activeWeekId && weeks.some((w) => w.id === parsed.activeWeekId)
      ? parsed.activeWeekId
      : weeks[0].id;

  return {
    activeWeekId,
    tagCatalog: mergedCatalog,
    weeks
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function render() {
  renderTabs();
  renderTable();
}

// Event Listeners
weekTitleInput.addEventListener("input", () => {
  const week = getActiveWeek();
  week.title = weekTitleInput.value;
  saveState();
});

searchToggleBtn.addEventListener("click", () => {
  searchWrap.classList.toggle("open");
  if (searchWrap.classList.contains("open")) {
    searchInput.focus();
  } else {
    searchInput.value = "";
    renderTable();
  }
});

searchInput.addEventListener("input", renderTable);
statusFilter.addEventListener("change", renderTable);

newWeekBtn.addEventListener("click", openNewWeekModal);
cancelWeekModalBtn.addEventListener("click", () => {
  weekModal.hidden = true;
});
confirmWeekModalBtn.addEventListener("click", createNewWeek);

notesGoalTitle.addEventListener("input", () => {
  if (!activeNotesDay) return;
  activeNotesDay.goal = notesGoalTitle.value;
  saveState();
});

notesEditor.addEventListener("input", () => {
  if (!activeNotesDay) return;
  activeNotesDay.notes = notesEditor.innerHTML;
  saveState();
});

notesBoldBtn.addEventListener("mousedown", (e) => {
  e.preventDefault();
  notesEditor.focus();
  document.execCommand("bold", false, null);
  if (activeNotesDay) {
    activeNotesDay.notes = notesEditor.innerHTML;
    saveState();
  }
});

notesAddCheckBtn.addEventListener("click", addChecklistItem);
closeNotesBtn.addEventListener("click", closeNotesModal);

notesModal.addEventListener("click", (e) => {
  if (e.target === notesModal) closeNotesModal();
});

deleteWeekBtn.addEventListener("click", () => {
  if (state.weeks.length <= 1) {
    alert("You must keep at least one week.");
    return;
  }
  const active = getActiveWeek();
  if (!confirm(`Delete "${active.tabName}"?`)) return;
  state.weeks = state.weeks.filter((w) => w.id !== active.id);
  state.weeks.forEach((w, idx) => {
    w.number = idx + 1;
    w.tabName = `week${idx + 1}`;
  });
  state.activeWeekId = state.weeks[state.weeks.length - 1].id;
  saveState(true);
  render();
});

exportBtn.addEventListener("click", () => {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    activeWeekId: state.activeWeekId,
    tagCatalog: state.tagCatalog,
    weeks: state.weeks
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `weekly-works-all-weeks-${toISODate(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

importInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const normalized = normalizeImportedData(parsed);
      if (!normalized) {
        alert("Invalid backup file.");
        return;
      }
      state = normalized;
      saveState(true);
      render();
    } catch {
      alert("Could not parse JSON file.");
    }
  };
  reader.readAsText(file);
  importInput.value = "";
});

document.addEventListener("click", (e) => {
  if (
    !e.target.closest(".popover") &&
    !e.target.closest(".emoji-btn") &&
    !e.target.closest(".status-pill") &&
    !e.target.closest(".subgoals-wrap")
  ) {
    closePopovers();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closePopovers();
    if (!weekModal.hidden) weekModal.hidden = true;
    if (!notesModal.hidden) closeNotesModal();
  }
});

weekModal.addEventListener("click", (e) => {
  if (e.target === weekModal) weekModal.hidden = true;
});

render();
hydrateFromServer();