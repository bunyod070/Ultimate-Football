import * as THREE from "three";

const KITS = [{ shirt: 0x1f6fff, shorts: 0xffffff, socks: 0x1f6fff, gk: 0x22c55e }, { shirt: 0xe63946, shorts: 0x111111, socks: 0xe63946, gk: 0xf5c542 }];
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];
const HAIR = [0x111111, 0x3b2b1a, 0x7a5230, 0xd9b45a];

function numberTexture(n, fg) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#" + fg.toString(16).padStart(6, "0"); g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#fff"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 32, 36);
  return new THREE.CanvasTexture(c);
}

export function makePlayerMesh(p) {
  const kit = KITS[p.team], shirt = p.role === "GK" ? kit.gk : kit.shirt;
  const skin = SKIN[(p.idx * 3 + p.team) % SKIN.length], hair = HAIR[(p.idx + p.team * 2) % HAIR.length];
  const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .8 });
  const g = new THREE.Group(), box = (w, h, d, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const back = new THREE.MeshStandardMaterial({ map: numberTexture(p.num, shirt) });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.5, .62, .28), [M(shirt), M(shirt), M(shirt), M(shirt), M(shirt), back]); // -z face = back (model faces +z)
  torso.position.y = 1.25; torso.castShadow = true; g.add(torso);
  box(.46, .2, .26, M(kit.shorts), 0, .9, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), M(skin)); head.position.y = 1.72; head.castShadow = true; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(hair)); cap.position.y = 1.74; g.add(cap);
  box(.04, .04, .04, M(0x222222), -.05, 1.74, .14); box(.04, .04, .04, M(0x222222), .05, 1.74, .14); // eyes
  const limb = (x, y, len, w, mats) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); g.add(piv); mats.forEach(([m, h, oy]) => box(w, h, w, m, 0, oy, 0, piv)); return piv; };
  const legL = limb(-.13, .88, .88, .14, [[M(kit.socks), .45, -.62], [M(skin), .4, -.2], [M(0x111111), .1, -.88]]);
  const legR = limb(.13, .88, .88, .14, [[M(kit.socks), .45, -.62], [M(skin), .4, -.2], [M(0x111111), .1, -.88]]);
  const armL = limb(-.33, 1.52, .6, .11, [[M(skin), .55, -.27]]), armR = limb(.33, 1.52, .6, .11, [[M(skin), .55, -.27]]);
  p.view = { group: g, legL, legR, armL, armR, torso };
  return g;
}

export function syncPlayer(p, dt) {
  const v = p.view, sp = p.speed(), k = Math.min(1, sp / 8);
  v.group.position.set(p.pos.x, 0, p.pos.z);
  v.group.rotation.y = Math.atan2(p.face.x, p.face.z);
  const sw = Math.sin(p.phase) * (.15 + .85 * k) * (sp > .3 ? 1 : 0);
  v.legL.rotation.x = sw; v.legR.rotation.x = -sw;
  v.armL.rotation.x = -sw * .8; v.armR.rotation.x = sw * .8;
  v.torso.rotation.x = .05 + k * .18;
  if (p.kickAnim > 0) v.legR.rotation.x = -1.2 * Math.sin((p.kickAnim / .3) * Math.PI);
  v.group.rotation.x = p.tackleAnim > 0 ? 1.0 * Math.sin((p.tackleAnim / .3) * Math.PI) : 0;
  v.group.rotation.z = p.diveT > 0 ? p.diveDir * 1.1 * Math.sin((p.diveT / .5) * Math.PI) : 0;
  if (p.celebrate) { v.armL.rotation.x = v.armR.rotation.x = -2.8; v.group.position.y = Math.abs(Math.sin(performance.now() / 150)) * .25; }
}

export function makeBallMesh() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }));
  m.castShadow = true; return m;
}

export function makeRing() {
  const r = new THREE.Mesh(new THREE.RingGeometry(.6, .78, 28), new THREE.MeshBasicMaterial({ color: 0xf5c542, side: THREE.DoubleSide }));
  r.rotation.x = -Math.PI / 2; r.position.y = .03; return r;
}

export const CAMERAS = ["Broadcast", "Dynamic", "Action"];

export function updateCamera(cam, mode, sim, st, dt) {
  const b = sim.ball.pos, a = sim.active, k = 1 - Math.exp(-3 * dt);
  const goal = sim.rules.state === "GOAL";
  let tp, look;
  if (mode === 0) { // Broadcast
    const x = Math.max(-28, Math.min(28, b.x * .8)), z = b.z * .25, h = goal ? 20 : 34, d = goal ? 30 : 46;
    tp = [x, h, z + d]; look = [x, 0, z * .5 + 2];
  } else if (mode === 1) { // Dynamic
    tp = [b.x * .9, goal ? 12 : 20, b.z * .5 + (goal ? 18 : 30)]; look = [b.x, 0, b.z];
  } else { // Action: behind the controlled player
    const f = a ? a.face : { x: 1, z: 0 }, pos = a ? a.pos : b;
    tp = [pos.x - f.x * 13, 8, pos.z - f.z * 13]; look = [pos.x + f.x * 10, 1, pos.z + f.z * 10];
  }
  st.p = st.p || tp.slice(); st.l = st.l || look.slice();
  for (let i = 0; i < 3; i++) { st.p[i] += (tp[i] - st.p[i]) * k; st.l[i] += (look[i] - st.l[i]) * k; }
  cam.position.set(st.p[0], st.p[1], st.p[2]); cam.lookAt(st.l[0], st.l[1], st.l[2]);
}
