import { api, ensureCsrf } from "../core/api.js";
import { homePage } from "./pages/home.js";
import { playPage } from "./pages/play.js";
import { squadPage } from "./pages/squad.js";
import { marketPage } from "./pages/market.js";
import { packsPage } from "./pages/packs.js";
import { playersPage } from "./pages/players.js";
import { tacticsPage } from "./pages/tactics.js";

const $ = (id) => document.getElementById(id);

// --- YANGI SAHIFALAR (app.js ichida) ---
async function profilePage(el, ctx) {
  el.innerHTML = "<p>Loading profile...</p>";
  try {
    const [me, wallet] = await Promise.all([api("/me/"), api("/wallet/")]);
    const txs = (wallet.transactions || []).map((t) => {
      const cur = t.currency === "coins" ? "🪙" : "💎";
      const sign = t.amount > 0 ? "+" : "";
      return `<tr>
        <td>${cur} ${sign}${t.amount}</td>
        <td>${t.reason}</td>
        <td>${t.balance_after}</td>
      </tr>`;
    }).join("");

    el.innerHTML = `
      <h2>Profile</h2>
      <div class="card">
        <p><b>Username:</b> ${me.username}</p>
        <p><b>Display Name:</b> ${me.display_name || "—"}</p>
        <p><b>Level:</b> ${me.level}</p>
        <p><b>Coins:</b> ${me.coins}</p>
        <p><b>Diamonds:</b> ${me.diamonds}</p>
      </div>
      <h3>Recent Transactions</h3>
      <div class="card">
        ${txs ? `<table><thead><tr><th>Amount</th><th>Reason</th><th>Balance</th></tr></thead><tbody>${txs}</tbody></table>`
              : "<p>No transactions yet.</p>"}
      </div>
    `;
  } catch (e) {
    el.innerHTML = `<h2>Profile</h2><p class="err">Error: ${e.message}</p>`;
  }
}

async function eventsPage(el, ctx) {
  el.innerHTML = `
    <h2>Events</h2>
    <div class="card">
      <h3>Daily Bonus</h3>
      <p>Claim your daily coins and diamonds.</p>
      <button class="btn" disabled>Coming soon</button>
    </div>
    <div class="card">
      <h3>Weekly Challenges</h3>
      <p>Win matches to earn rewards.</p>
      <p>No active events right now.</p>
    </div>
  `;
}

async function settingsPage(el, ctx) {
  el.innerHTML = `
    <h2>Settings</h2>
    <div class="card">
      <h3>Account</h3>
      <p><b>Logged in as:</b> ${ctx.user ? ctx.user.username : "—"}</p>
      <button class="btn" id="settings-logout">Logout</button>
    </div>
  `;
  const btn = document.getElementById("settings-logout");
  if (btn) {
    btn.onclick = async () => {
      await api("/auth/logout/", { method: "POST" });
      location.reload();
    };
  }
}
// ----------------------------------------

const PAGES = [
  ["Home", homePage, ""],
  ["Play", playPage, ""],
  ["Squad", squadPage, ""],
  ["Market", marketPage, ""],
  ["Packs", packsPage, ""],
  ["Players", playersPage, ""],
  ["Tactics", tacticsPage, ""],
  ["Profile", profilePage, ""],
  ["Events", eventsPage, ""],
  ["Settings", settingsPage, ""],
];

let mode = "login";
let user = null;
let busy = false;
const ctx = {
  get user() { return user; },
  refresh: async () => { user = await api("/me/"); renderWallet(); },
  go: (name) => renderPage(name),
};

function showAuth() {
  $("auth").classList.remove("hidden");
  $("app").classList.add("hidden");
  $("wallet").classList.add("hidden");
  $("auth-title").textContent = mode === "login" ? "Login" : "Register";
  $("auth-submit").textContent = mode === "login" ? "Login" : "Create account";
  $("auth-toggle").textContent = mode === "login" ? "No account? Register" : "Have an account? Login";
  $("err").textContent = "";
}

function renderWallet() {
  $("wallet").innerHTML = `<span>${user.username}</span><b>Coins: ${user.coins}</b><i>Diamonds: ${user.diamonds}</i>
    <button class="btn small" id="logout">Logout</button>`;
  $("wallet").classList.remove("hidden");
  $("logout").onclick = async () => { await api("/auth/logout/", { method: "POST" }); user = null; showAuth(); };
}

async function renderPage(name) {
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.n === name));
  const el = $("page"), p = PAGES.find((x) => x[0] === name);
  if (!p[1]) {
    el.innerHTML = `<h2>${name}</h2><p>Not built yet — planned for <b>${p[2]}</b>.</p>`;
    return;
  }
  el.innerHTML = "<p>Loading...</p>";
  try {
    await p[1](el, ctx);
  } catch (e) {
    el.innerHTML = `<h2>${name}</h2><p class="err">Could not load this page: ${e.message}</p>`;
  }
}

function showApp() {
  $("auth").classList.add("hidden");
  $("app").classList.remove("hidden");
  renderWallet();
  $("nav").innerHTML = PAGES.map(([n, fn]) => `<button data-n="${n}" class="${fn ? "" : "locked"}">${n}</button>`).join("");
  $("nav").onclick = (e) => { const b = e.target.closest("button"); if (b) renderPage(b.dataset.n); };
  renderPage("Home");
}

async function submit() {
  if (busy) return;
  busy = true; $("auth-submit").disabled = true;
  try {
    user = await api(mode === "login" ? "/auth/login/" : "/auth/register/", {
      method: "POST",
      body: { username: $("u").value.trim(), password: $("p").value },
    });
    showApp();
  } catch (e) {
    $("err").textContent = e.message;
  } finally {
    busy = false; $("auth-submit").disabled = false;
  }
}

(async function init() {
  await ensureCsrf();
  $("auth-submit").onclick = submit;
  $("p").onkeydown = (e) => { if (e.key === "Enter") submit(); };
  $("auth-toggle").onclick = (e) => { e.preventDefault(); mode = mode === "login" ? "register" : "login"; showAuth(); };
  try {
    user = await api("/me/"); showApp();
  } catch { showAuth(); }
})();