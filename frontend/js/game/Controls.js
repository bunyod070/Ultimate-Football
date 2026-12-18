// Desktop: WASD/arrows + Shift, J pass, K shoot (hold = power; also tackle without ball),
// L through pass, E skill, Space switch, Q/X press, C camera.
// Touch screens: virtual joystick + buttons (attack set with ball, defence set without ball).
export class Controls {
  constructor(root) {
    this.keys = new Set(); this.events = []; this.dir = { x: 0, z: 0 }; this.sprint = false; this.joy = { x: 0, z: 0 }; this.touchSprint = false;
    this.shootStart = 0; this.root = root;
    this.touch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    this.kd = (e) => {
      if (e.repeat) return; const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      this.keys.add(k);
      if (k === "j") this.push("pass"); else if (k === "l") this.push("through"); else if (k === "e") this.push("skill");
      else if (k === " ") this.push("switch"); else if (k === "q" || k === "x") this.push("press"); else if (k === "c") this.push("camera");
      else if (k === "k") this.shootStart = performance.now();
    };
    this.ku = (e) => {
      const k = e.key.toLowerCase(); this.keys.delete(k);
      if (k === "k" && this.shootStart) this.fire();
    };
    window.addEventListener("keydown", this.kd); window.addEventListener("keyup", this.ku);
    if (this.touch) this.buildTouch();
  }
  push(t, extra = {}) { this.events.push({ t, ...extra }); }
  fire() { const p = Math.min(1, .35 + (performance.now() - this.shootStart) / 900); this.shootStart = 0; this.push("shoot", { power: p }); }
  update() {
    const k = this.keys; let x = 0, z = 0;
    if (k.has("a") || k.has("arrowleft")) x -= 1; if (k.has("d") || k.has("arrowright")) x += 1;
    if (k.has("w") || k.has("arrowup")) z -= 1; if (k.has("s") || k.has("arrowdown")) z += 1;
    x += this.joy.x; z += this.joy.z;
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    this.dir.x = x; this.dir.z = z; this.sprint = k.has("shift") || this.touchSprint;
  }
  consume() { const e = this.events; this.events = []; return e; }
  setPossession(has) { if (this.touch && this.atk) { this.atk.style.display = has ? "flex" : "none"; this.def.style.display = has ? "none" : "flex"; } }
  buildTouch() {
    const ui = document.createElement("div"); ui.className = "touch-ui";
    ui.innerHTML = `<div class="joy"><div class="knob"></div></div>
      <div class="btns"><div class="grp" id="t-atk"><button data-a="pass">Pass</button><button data-a="shoot">Shoot</button><button data-a="through">Through</button><button data-a="skill">Dribble</button></div>
      <div class="grp" id="t-def"><button data-a="tackle">Tackle</button><button data-a="press">Press</button><button data-a="switch">Switch</button></div>
      <button data-a="sprint" class="sprint">Sprint</button></div>`;
    this.root.appendChild(ui); this.ui = ui; this.atk = ui.querySelector("#t-atk"); this.def = ui.querySelector("#t-def"); this.def.style.display = "none";
    const joy = ui.querySelector(".joy"), knob = ui.querySelector(".knob"); let id = null;
    const move = (t) => {
      const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (t.clientX - cx) / (r.width / 2), dz = (t.clientY - cy) / (r.height / 2), l = Math.hypot(dx, dz);
      if (l > 1) { dx /= l; dz /= l; } this.joy.x = Math.abs(dx) > .12 ? dx : 0; this.joy.z = Math.abs(dz) > .12 ? dz : 0;
      knob.style.transform = `translate(${dx * 40}px,${dz * 40}px)`;
    };
    joy.addEventListener("touchstart", (e) => { e.preventDefault(); id = e.changedTouches[0].identifier; move(e.changedTouches[0]); }, { passive: false });
    joy.addEventListener("touchmove", (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === id) move(t); }, { passive: false });
    const end = () => { id = null; this.joy.x = this.joy.z = 0; knob.style.transform = ""; };
    joy.addEventListener("touchend", end); joy.addEventListener("touchcancel", end);
    ui.querySelectorAll("button").forEach((b) => {
      const a = b.dataset.a;
      b.addEventListener("touchstart", (e) => {
        e.preventDefault();
        if (a === "sprint") this.touchSprint = true; else if (a === "shoot") this.shootStart = performance.now();
        else if (a === "tackle") this.push("shoot", { power: 1 }); else this.push(a);
      }, { passive: false });
      b.addEventListener("touchend", () => { if (a === "sprint") this.touchSprint = false; else if (a === "shoot" && this.shootStart) this.fire(); });
    });
  }
  dispose() {
    window.removeEventListener("keydown", this.kd); window.removeEventListener("keyup", this.ku);
    if (this.ui) this.ui.remove();
  }
}
