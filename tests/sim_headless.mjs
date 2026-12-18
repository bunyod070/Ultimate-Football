// Headless simulation test: run with  node tests/sim_headless.mjs
import { Sim } from "../frontend/js/game/Sim.js";
import { PITCH, FORMATIONS, loadFormations } from "../frontend/js/game/config.js";

let fail = 0;
const check = (c, m) => { if (!c) { console.error("FAIL:", m); fail++; } };

for (const difficulty of ["easy", "medium", "hard"]) {
  const seen = new Set(), ev = { goals: 0, kicks: 0 };
  const sim = new Sim({ difficulty, events: { onGoal: () => ev.goals++, onKick: () => ev.kicks++ } });
  // scripted "user": random inputs and actions
  sim.userHook = (dt, live) => {
    if (!live || !sim.active) return;
    const a = sim.active, r = Math.random();
    a.want.set(Math.cos(r * 6.28), 0, Math.sin(r * 6.28)); a.sprint = r > .5;
    if (Math.random() < .02) sim.userPass(a.want);
    if (Math.random() < .01) sim.userShoot(.8, a.want);
    if (Math.random() < .005) sim.userSwitch();
    if (Math.random() < .01) sim.userTackle();
  };
  let steps = 0, bad = 0, over = false, outPitch = 0, run = 0, maxRun = 0, prev = "";
  while (steps < 60 * 1000 && !over) {
    sim.step(1 / 60); steps++;
    seen.add(sim.rules.state);
    const st = sim.rules.state; run = st === prev ? run + 1 : 0; prev = st; if (st !== "PLAYING" && st !== "HALF_TIME") maxRun = Math.max(maxRun, run);
    const b = sim.ball.pos;
    if (![b.x, b.y, b.z].every(Number.isFinite)) bad++;
    for (const p of sim.players) if (![p.pos.x, p.pos.z, p.vel.x, p.vel.z].every(Number.isFinite)) bad++;
    if (Math.abs(b.x) > PITCH.L / 2 + 8 || Math.abs(b.z) > PITCH.W / 2 + 8) outPitch++;
    if (sim.rules.state === "HALF_TIME") sim.rules.startSecondHalf();
    if (sim.rules.state === "FULL_TIME") over = true;
  }
  console.log(difficulty, "steps", steps, "states", [...seen].join(","), "score", sim.score.join("-"), "kicks", ev.kicks, "stats", JSON.stringify(sim.stats));
  check(maxRun < 60 * 12, difficulty + ": stuck in a restart state for " + (maxRun / 60).toFixed(1) + "s");
  check(bad === 0, difficulty + ": NaN values");
  check(over, difficulty + ": match did not reach FULL_TIME");
  check(seen.has("HALF_TIME"), difficulty + ": no half time");
  check(ev.kicks > 20, difficulty + ": almost no kicks (" + ev.kicks + ")");
  check(outPitch < 600, difficulty + ": ball far outside pitch too long (" + outPitch + ")");
  check(sim.stats.passes[1] > 3, difficulty + ": bots barely pass");
}
// ZIP 2 integration: server formations + squad attributes + tactic
const asSlots = (a) => a.map(([role, depth, lat]) => ({ role, depth, lat })); // same shape as /api/formations/
loadFormations({ "4-2-3-1": asSlots([["GK", 0, 0], ["DEF", .2, -.75], ["DEF", .2, -.25], ["DEF", .2, .25], ["DEF", .2, .75], ["MID", .36, -.35], ["MID", .36, .35], ["MID", .58, -.65], ["MID", .58, 0], ["MID", .58, .65], ["FWD", .82, 0]]) });
check(FORMATIONS["4-2-3-1"].length === 11, "loadFormations");
const squad = { formation: "4-2-3-1", tactic: { press: 2, width: 0, depth: 2 }, players: Array.from({ length: 11 }, (_, i) => ({ slot: i, name: "P" + i, ovr: 110, attrs: { pace: 90, shooting: 90, shotPower: 90, passing: 90, defending: 90, stamina: 90, dribbling: 90, reflexes: 90, handling: 90 } })) };
const s2 = new Sim({ difficulty: "hard", userSquad: squad });
check(s2.formations[0] === "4-2-3-1" && s2.players[3].name === "P3" && s2.players[3].a.pace === 90, "userSquad applied");
const narrow = s2.players[1].home.z; s2.setTactic({ width: 2 });
check(Math.abs(s2.players[1].home.z) > Math.abs(narrow), "tactic width changes anchors");
for (let i = 0; i < 60 * 60; i++) s2.step(1 / 60);
check(s2.players.every((p) => Number.isFinite(p.pos.x)), "squad sim stable");
console.log(fail ? "TESTS FAILED" : "ALL SIM TESTS PASSED");
process.exit(fail ? 1 : 0);
