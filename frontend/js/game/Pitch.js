import * as THREE from "three";
import { PITCH } from "./config.js";

const L = PITCH.L / 2, W = PITCH.W / 2, HG = PITCH.GOAL_W / 2, GH = PITCH.GOAL_H;

function pitchTexture() {
  const S = 16, cw = 121 * S, ch = 84 * S, c = document.createElement("canvas");
  c.width = cw; c.height = ch; const g = c.getContext("2d");
  const X = (x) => (x + 60.5) * S, Z = (z) => (z + 42) * S;
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? "#2f8f3a" : "#35a041"; g.fillRect(i * cw / 14, 0, cw / 14 + 1, ch); }
  g.strokeStyle = "#fff"; g.lineWidth = .12 * S; g.fillStyle = "#fff";
  g.strokeRect(X(-L), Z(-W), PITCH.L * S, PITCH.W * S);
  g.beginPath(); g.moveTo(X(0), Z(-W)); g.lineTo(X(0), Z(W)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * S, 0, 7); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), .3 * S, 0, 7); g.fill();
  for (const s of [-1, 1]) {
    g.strokeRect(s > 0 ? X(L - 16.5) : X(-L), Z(-20.16), 16.5 * S, 40.32 * S);
    g.strokeRect(s > 0 ? X(L - 5.5) : X(-L), Z(-9.16), 5.5 * S, 18.32 * S);
    g.beginPath(); g.arc(X(s * (L - 11)), Z(0), .3 * S, 0, 7); g.fill();
    g.beginPath(); g.arc(X(s * (L - 11)), Z(0), 9.15 * S, s > 0 ? Math.PI - .93 : -.93, s > 0 ? Math.PI + .93 : .93); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function adTexture() {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#0a1128"; g.fillRect(0, 0, 2048, 64);
  g.fillStyle = "#f5c542"; g.font = "bold 36px sans-serif"; g.textBaseline = "middle";
  for (let i = 0; i < 4; i++) g.fillText("ULTIMATE FOOTBALL 27   ★   ", i * 520, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function goal(scene, side) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const post = (x, y, z, h, rot) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, h, 8), m); p.position.set(x, y, z);
    if (rot) p.rotation.x = Math.PI / 2; p.castShadow = true; scene.add(p);
  };
  const gx = side * L, bx = side * (L + 2.3);
  post(gx, GH / 2, -HG, GH); post(gx, GH / 2, HG, GH); post(gx, GH, 0, PITCH.GOAL_W, true);
  const net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .35 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.GOAL_W, GH, 14, 5), net); back.position.set(bx, GH / 2, 0); back.rotation.y = Math.PI / 2; scene.add(back);
  for (const z of [-HG, HG]) { const sn = new THREE.Mesh(new THREE.PlaneGeometry(2.3, GH, 5, 5), net); sn.position.set(gx + side * 1.15, GH / 2, z); scene.add(sn); }
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(2.3, PITCH.GOAL_W, 5, 14), net); roof.rotation.x = Math.PI / 2; roof.rotation.z = Math.PI / 2; roof.position.set(gx + side * 1.15, GH, 0); scene.add(roof);
}

export function buildStadium(scene, q) {
  scene.background = new THREE.Color(0x0a1128); scene.fog = new THREE.Fog(0x0a1128, 130, 280);
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a3a1a, .75));
  const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(30, 70, 25);
  if (q.shadows) {
    sun.castShadow = true; sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    const c = sun.shadow.camera; c.left = -70; c.right = 70; c.top = 50; c.bottom = -50; c.near = 10; c.far = 200;
  }
  scene.add(sun);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(121, 84), new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 1 }));
  field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  goal(scene, 1); goal(scene, -1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // corner flags
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.5, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); pole.position.set(sx * L, .75, sz * W); scene.add(pole);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(.4, .3), new THREE.MeshBasicMaterial({ color: 0xf5c542, side: THREE.DoubleSide })); fl.position.set(sx * L - sx * .2, 1.35, sz * W); scene.add(fl);
  }
  // advertising boards
  const ad = adTexture(), adMat = new THREE.MeshBasicMaterial({ map: ad });
  for (const sz of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(112, .9, .2), adMat); m.position.set(0, .45, sz * 40.5); scene.add(m); }
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .9, 78), new THREE.MeshBasicMaterial({ color: 0x14224d })); m.position.set(sx * 60, .45, 0); scene.add(m); }
  // stands + instanced spectators
  const tierMat = new THREE.MeshStandardMaterial({ color: 0x1b2447 });
  const spots = [];
  for (let i = 0; i < q.tiers; i++) {
    const h = 1.2 * (i + 1), off = 42.5 + i * 2.2;
    for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(124, h, 2.2), tierMat); m.position.set(0, h / 2, sz * off); scene.add(m);
      for (let x = -60; x <= 60; x += q.crowdStep) spots.push([x, h + .45, sz * off]);
    }
    for (const sx of [-1, 1]) {
      const eo = 62.5 + i * 2.2, m = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 90), tierMat); m.position.set(sx * eo, h / 2, 0); scene.add(m);
      for (let z = -40; z <= 40; z += q.crowdStep) spots.push([sx * eo, h + .45, z]);
    }
  }
  const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .9, .4), new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const pal = [0xe63946, 0x2ea8ff, 0xf5c542, 0xffffff, 0x1d3557, 0x2a9d8f], mx = new THREE.Matrix4(), col = new THREE.Color();
  spots.forEach((p, i) => { mx.setPosition(p[0], p[1], p[2]); crowd.setMatrixAt(i, mx); crowd.setColorAt(i, col.setHex(pal[(i * 7 + (i >> 3)) % pal.length])); });
  scene.add(crowd);
  // floodlight towers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.5, .7, 40, 8), new THREE.MeshStandardMaterial({ color: 0x444b66 })); pole.position.set(sx * 70, 20, sz * 52); scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 1), new THREE.MeshBasicMaterial({ color: 0xfff6d0 })); lamp.position.set(sx * 70, 41, sz * 52); lamp.lookAt(0, 20, 0); scene.add(lamp);
  }
  return { sun };
}
