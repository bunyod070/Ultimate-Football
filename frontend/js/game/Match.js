import * as THREE from "three";
import { Sim } from "./Sim.js";
import { buildStadium } from "./Pitch.js";
import { makePlayerMesh, syncPlayer, makeBallMesh, makeRing, CAMERAS, updateCamera } from "./View.js";
import { Controls } from "./Controls.js";
import { GameAudio } from "./Audio.js";
import { FORMATIONS } from "./config.js";

const QUALITY = {
  low: { pr: 1, shadows: false, shadowSize: 0, tiers: 2, crowdStep: 2.4 },
  medium: { pr: Math.min(devicePixelRatio, 1.5), shadows: true, shadowSize: 1024, tiers: 3, crowdStep: 1.6 },
  high: { pr: Math.min(devicePixelRatio, 2), shadows: true, shadowSize: 2048, tiers: 4, crowdStep: 1.1 },
  ultra: { pr: Math.min(devicePixelRatio, 2), shadows: true, shadowSize: 4096, tiers: 5, crowdStep: .9 },
};
const MSG = { KICK_OFF: "Kick-off", THROW_IN: "Throw-in", CORNER: "Corner kick", GOAL_KICK: "Goal kick", GOAL: "GOAL!" };

export function startMatch({ difficulty = "medium", formation = "4-4-2", quality = "medium", volume = .7, squad = null, tactic = null, onExit = () => {} }) {
  const q = QUALITY[quality] || QUALITY.medium;
  const root = document.createElement("div"); root.id = "game";
  root.innerHTML = `<div class="hud-top"><span>YOU</span><b id="h-score">0 - 0</b><span>BOT (${difficulty})</span><em id="h-clock">00:00</em></div>
    <div id="h-msg"></div><div id="h-name"></div><div class="hud-bar"><div id="h-stam"></div></div>
    <div class="hud-right"><button id="h-cam">Camera: Broadcast</button><button id="h-quit">Quit</button><span id="h-fps"></span></div>
    <div id="h-overlay" class="hidden"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);

  const renderer = new THREE.WebGLRenderer({ antialias: quality !== "low" });
  renderer.setPixelRatio(q.pr); renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = q.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  root.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, .5, 400);
  const { sun } = buildStadium(scene, q);
  const audio = new GameAudio(volume); audio.init();
  const controls = new Controls(root);

  const sim = new Sim({ difficulty, formation, userSquad: squad, tactic, events: {
    onKick: (t) => audio.kick(t), onWhistle: (l) => audio.whistle(l), onGoal: () => audio.cheer(),
  } });
  for (const p of sim.players) scene.add(makePlayerMesh(p));
  const ballMesh = makeBallMesh(); scene.add(ballMesh);
  const ring = makeRing(); scene.add(ring);

  let camMode = 0; const camState = {};
  const setCam = () => ($("#h-cam").textContent = "Camera: " + CAMERAS[camMode]);
  $("#h-cam").onclick = () => { camMode = (camMode + 1) % 3; setCam(); };

  sim.userHook = (dt, live) => {
    controls.update();
    for (const e of controls.consume()) {
      if (e.t === "camera") { camMode = (camMode + 1) % 3; setCam(); continue; }
      if (!live) continue;
      if (e.t === "pass") sim.userPass(controls.dir);
      else if (e.t === "shoot") sim.userShoot(e.power, controls.dir);
      else if (e.t === "through") sim.userPass(controls.dir, "through");
      else if (e.t === "skill") sim.userSkill();
      else if (e.t === "press") sim.userPressCall();
      else if (e.t === "switch") sim.userSwitch();
    }
    const u = sim.active; if (!live || !u) return;
    u.want.set(controls.dir.x, 0, controls.dir.z); u.sprint = controls.sprint;
  };

  let raf = 0, last = performance.now(), acc = 0, fpsT = 0, fpsN = 0, lowT = 0, lastState = "", stopped = false;
  const DT = 1 / 60;

  function overlay(html) { const o = $("#h-overlay"); o.innerHTML = html; o.classList.remove("hidden"); return o; }
  function onStateChange(st) {
    if (st === "HALF_TIME") {
      const o = overlay(`<h2>Half time</h2><p class="big">${sim.score[0]} - ${sim.score[1]}</p>
        <label>Formation <select id="o-form">${Object.keys(FORMATIONS).map((f) => `<option ${f === sim.formations[0] ? "selected" : ""}>${f}</option>`).join("")}</select></label>
        <button class="btn" id="o-go">Start second half</button>`);
      o.querySelector("#o-go").onclick = () => { sim.setFormation(0, o.querySelector("#o-form").value); o.classList.add("hidden"); sim.rules.startSecondHalf(); };
    } else if (st === "FULL_TIME") {
      const s = sim.stats, tot = s.possession[0] + s.possession[1] || 1;
      const res = sim.score[0] > sim.score[1] ? "You win!" : sim.score[0] < sim.score[1] ? "You lose" : "Draw";
      const o = overlay(`<h2>Full time — ${res}</h2><p class="big">${sim.score[0]} - ${sim.score[1]}</p>
        <table><tr><td>Shots</td><td>${s.shots[0]}</td><td>${s.shots[1]}</td></tr><tr><td>Possession</td><td>${Math.round(s.possession[0] / tot * 100)}%</td><td>${Math.round(s.possession[1] / tot * 100)}%</td></tr>
        <tr><td>Passes</td><td>${s.passes[0]}</td><td>${s.passes[1]}</td></tr><tr><td>Saves</td><td>${s.saves[0]}</td><td>${s.saves[1]}</td></tr></table>
        <button class="btn" id="o-exit">Back to menu</button>`);
      o.querySelector("#o-exit").onclick = stop;
    }
  }

  function hud() {
    const R = sim.rules;
    if (R.state !== lastState) { lastState = R.state; onStateChange(R.state); }
    $("#h-score").textContent = `${sim.score[0]} - ${sim.score[1]}`;
    const m = R.minute, mm = Math.floor(m), ss = Math.floor((m - mm) * 60);
    $("#h-clock").textContent = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}  ${R.half ? "2nd" : "1st"} half`;
    $("#h-msg").textContent = MSG[R.state] || "";
    if (sim.active) { $("#h-stam").style.width = Math.round(sim.active.stamina * 100) + "%"; $("#h-name").textContent = sim.active.name ? `${sim.active.name}  ${sim.active.ovr}` : ""; }
    controls.setPossession(!!sim.ball.owner && sim.ball.owner.team === 0);
  }

  function frame(now) {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now; if (dt > .1) dt = .1;
    acc += dt; while (acc >= DT) { sim.step(DT); acc -= DT; }
    for (const p of sim.players) syncPlayer(p, dt);
    const b = sim.ball; ballMesh.position.set(b.pos.x, b.pos.y, b.pos.z);
    const bs = Math.hypot(b.vel.x, b.vel.z); if (bs > .05) { ballMesh.rotation.x += b.vel.z * dt / b.r; ballMesh.rotation.z -= b.vel.x * dt / b.r; }
    if (sim.active) ring.position.set(sim.active.pos.x, .03, sim.active.pos.z);
    updateCamera(camera, camMode, sim, camState, dt);
    hud(); renderer.render(scene, camera);
    fpsT += dt; fpsN++;
    if (fpsT >= .5) { // FPS monitor + adaptive graphics
      const fps = fpsN / fpsT; $("#h-fps").textContent = Math.round(fps) + " FPS"; fpsT = 0; fpsN = 0;
      lowT = fps < 35 ? lowT + .5 : 0;
      if (lowT >= 3 && (renderer.getPixelRatio() > 1 || sun.castShadow)) { renderer.setPixelRatio(1); sun.castShadow = false; lowT = 0; }
    }
  }
  const onResize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  window.addEventListener("resize", onResize);

  function stop() {
    if (stopped) return; stopped = true; cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize); controls.dispose(); renderer.dispose();
    if (audio.ctx) audio.ctx.close(); root.remove(); onExit();
  }
  $("#h-quit").onclick = stop;
  raf = requestAnimationFrame(frame);
  return { stop, sim };
}
