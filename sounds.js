export class Sounds {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.ctx = new AudioContext();
    }
    if (this.ctx?.state === "suspended") this.ctx.resume();
  }
  tone(frequencies, duration = 0.1, volume = 0.18) {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    const start = this.ctx.currentTime;
    frequencies.forEach((frequency, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = start + index * (duration / frequencies.length);
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration / frequencies.length);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration / frequencies.length + 0.02);
    });
  }
  play(name) {
    const presets = {
      click: [[650], .055, .16], start: [[520, 780], .16, .20],
      pause: [[520, 390], .13, .18], resume: [[390, 620], .13, .18],
      skin: [[700, 950], .12, .17], toggle: [[480, 720], .10, .16],
      exit: [[520, 360], .16, .18]
    };
    if (presets[name]) this.tone(...presets[name]);
  }
  gameOver() {
    if (!this.enabled) return;
    this.ensure();
    if (!this.ctx) return;
    const start = this.ctx.currentTime;
    const duration = 3;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = "sawtooth";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(650, start);
    osc1.frequency.exponentialRampToValueAtTime(120, start + duration);
    osc2.frequency.setValueAtTime(85, start);
    osc2.frequency.exponentialRampToValueAtTime(50, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.34, start + .08);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc1.connect(gain); osc2.connect(gain); gain.connect(this.ctx.destination);
    osc1.start(start); osc2.start(start);
    osc1.stop(start + duration); osc2.stop(start + duration);
  }
}
