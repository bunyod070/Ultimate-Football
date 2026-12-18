export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TYPE = { Base: "base", Prime: "prime", Legend: "legend", Icon: "icon", Ultimate: "ultimate", TOTY: "toty", TOTS: "tots", "Special Event": "event" };
const hue = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };

// Premium 2D card; every card type has its own design (see .t-* in main.css). No real portraits: initials avatar.
export function cardHTML(c, { small = false, extra = "" } = {}) {
  const ini = c.name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("");
  return `<div class="pcard t-${TYPE[c.card_type] || "base"}${small ? " small" : ""}" ${extra}>
    <div class="pc-top"><div class="pc-ovr">${c.ovr}</div><div class="pc-pos">${c.position}</div></div>
    <div class="pc-type">${esc(c.card_type)}</div>
    <div class="pc-face" style="--h:${hue(c.nation)}">${esc(ini)}</div>
    <div class="pc-name">${esc(c.name)}</div>
    <div class="pc-stats">${c.face.map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join("")}</div>
    <div class="pc-meta">${esc(c.nation)} · ${esc(c.club)}</div>${c.level > 1 ? `<i class="pc-lv">Lv ${c.level}</i>` : ""}</div>`;
}

export function enableTilt(root) { // 3D hover effect
  root.querySelectorAll(".pcard:not(.small)").forEach((el) => {
    el.onmousemove = (e) => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(600px) rotateY(${x * 20}deg) rotateX(${-y * 20}deg) scale(1.04)`;
    };
    el.onmouseleave = () => { el.style.transform = ""; };
  });
}

export function toast(msg, err = false) {
  const t = document.createElement("div"); t.className = "toast" + (err ? " bad" : ""); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
