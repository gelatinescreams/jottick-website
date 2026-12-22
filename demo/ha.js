const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmtTime = (t) => {
  if (!t) return "All day";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};

function header(title, extra = "") {
  return `<header class="ha-head"><button class="ha-menu" data-act="menu" aria-label="Open the sidebar">☰</button><h1>${esc(title)}</h1><span class="ha-spacer"></span>${extra}</header>`;
}

function flatten(items, parentText = null, depth = 0, out = []) {
  for (const it of items || []) {
    out.push({ it, parentText, depth });
    flatten(it.children, it.text, depth + 1, out);
  }
  return out;
}

export function renderTodo(root, backend, state) {
  const lists = backend.todoLists();
  if (!lists.find((l) => l.id === state.todo)) state.todo = lists[0] && lists[0].id;
  const current = lists.find((l) => l.id === state.todo);
  const rows = current ? flatten(current.list.items) : [];
  const open = rows.filter((r) => !r.it.completed);
  const done = rows.filter((r) => r.it.completed);
  const item = (r) => `
    <li class="todo-row ${r.it.completed ? "done" : ""}">
      <input type="checkbox" data-act="todo-check" data-id="${r.it.id}" ${r.it.completed ? "checked" : ""} aria-label="${r.it.completed ? "Uncheck" : "Check"} ${esc(r.it.text)}">
      <button class="todo-text" data-act="todo-edit" data-id="${r.it.id}"><span>${esc(r.it.text)}</span>${r.parentText ? `<small>Under: ${esc(r.parentText)}</small>` : ""}${r.it.dueDate ? `<small class="${!r.it.completed && r.it.dueDate < ymd(new Date()) ? "late" : ""}">📅 ${esc(r.it.dueDate)}${r.it.dueTime ? ` ${esc(r.it.dueTime)}` : ""}</small>` : ""}</button>
    </li>`;
  root.innerHTML = `${header("To do lists")}
    <div class="ha-body todo-layout">
      <nav class="todo-side" aria-label="To do lists">
        ${lists.map((l) => `<button class="todo-pick ${l.id === state.todo ? "active" : ""}" data-act="todo-pick" data-id="${l.id}"><span>${esc(l.name)}</span><span class="cnt">${flatten(l.list.items).filter((r) => !r.it.completed).length}</span></button>`).join("")}
        <p class="ha-hint">Every JotTick list shows up here as a Home Assistant to do list (${lists.map((l) => `<code>${esc(l.entity)}</code>`).join(", ")}). Changes go both ways with the JotTick page.</p>
      </nav>
      <section class="ha-card todo-card">
        ${current ? `
        <h2>${esc(current.name)}</h2>
        <form class="todo-add" data-act="todo-add"><input name="text" placeholder="Add item" aria-label="Add item" maxlength="500"><button class="ha-btn">Add</button></form>
        <h3>Active <span class="muted">${open.length}</span></h3>
        <ul class="todo-list">${open.map(item).join("") || `<li class="muted">Nothing to do</li>`}</ul>
        <h3>Completed <span class="muted">${done.length}</span> ${done.length ? `<button class="ha-link" data-act="todo-clear">Remove completed items</button>` : ""}</h3>
        <ul class="todo-list">${done.map(item).join("")}</ul>` : `<p class="muted">No lists yet. Make one on the JotTick page.</p>`}
      </section>
    </div>`;
}

export async function todoAction(act, el, backend, state, ui) {
  const list = backend.todoLists().find((l) => l.id === state.todo);
  if (!list) return;
  if (act === "todo-pick") state.todo = el.dataset.id;
  if (act === "todo-check") await backend.call(el.checked ? "check_item" : "uncheck_item", { checklist_id: list.id, item_id: el.dataset.id });
  if (act === "todo-clear") {
    const done = flatten(list.list.items).filter((r) => r.it.completed).map((r) => r.it.id).reverse();
    for (const id of done) {
      try {
        await backend.call("delete_checklist_item", { checklist_id: list.id, item_id: id });
      } catch (err) {
        continue;
      }
    }
  }
  if (act === "todo-edit") {
    const it = flatten(list.list.items).find((r) => r.it.id === el.dataset.id).it;
    const values = await ui.form("Edit item", [
      { name: "text", label: "Item", value: it.text },
      { name: "due", label: "Due date", type: "date", value: it.dueDate || "" },
    ], [{ id: "delete", label: "Delete" }]);
    if (!values) return;
    if (values.__action === "delete") await backend.call("delete_checklist_item", { checklist_id: list.id, item_id: it.id });
    else {
      if (values.text.trim() && values.text !== it.text) await backend.call("update_checklist_item", { checklist_id: list.id, item_id: it.id, text: values.text.trim() });
      if (values.due) await backend.call("set_checklist_item_due_date", { checklist_id: list.id, item_id: it.id, due_date: values.due });
      else if (it.dueDate) await backend.call("clear_checklist_item_due_date", { checklist_id: list.id, item_id: it.id });
    }
  }
}

export function renderCalendar(root, backend, state) {
  const cals = backend.calendars();
  state.hidden = state.hidden || {};
  const month = state.calMonth || ymd(new Date()).slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(y, m - 1, 1 - first.getDay());
  const byDay = {};
  for (const c of cals) {
    if (state.hidden[c.id]) continue;
    for (const ev of c.events) {
      let d = ev.date;
      const end = ev.end && ev.end > ev.date ? ev.end : ev.date;
      let guard = 0;
      while (d && d <= end && guard < 40) {
        (byDay[d] = byDay[d] || []).push({ ...ev, cal: c });
        const n = new Date(`${d}T12:00:00`);
        n.setDate(n.getDate() + 1);
        d = ymd(n);
        guard += 1;
        if (ev.end && d >= ev.end) break;
      }
    }
  }
  const today = ymd(new Date());
  let cells = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = ymd(d);
    const evs = (byDay[key] || []).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    cells += `<div class="cal-cell ${d.getMonth() !== m - 1 ? "other" : ""} ${key === today ? "today" : ""}"><span class="num">${d.getDate()}</span>${evs.slice(0, 3).map((ev) => `<button class="cal-chip" style="background:${ev.cal.color}" data-act="cal-event" data-cal="${esc(ev.cal.id)}" data-title="${esc(ev.title)}" data-date="${key}" data-time="${esc(ev.time || "")}" data-desc="${esc(ev.description || "")}">${ev.time ? `${esc(fmtTime(ev.time))} ` : ""}${esc(ev.title)}</button>`).join("")}${evs.length > 3 ? `<span class="more">+${evs.length - 3} more</span>` : ""}</div>`;
  }
  const dow = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: "short" }));
  root.innerHTML = `${header("Calendar")}
    <div class="ha-body cal-layout">
      <aside class="cal-side">
        <h3>Calendars</h3>
        ${cals.map((c) => `<label class="cal-pick"><input type="checkbox" data-act="cal-toggle" data-id="${esc(c.id)}" ${state.hidden[c.id] ? "" : "checked"}><span class="swatch" style="background:${c.color}"></span>JotTick ${esc(c.name)}</label>`).join("")}
        <p class="ha-hint">These are the calendar entities JotTick adds to Home Assistant, so they also work in the calendar card and in automations.</p>
      </aside>
      <section class="ha-card cal-main">
        <div class="cal-nav"><button class="ha-btn" data-act="cal-prev" aria-label="Previous month">‹</button><h2>${first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><button class="ha-btn" data-act="cal-next" aria-label="Next month">›</button><button class="ha-btn" data-act="cal-today">Today</button></div>
        <div class="cal-grid">${dow.map((d) => `<div class="cal-dow">${d}</div>`).join("")}${cells}</div>
      </section>
    </div>`;
}

export function calendarAction(act, el, state, ui) {
  const [y, m] = (state.calMonth || ymd(new Date()).slice(0, 7)).split("-").map(Number);
  if (act === "cal-prev" || act === "cal-next") {
    const d = new Date(y, m - 1 + (act === "cal-next" ? 1 : -1), 1);
    state.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }
  if (act === "cal-today") state.calMonth = null;
  if (act === "cal-toggle") state.hidden[el.dataset.id] = !el.checked;
  if (act === "cal-event") ui.info(el.dataset.title, `${new Date(`${el.dataset.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}, ${fmtTime(el.dataset.time)}${el.dataset.desc ? `\n${el.dataset.desc}` : ""}\nFrom ${el.dataset.cal}`);
}

export function renderOverview(root, backend) {
  const sensors = backend.sensors();
  const groceries = backend.todoLists()[0];
  const cals = backend.calendars();
  const today = ymd(new Date());
  const upcoming = [];
  for (const c of cals) if (!/created|edited/.test(c.id)) for (const ev of c.events) if (ev.date >= today && !ev.title.startsWith("✓")) upcoming.push({ ...ev, cal: c });
  upcoming.sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const tile = (s) => `<div class="ha-card tile"><span class="tile-ico">${s.icon}</span><div><div class="tile-name">JotTick ${esc(s.name)}</div><div class="tile-state">${esc(s.state)}${s.unit ? ` ${s.unit}` : ""}</div></div></div>`;
  const rows = groceries ? flatten(groceries.list.items).filter((r) => !r.it.completed).slice(0, 6) : [];
  root.innerHTML = `${header("Overview")}
    <div class="ha-body">
      <p class="ha-hint">A sample dashboard made only from what JotTick adds to Home Assistant: sensors, a to do card and a calendar card. Build your own with the same entities.</p>
      <h2 class="sec">JotTick at a glance</h2>
      <div class="tiles">${sensors.map(tile).join("")}</div>
      <div class="two">
        <section class="ha-card">
          <h2>${groceries ? esc(groceries.name) : "To do"}</h2>
          <ul class="todo-list">${rows.map((r) => `<li class="todo-row"><input type="checkbox" data-act="ov-check" data-list="${groceries.id}" data-id="${r.it.id}" aria-label="Check ${esc(r.it.text)}"><span>${esc(r.it.text)}</span></li>`).join("") || `<li class="muted">All done</li>`}</ul>
          <button class="ha-link" data-act="go" data-to="ha/todo">Open in To do lists</button>
        </section>
        <section class="ha-card">
          <h2>Coming up</h2>
          <ul class="agenda">${upcoming.slice(0, 7).map((ev) => `<li><span class="swatch" style="background:${ev.cal.color}"></span><span class="when">${esc(new Date(`${ev.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }))}<br><small>${esc(fmtTime(ev.time))}</small></span><span>${esc(ev.title)}<br><small class="muted">JotTick ${esc(ev.cal.name)}</small></span></li>`).join("") || `<li class="muted">Nothing coming up</li>`}</ul>
          <button class="ha-link" data-act="go" data-to="ha/calendar">Open the calendar</button>
        </section>
      </div>
    </div>`;
}

export async function renderSettings(root, backend, state) {
  if (!state.services) state.services = await fetch("demo/services.json").then((r) => r.json());
  const sensors = backend.sensors();
  const cals = backend.calendars();
  const todos = backend.todoLists();
  const tab = state.settingsTab || "device";
  const entities = [
    ...sensors.map((s) => [s.id, `JotTick ${s.name}`, `${s.state}${s.unit ? ` ${s.unit}` : ""}`]),
    ["sensor.jottick_calendar_events", "JotTick Calendar Events", "events by date"],
    ...backend.data.notes.map((n) => [`sensor.jottick_note_${n.title.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30)}`, `JotTick Note: ${n.title}`, n.title.slice(0, 30)]),
    ...cals.map((c) => [c.id, `JotTick ${c.name}`, c.events.some((e) => e.date === ymd(new Date())) ? "on" : "off"]),
    ...todos.map((t) => [t.entity, t.name, String(flatten(t.list.items).filter((r) => !r.it.completed).length)]),
  ];
  const q = (state.serviceQuery || "").toLowerCase();
  const services = state.services.filter((s) => !q || s.service.includes(q) || s.name.toLowerCase().includes(q));
  root.innerHTML = `${header("Settings")}
    <div class="ha-body">
      <div class="crumbs">Settings › Devices &amp; services › JotTick</div>
      <div class="tabs-row">
        <button class="chip ${tab === "device" ? "active" : ""}" data-act="set-tab" data-tab="device">Device and entities</button>
        <button class="chip ${tab === "actions" ? "active" : ""}" data-act="set-tab" data-tab="actions">Actions for automations</button>
      </div>
      ${tab === "device" ? `
      <section class="ha-card">
        <div class="dev-head"><img src="logo.png" alt="" width="40" height="40"><div><h2>JotTick</h2><div class="muted">Service · ${entities.length} entities · version 2.0.0</div></div></div>
        <table class="ha-table"><thead><tr><th>Entity</th><th>Name</th><th>State</th></tr></thead><tbody>
        ${entities.map((e) => `<tr><td><code>${esc(e[0])}</code></td><td>${esc(e[1])}</td><td>${esc(e[2])}</td></tr>`).join("")}
        </tbody></table>
      </section>` : `
      <section class="ha-card">
        <p class="ha-hint">Every one of these can be used in automations, scripts and the JotTick page. ${state.services.length} in total. Each one can return its result.</p>
        <input class="ha-input" type="search" placeholder="Search actions" aria-label="Search actions" data-act="svc-search" value="${esc(state.serviceQuery || "")}">
        <table class="ha-table"><thead><tr><th>Action</th><th>What it does</th><th>Fields</th></tr></thead><tbody>
        ${services.map((s) => `<tr><td><code>${esc(s.service)}</code></td><td>${esc(s.description || s.name)}</td><td class="muted">${esc(s.fields.join(", "))}</td></tr>`).join("")}
        </tbody></table>
      </section>`}
    </div>`;
}

export const ASSIST_EXAMPLES = [
  "Add milk to groceries",
  "What's on my groceries list",
  "Check off eggs on groceries",
  "Set add motion sensors to review on home assistant project",
  "Complete back up the config in home assistant project",
  "Remind me to check the oven in 5 minutes",
  "Remind mom to call grandma in 1 hour",
  "Thought buy a bigger whiteboard",
  "New note called Gift ideas content Lego for Sam",
];
