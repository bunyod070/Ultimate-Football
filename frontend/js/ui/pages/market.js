import { api } from "../../core/api.js";
import { cardHTML, enableTilt, esc, toast } from "../cards.js";

const TABS = [["", "All"], ["goalkeepers", "Goalkeepers"], ["defenders", "Defenders"], ["midfielders", "Midfielders"], ["attackers", "Attackers"], ["special", "Special Players"], ["packs", "Packs"], ["items", "Training Items"]];

export async function marketPage(el, ctx) {
  const f = await api("/catalog/filters/");
  const st = { category: "", page: 1 };
  el.innerHTML = `<h2>Market</h2><div class="tabs" id="mk-tabs">${TABS.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join("")}</div>
    <div class="filters" id="mk-f">
      <input id="f-q" placeholder="Search name"><select id="f-position"><option value="">Position</option>${f.positions.map((p) => `<option>${p}</option>`).join("")}</select>
      <select id="f-card_type"><option value="">Card type</option>${f.card_types.map((p) => `<option>${p}</option>`).join("")}</select>
      <select id="f-league"><option value="">League</option>${f.leagues.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
      <select id="f-club"><option value="">Club</option>${f.clubs.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
      <select id="f-nation"><option value="">Nation</option>${f.nations.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
      <input id="f-min_ovr" type="number" placeholder="Min OVR"><input id="f-max_ovr" type="number" placeholder="Max OVR">
      <input id="f-max_price" type="number" placeholder="Max price">
      <select id="f-sort"><option value="ovr_desc">OVR high→low</option><option value="ovr_asc">OVR low→high</option><option value="price_asc">Price low→high</option><option value="price_desc">Price high→low</option></select></div>
    <div id="mk-list"></div><div id="mk-pager" class="pager"></div>`;
  const $ = (s) => el.querySelector(s);
  const mark = () => el.querySelectorAll("#mk-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.k === st.category));

  async function load() {
    mark();
    $("#mk-f").style.display = st.category === "items" ? "none" : "";
    if (st.category === "items") return loadItems();
    const p = new URLSearchParams({ page: st.page, category: st.category });
    for (const k of ["q", "position", "card_type", "league", "club", "nation", "min_ovr", "max_ovr", "max_price", "sort"]) { const v = $("#f-" + k).value; if (v) p.set(k, v); }
    const r = await api("/market/cards/?" + p);
    $("#mk-list").innerHTML = `<div class="grid">${r.results.map((c) => `<div class="shop">${cardHTML(c)}
      <button class="btn small" data-buy="${c.id}" data-cur="coins">${c.price_coins} coins</button>
      <button class="btn small alt" data-buy="${c.id}" data-cur="diamonds">${c.price_diamonds} diamonds</button></div>`).join("") || "<p>No cards match.</p>"}</div>`;
    $("#mk-pager").innerHTML = `<button class="btn small" id="pg-prev" ${st.page <= 1 ? "disabled" : ""}>Prev</button> Page ${r.page} / ${r.pages} (${r.count} cards)
      <button class="btn small" id="pg-next" ${st.page >= r.pages ? "disabled" : ""}>Next</button>`;
    $("#pg-prev").onclick = () => { st.page--; load(); }; $("#pg-next").onclick = () => { st.page++; load(); };
    enableTilt(el);
  }
  async function loadItems() {
    const items = await api("/market/items/");
    $("#mk-pager").innerHTML = "";
    $("#mk-list").innerHTML = `<table><tr><th>Item</th><th>Tier</th><th>Owned</th><th>Price</th><th></th></tr>${items.map((i) => `<tr><td>${esc(i.name)}</td><td>${i.tier}</td><td>${i.owned}</td><td>${i.price_coins} coins</td>
      <td><button class="btn small" data-item="${i.id}">Buy</button></td></tr>`).join("")}</table><p>Training items are used on the Players page to upgrade a player (level 1–6).</p>`;
  }
  el.onclick = async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.k !== undefined && t.closest("#mk-tabs")) { if (t.dataset.k === "packs") return ctx.go("Packs"); st.category = t.dataset.k; st.page = 1; return load(); }
    try {
      if (t.dataset.buy) { const r = await api("/market/buy/", { method: "POST", body: { card_id: +t.dataset.buy, currency: t.dataset.cur } }); toast(`Bought ${r.card.name} (${r.card.ovr})`); await ctx.refresh(); }
      else if (t.dataset.item) { await api("/market/buy-item/", { method: "POST", body: { item_id: +t.dataset.item } }); toast("Item bought"); await ctx.refresh(); loadItems(); }
    } catch (err) { toast(err.message, true); }
  };
  let timer; $("#mk-f").oninput = () => { clearTimeout(timer); timer = setTimeout(() => { st.page = 1; load(); }, 300); };
  load();
}
