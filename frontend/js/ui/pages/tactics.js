import { api } from "../../core/api.js";
import { esc, toast } from "../cards.js";

const ROWS = [["pressing", "Pressing", true, ["Low", "Normal", "High"]], ["width", "Width", true, ["Narrow", "Normal", "Wide"]], ["depth", "Depth (defensive line)", true, ["Deep", "Normal", "High"]],
  ["defensive_style", "Defensive style", false, ["Drop back", "Balanced", "Aggressive"]], ["offensive_style", "Offensive style", false, ["Cautious", "Balanced", "Attacking"]],
  ["build_up", "Build up", false, ["Slow", "Balanced", "Fast"]], ["chance_creation", "Chance creation", false, ["Safe", "Balanced", "Direct"]],
  ["players_in_box", "Players in box", false, ["Few", "Normal", "Many"]], ["passing_style", "Passing style", false, ["Short", "Mixed", "Long"]]];

export async function tacticsPage(el, ctx) {
  const [t, sq, fm] = await Promise.all([api("/tactic/"), api("/squad/"), api("/formations/")]);
  el.innerHTML = `<h2>Tactics</h2><label>Formation <select id="tc-form">${fm.names.map((n) => `<option ${n === sq.formation ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
    <p class="hint">Formation, pressing, width and depth change how your team plays in the 3D match. Other settings are saved but not used by the match yet.</p>
    <table>${ROWS.map(([k, n, live, labels]) => `<tr><td>${n}${live ? "" : " <small>(saved only)</small>"}</td><td><select data-k="${k}">${labels.map((l, i) => `<option value="${i}" ${t[k] === i ? "selected" : ""}>${l}</option>`).join("")}</select></td></tr>`).join("")}</table>`;
  el.querySelectorAll("select[data-k]").forEach((s) => {
    s.onchange = async () => { try { await api("/tactic/", { method: "PUT", body: { [s.dataset.k]: +s.value } }); toast("Tactic saved"); } catch (e) { toast(e.message, true); } };
  });
  el.querySelector("#tc-form").onchange = async (e) => {
    try {
      await api("/squad/", { method: "PUT", body: { formation: e.target.value, slots: sq.slots.map((s) => ({ slot: s.slot, inventory_id: s.player ? s.player.inv_id : null })) } });
      toast("Formation changed — check your players in the Squad page");
    } catch (err) { toast(err.message, true); }
  };
}
