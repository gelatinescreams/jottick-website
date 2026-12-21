import "../panel/jottick-panel.js";
import { DemoBackend, makeHass, installFetch } from "./backend.js";

const backend = new DemoBackend();
await backend.seed();
installFetch(backend);

const sidebar = document.getElementById("sidebar");
const scrim = document.getElementById("scrim");
const toggleMenu = () => {
  sidebar.classList.toggle("open");
  scrim.classList.toggle("open");
};
scrim.addEventListener("click", toggleMenu);

let phoneTimer;
backend.onNotify = (who, title, message) => {
  document.getElementById("phone-who").textContent = who;
  document.getElementById("phone-title").textContent = title;
  document.getElementById("phone-msg").textContent = message;
  const phone = document.getElementById("phone");
  phone.classList.add("show");
  clearTimeout(phoneTimer);
  phoneTimer = setTimeout(() => phone.classList.remove("show"), 6000);
};

const panel = document.createElement("jottick-panel");
const routeFromHash = () => {
  const path = location.hash.replace(/^#\/?/, "") || "lists";
  panel.route = { prefix: "/jottick", path: `/${path}` };
};
panel.go = (path) => {
  location.hash = `/${path}`;
};
window.addEventListener("hashchange", routeFromHash);
panel.addEventListener("hass-toggle-menu", toggleMenu);
const setNarrow = () => {
  panel.narrow = window.innerWidth < 870;
};
window.addEventListener("resize", setNarrow);
routeFromHash();
setNarrow();
panel.panel = { config: { version: "demo" } };
panel.hass = makeHass(backend);
document.getElementById("main").appendChild(panel);
