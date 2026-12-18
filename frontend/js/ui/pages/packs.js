import { api } from "../../core/api.js";
import { GameAudio } from "../../game/Audio.js";
import { cardHTML, enableTilt, esc, sleep, toast } from "../cards.js";

const TIER_COLOR = { A: "#f5c542", B: "#2ea8ff", C: "#c0c8d8" };

export async function packsPage(el, ctx) {
  const packs = await api("/packs/");
  el.innerHTML = `<h2>Packs</h2><div class="packs">${packs.map((p) => `<div class="panel pack-box"><div class="pack-art">PACK</div><h3>${esc(p.name)}</h3>
    <table>${p.odds.map((o) => `<tr><td>Pack ${o.tier}</td><td>OVR ${o.ovr}</td><td>${o.chance}%</td></tr>`).join("")}</table>
    <button class="btn small" data-p="${p.id}" data-c="coins">Open · ${p.price_coins} coins</button>
    <button class="btn small alt" data-p="${p.id}" data-c="diamonds">Open · ${p.price_diamonds} diamonds</button></div>`).join("")}</div>
    <p>Result is drawn on the server with a secure random generator and saved as a transaction + pack opening.</p>`;
  el.onclick = (e) => { const b = e.target.closest("button[data-p]"); if (b) openPack(+b.dataset.p, b.dataset.c, ctx); };
}

async function openPack(id, currency, ctx) {
  const audio = new GameAudio(.6); audio.init();
  const ov = document.createElement("div"); ov.className = "pack-ov";
  ov.innerHTML = `<canvas class="fx"></canvas><div class="orb"></div><div class="reveal"></div>`; document.body.appendChild(ov);
  audio.tone(120, .8, "sawtooth", .12);
  let res;
  try { res = await api("/packs/open/", { method: "POST", body: { pack_id: id, currency } }); }
  catch (e) { ov.remove(); toast(e.message, true); return; }
  await sleep(1700);
  const color = TIER_COLOR[res.tier], orb = ov.querySelector(".orb");
  orb.style.setProperty("--c", color); orb.classList.add("burst"); ov.classList.add("flash");
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => audio.tone(f, .35, "triangle", .25), i * 120));
  particles(ov.querySelector(".fx"), color);
  await sleep(450);
  const rv = ov.querySelector(".reveal");
  rv.innerHTML = `<div class="tier" style="color:${color}">Pack ${res.tier}</div><div class="flip">${cardHTML(res.card)}</div><button class="btn small" id="pk-ok">Collect</button>`;
  enableTilt(rv);
  rv.querySelector("#pk-ok").onclick = () => { ov.remove(); if (audio.ctx) audio.ctx.close(); ctx.refresh(); };
}

function particles(cv, color) {
  const g = cv.getContext("2d"); cv.width = innerWidth; cv.height = innerHeight;
  const ps = Array.from({ length: 140 }, () => { const a = Math.random() * 6.28, s = 2 + Math.random() * 9; return { x: cv.width / 2, y: cv.height / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 }; });
  let last = performance.now();
  (function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = color;
    let alive = false;
    for (const p of ps) { p.x += p.vx; p.y += p.vy; p.vy += .12; p.life -= dt * .6; if (p.life > 0) { alive = true; g.globalAlpha = p.life; g.fillRect(p.x, p.y, 4, 4); } }
    if (alive && cv.isConnected) requestAnimationFrame(tick);
  })(last);
}
