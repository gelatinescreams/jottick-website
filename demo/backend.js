import { encryptContent } from "../panel/lib.js";

const uid = () => crypto.randomUUID();
const iid = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);
const nowIso = () => new Date().toISOString();
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return ymd(d);
};
const ago = (hours) => new Date(Date.now() - hours * 3600000).toISOString();

class DemoError extends Error {}
const fail = (message) => {
  throw new DemoError(message);
};

const NOTIFIERS = [
  { service: "notify.mobile_app_demo_phone", name: "Demo Phone", mobile: true },
  { service: "notify.mobile_app_kitchen_tablet", name: "Kitchen Tablet", mobile: true },
];

const DEFAULT_SETTINGS = {
  points_enabled: true,
  points_show_on_lists: true,
  points_show_on_tasks: true,
  points_allow_self_claim: true,
  points_show_leaderboard: true,
  points_show_history: true,
  points_default_list_item: 0,
  points_default_task_item: 0,
  calendar_week_start: "sunday",
};
for (const [key, color, show] of [
  ["note_created", "#9CCAEB", true], ["note_edited", "#6BA5D4", true], ["note_reminder", "#F7A700", true],
  ["list_created", "#99C66D", true], ["list_edited", "#7AAD52", true], ["list_due", "#10B981", true],
  ["task_created", "#8B5CF6", true], ["task_edited", "#7C3AED", true], ["task_due", "#F9E900", true],
  ["overdue", "#EF4444", true], ["completed", "#6B7280", false], ["imported", "#8B5CF6", true],
]) {
  DEFAULT_SETTINGS[`calendar_show_${key}`] = show;
  DEFAULT_SETTINGS[`calendar_color_${key}`] = color;
}

function item(text, extra = {}) {
  return { id: iid(), text, completed: false, children: [], createdAt: nowIso(), ...extra };
}

function task(text, status = "todo", extra = {}) {
  return { id: iid(), text, status, children: [], createdAt: nowIso(), ...extra };
}

export class DemoBackend {
  constructor() {
    this.listeners = new Set();
    this.media = new Map();
    this.ics = new Map();
    this.onNotify = () => {};
    this.onOpen = () => {};
    this.onSnooze = () => {};
    this.data = null;
  }

  async seed() {
    const you = "you";
    const alex = "alex";
    const sam = "sam";
    const groceries = uid();
    const chores = uid();
    const project = uid();
    const weekend = uid();
    const welcome = uid();
    const locked = await encryptContent("<!--MD-->## You found it\nThe password was **demo**. Locked notes are encrypted in your browser, so not even Home Assistant can read them.", "demo");
    this.data = {
      notes: [
        { id: welcome, title: "Welcome to the JotTick 2.0 demo 👋", content: "<!--MD-->This is the real JotTick sidebar page running in your browser. Nothing is saved, so click everything.\n\n- **⋮** opens everything you can do with a thing\n- **＋** at the top makes lists, task lists and notes from templates\n- Drag items and board cards around\n\n[Get JotTick on GitHub](https://github.com/gelatinescreams/JotTick)", createdAt: ago(1), updatedAt: ago(1), images: [] },
        { id: uid(), title: "Looking for JotTick without Home Assistant?", content: "<!--MD-->Looking for a standalone version without needing Home Assistant? It is right here [jotty.page](https://jotty.page/) and it is the inspiration for this one. Otherwise, enjoy JotTick :)", createdAt: ago(2), updatedAt: ago(2), images: [] },
        { id: uid(), title: "Password protected 🔒", content: locked, createdAt: ago(3), updatedAt: ago(3), images: [] },
        { id: uid(), title: "Meal Plan", content: "<!--MD-->- [x] Monday: tacos\n- [ ] Tuesday: pasta\n- [ ] Wednesday: soup\n- [ ] Thursday: leftovers", createdAt: ago(30), updatedAt: ago(5), images: [] },
      ],
      checklists: [
        {
          id: groceries, title: "Groceries", type: "simple", createdAt: ago(72), updatedAt: ago(1),
          items: [
            item("Milk", { completed: true, completedAt: ago(2), points: 5, points_claimed: true, points_claimed_by: alex, points_claimed_at: ago(2) }),
            item("Eggs", { dueDate: day(0) }),
            item("Bread", { dueDate: day(-1), assigned_to: sam, points: 10 }),
            item("Fruit", { children: [item("Apples"), item("Bananas", { completed: true, completedAt: ago(4) })] }),
            item("Coffee", { points: 5 }),
          ],
        },
        {
          id: chores, title: "Daily Routine", type: "simple", createdAt: ago(140), updatedAt: ago(3),
          items: [
            item("Make the bed", { completed: true, completedAt: ago(3), points: 10, assigned_to: alex, points_claimed: true, points_claimed_by: alex }),
            item("Pack school bags", { assigned_to: sam, points: 15 }),
            item("Feed the cat", { points: 5 }),
            item("Water the plants", { dueDate: day(2), dueTime: "18:00" }),
          ],
        },
      ],
      tasks: [
        {
          id: project, title: "Home Assistant Project", createdAt: ago(190), updatedAt: ago(6),
          statuses: [
            { id: "todo", label: "To Do", color: "#6b7280", order: 0 },
            { id: "in_progress", label: "In Progress", color: "#3b82f6", order: 1 },
            { id: "review", label: "Review", color: "#f59e0b", order: 2 },
            { id: "completed", label: "Completed", color: "#10b981", order: 3 },
          ],
          items: [
            task("Add motion sensors", "in_progress", { children: [task("Hallway", "completed", { completedAt: ago(20) }), task("Garage")], dueDate: day(3), points: 20 }),
            task("Set up the dashboard", "review", { assigned_to: you }),
            task("Back up the config", "todo", { dueDate: day(-2) }),
            task("Install JotTick", "completed", { completedAt: ago(30), points: 50, points_claimed: true, points_claimed_by: you }),
          ],
        },
        {
          id: weekend, title: "Weekend Chores", createdAt: ago(48), updatedAt: ago(8),
          statuses: [
            { id: "todo", label: "To Do", color: "#6b7280", order: 0 },
            { id: "in_progress", label: "In Progress", color: "#3b82f6", order: 1 },
            { id: "completed", label: "Completed", color: "#10b981", order: 2 },
          ],
          items: [task("Mow the lawn", "todo", { assigned_to: alex, points: 25 }), task("Clean the garage", "in_progress"), task("Wash the car", "completed", { completedAt: ago(10) })],
        },
      ],
      ical_sources: [{ id: "family", name: "Family Calendar", url: "https://calendar.example.com/...", auto_refresh: true, last_refresh: ago(1), event_count: 3 }],
      imported_events: [
        { id: "e1", title: "Team meeting", date: day(1), time: "10:00", all_day: false, source: "Family Calendar" },
        { id: "e2", title: "Doctor appointment", date: day(4), time: "14:30", all_day: false, source: "Family Calendar" },
        { id: "e3", title: "School holiday", date: day(7), end_date: day(9), all_day: true, source: "Family Calendar" },
      ],
      points_users: {
        [you]: { id: you, name: "You", points: 120, lifetime_points: 170, linked_ha_user: "demo" },
        [alex]: { id: alex, name: "Alex", points: 85, lifetime_points: 140 },
        [sam]: { id: sam, name: "Sam", points: 40, lifetime_points: 40 },
      },
      points_history: [
        { id: "h1", user_id: you, user_name: "You", amount: 50, reason: "Completed: Install JotTick", type: "claim", timestamp: ago(30) },
        { id: "h2", user_id: alex, user_name: "Alex", amount: 10, reason: "Completed: Make the bed", type: "claim", timestamp: ago(3) },
        { id: "h3", user_id: alex, user_name: "Alex", amount: 5, reason: "Completed: Milk", type: "claim", timestamp: ago(2) },
        { id: "h4", user_id: you, user_name: "You", amount: -50, reason: "Redeemed: Movie night pick", type: "redemption", timestamp: ago(1) },
      ],
      points_prizes: [
        { id: "p1", name: "Movie night pick", description: "You choose the movie", cost: 50, quantity: -1, redeemed_count: 1 },
        { id: "p2", name: "Ice cream trip", description: "Two scoops", cost: 100, quantity: 3, redeemed_count: 0 },
        { id: "p3", name: "Extra screen time", description: "30 minutes", cost: 75, quantity: 0, redeemed_count: 0 },
      ],
      points_admins: [you],
      achievements: [
        { id: "a1", name: "First 100", description: "Earn 100 points", points_threshold: 100 },
        { id: "a2", name: "Helper", description: "Given by hand", points_threshold: 0 },
      ],
      user_achievements: { [you]: [{ achievement_id: "a1", awarded_at: ago(20), awarded_by: "auto" }], [alex]: [{ achievement_id: "a1", awarded_at: ago(5), awarded_by: "auto" }, { achievement_id: "a2", awarded_at: ago(4), awarded_by: "You" }] },
      reminders: { [groceries]: { targets: "notify.mobile_app_demo_phone", interval: "2 hours", days: "every_day", start: "00:00", end: "23:59", type: "checklist", custom_title: "", custom_message: "", last_sent: "" } },
      recurring: { [chores]: { type: "checklist", days: "weekdays", reset_times: ["06:00"], monthly_day: 1, yearly_month: 1, yearly_day: 1 } },
      scheduled_notes: { s1: { note_id: welcome, title: "Welcome to the JotTick 2.0 demo 👋", message: "Hello from the demo", targets: "notify.mobile_app_demo_phone", scheduled_time: new Date(Date.now() + 2 * 3600000).toISOString(), auto_delete: false } },
      user_devices: { demo: { name: "Demo User", device: "notify.mobile_app_demo_phone" } },
      aliases: { mom: "notify.mobile_app_demo_phone", kitchen: "notify.mobile_app_kitchen_tablet" },
      settings: { ...DEFAULT_SETTINGS },
    };
    setTimeout(() => this.tick(), 12000);
    setInterval(() => this.tick(), 15000);
  }

  snapshot() {
    return JSON.parse(JSON.stringify({
      version: "2.0.0 demo",
      user: { id: "demo", name: "Demo User", is_admin: true, is_points_admin: true, points_user: Object.values(this.data.points_users).find((u) => u.linked_ha_user === "demo")?.id || null },
      ...this.data,
      points_history: this.data.points_history.slice(-300),
      self_claim: this.data.settings.points_allow_self_claim,
      legacy: {},
    }));
  }

  subscribe(cb) {
    this.listeners.add(cb);
    cb(this.snapshot());
    return () => this.listeners.delete(cb);
  }

  changed() {
    const snap = this.snapshot();
    for (const cb of this.listeners) cb(snap);
  }

  parent(kind, id) {
    const list = kind === "task" ? this.data.tasks : this.data.checklists;
    const found = list.find((p) => p.id === id);
    if (!found) fail(`${kind === "task" ? "Task list" : "List"} not found`);
    return found;
  }

  find(items, id, siblings = null) {
    for (const [i, it] of items.entries()) {
      if (it.id === id) return { item: it, siblings: items, index: i };
      const deeper = this.find(it.children || [], id);
      if (deeper) return deeper;
    }
    return null;
  }

  itemOf(kind, parentId, itemId) {
    const parent = this.parent(kind, parentId);
    const hit = this.find(parent.items, itemId);
    if (!hit) fail("Item not found");
    return { parent, ...hit };
  }

  walk(items, fn) {
    for (const it of items || []) {
      fn(it);
      this.walk(it.children, fn);
    }
  }

  setStatus(it, status) {
    if (status === "completed" && it.status !== "completed") it.completedAt = nowIso();
    if (status !== "completed") delete it.completedAt;
    it.status = status;
  }

  credit(userId, amount, reason, extra = {}) {
    const u = this.data.points_users[userId];
    if (!u) fail("Person not found");
    u.points = (u.points || 0) + amount;
    if (amount > 0 && extra.type !== "adjustment_negative") u.lifetime_points = (u.lifetime_points || 0) + amount;
    this.data.points_history.push({ id: iid().slice(0, 8), user_id: userId, user_name: u.name, amount, reason, timestamp: nowIso(), ...extra });
    if (amount > 0) this.autoAchievements(userId);
  }

  autoAchievements(userId) {
    const u = this.data.points_users[userId];
    const mine = (this.data.user_achievements[userId] = this.data.user_achievements[userId] || []);
    for (const a of this.data.achievements) {
      if (a.points_threshold > 0 && (u.lifetime_points || 0) >= a.points_threshold && !mine.some((e) => e.achievement_id === a.id)) {
        mine.push({ achievement_id: a.id, awarded_at: nowIso(), awarded_by: "auto" });
      }
    }
  }

  payout(kind, it) {
    const pts = Number(it.points) || 0;
    if (!pts || it.points_claimed) return;
    const who = it.assigned_to || "you";
    if (!this.data.points_users[who]) return;
    it.points_claimed = true;
    it.points_claimed_by = who;
    it.points_claimed_at = nowIso();
    this.credit(who, pts, `Completed: ${it.text}`, { type: "claim" });
  }

  defaultPoints(kind) {
    return Number(this.data.settings[kind === "task" ? "points_default_task_item" : "points_default_list_item"]) || 0;
  }

  notify(targets, title, message, actions = []) {
    const names = String(targets || "").split(",").map((t) => NOTIFIERS.find((n) => n.service === t.trim())?.name || t.trim()).filter(Boolean);
    this.onNotify(names.join(", ") || "phone", title, message, actions);
  }

  openItems(kind, parent) {
    const out = [];
    this.walk(parent.items, (it) => {
      if (kind === "task" ? it.status !== "completed" : !it.completed) out.push(it.text);
    });
    return out;
  }

  sendReminder(id, force = false) {
    const config = this.data.reminders[id];
    if (!config) return false;
    const kind = config.type === "task" ? "task" : "checklist";
    const parent = (kind === "task" ? this.data.tasks : this.data.checklists).find((p) => p.id === id);
    if (!parent) return false;
    const open = this.openItems(kind, parent);
    if (!open.length && !force) return false;
    this.notify(config.targets, config.custom_title || parent.title, config.custom_message || open.slice(0, 8).map((t) => `• ${t}`).join("\n") || "Nothing open", [
      { label: "Open", run: () => this.onOpen(kind === "task" ? `tasks/${id}` : `lists/${id}`) },
      { label: "Snooze", run: () => { config.last_sent = nowIso(); this.changed(); this.onSnooze(parent.title, config.interval); } },
    ]);
    config.last_sent = nowIso();
    return true;
  }

  sensors() {
    const D = this.data;
    let total = 0;
    let done = 0;
    let overdue = 0;
    const today = ymd(new Date());
    for (const [kind, list] of [["checklist", D.checklists], ["task", D.tasks]]) {
      for (const p of list) {
        this.walk(p.items, (it) => {
          total += 1;
          const isDone = kind === "task" ? it.status === "completed" : !!it.completed;
          if (isDone) done += 1;
          else if (it.dueDate && it.dueDate < today) overdue += 1;
        });
      }
    }
    return [
      { id: "sensor.jottick_total_notes", name: "Total Notes", state: D.notes.length, icon: "📝" },
      { id: "sensor.jottick_total_checklists", name: "Total Checklists", state: D.checklists.length, icon: "☑️" },
      { id: "sensor.jottick_total_tasks", name: "Total Tasks", state: D.tasks.length, icon: "📋" },
      { id: "sensor.jottick_total_items", name: "Total Items", state: total, icon: "🔢" },
      { id: "sensor.jottick_completed_items", name: "Completed Items", state: done, icon: "✅" },
      { id: "sensor.jottick_pending_items", name: "Pending Items", state: total - done, icon: "⏳" },
      { id: "sensor.jottick_completion_rate", name: "Completion Rate", state: total ? Math.round((done / total) * 1000) / 10 : 0, unit: "%", icon: "📈" },
      { id: "sensor.jottick_overdue_items", name: "Overdue Items", state: overdue, icon: "⚠️" },
      { id: "sensor.jottick_imported_events", name: "Imported Events", state: D.imported_events.length, icon: "📥" },
    ];
  }

  calendars() {
    const D = this.data;
    const local = (iso) => (iso ? ymd(new Date(iso)) : "");
    const cals = [
      { id: "calendar.jottick_note_created", name: "Note Created", color: "#9CCAEB", events: D.notes.map((n) => ({ title: `Created: ${n.title}`, date: local(n.createdAt) })) },
      { id: "calendar.jottick_note_edited", name: "Note Edited", color: "#6BA5D4", events: D.notes.filter((n) => local(n.updatedAt) !== local(n.createdAt)).map((n) => ({ title: `Edited: ${n.title}`, date: local(n.updatedAt) })) },
      { id: "calendar.jottick_note_reminders", name: "Note Reminders", color: "#F7A700", events: Object.values(D.scheduled_notes).map((s) => { const d = new Date(s.scheduled_time); return { title: s.title, date: ymd(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; }) },
      { id: "calendar.jottick_list_created", name: "List Created", color: "#99C66D", events: D.checklists.map((c) => ({ title: `Created: ${c.title}`, date: local(c.createdAt) })) },
      { id: "calendar.jottick_list_edited", name: "List Edited", color: "#7AAD52", events: D.checklists.filter((c) => local(c.updatedAt) !== local(c.createdAt)).map((c) => ({ title: `Edited: ${c.title}`, date: local(c.updatedAt) })) },
      { id: "calendar.jottick_list_due_dates", name: "List Due Dates", color: "#10B981", events: [] },
      { id: "calendar.jottick_task_due_dates", name: "Task Due Dates", color: "#F9E900", events: [] },
    ];
    for (const c of D.checklists) this.walk(c.items, (it) => it.dueDate && cals[5].events.push({ title: `${it.completed ? "✓ " : ""}${it.text}`, date: it.dueDate, time: it.dueTime || "", description: c.title }));
    for (const t of D.tasks) this.walk(t.items, (it) => it.dueDate && cals[6].events.push({ title: `${it.status === "completed" ? "✓ " : ""}${it.text}`, date: it.dueDate, time: it.dueTime || "", description: t.title }));
    for (const src of D.ical_sources) {
      cals.push({ id: `calendar.jottick_ical_${src.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`, name: `iCal ${src.name}`, color: "#A855F7", events: D.imported_events.filter((e) => e.source === src.name).map((e) => ({ title: e.title, date: e.date, end: e.end_date, time: e.time || "" })) });
    }
    return cals;
  }

  todoLists() {
    return this.data.checklists.map((c) => ({ id: c.id, entity: `todo.jottick_to_do_${c.title.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`, name: `JotTick To do: ${c.title}`, list: c }));
  }

  act(service, d) {
    this.run(service, d);
    this.changed();
  }

  assist(raw) {
    const text = String(raw || "").trim().replace(/[.!?]+$/, "");
    const low = text.toLowerCase();
    const findList = (name, kind = "checklist") => {
      const n = name.toLowerCase().replace(/^(the|my)\s+/, "").replace(/\s+(task\s+)?list$/, "").trim();
      const list = kind === "task" ? this.data.tasks : this.data.checklists;
      return list.find((p) => p.title.toLowerCase() === n) || list.find((p) => p.title.toLowerCase().includes(n));
    };
    let m;
    if ((m = /^(?:add|put) (.+?) (?:to|on) (?:the |my )?(.+?)(?: list)?$/i.exec(text))) {
      const list = findList(m[2]);
      if (!list) return `I could not find a list called ${m[2]}`;
      this.act("add_checklist_item", { checklist_id: list.id, text: m[1] });
      return `Added ${m[1]} to ${list.title}`;
    }
    if ((m = /^(?:what is|what's|whats) on (?:the |my )?(.+?)(?: list)?$/i.exec(text))) {
      const list = findList(m[1]);
      if (!list) return `I could not find a list called ${m[1]}`;
      const open = this.openItems("checklist", list);
      return open.length ? `${list.title} has ${open.length} ${open.length === 1 ? "item" : "items"}: ${open.join(", ")}` : `${list.title} is all done`;
    }
    if ((m = /^(?:check off|check|tick off|tick) (.+?) (?:on|in|from) (?:the |my )?(.+?)(?: list)?$/i.exec(text))) {
      const list = findList(m[2]);
      if (!list) return `I could not find a list called ${m[2]}`;
      const hit = [];
      this.walk(list.items, (it) => { if (!hit.length && it.text.toLowerCase() === m[1].toLowerCase()) hit.push(it); });
      if (!hit.length) return `${m[1]} is not on ${list.title}`;
      this.act("check_item", { checklist_id: list.id, item_id: hit[0].id });
      return `Checked off ${hit[0].text}`;
    }
    if ((m = /^(?:set|mark|move) (.+?) (?:to|as) (.+?) (?:on|in) (?:the )?(.+?)(?: task)?(?: list)?$/i.exec(text)) || (m = /^(?:complete|finish|done with) (.+?) (?:on|in) (?:the )?(.+?)(?: task)?(?: list)?$/i.exec(text))) {
      const completing = /^(complete|finish|done with)/i.test(low);
      const listName = completing ? m[2] : m[3];
      const list = findList(listName, "task");
      if (!list) return `I could not find a task list called ${listName}`;
      const want = completing ? "completed" : m[2].toLowerCase().replace(/\s+/g, "_").replace(/^to_do$/, "todo").replace(/^done$/, "completed");
      const status = list.statuses.find((s) => s.id === want || s.label.toLowerCase() === m[2]?.toLowerCase());
      if (!status) return `${list.title} has no ${m[2]} column`;
      const hit = [];
      this.walk(list.items, (it) => { if (!hit.length && it.text.toLowerCase() === m[1].toLowerCase()) hit.push(it); });
      if (!hit.length) return `I could not find ${m[1]} on ${list.title}`;
      this.act("update_task_item_status", { task_id: list.id, item_id: hit[0].id, status: status.id });
      return completing ? `Completed ${hit[0].text}` : `Moved ${hit[0].text} to ${status.label.toLowerCase()}`;
    }
    if ((m = /^thought (.+)$/i.exec(text))) {
      this.act("create_note", { title: `Thought ${new Date().toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`, content: m[1] });
      return "Thought saved";
    }
    if ((m = /^(?:make|create|new) (?:a )?(?:new )?note (?:called )?(.+?)(?: content (.+))?$/i.exec(text))) {
      this.act("create_note", { title: m[1], content: m[2] || "" });
      return `Created note ${m[1]}`;
    }
    if ((m = /^remind (me|[a-z]+) (?:to )?(.+?) in (\d+) (minute|minutes|min|hour|hours)$/i.exec(text)) || (m = /^remind (me|[a-z]+) in (\d+) (minute|minutes|min|hour|hours) to (.+)$/i.exec(text))) {
      const order = /^remind (me|[a-z]+) in/i.test(text);
      const who = m[1].toLowerCase();
      const what = order ? m[4] : m[2];
      const amount = Number(order ? m[2] : m[3]);
      const unit = order ? m[3] : m[4];
      const target = who === "me" ? this.data.user_devices.demo?.device : this.data.aliases[who];
      if (!target) return `I do not know who ${who} is. Add a name under Settings in JotTick`;
      const minutes = unit.startsWith("h") ? amount * 60 : amount;
      const shown = Math.min(minutes, 1);
      const note = { id: `reminder_${Date.now()}`, title: `Reminder (${new Date(Date.now() + minutes * 60000).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })})`, content: what, images: [], createdAt: nowIso(), updatedAt: nowIso() };
      this.data.notes.push(note);
      this.data.scheduled_notes[`${note.id}_sched`] = { note_id: note.id, title: note.title, message: what, targets: target, scheduled_time: new Date(Date.now() + shown * 20000).toISOString(), auto_delete: true };
      this.changed();
      return `OK, I'll remind ${who === "me" ? "you" : who} to ${what} in ${amount} ${unit}. (The demo sends it in about 20 seconds.)`;
    }
    return "Sorry, I did not understand that. Try one of the examples.";
  }

  tick() {
    const now = Date.now();
    let changed = false;
    const minutes = { "30 minutes": 30, "1 hour": 60, "2 hours": 120, "4 hours": 240, "8 hours": 480, "12 hours": 720, "Once a day": 1440 };
    const hhmm = `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
    for (const [id, r] of Object.entries(this.data.reminders)) {
      const last = r.last_sent ? new Date(r.last_sent).getTime() : 0;
      if (hhmm < (r.start || "00:00") || hhmm > (r.end || "23:59")) continue;
      if (last && now - last < (minutes[r.interval] || 60) * 60000) continue;
      if (this.sendReminder(id)) changed = true;
    }
    for (const [id, s] of Object.entries(this.data.scheduled_notes)) {
      if (new Date(s.scheduled_time).getTime() <= now) {
        this.notify(s.targets, s.title, s.message);
        delete this.data.scheduled_notes[id];
        if (s.auto_delete) this.data.notes = this.data.notes.filter((n) => n.id !== s.note_id);
        changed = true;
      }
    }
    if (changed) this.changed();
  }

  newItem(kind, d) {
    if (!String(d.text || "").trim()) fail("Type something first");
    const it = kind === "task" ? task(d.text.trim(), d.status || "todo") : item(d.text.trim());
    if (d.points) it.points = Number(d.points);
    if (d.assigned_to) it.assigned_to = d.assigned_to;
    if (d.due_date) it.dueDate = d.due_date;
    if (d.due_date && d.due_time) it.dueTime = d.due_time;
    return it;
  }

  async call(service, d = {}) {
    const result = this.run(service, d);
    this.changed();
    return result === undefined || result === true ? { success: true } : result;
  }

  run(service, d) {
    const D = this.data;
    const kindOf = (d) => (d.task_id ? "task" : "checklist");
    const pid = (d) => d.task_id || d.checklist_id;
    switch (service) {
      case "create_checklist":
      case "create_task": {
        if (!String(d.title || "").trim()) fail("Give it a name");
        const p = { id: uid(), title: d.title.trim(), items: [], createdAt: nowIso(), updatedAt: nowIso() };
        if (service === "create_task") {
          p.statuses = [{ id: "todo", label: "To Do", color: "#6b7280", order: 0 }, { id: "in_progress", label: "In Progress", color: "#3b82f6", order: 1 }, { id: "completed", label: "Completed", color: "#10b981", order: 2 }];
          D.tasks.push(p);
        } else {
          p.type = d.type || "simple";
          D.checklists.push(p);
        }
        return p;
      }
      case "update_checklist":
      case "update_task": {
        const p = this.parent(service === "update_task" ? "task" : "checklist", pid(d));
        if (d.title) p.title = d.title;
        p.updatedAt = nowIso();
        return p;
      }
      case "delete_checklist":
      case "delete_task": {
        const id = pid(d);
        D.checklists = D.checklists.filter((p) => p.id !== id);
        D.tasks = D.tasks.filter((p) => p.id !== id);
        delete D.reminders[id];
        for (const [k, v] of Object.entries(D.recurring)) if (k === id || v.parent_id === id) delete D.recurring[k];
        return true;
      }
      case "duplicate_checklist":
      case "duplicate_task": {
        const kind = service === "duplicate_task" ? "task" : "checklist";
        const src = this.parent(kind, pid(d));
        const copy = JSON.parse(JSON.stringify(src));
        copy.id = uid();
        copy.title = `${src.title} (copy)`;
        copy.createdAt = copy.updatedAt = nowIso();
        this.walk(copy.items, (it) => {
          it.id = iid();
          delete it.points_claimed;
          delete it.points_claimed_by;
          delete it.points_claimed_at;
        });
        (kind === "task" ? D.tasks : D.checklists).push(copy);
        return copy;
      }
      case "add_checklist_item":
      case "add_task_item": {
        const kind = service === "add_task_item" ? "task" : "checklist";
        const p = this.parent(kind, pid(d));
        const it = this.newItem(kind, d);
        if (d.parent_item_id) this.itemOf(kind, p.id, d.parent_item_id).item.children.push(it);
        else p.items.push(it);
        p.updatedAt = nowIso();
        return it;
      }
      case "check_item":
      case "uncheck_item": {
        const { item: it, parent } = this.itemOf("checklist", d.checklist_id, d.item_id);
        it.completed = service === "check_item";
        if (it.completed) {
          it.completedAt = nowIso();
          this.payout("checklist", it);
        } else delete it.completedAt;
        parent.updatedAt = nowIso();
        return true;
      }
      case "check_all_items":
      case "uncheck_all_items": {
        const p = this.parent("checklist", d.checklist_id);
        this.walk(p.items, (it) => {
          it.completed = service === "check_all_items";
          if (it.completed) it.completedAt = it.completedAt || nowIso();
          else delete it.completedAt;
        });
        return true;
      }
      case "update_checklist_item":
      case "update_task_item": {
        const kind = service === "update_task_item" ? "task" : "checklist";
        const { item: it, parent } = this.itemOf(kind, pid(d), d.item_id);
        if (d.text) it.text = d.text;
        if (d.completed !== undefined) {
          it.completed = !!d.completed;
          if (it.completed) it.completedAt = nowIso();
          else delete it.completedAt;
        }
        if (d.status) this.setStatus(it, d.status);
        if (d.assigned_to !== undefined) {
          if (d.assigned_to) it.assigned_to = d.assigned_to;
          else delete it.assigned_to;
        }
        parent.updatedAt = nowIso();
        return true;
      }
      case "update_task_item_status": {
        const { item: it, parent } = this.itemOf("task", d.task_id, d.item_id);
        this.setStatus(it, d.status);
        if (d.status === "completed") {
          this.walk(it.children, (c) => this.setStatus(c, "completed"));
          this.payout("task", it);
        }
        parent.updatedAt = nowIso();
        return true;
      }
      case "delete_checklist_item":
      case "delete_task_item": {
        const kind = service === "delete_task_item" ? "task" : "checklist";
        const { siblings, index, parent } = this.itemOf(kind, pid(d), d.item_id);
        siblings.splice(index, 1);
        parent.updatedAt = nowIso();
        return true;
      }
      case "set_checklist_item_due_date":
      case "set_task_item_due_date": {
        const kind = service.includes("task") ? "task" : "checklist";
        const { item: it } = this.itemOf(kind, pid(d), d.item_id);
        it.dueDate = d.due_date;
        if (d.due_time) it.dueTime = d.due_time;
        else delete it.dueTime;
        it.notifyOverdue = !!d.notify_overdue;
        return true;
      }
      case "clear_checklist_item_due_date":
      case "clear_task_item_due_date": {
        const kind = service.includes("task") ? "task" : "checklist";
        const { item: it } = this.itemOf(kind, pid(d), d.item_id);
        delete it.dueDate;
        delete it.dueTime;
        delete it.notifyOverdue;
        return true;
      }
      case "move_item": {
        const { siblings, index, item: it, parent } = this.itemOf(d.item_type, d.parent_id, d.item_id);
        siblings.splice(index, 1);
        if (d.previous_item_id) {
          const prev = siblings.findIndex((x) => x.id === d.previous_item_id);
          if (prev < 0) {
            siblings.splice(index, 0, it);
            fail("Items must share the same parent to be moved");
          }
          siblings.splice(prev + 1, 0, it);
        } else siblings.unshift(it);
        parent.updatedAt = nowIso();
        return true;
      }
      case "set_item_points": {
        const { item: it } = this.itemOf(d.item_type, d.parent_id, d.item_id);
        if (Number(d.points)) it.points = Number(d.points);
        else delete it.points;
        return true;
      }
      case "claim_item_points": {
        const { item: it } = this.itemOf(d.item_type, d.parent_id, d.item_id);
        if (it.points_claimed) fail("Points already claimed for this item");
        if (it.assigned_to && it.assigned_to !== d.user_id && !d.claimed_by_admin) fail("This item is assigned to someone else");
        const pts = Number(it.points) || this.defaultPoints(d.item_type);
        if (!pts) fail("This item has no points assigned");
        it.points_claimed = true;
        it.points_claimed_by = d.user_id;
        it.points_claimed_at = nowIso();
        this.credit(d.user_id, pts, `Completed: ${it.text}`, { type: "claim" });
        return true;
      }
      case "create_task_status": {
        const p = this.parent("task", d.task_id);
        if (p.statuses.some((s) => s.id === d.status_id)) fail("That column already exists");
        const s = { id: d.status_id, label: d.label, color: d.color || "#6b7280", order: d.order ?? p.statuses.length };
        p.statuses.push(s);
        return s;
      }
      case "update_task_status": {
        const s = this.parent("task", d.task_id).statuses.find((x) => x.id === d.status_id);
        if (!s) fail("Column not found");
        if (d.label) s.label = d.label;
        if (d.color) s.color = d.color;
        if (d.order !== undefined) s.order = d.order;
        return s;
      }
      case "delete_task_status": {
        if (["todo", "completed"].includes(d.status_id)) fail("The To Do and Completed statuses cannot be deleted");
        const p = this.parent("task", d.task_id);
        const target = p.statuses.some((s) => s.id === d.move_to) ? d.move_to : "todo";
        this.walk(p.items, (it) => {
          if (it.status === d.status_id) this.setStatus(it, target);
        });
        p.statuses = p.statuses.filter((s) => s.id !== d.status_id);
        return true;
      }
      case "create_note": {
        if (!String(d.title || "").trim()) fail("Add a title first");
        const n = { id: d.note_id || uid(), title: d.title, content: d.content || "", images: [], createdAt: nowIso(), updatedAt: nowIso() };
        D.notes.push(n);
        return n;
      }
      case "update_note": {
        const n = D.notes.find((x) => x.id === d.note_id) || fail("Note not found");
        if (d.title !== undefined) n.title = d.title;
        if (d.content !== undefined) n.content = d.content;
        n.updatedAt = nowIso();
        return n;
      }
      case "delete_note": {
        D.notes = D.notes.filter((x) => x.id !== d.note_id);
        for (const [k, v] of Object.entries(D.scheduled_notes)) if (v.note_id === d.note_id) delete D.scheduled_notes[k];
        return true;
      }
      case "duplicate_note": {
        const n = D.notes.find((x) => x.id === d.note_id) || fail("Note not found");
        const copy = { ...JSON.parse(JSON.stringify(n)), id: uid(), title: `${n.title} (copy)`, createdAt: nowIso(), updatedAt: nowIso() };
        D.notes.push(copy);
        return copy;
      }
      case "delete_note_image":
      case "update_note_image_caption":
      case "reorder_note_images": {
        const n = D.notes.find((x) => x.id === d.note_id) || fail("Note not found");
        if (service === "delete_note_image") n.images = n.images.filter((i) => i.id !== d.image_id);
        if (service === "update_note_image_caption") (n.images.find((i) => i.id === d.image_id) || fail("Photo not found")).caption = d.caption;
        if (service === "reorder_note_images") n.images = d.image_ids.map((id) => n.images.find((i) => i.id === id)).filter(Boolean);
        return true;
      }
      case "send_note": {
        const n = D.notes.find((x) => x.id === d.note_id) || fail("Note not found");
        this.notify(d.targets, n.title, n.content.startsWith("<!--ENC:") ? "This note is locked. Open JotTick to read it." : n.content.replace("<!--MD-->", "").slice(0, 140));
        return { sent: String(d.targets).split(",").length };
      }
      case "schedule_note": {
        const n = D.notes.find((x) => x.id === d.note_id) || fail("Note not found");
        if (new Date(d.scheduled_time).getTime() < Date.now() - 60000) fail("Pick a time in the future");
        const id = `${Date.now()}_${iid().slice(0, 4)}`;
        D.scheduled_notes[id] = { note_id: n.id, title: n.title, message: n.content.replace("<!--MD-->", "").slice(0, 140), targets: d.targets, scheduled_time: d.scheduled_time, auto_delete: !!d.auto_delete };
        return { schedule_id: id, ...D.scheduled_notes[id] };
      }
      case "cancel_scheduled_note":
        delete D.scheduled_notes[d.schedule_id];
        return true;
      case "set_reminder":
        D.reminders[d.item_id] = { targets: d.targets, interval: d.interval, days: d.days, start: d.start, end: d.end, type: d.item_type, custom_title: d.custom_title || "", custom_message: d.custom_message || "", last_sent: "" };
        return D.reminders[d.item_id];
      case "remove_reminder":
        delete D.reminders[d.item_id];
        return true;
      case "set_recurring": {
        const times = (Array.isArray(d.reset_times) ? d.reset_times : String(d.reset_times).split(",")).map((t) => t.trim()).filter(Boolean).map((t) => {
          const m = /^(\d{1,2}):(\d{2})$/.exec(t);
          if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) fail(`Invalid time ${t}, expected HH:MM`);
          return `${pad(Number(m[1]))}:${m[2]}`;
        });
        if (!times.length) fail("Add at least one reset time");
        const config = { type: d.item_type, days: d.days || "every_day", reset_times: [...new Set(times)].sort(), monthly_day: d.monthly_day || 1, yearly_month: d.yearly_month || 1, yearly_day: d.yearly_day || 1 };
        let key = d.parent_id;
        if (d.item_id) {
          key = `${d.parent_id}:${d.item_id}`;
          Object.assign(config, { parent_id: d.parent_id, item_id: d.item_id });
        }
        D.recurring[key] = config;
        return { key, ...config };
      }
      case "remove_recurring":
        delete D.recurring[d.key];
        return true;
      case "clear_schedules":
        D[d.scope] = {};
        return true;
      case "set_user_device":
        D.user_devices[d.user_id] = { name: d.user_name, device: d.device };
        return true;
      case "remove_user_device":
        delete D.user_devices[d.user_id];
        return true;
      case "set_aliases":
        for (const name of String(d.names).split(",").map((x) => x.trim().toLowerCase()).filter(Boolean)) D.aliases[name] = d.device;
        return true;
      case "remove_aliases":
        for (const [k, v] of Object.entries(D.aliases)) if (v === d.device || k === d.name) delete D.aliases[k];
        return true;
      case "update_settings":
        Object.assign(D.settings, d.settings);
        return { ...D.settings };
      case "import_ical": {
        const id = iid().slice(0, 8);
        const name = d.name || "Imported calendar";
        D.ical_sources.push({ id, name, url: `${String(d.url).split("/").slice(0, 3).join("/")}/...`, auto_refresh: true, last_refresh: nowIso(), event_count: 3 });
        D.imported_events.push(
          { id: `${id}1`, title: "Book club", date: day(2), time: "19:00", all_day: false, source: name },
          { id: `${id}2`, title: "Dentist", date: day(5), time: "09:15", all_day: false, source: name },
          { id: `${id}3`, title: "Birthday party", date: day(10), all_day: true, source: name }
        );
        return { success: true };
      }
      case "refresh_ical_imports":
        D.ical_sources.forEach((s) => (s.last_refresh = nowIso()));
        return true;
      case "remove_ical_import": {
        const src = D.ical_sources.find((s) => s.id === d.source_id);
        D.ical_sources = D.ical_sources.filter((s) => s.id !== d.source_id);
        if (src) D.imported_events = D.imported_events.filter((e) => e.source !== src.name);
        return true;
      }
      case "export_ical": {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JotTick demo//EN"];
        const add = (title, date) => lines.push("BEGIN:VEVENT", `UID:${iid()}@jottick`, `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`, `SUMMARY:${title}`, "END:VEVENT");
        if (d.include_lists !== false) D.checklists.forEach((p) => this.walk(p.items, (it) => it.dueDate && add(it.text, it.dueDate)));
        if (d.include_tasks !== false) D.tasks.forEach((p) => this.walk(p.items, (it) => it.dueDate && add(it.text, it.dueDate)));
        lines.push("END:VCALENDAR");
        this.ics.set(d.filename || "jottick", lines.join("\r\n"));
        return { success: true };
      }
      case "create_points_user": {
        const id = d.user_id || iid().slice(0, 8);
        D.points_users[id] = { id, name: d.name, points: 0, lifetime_points: 0, linked_ha_user: d.linked_ha_user || null, linked_device: d.linked_device || null };
        return D.points_users[id];
      }
      case "update_points_user": {
        const u = D.points_users[d.user_id] || fail("Person not found");
        for (const k of ["name", "linked_ha_user", "linked_device"]) if (d[k] !== undefined) u[k] = d[k] || null;
        return u;
      }
      case "delete_points_user":
        delete D.points_users[d.user_id];
        delete D.user_achievements[d.user_id];
        D.points_admins = D.points_admins.filter((x) => x !== d.user_id);
        return true;
      case "adjust_user_points":
        this.credit(d.user_id, Number(d.amount) || 0, d.reason || "Adjusted by an admin", { type: "adjustment" });
        return D.points_users[d.user_id];
      case "reset_user_points": {
        const u = D.points_users[d.user_id] || fail("Person not found");
        this.data.points_history.push({ id: iid().slice(0, 8), user_id: u.id, user_name: u.name, amount: -(u.points || 0), reason: "Points reset by admin", type: "reset", timestamp: nowIso() });
        u.points = 0;
        return u;
      }
      case "add_points_admin":
        if (!D.points_admins.includes(d.admin_id)) D.points_admins.push(d.admin_id);
        return D.points_admins;
      case "remove_points_admin":
        D.points_admins = D.points_admins.filter((x) => x !== d.admin_id);
        return D.points_admins;
      case "create_prize": {
        const p = { id: iid().slice(0, 8), name: d.name, description: d.description || "", cost: Number(d.cost), quantity: d.quantity ?? -1, redeemed_count: 0 };
        D.points_prizes.push(p);
        return p;
      }
      case "update_prize": {
        const p = D.points_prizes.find((x) => x.id === d.prize_id) || fail("Prize not found");
        for (const k of ["name", "description", "cost", "quantity"]) if (d[k] !== undefined) p[k] = k === "cost" || k === "quantity" ? Number(d[k]) : d[k];
        return p;
      }
      case "delete_prize":
        D.points_prizes = D.points_prizes.filter((x) => x.id !== d.prize_id);
        return true;
      case "redeem_prize": {
        const p = D.points_prizes.find((x) => x.id === d.prize_id) || fail("Prize not found");
        const u = D.points_users[d.user_id] || fail("Person not found");
        if (p.quantity >= 0 && (p.redeemed_count || 0) >= p.quantity) fail("Prize is out of stock");
        if ((u.points || 0) < p.cost) fail(`Not enough points. Need ${p.cost}, have ${u.points || 0}`);
        u.points -= p.cost;
        p.redeemed_count = (p.redeemed_count || 0) + 1;
        D.points_history.push({ id: iid().slice(0, 8), user_id: u.id, user_name: u.name, amount: -p.cost, reason: `Redeemed: ${p.name}`, type: "redemption", timestamp: nowIso() });
        return { success: true };
      }
      case "create_achievement": {
        const a = { id: iid().slice(0, 8), name: d.name, description: d.description || "", points_threshold: Number(d.points_threshold) || 0 };
        D.achievements.push(a);
        return a;
      }
      case "update_achievement": {
        const a = D.achievements.find((x) => x.id === d.achievement_id) || fail("Achievement not found");
        for (const k of ["name", "description", "points_threshold"]) if (d[k] !== undefined) a[k] = k === "points_threshold" ? Number(d[k]) : d[k];
        return a;
      }
      case "delete_achievement":
        D.achievements = D.achievements.filter((x) => x.id !== d.achievement_id);
        for (const k of Object.keys(D.user_achievements)) D.user_achievements[k] = D.user_achievements[k].filter((e) => e.achievement_id !== d.achievement_id);
        return true;
      case "award_achievement": {
        const list = (D.user_achievements[d.user_id] = D.user_achievements[d.user_id] || []);
        if (list.some((e) => e.achievement_id === d.achievement_id)) fail("Already has it");
        list.push({ achievement_id: d.achievement_id, awarded_at: nowIso(), awarded_by: "You" });
        return true;
      }
      case "revoke_achievement":
        D.user_achievements[d.user_id] = (D.user_achievements[d.user_id] || []).filter((e) => e.achievement_id !== d.achievement_id);
        return true;
      case "clear_points_data": {
        const empty = { users: "points_users", history: "points_history", prizes: "points_prizes", achievements: "achievements", user_achievements: "user_achievements" }[d.scope];
        D[empty] = Array.isArray(D[empty]) ? [] : {};
        if (d.scope === "users") {
          D.user_achievements = {};
          D.points_admins = [];
        }
        return true;
      }
      default:
        fail(`The demo does not do ${service}`);
    }
    return true;
  }

  upload(url, form) {
    const file = form.get("file");
    if (!file) fail("No file");
    const blobUrl = URL.createObjectURL(file);
    const id = iid().slice(0, 8);
    if (url.endsWith("/upload")) {
      const n = this.data.notes.find((x) => x.id === form.get("note_id")) || fail("Note not found");
      const media = `/api/jottick/media/images/${n.id}_${id}.png`;
      this.media.set(media, blobUrl);
      const image = { id, filename: `${n.id}_${id}.png`, url: media, caption: "", addedAt: nowIso() };
      n.images.push(image);
      n.updatedAt = nowIso();
      this.changed();
      return { success: true, image };
    }
    const isPrize = url.endsWith("prize-upload");
    const target = isPrize ? this.data.points_prizes.find((p) => p.id === form.get("prize_id")) : this.data.achievements.find((a) => a.id === form.get("achievement_id"));
    if (!target) fail("Not found");
    const media = `/api/jottick/media/points/${isPrize ? "prize" : "achievement"}_${target.id}.png?v=${id}`;
    this.media.set(media, blobUrl);
    target.image = media;
    this.changed();
    return { success: true, image_url: media };
  }
}

export function makeHass(backend) {
  return {
    user: { id: "demo", name: "Demo User", is_admin: true },
    auth: { expired: false, data: { access_token: "demo" }, refreshAccessToken: async () => {} },
    connection: {
      subscribeMessage: (cb) => Promise.resolve(backend.subscribe(cb)),
    },
    callWS: async (msg) => {
      try {
        if (msg.type === "call_service") return { context: {}, response: await backend.call(msg.service, msg.service_data || {}) };
        if (msg.type === "jottick/notifiers") return { notifiers: NOTIFIERS };
        if (msg.type === "jottick/ha_users") return { users: [{ id: "demo", name: "Demo User", is_admin: true }, { id: "guest", name: "Guest", is_admin: false }] };
        if (msg.type === "auth/sign_path") return { path: backend.media.get(msg.path) || msg.path };
      } catch (err) {
        throw { code: "service_validation_error", message: err.message };
      }
      throw { code: "unknown_command", message: `The demo does not do ${msg.type}` };
    },
  };
}

export function installFetch(backend) {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;
    if (!url.startsWith("/api/jottick/")) return real(input, init);
    try {
      if (url.startsWith("/api/jottick/calendar/")) {
        const name = decodeURIComponent(url.split("/").pop().replace(/\.ics$/, ""));
        const body = backend.ics.get(name);
        return body ? new Response(body, { status: 200, headers: { "Content-Type": "text/calendar" } }) : new Response("", { status: 404 });
      }
      const result = backend.upload(url, init.body);
      return new Response(JSON.stringify(result), { status: 200, headers: { "Content-Type": "application/json" } });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: err.message }), { status: 400, headers: { "Content-Type": "application/json" } });
    }
  };
}
