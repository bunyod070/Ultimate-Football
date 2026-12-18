import { api } from "../../core/api.js";
import { esc, toast } from "../cards.js";

export async function homePage(el, ctx) {
  const [w, st] = await Promise.all([api("/wallet/"), api("/starter/status/")]);
  let html = `<h2>Welcome, ${esc(ctx.user.username)}</h2><p>Level ${ctx.user.level}</p>`;
  if (!st.claimed) {
    const f = await api("/formations/");
    html += `<div class="panel gold"><h3>Starter gift</h3><p>Pick a formation and receive 11 free players (OVR 110–122) plus 3 training items. One time only.</p>
      <select id="st-form">${f.names.map((n) => `<option ${n === "4-4-2" ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
      <button class="btn small" id="st-go">Claim starter squad</button><p class="err" id="st-err"></p></div>`;
  }
  html += `<h3>Wallet history</h3><table><tr><th>Reason</th><th>Currency</th><th>Amount</th><th>Balance</th></tr>
    ${w.transactions.map((t) => `<tr><td>${esc(t.reason)}</td><td>${t.currency}</td><td>${t.amount}</td><td>${t.balance_after}</td></tr>`).join("")}</table>`;
  el.innerHTML = html;
  if (!st.claimed) el.querySelector("#st-go").onclick = async () => {
    try {
      await api("/starter/claim/", { method: "POST", body: { formation: el.querySelector("#st-form").value } });
      toast("Starter squad ready! Opening your squad."); ctx.go("Squad");
    } catch (e) { el.querySelector("#st-err").textContent = e.message; }
  };
}
