// Web Audio: everything is synthesized, so no sound files are needed.
export class GameAudio {
  constructor(vol = .7) { this.vol = vol; this.ctx = null; }
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = this.ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
    this.crowd = this.ctx.createGain(); this.crowd.gain.value = .12;
    src.connect(lp); lp.connect(this.crowd); this.crowd.connect(this.master); src.start();
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  tone(freq, dur, type = "sine", gain = .3) {
    if (!this.ctx) return; const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur);
  }
  burst(dur, freq, gain) {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = "bandpass"; f.frequency.value = freq; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur);
  }
  kick(type) { if (type === "post") this.tone(900, .25, "triangle", .35); else if (type === "tackle") this.burst(.12, 300, .5); else this.burst(.08, type === "shot" ? 700 : 1100, type === "shot" ? .8 : .45); }
  whistle(long) { this.tone(2800, long ? .9 : .4, "square", .12); }
  cheer() {
    if (!this.ctx) return; const t = this.ctx.currentTime, g = this.crowd.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.55, t + .4); g.linearRampToValueAtTime(.12, t + 4);
    this.tone(523, .25, "triangle", .25); setTimeout(() => this.tone(659, .25, "triangle", .25), 200); setTimeout(() => this.tone(784, .5, "triangle", .25), 400);
  }
}
