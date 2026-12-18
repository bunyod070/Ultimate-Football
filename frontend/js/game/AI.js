import { PITCH } from "./config.js";
import { V3, clamp, rand, dist, segDist } from "./math.js";

const L = PITCH.L / 2, W = PITCH.W / 2;
export const dirOf = (t) => (t === 0 ? 1 : -1);

export function steer(p, tx, tz, sprint, arrive = 3) {
  const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
  if (d < .5) { p.want.set(0, 0, 0); p.sprint = false; return; }
  const k = Math.max(.3, Math.min(1, d / arrive));
  p.want.set(dx / d * k, 0, dz / d * k);
  p.sprint = sprint && d > 4;
}

// Tactical anchor: formation position shifted by ball and by phase of play.
export function anchor(p, s) {
  const b = s.ball.pos, d = dirOf(p.team), o = s.ball.owner;
  let ax = p.home.x + b.x * .35, az = p.home.z + b.z * .25;
  if (o && o.team === p.team) ax += d * (p.role === "FWD" ? 12 : p.role === "MID" ? 7 : 3);
  else if (o) ax -= d * 4;
  return { x: clamp(ax, -50, 50), z: clamp(az, -30, 30) };
}

export function nearestOpp(p, s) {
  let best = null, bd = 1e9;
  for (const o of s.players) if (o.team !== p.team) { const d = dist(p, o); if (d < bd) { bd = d; best = o; } }
  return { p: best, d: bd };
}

export function bestPass(s, p, dirVec, diff) {
  const dir = dirOf(p.team); let best = null;
  for (const t of s.players) {
    if (t.team !== p.team || t === p) continue;
    const dd = dist(p, t); if (dd < 5 || dd > 42) continue;
    if (t.role === "GK" && p.role !== "DEF") continue;
    let ang = 0;
    if (dirVec) { ang = ((t.pos.x - p.pos.x) * dirVec.x + (t.pos.z - p.pos.z) * dirVec.z) / dd; if (ang < .5) continue; }
    let open = 20, lane = 20;
    for (const o of s.players) {
      if (o.team === p.team) continue;
      open = Math.min(open, dist(o, t));
      lane = Math.min(lane, segDist(o.pos, p.pos, t.pos));
    }
    const forward = (t.pos.x - p.pos.x) * dir;
    let score = forward * .07 + Math.min(open, 10) * .4 + Math.min(lane, 6) * .9 - dd * .03 + (dirVec ? ang * 4 : 0);
    if (diff) score += rand(-diff.noise, diff.noise);
    if (!best || score > best.score) best = { t, score, forward, lane, dd };
  }
  return best;
}

export function passBall(s, p, t, type, err) {
  const lead = type === "through" ? 1.0 : .45;
  let tx = t.pos.x + t.vel.x * lead, tz = t.pos.z + t.vel.z * lead;
  if (type === "through") tx += dirOf(p.team) * 5;
  tx = clamp(tx, -L + 1, L - 1); tz = clamp(tz, -W + 1, W - 1);
  const dx = tx - p.pos.x, dz = tz - p.pos.z, dd = Math.hypot(dx, dz) || 1;
  const ang = Math.atan2(dz, dx) + (Math.random() - .5) * 2 * err * (1.3 - p.a.passing / 100 * .6);
  const speed = Math.min(30, 5 + dd * 1.15) * (type === "through" ? 1.05 : 1);
  const lift = dd > 24 ? Math.min(8, 2 + (dd - 24) * .2) : 0;
  const dir = new V3(Math.cos(ang), 0, Math.sin(ang));
  p.face.set(dir.x, 0, dir.z);
  s.ball.kick(p, dir, speed, lift, 0);
  p.kickAnim = .25; s.stats.passes[p.team]++;
  s.incoming = { player: t, x: tx, z: tz, time: 2.2 };
  s.events.onKick && s.events.onKick("pass");
}

export function shoot(s, p, power, aimZ, err) {
  const gx = dirOf(p.team) * (L + .3);
  const dx = gx - p.pos.x, dz = aimZ - p.pos.z, dd = Math.hypot(dx, dz) || 1;
  const acc = 1.35 - p.a.shooting / 100 * .7;
  const ang = Math.atan2(dz, dx) + (Math.random() - .5) * 2 * err * acc * (1.5 - power * .5);
  const speed = (14 + p.a.shotPower * .14) * (.55 + .45 * power);
  const t = dd / speed;
  const lift = clamp((rand(.3, 1.6) + 4.9 * t * t) / t, 0, 10);
  const dir = new V3(Math.cos(ang), 0, Math.sin(ang));
  p.face.set(dir.x, 0, dir.z);
  s.ball.kick(p, dir, speed, lift, (Math.random() - .5) * (power > .7 ? 1.2 : .6));
  p.kickAnim = .3; s.stats.shots[p.team]++;
  s.events.onKick && s.events.onKick("shot");
}

function clearBall(s, p) {
  const d = dirOf(p.team);
  const dir = new V3(d, 0, (p.pos.z >= 0 ? 1 : -1) * rand(.5, .9));
  const l = dir.len2(); dir.x /= l; dir.z /= l;
  p.face.set(dir.x, 0, dir.z);
  s.ball.kick(p, dir, 22, 6, 0); p.kickAnim = .3;
  s.events.onKick && s.events.onKick("pass");
}

export function attemptTackle(s, p, radius, rate) {
  const o = s.ball.owner;
  if (!o || o.team === p.team || p.tackleCooldown > 0 || dist(p, o) > radius) return false;
  p.tackleCooldown = 1.0; p.tackleAnim = .3;
  if (Math.random() < rate * (.7 + p.a.defending / 100 * .6) * (1.15 - o.a.dribbling / 100 * .4)) {
    s.ball.owner = p; s.ball.lastTouch = p; p.holdT = 0; o.kickCooldown = .7;
    s.events.onKick && s.events.onKick("tackle");
    return true;
  }
  return false;
}

function ownerDecide(p, s) {
  const d = s.diff, dir = dirOf(p.team), gx = dir * L;
  const dg = Math.hypot(gx - p.pos.x, p.pos.z);
  const opp = nearestOpp(p, s), pressed = opp.d < 3.2;
  if (dg < 24 && Math.abs(p.pos.z) < 22 && (dg < 15 || Math.random() < .4)) return shoot(s, p, 1, rand(-3, 3), d.shootErr);
  const best = bestPass(s, p, null, d);
  if (pressed && p.pos.x * dir < -38 && !best) return clearBall(s, p);
  if (best && (pressed || p.holdT > 1.6 || (best.forward > 12 && best.lane > 3) || (p.role === "DEF" && p.holdT > .7)))
    return passBall(s, p, best.t, "pass", d.passErr);
}

function dribbleSteer(p, s) {
  const dir = dirOf(p.team);
  let tx = p.pos.x + dir * 10, tz = p.pos.z * .85;
  const o = nearestOpp(p, s);
  if (o.d < 7 && (o.p.pos.x - p.pos.x) * dir > -1) tz += (Math.sign(p.pos.z - o.p.pos.z) || 1) * 6;
  if (Math.abs(p.pos.x * dir) > 30) tz = p.pos.z * .6;
  steer(p, tx, clamp(tz, -30, 30), o.d > 5, 2);
}

export function pressCount(s, team) {
  return team === 1 ? s.diff.press : Math.max(1, 2 + (s.tactic.press - 1) + (s.userPress > 0 ? 1 : 0));
}

export function updateBot(p, s, dt) {
  if (p.role === "GK") return gkUpdate(p, s, dt);
  const b = s.ball, d = s.diff, owner = b.owner;
  p.thinkT -= dt;
  if (owner === p) {
    p.holdT += dt;
    if (p.thinkT <= 0) { p.thinkT = d.think * (.6 + Math.random() * .8); ownerDecide(p, s); }
    if (b.owner === p) dribbleSteer(p, s);
    return;
  }
  if (!owner && s.incoming && s.incoming.player === p) { steer(p, s.incoming.x, s.incoming.z, true, 2); return; }
  if (!owner) {
    if (p.ballRank < 2) { steer(p, b.pos.x + b.vel.x * .35, b.pos.z + b.vel.z * .35, true, 2.5); return; }
    const a = anchor(p, s); steer(p, a.x, a.z, false); return;
  }
  if (owner.team !== p.team) {
    if (p.ballRank < pressCount(s, p.team)) {
      if (p.thinkT <= 0 || p.tx === null) { p.thinkT = d.think; p.tx = owner.pos.x + owner.vel.x * .25; p.tz = owner.pos.z + owner.vel.z * .25; }
      steer(p, p.tx, p.tz, true, 1.5);
      if (dist(p, owner) < 1.1) attemptTackle(s, p, 1.1, d.tackle);
      return;
    }
    const a = anchor(p, s); steer(p, a.x, a.z, false); return;
  }
  const a = anchor(p, s);
  steer(p, a.x, a.z, p.role === "FWD", 3);
}

// Restarts / goal celebration: everybody walks to the right spot.
export function anchorMove(p, s) {
  const r = s.rules.restart, st = s.rules.state;
  p.want.set(0, 0, 0); p.sprint = false;
  if (st === "GOAL" || st === "HALF_TIME" || st === "FULL_TIME") { p.want.set(0, 0, 0); return; }
  if (r && r.taker === p) return steer(p, r.spot.x, r.spot.z, true, 2);
  let a = { x: p.home.x, z: p.home.z };
  if (r && r.type === "KICK_OFF") a = { x: p.team === 0 ? Math.min(a.x, -2) : Math.max(a.x, 2), z: a.z };
  else if (r) {
    const bz = s.ball.pos;
    a = { x: clamp(p.home.x + bz.x * .35, -50, 50), z: clamp(p.home.z + bz.z * .25, -30, 30) };
    if (r.type === "CORNER" && p.team === r.team && p.role !== "GK" && p.role !== "DEF")
      a = { x: dirOf(p.team) * 45, z: ((p.idx % 5) - 2) * 4.5 };
  }
  if (p.role === "GK") a = { x: -dirOf(p.team) * (L - 2), z: 0 };
  steer(p, a.x, a.z, true, 2);
}

export function gkUpdate(g, s, dt) {
  const b = s.ball, d = s.diff, dir = dirOf(g.team), own = -dir * L, lineX = own + dir * 1.6;
  if (b.owner === g) {
    g.holdT += dt; g.want.set(0, 0, 0); g.sprint = false;
    if (g.holdT > 1.1) {
      const best = bestPass(s, g, null, d);
      if (best) passBall(s, g, best.t, "pass", d.passErr); else clearBall(s, g);
    }
    return;
  }
  let tx = lineX, tz = clamp(b.pos.z * (Math.abs(b.pos.x - own) < 30 ? .2 : .12), -3.2, 3.2), danger = false;
  if (!b.owner && b.vel.x * (-dir) > 2) {
    const t = (own - b.pos.x) / b.vel.x;
    if (t > 0 && t < 2.2) {
      const zc = b.pos.z + b.vel.z * t;
      if (Math.abs(zc) < PITCH.GOAL_W / 2 + 1.5) { tz = clamp(zc, -3.4, 3.4) * d.gkReact + tz * (1 - d.gkReact); danger = true; }
    }
  }
  if (!danger && !b.owner && Math.hypot(b.pos.x - lineX, b.pos.z) < 9 && b.vel.len2() < 4) { tx = b.pos.x; tz = b.pos.z; }
  steer(g, tx, tz, danger || tx !== lineX, 1.2);
  if (!b.owner && g.kickCooldown <= 0 && Math.abs(b.pos.x - own) < 17) {
    const dd = Math.hypot(b.pos.x - g.pos.x, b.pos.y - 1.0, b.pos.z - g.pos.z);
    const reach = 1.5 + g.a.reflexes * .01;
    if (dd < reach && b.pos.y < 2.5) {
      const sp = b.vel.length();
      const chance = clamp(d.gkReact * (.55 + g.a.handling / 200) - sp * .012 + .15, .08, .95);
      g.diveT = .5; g.diveDir = Math.sign(b.pos.z - g.pos.z) || 1;
      if (sp < 9 || Math.random() < chance) {
        if (sp > 12) s.stats.saves[g.team]++;
        if (sp < 20 || Math.random() < .5) { b.owner = g; b.lastTouch = g; g.holdT = 0; b.vel.set(0, 0, 0); }
        else { b.vel.x *= -.35; b.vel.z += rand(-6, 6); b.vel.y = Math.abs(b.vel.y) + 2; b.lastTouch = g; g.kickCooldown = .5; }
      } else g.kickCooldown = .4;
    }
  }
}
