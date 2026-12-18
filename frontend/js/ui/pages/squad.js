import { api } from "../../core/api.js";
import { cardHTML, esc, toast } from "../cards.js";

export async function squadPage(el, ctx) {
  let [sq, inv, fm] = await Promise.all([api("/squad/"), api("/inventory/"), api("/formations/")]);
  let sel = null, fpos = "";
  const ids = () => sq.slots.map((s) => (s.player ? s.player.inv_id : null));
  async function save(arr, formation = sq.formation) {
    try { sq = await api("/squad/", { method: "PUT", body: { formation, slots: arr.map((v, i) => ({ slot: i, inventory_id: v })) } }); }
    catch (e) { toast(e.message, true); }
    sel = null; draw();
  }
  function place(target, invId, fromSlot) {
    const a = ids();
    if (fromSlot != null) [a[target], a[fromSlot]] = [a[fromSlot], a[target]];
    else { const j = a.indexOf(invId); if (j >= 0) a[j] = a[target]; a[target] = invId; }
    save(a);
  }
  const slotHTML = (s, style) => `<div class="slot ${sel && sel.type === "slot" && sel.slot === s.slot ? "sel" : ""} ${s.penalty ? "off" : ""}" data-slot="${s.slot}" style="${style}">
    ${s.player ? `<div draggable="true" data-slotcard="${s.slot}">${cardHTML(s.player, { small: true })}</div><button class="clr" data-clear="${s.slot}">×</button>` : `<span class="empty">${s.pos}</span>`}
    <em>${s.pos}${s.penalty ? ` −${s.penalty}` : ""}</em></div>`;
  function draw() {
    const placed = new Set(ids().filter(Boolean));
    const list = inv.filter((c) => !fpos || c.position === fpos);
    el.innerHTML = `<h2>Squad</h2><div class="filters"><label>Formation <select id="sq-form">${fm.names.map((n) => `<option ${n === sq.formation ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
      <span class="badge">Squad OVR: <b>${sq.squad_ovr}</b></span><span class="badge ${sq.complete ? "ok" : "warn"}">${sq.complete ? "Ready to play" : "Fill all 11 positions"}</span></div>
      <p class="hint">Drag a player onto a slot, or tap a player then tap a slot. A player in the wrong position plays worse (red penalty).</p>
      <div class="squad-wrap"><div><div class="pitch">${sq.slots.slice(0, 11).map((s) => slotHTML(s, `left:${6 + s.depth * 86}%;top:${50 + s.lat * 40}%`)).join("")}</div>
      <h4>Substitutes</h4><div class="bench">${sq.slots.slice(11).map((s) => slotHTML(s, "")).join("")}</div></div>
      <div class="inv-panel" id="inv-panel"><select id="sq-pos"><option value="">All positions</option>${["GK", "CB", "LB", "RB", "CM", "CAM", "LW", "RW", "ST"].map((p) => `<option ${p === fpos ? "selected" : ""}>${p}</option>`).join("")}</select>
      <div class="inv-list">${list.map((c) => `<div class="inv-item ${placed.has(c.inv_id) ? "placed" : ""} ${sel && sel.type === "inv" && sel.id === c.inv_id ? "sel" : ""}" draggable="true" data-inv="${c.inv_id}">${cardHTML(c, { small: true })}</div>`).join("") || "<p>No players.</p>"}</div></div></div>`;
    wire();
  }
  function wire() {
    el.querySelector("#sq-form").onchange = (e) => save(ids(), e.target.value);
    el.querySelector("#sq-pos").onchange = (e) => { fpos = e.target.value; draw(); };
    el.querySelectorAll("[data-inv]").forEach((n) => {
      n.onclick = () => { sel = { type: "inv", id: +n.dataset.inv }; draw(); };
      n.ondragstart = (e) => e.dataTransfer.setData("text/plain", JSON.stringify({ t: "inv", id: +n.dataset.inv }));
    });
    el.querySelectorAll("[data-slotcard]").forEach((n) => { n.ondragstart = (e) => e.dataTransfer.setData("text/plain", JSON.stringify({ t: "slot", slot: +n.dataset.slotcard })); });
    el.querySelectorAll("[data-clear]").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const a = ids(); a[+b.dataset.clear] = null; save(a); }; });
    el.querySelectorAll(".slot").forEach((n) => {
      const slot = +n.dataset.slot, has = !!sq.slots[slot].player;
      n.ondragover = (e) => e.preventDefault();
      n.ondrop = (e) => { e.preventDefault(); try { const d = JSON.parse(e.dataTransfer.getData("text/plain")); if (d.t === "inv") place(slot, d.id, null); else if (d.slot !== slot) place(slot, null, d.slot); } catch { /* ignore */ } };
      n.onclick = () => {
        if (!sel) { if (has) { sel = { type: "slot", slot }; draw(); } return; }
        if (sel.type === "inv") place(slot, sel.id, null);
        else if (sel.slot === slot) { sel = null; draw(); } else place(slot, null, sel.slot);
      };
    });
    const panel = el.querySelector("#inv-panel");
    panel.ondragover = (e) => e.preventDefault();
    panel.ondrop = (e) => { try { const d = JSON.parse(e.dataTransfer.getData("text/plain")); if (d.t === "slot") { const a = ids(); a[d.slot] = null; save(a); } } catch { /* ignore */ } };
  }
  draw();
}
