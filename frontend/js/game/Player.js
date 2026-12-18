import { V3, clamp, rand } from "./math.js";

function genAttrs(role) {
  const b = () => Math.round(rand(66, 76));
  const a = { pace: b(), shotPower: b(), shooting: b(), passing: b(), defending: b(), stamina: b(), dribbling: b(), reflexes: 40, handling: 40 };
  if (role === "FWD") { a.pace += 10; a.shooting += 12; a.shotPower += 8; a.defending -= 25; }
  if (role === "MID") { a.passing += 12; a.stamina += 8; a.dribbling += 6; }
  if (role === "DEF") { a.defending += 14; a.pace -= 2; a.shooting -= 12; }
  if (role === "GK") { a.reflexes = Math.round(rand(72, 84)); a.handling = Math.round(rand(72, 84)); a.pace -= 15; }
  for (const k in a) a[k] = clamp(a[k], 30, 95);
  return a;
}

export class Player {
  constructor(team, idx, role, home) {
    this.team = team; this.idx = idx; this.role = role; this.home = home; this.num = idx + 1;
    this.a = genAttrs(role);
    this.pos = new V3(home.x, 0, home.z);
    this.vel = new V3();
    this.face = new V3(team === 0 ? 1 : -1, 0, 0);
    this.want = new V3(); this.sprint = false; this.carry = false;
    this.stamina = 1; this.kickCooldown = 0; this.tackleCooldown = 0; this.holdT = 0;
    this.thinkT = Math.random() * .3; this.kickAnim = 0; this.tackleAnim = 0; this.boost = 0;
    this.diveT = 0; this.diveDir = 1; this.celebrate = false; this.ballRank = 9; this.phase = 0;
    this.tx = null; this.tz = null; this.view = null;
  }
  tick(dt) {
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.tackleCooldown = Math.max(0, this.tackleCooldown - dt);
    this.kickAnim = Math.max(0, this.kickAnim - dt);
    this.tackleAnim = Math.max(0, this.tackleAnim - dt);
    this.boost = Math.max(0, this.boost - dt);
    this.diveT = Math.max(0, this.diveT - dt);
  }
  speed() { return this.vel.len2(); }
  move(dt, lim) {
    const w = Math.min(1, this.want.len2());
    const sprinting = this.sprint && w > 0 && this.stamina > .04;
    let top = sprinting ? 5.5 + this.a.pace * .034 : 4.2 + this.a.pace * .01;
    top *= (.78 + .22 * this.stamina);
    if (this.boost > 0) top *= 1.22;
    if (this.carry) top *= .94;
    const target = top * w;
    let dx = 0, dz = 0;
    if (w > 0) { dx = this.want.x / this.want.len2() * target; dz = this.want.z / this.want.len2() * target; }
    const ex = dx - this.vel.x, ez = dz - this.vel.z, el = Math.hypot(ex, ez);
    const acc = (w > 0 ? 14 : 18) * dt;
    if (el > acc) { this.vel.x += ex / el * acc; this.vel.z += ez / el * acc; } else { this.vel.x = dx; this.vel.z = dz; }
    if (sprinting) this.stamina = Math.max(0, this.stamina - dt / (22 + this.a.stamina * .25));
    else this.stamina = Math.min(1, this.stamina + dt / 45);
    const sp = this.vel.len2();
    if (sp > .6) {
      const k = Math.min(1, (this.carry ? 14 : 10) * dt);
      this.face.x += (this.vel.x / sp - this.face.x) * k; this.face.z += (this.vel.z / sp - this.face.z) * k;
      const fl = Math.hypot(this.face.x, this.face.z) || 1; this.face.x /= fl; this.face.z /= fl;
    }
    this.pos.x = clamp(this.pos.x + this.vel.x * dt, -lim.x, lim.x);
    this.pos.z = clamp(this.pos.z + this.vel.z * dt, -lim.z, lim.z);
    this.phase += dt * sp * 1.8;
  }
}
