import { PITCH, FORMATIONS, DIFFICULTY } from "./config.js";
import { V3, clamp, rand, dist } from "./math.js";
import { Ball } from "./Ball.js";
import { Player } from "./Player.js";
import { Rules } from "./Rules.js";
import * as AI from "./AI.js";

// Match simulation: pure logic, no rendering. Fixed timestep (60 Hz) driven by Match.js.
export class Sim {
  constructor({ difficulty = "medium", formation = "4-4-2", events = {}, userSquad = null, tactic = null } = {}) {
    if (userSquad && FORMATIONS[userSquad.formation]) formation = userSquad.formation;
    this.tactic = Object.assign({ press: 1, width: 1, depth: 1 }, tactic || (userSquad && userSquad.tactic) || {});
    this.diff = DIFFICULTY[difficulty]; this.difficulty = difficulty; this.events = events;
    this.ball = new Ball(); this.players = []; this.score = [0, 0]; this.incoming = null;
    this.stats = { shots: [0, 0], passes: [0, 0], saves: [0, 0], possession: [0, 0] };
    this.userPress = 0; this.manualLock = 0; this.active = null; this.userHook = null;
    const names = Object.keys(FORMATIONS);
    this.formations = [formation, names[Math.floor(Math.random() * names.length)]];
    for (const team of [0, 1]) FORMATIONS[this.formations[team]].forEach(([role, d, l], i) => {
      const p = new Player(team, i, role, this.homeOf(team, role, d, l, team === 0));
      p.slot = { d, l }; this.players.push(p);
    });
    if (userSquad) for (const u of userSquad.players) {
      const p = this.players[u.slot]; if (!p) continue;
      p.name = u.name; p.ovr = u.ovr; Object.assign(p.a, u.attrs);
    }
    this.rules = new Rules(this);
    this.rules.begin();
    for (const p of this.players) { p.pos.x = p.home.x; p.pos.z = p.home.z; }
    this.updateActive(0);
  }
  // The user's tactic (depth / width) shifts the formation anchors of team 0.
  homeOf(team, role, d, l, tactical = false) {
    const dir = team === 0 ? 1 : -1, t = this.tactic;
    const dx = tactical ? dir * (t.depth - 1) * 3 : 0, wz = tactical ? [.8, 1, 1.2][t.width] : 1;
    return { x: role === "GK" ? -dir * 50.5 : dir * (-48 + d * 80) + dx, z: Math.max(-31, Math.min(31, l * 30 * wz)) };
  }
  setTactic(t) {
    Object.assign(this.tactic, t);
    for (const p of this.players) if (p.team === 0) p.home = this.homeOf(0, p.role, p.slot.d, p.slot.l, true);
  }
  setFormation(team, name) {
    this.formations[team] = name;
    FORMATIONS[name].forEach(([role, d, l], i) => {
      const p = this.players[team * 11 + i]; p.role = role; p.slot = { d, l }; p.home = this.homeOf(team, role, d, l, team === 0);
    });
  }

  updateRanks() {
    for (const team of [0, 1]) {
      const list = this.players.filter((p) => p.team === team && p.role !== "GK");
      const b = this.ball.pos;
      list.sort((a, c) => Math.hypot(a.pos.x - b.x, a.pos.z - b.z) - Math.hypot(c.pos.x - b.x, c.pos.z - b.z));
      list.forEach((p, i) => (p.ballRank = i));
      for (const p of this.players) if (p.team === team && p.role === "GK") p.ballRank = 9;
    }
  }
  updateActive(dt) {
    this.manualLock = Math.max(0, this.manualLock - dt);
    const b = this.ball;
    if (b.owner && b.owner.team === 0) { this.active = b.owner; return; }
    const mine = this.players.filter((p) => p.team === 0 && p.role !== "GK");
    let near = mine[0], nd = 1e9;
    for (const p of mine) { const d = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z); if (d < nd) { nd = d; near = p; } }
    if (!this.active || (this.active.role === "GK" && b.owner !== this.active)) this.active = near;
    else if (this.manualLock <= 0 && near !== this.active && nd < Math.hypot(this.active.pos.x - b.pos.x, this.active.pos.z - b.pos.z) - 2.5) this.active = near;
  }

  step(dt) {
    const R = this.rules, b = this.ball, live = R.state === "PLAYING";
    this.userPress = Math.max(0, this.userPress - dt);
    if (this.incoming) { this.incoming.time -= dt; if (this.incoming.time <= 0 || b.owner) this.incoming = null; }
    for (const p of this.players) { p.tick(dt); p.carry = b.owner === p; }
    this.updateRanks(); this.updateActive(dt);
    if (this.userHook) this.userHook(dt, live);
    for (const p of this.players) {
      if (!live) AI.anchorMove(p, this);
      else if (p !== this.active) AI.updateBot(p, this, dt);
      else if (p.role === "GK") AI.gkUpdate(p, this, dt);
    }
    const lim = { x: PITCH.L / 2 + 4, z: PITCH.W / 2 + 4 };
    for (const p of this.players) p.move(dt, lim);
    this.separate();
    if (R.state === "PLAYING" || R.state === "GOAL") b.step(dt);
    if (live) { this.contact(); if (b.owner) this.stats.possession[b.owner.team] += dt; }
    R.update(dt);
  }

  separate() {
    const P = this.players;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const dx = P[j].pos.x - P[i].pos.x, dz = P[j].pos.z - P[i].pos.z, d = Math.hypot(dx, dz);
      if (d < .75 && d > 1e-4) { const k = (.75 - d) * .5 / d; P[i].pos.x -= dx * k; P[i].pos.z -= dz * k; P[j].pos.x += dx * k; P[j].pos.z += dz * k; }
    }
  }

  contact() {
    const b = this.ball; let o = b.owner;
    if (o) return; // tackles are resolved by attemptTackle()
    const sp = b.vel.len2(); let best = null, bd = 1e9;
    for (const p of this.players) {
      if (p.kickCooldown > 0) continue;
      const d = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best || bd > 1.0 || b.pos.y > 1.4) return;
    if (sp < 22) { b.owner = best; b.lastTouch = best; best.holdT = 0; if (this.incoming && this.incoming.player === best) this.incoming = null; }
    else if (!b.lastTouch || best.team !== b.lastTouch.team) { // shot blocked
      b.vel.x *= -.3; b.vel.z = b.vel.z * .3 + rand(-4, 4); b.vel.y = 2; b.lastTouch = best; best.kickCooldown = .25;
      this.events.onKick && this.events.onKick("block");
    }
  }

  // ---- user actions (called by Match.js from controls) ----
  userDir(d) { return Math.hypot(d.x, d.z) > .2 ? { x: d.x / Math.hypot(d.x, d.z), z: d.z / Math.hypot(d.x, d.z) } : { x: this.active.face.x, z: this.active.face.z }; }
  userPass(d, type = "pass") {
    const u = this.active; if (!u || this.ball.owner !== u) return;
    const dir = this.userDir(d), best = AI.bestPass(this, u, dir, null);
    if (best) AI.passBall(this, u, best.t, type, .05);
    else { u.face.set(dir.x, 0, dir.z); this.ball.kick(u, new V3(dir.x, 0, dir.z), type === "through" ? 18 : 13, 0, 0); u.kickAnim = .25; this.stats.passes[0]++; this.events.onKick && this.events.onKick("pass"); }
  }
  userShoot(power, d) {
    const u = this.active; if (!u) return;
    if (this.ball.owner !== u) return this.userTackle();
    AI.shoot(this, u, power, Math.hypot(d.x, d.z) > .2 ? clamp(d.z * 3.2, -3.4, 3.4) : rand(-3, 3), .05);
  }
  userTackle() {
    const u = this.active; if (!u || u.tackleCooldown > 0 || this.ball.owner === u) return;
    if (!AI.attemptTackle(this, u, 1.8, .62)) { u.tackleCooldown = .8; u.tackleAnim = .3; u.vel.x += u.face.x * 2; u.vel.z += u.face.z * 2; }
  }
  userSkill() { if (this.active) this.active.boost = .4; }
  userPressCall() { this.userPress = 4; }
  userSwitch() {
    const b = this.ball.pos, cur = this.active;
    let best = null, bd = 1e9;
    for (const p of this.players) {
      if (p.team !== 0 || p.role === "GK" || p === cur) continue;
      const d = Math.hypot(p.pos.x - b.x, p.pos.z - b.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) { this.active = best; this.manualLock = 1.5; }
  }
}
