import "../panel/jottick-panel.js";
import { DemoBackend, makeHass, installFetch } from "./backend.js";
import { renderTodo, todoAction, renderCalendar, calendarAction, renderOverview, renderSettings, ASSIST_EXAMPLES } from "./ha.js";

try {
  localStorage.removeItem("jottick-ui");
} catch (err) {
  console.debug(err);
}

const backend = new DemoBackend();
await backend.seed();
installFetch(backend);

const $ = (id) => document.getElementById(id);
const sidebar = $("sidebar");
const scrim = $("scrim");
const main = $("main");
const haView = $("ha-view");
const state = {};

const toggleMenu = () => {
  sidebar.classList.toggle("open");
  scrim.classList.toggle("open");
};
scrim.addEventListener("click", toggleMenu);

let toastTimer;
function toast(text) {
  const t = $("site-toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3500);
}

function dialog(title, bodyHtml, buttons) {
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.className = "site-scrim";
    wrap.innerHTML = `<div class="site-dialog" role="dialog" aria-modal="true" aria-label="${title.replace(/"/g, "&quot;")}"><h2></h2><div class="site-dialog-body">${bodyHtml}</div><div class="site-dialog-actions"></div></div>`;
    wrap.querySelector("h2").textContent = title;
    const actions = wrap.querySelector(".site-dialog-actions");
    const close = (value) => {
      wrap.remove();
      document.removeEventListener("keydown", onKey);
      resolve(value);
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") close(null);
    };
    for (const b of buttons) {
      const btn = document.createElement("button");
      btn.className = `ha-btn ${b.primary ? "primary" : ""} ${b.danger ? "danger" : ""}`;
      btn.textContent = b.label;
      btn.type = b.submit ? "submit" : "button";
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        close(b.value === undefined ? null : typeof b.value === "function" ? b.value(wrap) : b.value);
      });
      actions.appendChild(btn);
    }
    wrap.addEventListener("mousedown", (ev) => {
      if (ev.target === wrap) close(null);
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(wrap);
    const first = wrap.querySelector("input, textarea, .primary");
    if (first) first.focus();
  });
}

const ui = {
  info: (title, text) => dialog(title, `<p style="white-space:pre-wrap">${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</p>`, [{ label: "Close", primary: true }]),
  form: (title, fields, extra = []) => {
    const read = (wrap) => Object.fromEntries(fields.map((f) => [f.name, wrap.querySelector(`[name="${f.name}"]`).value]));
    const body = fields.map((f) => `<label class="site-field">${f.label}<input class="ha-input" name="${f.name}" type="${f.type || "text"}" value="${String(f.value || "").replace(/"/g, "&quot;")}"></label>`).join("");
    return dialog(title, body, [...extra.map((e) => ({ label: e.label, danger: true, value: (w) => ({ __action: e.id, ...read(w) }) })), { label: "Cancel" }, { label: "Save", primary: true, value: read }]);
  },
};

let phoneTimer;
backend.onNotify = (who, title, message, actions = []) => {
  $("phone-who").textContent = who;
  $("phone-title").textContent = title;
  $("phone-msg").textContent = message;
  const row = $("phone-actions");
  row.replaceChildren(
    ...actions.map((a) => {
      const b = document.createElement("button");
      b.textContent = a.label;
      b.addEventListener("click", () => {
        $("phone").classList.remove("show");
        a.run();
      });
      return b;
    })
  );
  const phone = $("phone");
  phone.classList.add("show");
  clearTimeout(phoneTimer);
  phoneTimer = setTimeout(() => phone.classList.remove("show"), actions.length ? 12000 : 7000);
};
backend.onOpen = (path) => {
  location.hash = `/${path}`;
};
backend.onSnooze = (title, interval) => toast(`Snoozed ${title}. The next reminder comes ${interval === "Once a day" ? "tomorrow" : `in ${interval}`}.`);

const panel = document.createElement("jottick-panel");
panel.go = (path) => {
  location.hash = `/${path}`;
};
panel.addEventListener("hass-toggle-menu", toggleMenu);
const setNarrow = () => {
  panel.narrow = window.innerWidth < 870;
};
window.addEventListener("resize", setNarrow);
setNarrow();
panel.panel = { config: { version: "demo" } };
panel.hass = makeHass(backend);
main.appendChild(panel);

const STUBS = { energy: "Energy", map: "Map", history: "History" };

async function renderHa() {
  const view = state.view;
  if (view === "todo") renderTodo(haView, backend, state);
  else if (view === "calendar") renderCalendar(haView, backend, state);
  else if (view === "overview") renderOverview(haView, backend, state);
  else if (view === "settings") await renderSettings(haView, backend, state);
}

function route() {
  const path = location.hash.replace(/^#\/?/, "");
  const ha = /^ha\/([a-z]+)/.exec(path);
  state.view = ha ? ha[1] : "jottick";
  for (const item of sidebar.querySelectorAll("[data-view]")) item.classList.toggle("active", item.dataset.view === state.view);
  if (ha) {
    panel.style.display = "none";
    haView.hidden = false;
    renderHa();
  } else {
    haView.hidden = true;
    panel.style.display = "";
    panel.route = { prefix: "/jottick", path: `/${path || "lists"}` };
  }
  if (sidebar.classList.contains("open")) toggleMenu();
}
window.addEventListener("hashchange", route);
route();

backend.subscribe(() => {
  if (state.view !== "jottick") renderHa();
});

sidebar.addEventListener("click", (ev) => {
  const item = ev.target.closest("[data-view], [data-stub], [data-assist]");
  if (!item) return;
  ev.preventDefault();
  if (item.dataset.assist !== undefined) return openAssist();
  if (item.dataset.stub) return toast(`${STUBS[item.dataset.stub]} is part of Home Assistant, not JotTick, so it is not in this demo.`);
  location.hash = item.dataset.view === "jottick" ? "/lists" : `/ha/${item.dataset.view}`;
});

haView.addEventListener("click", async (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "menu") return toggleMenu();
  if (act === "go") {
    location.hash = `/${el.dataset.to}`;
    return;
  }
  if (act.startsWith("todo-") && act !== "todo-add") {
    if (act !== "todo-check") ev.preventDefault();
    await todoAction(act, el, backend, state, ui);
    renderHa();
  }
  if (act.startsWith("cal-")) {
    calendarAction(act, el, state, ui);
    if (act !== "cal-event") renderHa();
  }
  if (act === "ov-check") await backend.call("check_item", { checklist_id: el.dataset.list, item_id: el.dataset.id });
  if (act === "set-tab") {
    state.settingsTab = el.dataset.tab;
    renderHa();
  }
});
haView.addEventListener("submit", async (ev) => {
  const form = ev.target.closest("[data-act=todo-add]");
  if (!form) return;
  ev.preventDefault();
  const text = form.text.value.trim();
  if (!text) return;
  await backend.call("add_checklist_item", { checklist_id: state.todo, text });
  renderHa();
  const input = haView.querySelector(".todo-add input");
  if (input) input.focus();
});
haView.addEventListener("input", (ev) => {
  if (ev.target.dataset.act !== "svc-search") return;
  state.serviceQuery = ev.target.value;
  const pos = ev.target.selectionStart;
  renderHa().then(() => {
    const box = haView.querySelector("[data-act=svc-search]");
    box.focus();
    box.setSelectionRange(pos, pos);
  });
});

function openAssist() {
  const wrap = document.createElement("div");
  wrap.className = "site-scrim";
  wrap.innerHTML = `<div class="site-dialog assist" role="dialog" aria-modal="true" aria-label="Assist">
    <h2>Assist</h2>
    <div class="assist-log" aria-live="polite"><div class="bubble them">How can I assist? These JotTick sentences work in Home Assistant with Assist. Tap one or type your own.</div></div>
    <div class="assist-examples">${ASSIST_EXAMPLES.map((e) => `<button class="chip">${e}</button>`).join("")}</div>
    <form class="assist-form"><input class="ha-input" placeholder="Enter a request" aria-label="Enter a request"><button class="ha-btn primary">Send</button></form>
    <div class="site-dialog-actions"><button class="ha-btn" data-close>Close</button></div>
  </div>`;
  const log = wrap.querySelector(".assist-log");
  const say = (text) => {
    const me = document.createElement("div");
    me.className = "bubble me";
    me.textContent = text;
    const them = document.createElement("div");
    them.className = "bubble them";
    them.textContent = backend.assist(text);
    log.append(me, them);
    log.scrollTop = log.scrollHeight;
  };
  const close = () => {
    wrap.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (ev) => {
    if (ev.key === "Escape") close();
  };
  wrap.querySelectorAll(".assist-examples .chip").forEach((b) => b.addEventListener("click", () => say(b.textContent)));
  wrap.querySelector(".assist-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const input = wrap.querySelector(".assist-form input");
    if (input.value.trim()) say(input.value.trim());
    input.value = "";
  });
  wrap.querySelector("[data-close]").addEventListener("click", close);
  wrap.addEventListener("mousedown", (ev) => {
    if (ev.target === wrap) close();
  });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(wrap);
  wrap.querySelector(".assist-form input").focus();
}
