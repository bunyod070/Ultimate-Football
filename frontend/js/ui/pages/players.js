import { api } from "../../core/api.js";
import { cardHTML, enableTilt, esc, toast } from "../cards.js";

const GROUPS = [["Pace", ["pace", "acceleration", "sprint_speed"]], ["Shooting", ["shooting", "finishing", "shot_power", "long_shots", "curve", "fk_accuracy", "penalties", "volleys"]],
  ["Passing", ["passing", "vision", "crossing", "short_passing", "long_passing"]], ["Dribbling", ["dribbling", "agility", "balance", "ball_control"]],
  ["Defending", ["defending", "interceptions", "marking", "standing_tackle", "sliding_tackle"]], ["Physical", ["physical", "stamina", "strength", "jumping", "aggression", "heading"]],
  ["Mental", ["reactions", "composure", "positioning"]], ["Goalkeeping", ["gk_diving", "gk_handling", "gk_kicking", "gk_positioning", "gk_reflexes"]]];

export async function playersPage(el, ctx) {
  let inv = await api("/inventory/"), pos = "", sort = "ovr";
  el.innerHTML = `<h2>My players</h2><div class="filters"><select id="pl-pos"><option value="">All positions</option>${["GK", "CB", "LB", "RB", "CM", "CAM", "LW", "RW", "ST"].map((p) => `<option>${p}</option>`).join("")}</select>
    <select id="pl-sort"><option value="ovr">OVR</option><option value="level">Level</option><option value="new">Newest</option></select><span id="pl-count"></span></div><div id="pl-grid"></div>`;
  const draw = () => {
    let list = inv.filter((c) => !pos || c.position === pos);
    list = [...list].sort(sort === "level" ? (a, b) => b.level - a.level || b.ovr - a.ovr : sort === "new" ? (a, b) => b.inv_id - a.inv_id : (a, b) => b.ovr - a.ovr);
    el.querySelector("#pl-count").textContent = `${list.length} players`;
    el.querySelector("#pl-grid").innerHTML = list.length ? `<div class="grid">${list.map((c) => `<div class="shop" data-inv="${c.inv_id}">${cardHTML(c)}</div>`).join("")}</div>`
      : "<p>No players yet. Claim your starter gift on Home, open packs or visit the Market.</p>";
    enableTilt(el);
  };
  el.querySelector("#pl-pos").onchange = (e) => { pos = e.target.value; draw(); };
  el.querySelector("#pl-sort").onchange = (e) => { sort = e.target.value; draw(); };
  el.querySelector("#pl-grid").onclick = (e) => {
    const t = e.target.closest("[data-inv]"); if (!t) return;
    detail(inv.find((c) => c.inv_id === +t.dataset.inv));
  };
  async function detail(c) {
    const [rules, items] = await Promise.all([api("/upgrade/rules/"), api("/market/items/")]);
    const rule = rules.find((r) => r.from === c.level), owned = items.filter((i) => i.tier >= (rule ? rule.tier : 99)).reduce((s, i) => s + i.owned, 0);
    const ov = document.createElement("div"); ov.className = "modal";
    ov.innerHTML = `<div class="modal-box"><button class="x" id="m-x">×</button><div class="m-left">${cardHTML(c)}</div><div class="m-right"><h3>${esc(c.name)} · Lv ${c.level}/6</h3>
      <p>${esc(c.club)} · ${esc(c.league)} · ${esc(c.nation)}</p>
      ${rule ? `<div class="panel"><b>Upgrade to level ${rule.to}</b><br>Cost: ${rule.coins} coins + 1 training item (tier ${rule.tier}+). You own ${owned} suitable item(s).<br><button class="btn small" id="m-up">Upgrade</button></div>` : "<div class='panel'>Max level reached.</div>"}
      <div class="attrs">${GROUPS.map(([n, ks]) => `<div><h4>${n}</h4>${ks.map((k) => `<span>${k.replace(/_/g, " ")} <b>${c.attrs[k]}</b></span>`).join("")}</div>`).join("")}</div></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector("#m-x").onclick = () => ov.remove();
    const up = ov.querySelector("#m-up");
    if (up) up.onclick = async () => {
      try {
        const r = await api("/upgrade/", { method: "POST", body: { inventory_id: c.inv_id } });
        inv = inv.map((x) => (x.inv_id === c.inv_id ? r.card : x)); toast(`Upgraded to level ${r.card.level}`); ov.remove(); draw(); ctx.refresh(); detail(r.card);
      } catch (e) { toast(e.message, true); }
    };
  }
  draw();
}
