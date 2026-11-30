const DEFAULT_SEED = {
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
      days: [
        { id: "w1-d1", date: "2026-11-10", emoji: "🎯", goal: "Define weekly workflow", notes: "", checklist: [], status: "Done", subgoals: ["Work 5 hours"], rating: 4 },
        { id: "w1-d2", date: "2026-11-11", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 },
        { id: "w1-d3", date: "2026-11-12", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 },
        { id: "w1-d4", date: "2026-11-13", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 },
        { id: "w1-d5", date: "2026-11-14", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 },
        { id: "w1-d6", date: "2026-11-15", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 },
        { id: "w1-d7", date: "2026-11-16", emoji: "📝", goal: "", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 }
      ]
    },
    {
      id: "week2",
      tabName: "week2",
      number: 2,
      title: "w2: The new standards ...",
      days: [
        { id: "w2-d1", date: "2026-11-17", emoji: "🔍", goal: "Organizing the week", notes: "", checklist: [], status: "Done", subgoals: ["Work 5 hours", "run for 3 km"], rating: 5 },
        { id: "w2-d2", date: "2026-11-18", emoji: "🔍", goal: "Standardizing projects logic by (Tauri + CEF)", notes: "", checklist: [], status: "patchy", subgoals: ["wake up at Fajer", "Work 5 hours", "run for 3 km"], rating: 3 },
        { id: "w2-d3", date: "2026-11-19", emoji: "🏗️", goal: "Build Multi Platform Template (for ufug apps)", notes: "", checklist: [], status: "Done", subgoals: ["wake up at Fajer", "Work 5 hours"], rating: 4 },
        { id: "w2-d4", date: "2026-11-20", emoji: "🔧", goal: "Work empowerment", notes: "", checklist: [], status: "Done", subgoals: ["wake up at Fajer", "Work 5 hours", "run for 10 km"], rating: 4 },
        { id: "w2-d5", date: "2026-11-21", emoji: "🔧", goal: "Devlopment in DarQuran website", notes: "", checklist: [], status: "Cancelled", subgoals: ["Work 5 hours", "300 PushUp", "Planing DarQuran"], rating: 3 },
        { id: "w2-d6", date: "2026-11-22", emoji: "🏗️", goal: "Rebuild Global-Muazzin by the new standards", notes: "", checklist: [], status: "Not started", subgoals: ["wake up at Fajer", "Work 5 hours"], rating: 0 },
        { id: "w2-d7", date: "2026-11-23", emoji: "📢", goal: "Publish Global-Muazzin", notes: "", checklist: [], status: "Not started", subgoals: [], rating: 0 }
      ]
    }
  ]
};

let schemaInitialized = false;

async function ensureSchema(db) {
  if (schemaInitialized) return;

  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS tags (
        name TEXT PRIMARY KEY,
        color TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS weeks (
        id TEXT PRIMARY KEY,
        tab_name TEXT NOT NULL,
        number INTEGER NOT NULL,
        title TEXT NOT NULL
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS days (
        id TEXT PRIMARY KEY,
        week_id TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        date TEXT NOT NULL,
        emoji TEXT NOT NULL DEFAULT '📝',
        goal TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        checklist_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'Not started',
        subgoals_json TEXT NOT NULL DEFAULT '[]',
        rating INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (week_id) REFERENCES weeks(id) ON DELETE CASCADE
      )
    `),
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_days_week_order ON days(week_id, sort_order)`)
  ]);

  const countRow = await db.prepare("SELECT COUNT(*) AS cnt FROM weeks").first();
  if (!countRow || countRow.cnt === 0) {
    await saveFullState(db, DEFAULT_SEED);
  }

  schemaInitialized = true;
}

function safeJsonParse(raw, fallback) {
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function readFullState(db) {
  const [metaRow, tagsRes, weeksRes, daysRes] = await db.batch([
    db.prepare("SELECT value FROM app_meta WHERE key = 'activeWeekId'"),
    db.prepare("SELECT name, color FROM tags"),
    db.prepare("SELECT id, tab_name, number, title FROM weeks ORDER BY number ASC"),
    db.prepare("SELECT id, week_id, sort_order, date, emoji, goal, notes, checklist_json, status, subgoals_json, rating FROM days ORDER BY sort_order ASC")
  ]);

  const tagCatalog = {};
  for (const row of tagsRes.results || []) {
    tagCatalog[row.name] = row.color;
  }

  const daysByWeek = new Map();
  for (const d of daysRes.results || []) {
    if (!daysByWeek.has(d.week_id)) {
      daysByWeek.set(d.week_id, []);
    }
    daysByWeek.get(d.week_id).push({
      id: d.id,
      date: d.date,
      emoji: d.emoji,
      goal: d.goal,
      notes: d.notes,
      checklist: safeJsonParse(d.checklist_json, []),
      status: d.status,
      subgoals: safeJsonParse(d.subgoals_json, []),
      rating: Number(d.rating) || 0
    });
  }

  const weeks = (weeksRes.results || []).map((w) => ({
    id: w.id,
    tabName: w.tab_name,
    number: Number(w.number),
    title: w.title,
    days: daysByWeek.get(w.id) || []
  }));

  const activeWeekId =
    metaRow?.results?.[0]?.value && weeks.some((w) => w.id === metaRow.results[0].value)
      ? metaRow.results[0].value
      : weeks[0]?.id || "";

  return {
    activeWeekId,
    tagCatalog,
    weeks
  };
}

async function saveFullState(db, payload) {
  const weeks = Array.isArray(payload?.weeks) ? payload.weeks : [];
  if (weeks.length === 0) {
    throw new Error("Invalid state: weeks must be a non-empty array");
  }

  const activeWeekId =
    payload.activeWeekId && weeks.some((w) => w.id === payload.activeWeekId)
      ? String(payload.activeWeekId)
      : String(weeks[0].id);

  const tagCatalog =
    payload.tagCatalog && typeof payload.tagCatalog === "object" ? payload.tagCatalog : {};

  const statements = [
    db.prepare("DELETE FROM days"),
    db.prepare("DELETE FROM weeks"),
    db.prepare("DELETE FROM tags"),
    db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('activeWeekId', ?)").bind(activeWeekId)
  ];

  for (const [name, color] of Object.entries(tagCatalog)) {
    statements.push(
      db.prepare("INSERT INTO tags (name, color) VALUES (?, ?)").bind(String(name), String(color))
    );
  }

  for (let wIdx = 0; wIdx < weeks.length; wIdx++) {
    const w = weeks[wIdx];
    const weekId = String(w.id);
    const tabName = String(w.tabName || `week${wIdx + 1}`);
    const number = typeof w.number === "number" ? w.number : wIdx + 1;
    const title = String(w.title || `w${number}: Weekly Goals`);

    statements.push(
      db
        .prepare("INSERT INTO weeks (id, tab_name, number, title) VALUES (?, ?, ?, ?)")
        .bind(weekId, tabName, number, title)
    );

    const days = Array.isArray(w.days) ? w.days : [];
    for (let dIdx = 0; dIdx < days.length; dIdx++) {
      const d = days[dIdx];
      statements.push(
        db
          .prepare(
            `INSERT INTO days
              (id, week_id, sort_order, date, emoji, goal, notes, checklist_json, status, subgoals_json, rating)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            String(d.id),
            weekId,
            dIdx,
            String(d.date || ""),
            String(d.emoji || "📝"),
            String(d.goal || ""),
            String(d.notes || ""),
            JSON.stringify(Array.isArray(d.checklist) ? d.checklist : []),
            String(d.status || "Not started"),
            JSON.stringify(Array.isArray(d.subgoals) ? d.subgoals : []),
            typeof d.rating === "number" ? d.rating : 0
          )
      );
    }
  }

  await db.batch(statements);
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      if (!env.DB) {
        return jsonResponse({ error: "D1 database binding 'DB' is not configured." }, 500);
      }

      try {
        await ensureSchema(env.DB);

        if (url.pathname === "/api/health" && request.method === "GET") {
          return jsonResponse({ ok: true });
        }

        if (url.pathname === "/api/state" && request.method === "GET") {
          const state = await readFullState(env.DB);
          return jsonResponse(state);
        }

        if (url.pathname === "/api/state" && request.method === "PUT") {
          const body = await request.json();
          await saveFullState(env.DB, body);
          return jsonResponse({ ok: true });
        }

        return jsonResponse({ error: "Not found" }, 404);
      } catch (err) {
        return jsonResponse({ error: err?.message || "Internal server error" }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};