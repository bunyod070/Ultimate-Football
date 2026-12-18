import { V3 } from "./math.js";

// Ball physics: gravity, air drag, bounce, rolling friction, spin curve.
export class Ball {
  constructor() {
    this.r = .22;
    this.pos = new V3(0, this.r, 0);
    this.vel = new V3();
    this.owner = null;      // player currently controlling (dribbling) the ball
    this.lastTouch = null;
    this.spin = 0;
    this.rollDist = 0;
  }
  reset(x, z) { this.pos.set(x, this.r, z); this.vel.set(0, 0, 0); this.owner = null; this.spin = 0; }
  kick(player, dir, speed, lift = 0, spin = 0) {
    this.owner = null; this.lastTouch = player;
    this.vel.set(dir.x * speed, lift, dir.z * speed);
    this.pos.y = Math.max(this.pos.y, this.r);
    this.spin = spin;
    player.kickCooldown = .45;
  }
  step(dt) {
    const v = this.vel;
    if (this.owner) {
      const o = this.owner;
      this.pos.set(o.pos.x + o.face.x * .75, this.r, o.pos.z + o.face.z * .75);
      v.set(o.vel.x, 0, o.vel.z);
      return;
    }
    v.y -= 9.81 * dt;
    const sp = v.length();
    const k = .012 * sp * dt; // quadratic air resistance
    v.x -= v.x * k; v.y -= v.y * k; v.z -= v.z * k;
    if (this.spin && this.pos.y > this.r + .05) { // Magnus-like curve
      const a = this.spin * dt, c = Math.cos(a), s = Math.sin(a);
      const vx = v.x * c - v.z * s; v.z = v.x * s + v.z * c; v.x = vx;
      this.spin *= Math.pow(.6, dt);
    }
    this.pos.x += v.x * dt; this.pos.y += v.y * dt; this.pos.z += v.z * dt;
    if (this.pos.y <= this.r) {
      this.pos.y = this.r;
      if (v.y < -1.2) { v.y = -v.y * .62; v.x *= .9; v.z *= .9; } else v.y = 0;
    }
    if (this.pos.y <= this.r + .001 && v.y === 0) { // rolling friction
      const f = Math.max(0, 1 - 1.1 * dt);
      v.x *= f; v.z *= f;
      if (Math.hypot(v.x, v.z) < .05) { v.x = 0; v.z = 0; }
    }
  }
}
