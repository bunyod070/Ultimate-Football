import { PITCH, HALF_REAL } from "./config.js";
import { clamp } from "./math.js";
import { dirOf } from "./AI.js";

const L = PITCH.L / 2, W = PITCH.W / 2, HG = PITCH.GOAL_W / 2;

// RuleEngine + MatchState machine.
// States: PRE_MATCH, KICK_OFF, PLAYING, GOAL, THROW_IN, CORNER, GOAL_KICK, HALF_TIME, FULL_TIME
export class Rules {
  constructor(sim) {
    this.s = sim; this.state = "PRE_MATCH"; this.timer = 0; this.half = 0; this.halfT = 0; this.restart = null; this.concede = 0;
  }
  get minute() { return this.half * 45 + Math.min(45, this.halfT / HALF_REAL * 45); }
  setState(st, msg = "") { this.state = st; this.s.events.onState && this.s.events.onState(st, msg); }
  whistle(long) { this.s.events.onWhistle && this.s.events.onWhistle(long); }

  begin() { this.kickoff(0); }
  kickoff(team) { this.beginRestart("KICK_OFF", team, { x: 0, z: 0 }, "Kick-off"); }
  throwIn(team, x, z) { this.beginRestart("THROW_IN", team, { x, z }, "Throw-in"); }
  corner(team, side, z) { this.beginRestart("CORNER", team, { x: side * (L - .4), z: Math.sign(z || 1) * (W - .4) }, "Corner kick"); }
  goalKick(team, side) { this.beginRestart("GOAL_KICK", team, { x: side * (L - 5.5), z: 0 }, "Goal kick"); }

  beginRestart(type, team, spot, msg) {
    const s = this.s; s.ball.reset(spot.x, spot.z); s.incoming = null;
    let pool = s.players.filter((p) => p.team === team && p.role !== "GK");
    if (type === "GOAL_KICK") pool = s.players.filter((p) => p.team === team && p.role === "GK");
    if (type === "KICK_OFF") pool = pool.filter((p) => p.role === "FWD");
    pool.sort((a, b) => Math.hypot(a.pos.x - spot.x, a.pos.z - spot.z) - Math.hypot(b.pos.x - spot.x, b.pos.z - spot.z));
    this.restart = { type, team, spot, taker: pool[0] };
    this.timer = 0; this.setState(type, msg); this.whistle(type === "KICK_OFF");
  }

  goal(team) {
    const s = this.s; s.score[team]++; s.ball.owner = null; this.concede = 1 - team; this.timer = 0;
    const scorer = s.ball.lastTouch;
    for (const p of s.players) p.celebrate = p.team === team;
    this.setState("GOAL", "GOAL!");
    s.events.onGoal && s.events.onGoal(team, scorer);
  }

  startSecondHalf() {
    if (this.state !== "HALF_TIME") return;
    this.half = 1; this.halfT = 0; this.kickoff(1);
  }

  update(dt) {
    const s = this.s, b = s.ball;
    switch (this.state) {
      case "KICK_OFF": case "THROW_IN": case "CORNER": case "GOAL_KICK": {
        this.timer += dt;
        const r = this.restart, t = r.taker;
        const near = Math.hypot(t.pos.x - r.spot.x, t.pos.z - r.spot.z) < 1.6;
        if ((this.timer > 1.6 && near) || this.timer > 4.5) {
          if (!near) { t.pos.x = r.spot.x - dirOf(t.team) * .9; t.pos.z = r.spot.z; }
          for (const p of s.players) p.celebrate = false;
          // taker always faces the pitch, so the carried ball starts in play
          const fx = r.type === "KICK_OFF" ? dirOf(t.team) : -r.spot.x, fz = r.type === "KICK_OFF" ? 0 : -r.spot.z, fl = Math.hypot(fx, fz) || 1;
          t.face.set(fx / fl, 0, fz / fl); t.vel.set(0, 0, 0);
          b.reset(r.spot.x, r.spot.z); b.owner = t; b.lastTouch = t; t.holdT = 0; t.kickCooldown = 0;
          this.setState("PLAYING", "");
        }
        break;
      }
      case "PLAYING":
        this.halfT += dt;
        if (this.halfT >= HALF_REAL) { this.endHalf(); break; }
        this.goalFrame(); this.checkBounds();
        break;
      case "GOAL": {
        this.timer += dt;
        if (Math.abs(b.pos.x) > L) { // net: stop the ball inside the goal
          const side = Math.sign(b.pos.x), k = Math.max(0, 1 - 3 * dt);
          b.vel.x *= k; b.vel.z *= k;
          if (Math.abs(b.pos.x) > L + 2.3) { b.pos.x = side * (L + 2.3); b.vel.x *= -.1; }
          b.pos.z = clamp(b.pos.z, -HG + .2, HG - .2);
          if (b.pos.y > PITCH.GOAL_H) { b.pos.y = PITCH.GOAL_H; b.vel.y = -Math.abs(b.vel.y) * .3; }
        }
        if (this.timer > 4) this.kickoff(this.concede);
        break;
      }
    }
  }

  endHalf() {
    this.s.ball.owner = null; this.whistle(true);
    if (this.half === 0) this.setState("HALF_TIME", "Half time"); else this.setState("FULL_TIME", "Full time");
  }

  goalFrame() { // goalposts and crossbar collisions
    const b = this.s.ball; if (b.owner) return;
    for (const side of [-1, 1]) {
      const gx = side * L;
      if (Math.abs(b.pos.x - gx) < .35 && b.pos.y < PITCH.GOAL_H + .2) {
        for (const pz of [-HG, HG]) {
          const dx = b.pos.x - gx, dz = b.pos.z - pz, d = Math.hypot(dx, dz);
          if (d < b.r + .08 && d > 1e-4) {
            const nx = dx / d, nz = dz / d, vn = b.vel.x * nx + b.vel.z * nz;
            if (vn < 0) { b.vel.x -= 1.7 * vn * nx; b.vel.z -= 1.7 * vn * nz; this.s.events.onKick && this.s.events.onKick("post"); }
          }
        }
        if (Math.abs(b.pos.z) < HG && Math.abs(b.pos.y - PITCH.GOAL_H) < .2 && Math.abs(b.pos.x - gx) < .2 && b.vel.y !== 0) {
          b.vel.y = -b.vel.y * .6; b.vel.x *= -.5; this.s.events.onKick && this.s.events.onKick("post");
        }
      }
    }
  }

  checkBounds() {
    const b = this.s.ball, lt = b.lastTouch ? b.lastTouch.team : 0;
    if (Math.abs(b.pos.x) > L) {
      const side = b.pos.x > 0 ? 1 : -1, attack = side > 0 ? 0 : 1;
      if (Math.abs(b.pos.z) < HG && b.pos.y < PITCH.GOAL_H) return this.goal(attack);
      return lt === attack ? this.goalKick(1 - attack, side) : this.corner(attack, side, b.pos.z);
    }
    if (Math.abs(b.pos.z) > W) this.throwIn(1 - lt, clamp(b.pos.x, -L + 1, L - 1), Math.sign(b.pos.z) * W);
  }
}
