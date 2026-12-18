import { api } from "../../core/api.js";
import { esc } from "../cards.js";

const store = {
  get: (k, d) => { try { return localStorage.getItem("uf27_" + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("uf27_" + k, v); } catch { /* ignore */ } },
};

export async function playPage(el, ctx) {
  const opt = (arr, cur) => arr.map((v) => `<option ${v === cur ? "selected" : ""}>${esc(v)}</option>`).join("");
  let setup = null, fm = null;
  try { fm = await api("/formations/"); } catch { /* offline fallback: built-in formations */ }
  try { setup = await api("/match-setup/"); } catch { /* squad incomplete */ }
  const names = fm ? fm.names : ["4-4-2", "4-3-3", "3-5-2"];
  el.innerHTML = `<h2>Play vs Bots</h2>
    <div class="panel">${setup ? `<label><input type="checkbox" id="pl-squad" checked> Use my squad (${esc(setup.formation)}, Squad OVR ${setup.squad_ovr})</label>`
      : `<p>Your squad is not complete, so the default team is used. Fill all 11 positions in the <b>Squad</b> page to play with your own players.</p>`}</div>
    <label>Difficulty <select id="pl-diff">${opt(["easy", "medium", "hard"], store.get("diff", "medium"))}</select></label>
    <label>Formation (default team) <select id="pl-form">${opt(names, store.get("form", "4-4-2"))}</select></label>
    <label>Graphics <select id="pl-q">${opt(["low", "medium", "high", "ultra"], store.get("q", "medium"))}</select></label>
    <label>Volume <input id="pl-vol" type="range" min="0" max="1" step="0.05" value="${store.get("vol", "0.7")}"></label>
    <p id="pl-err" class="err"></p><button class="btn" id="pl-start">Kick off</button>
    <h3>Controls (keyboard)</h3>
    <table><tr><td>W A S D / arrows</td><td>Move</td></tr><tr><td>Shift</td><td>Sprint</td></tr><tr><td>J</td><td>Pass</td></tr>
    <tr><td>K (hold)</td><td>Shoot (hold = power); tackle when you have no ball</td></tr><tr><td>L</td><td>Through pass</td></tr>
    <tr><td>E</td><td>Skill / speed burst</td></tr><tr><td>Space</td><td>Switch player</td></tr><tr><td>Q / X</td><td>Extra pressing</td></tr><tr><td>C</td><td>Change camera</td></tr></table>
    <p>On phones/tablets a joystick and buttons appear automatically. A match is 6 real minutes (2 x 3). Needs internet (Three.js is loaded from a CDN).</p>`;
  const $ = (id) => el.querySelector(id);
  $("#pl-start").onclick = async () => {
    const o = { difficulty: $("#pl-diff").value, formation: $("#pl-form").value, quality: $("#pl-q").value, volume: parseFloat($("#pl-vol").value) };
    store.set("diff", o.difficulty); store.set("form", o.formation); store.set("q", o.quality); store.set("vol", o.volume);
    try {
      const cfg = await import("../../game/config.js");
      if (fm) cfg.loadFormations(fm.formations);
      if ($("#pl-squad") && $("#pl-squad").checked) { o.squad = setup; o.tactic = setup.tactic; o.formation = setup.formation; }
      const { startMatch } = await import("../../game/Match.js");
      startMatch({ ...o, onExit: () => ctx.go("Play") });
    } catch (e) { $("#pl-err").textContent = "Could not start the match: " + e.message + " (check your internet connection)"; }
  };
}
