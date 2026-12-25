/**
 * Every sound of the game, made on the spot. No recordings, so nothing to license.
 * During a round only the safe is sharp and bright: the clock and the heart stay low and soft,
 * so that nobody takes them for a click in a noisy hall.
 */

interface Tone {
  freq: number;
  /** Where the pitch slides to. */
  to?: number;
  type?: OscillatorType;
  at?: number;
  dur: number;
  gain: number;
  attack?: number;
  /** How much of it goes to the echo of the gallery. */
  echo?: number;
  lowpass?: number;
}

interface Hiss {
  freq: number;
  q?: number;
  at?: number;
  dur: number;
  gain: number;
  echo?: number;
}

const BEAT = 60 / 118;
/** A walking bass that never gets anywhere, like a guard on his rounds. MIDI notes. */
const BASS = [38, 41, 45, 44, 43, 41, 40, 37, 38, 33, 34, 35, 36, 37, 40, 37];
/** Vibraphone answers: beat, note. */
const VIBES: readonly (readonly [number, number])[] = [[3.67, 69], [4, 72], [4.67, 68], [10.67, 65], [11, 69], [11.67, 74], [12, 73]];

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Sound {
  /** -1 left, 1 right: where the safe is on the screen. */
  side = 0.35;
  private on = true;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private echo!: ConvolverNode;
  private music: GainNode | null = null;
  private nextBeat = 0;
  private beat = 0;
  private noise!: AudioBuffer;

  get muted(): boolean {
    return !this.on;
  }

  set muted(value: boolean) {
    this.on = !value;
    if (this.ctx) this.master.gain.setTargetAtTime(value ? 0 : 0.9, this.ctx.currentTime, 0.02);
  }

  /** Browsers only allow sound after a touch or a key, so the first press calls this. */
  wake(): void {
    if (!this.ctx) {
      const Context = window.AudioContext;
      if (!Context) return;
      this.ctx = new Context();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.9 : 0;
      // Only a safety net for two loud things at once: it must not push the click down
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -7;
      limit.knee.value = 5;
      limit.ratio.value = 14;
      limit.attack.value = 0.002;
      limit.release.value = 0.1;
      this.master.connect(limit).connect(this.ctx.destination);
      const rate = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, rate, rate);
      const n = this.noise.getChannelData(0);
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      const room = this.ctx.createBuffer(2, rate * 1.5, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = room.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4;
      }
      this.echo = this.ctx.createConvolver();
      this.echo.buffer = room;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.55;
      this.echo.connect(wet).connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Call on every frame: keeps the band playing. */
  update(): void {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    while (this.nextBeat < ctx.currentTime + 0.18) {
      const at = this.nextBeat - ctx.currentTime;
      const i = this.beat % BASS.length;
      this.tone({ freq: hertz(BASS[i]!), dur: BEAT * 0.92, gain: 0.34, type: 'triangle', at, lowpass: 620 }, this.music);
      if (i % 2 === 1) {
        this.hiss({ freq: 2300, q: 1.6, dur: 0.05, gain: 0.34, at, echo: 0.35 }, this.music);
        this.hiss({ freq: 1200, q: 3, dur: 0.03, gain: 0.3, at }, this.music);
      }
      this.hiss({ freq: 7600, q: 0.8, dur: 0.035, gain: 0.07, at }, this.music);
      this.hiss({ freq: 7600, q: 0.8, dur: 0.03, gain: 0.045, at: at + BEAT * 0.67 }, this.music);
      for (const [when, note] of VIBES) {
        if (Math.floor(when) === i && this.beat % 32 < 16) {
          this.tone({ freq: hertz(note), dur: 0.7, gain: 0.07, at: at + (when - i) * BEAT, echo: 0.5 }, this.music);
        }
      }
      this.beat++;
      this.nextBeat += BEAT;
    }
  }

  play(on: boolean): void {
    const ctx = this.ctx;
    if (!ctx || on === (this.music !== null)) return;
    if (on) {
      this.music = ctx.createGain();
      this.music.gain.value = 0.75;
      this.music.connect(this.master);
      this.beat = 0;
      this.nextBeat = ctx.currentTime + 0.05;
    } else {
      const old = this.music!;
      this.music = null;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      setTimeout(() => old.disconnect(), 600);
    }
  }

  /* ------------------------------------------------------------ the round */

  click(): void {
    this.hiss({ freq: 3100, q: 0.9, dur: 0.034, gain: 1.5, echo: 0.6 });
    this.tone({ freq: 2100, to: 850, dur: 0.045, gain: 0.42, type: 'square', echo: 0.5 });
    this.tone({ freq: 250, to: 160, dur: 0.05, gain: 0.45, echo: 0.3 });
    // The catch falls back a moment later, as in a real lock
    this.hiss({ freq: 2300, q: 1.4, dur: 0.018, gain: 0.7, at: 0.055, echo: 0.5 });
  }

  clunk(): void {
    this.tone({ freq: 138, to: 52, dur: 0.26, gain: 0.95, echo: 0.4 });
    this.hiss({ freq: 700, q: 0.8, dur: 0.07, gain: 0.8, echo: 0.5 });
    for (const f of [392, 587, 831]) this.tone({ freq: f, dur: 0.4, gain: 0.085, echo: 0.5 });
  }

  /** The dial under your own fingers. Only the thief hears it. */
  ratchet(progress: number): void {
    this.hiss({ freq: 4200 + progress * 900, q: 6, dur: 0.012, gain: 0.3 });
  }

  tick(last: boolean): void {
    if (last) this.tone({ freq: 523, dur: 0.16, gain: 0.17, attack: 0.012, echo: 0.2 });
    else this.tone({ freq: 392, dur: 0.06, gain: 0.07, attack: 0.012 });
  }

  heart(strength: number): void {
    this.tone({ freq: 66, to: 44, dur: 0.12, gain: 0.34 * strength });
    this.tone({ freq: 60, to: 40, dur: 0.14, gain: 0.25 * strength, at: 0.17 });
  }

  lamp(): void {
    this.hiss({ freq: 1900, q: 1, dur: 0.02, gain: 0.9 });
    this.tone({ freq: 190, to: 90, dur: 0.05, gain: 0.5 });
    this.tone({ freq: 120, dur: 0.35, gain: 0.05, type: 'sawtooth', lowpass: 900, at: 0.1 });
  }

  busted(): void {
    this.thump(0.7);
    for (let i = 0; i < 14; i++) this.tone({ freq: i % 2 ? 1174 : 932, dur: 0.075, gain: 0.19, type: 'square', at: 0.12 + i * 0.08, lowpass: 3600 });
    for (const f of [220, 261.6, 329.6, 392]) this.tone({ freq: f, dur: 0.46, gain: 0.15, type: 'sawtooth', lowpass: 1900, attack: 0.02, echo: 0.3 });
  }

  baited(): void {
    this.thump(0.5);
    // A muted trombone, feeling sorry for the guard
    const notes: readonly (readonly [number, number, number])[] = [[311, 0.05, 0.24], [293, 0.33, 0.24], [277, 0.61, 0.24], [262, 0.89, 0.85]];
    for (const [f, at, dur] of notes) {
      this.tone({ freq: f, to: dur > 0.5 ? f * 0.93 : f * 0.985, dur, gain: 0.3, type: 'sawtooth', at, lowpass: 1050, attack: 0.05, echo: 0.3 });
      this.tone({ freq: f * 2, to: dur > 0.5 ? f * 1.86 : f * 1.97, dur, gain: 0.05, type: 'triangle', at, attack: 0.05 });
    }
  }

  cleaned(): void {
    this.tone({ freq: 90, to: 48, dur: 0.3, gain: 0.7, echo: 0.4 });
    this.hiss({ freq: 2600, q: 1, dur: 0.05, gain: 0.6, at: 0.22 });
    this.hiss({ freq: 3400, q: 1, dur: 0.05, gain: 0.6, at: 0.3 });
    for (const f of [2093, 2637, 3136]) this.tone({ freq: f, dur: 0.9, gain: 0.09, at: 0.34, echo: 0.5 });
    for (let i = 0; i < 16; i++) this.tone({ freq: 2300 + Math.random() * 2300, dur: 0.12, gain: 0.05, at: 0.45 + Math.random() * 1.1, echo: 0.3 });
  }

  /** All the lamps of the gallery at once. */
  private thump(gain: number): void {
    this.tone({ freq: 120, to: 46, dur: 0.2, gain, echo: 0.3 });
  }

  late(): void {
    for (const f of [110, 116.5]) this.tone({ freq: f, dur: 0.75, gain: 0.2, type: 'sawtooth', lowpass: 1000 });
  }

  /* ------------------------------------------------------------ the building blocks */

  private send(node: AudioNode, to: AudioNode | undefined, echo = 0): void {
    const ctx = this.ctx!;
    if (to) {
      node.connect(to);
    } else {
      const pan = ctx.createStereoPanner();
      pan.pan.value = this.side;
      node.connect(pan).connect(this.master);
    }
    if (echo > 0) {
      const wet = ctx.createGain();
      wet.gain.value = echo;
      node.connect(wet).connect(this.echo);
    }
  }

  private tone(t: Tone, to?: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const at = ctx.currentTime + Math.max(0, t.at ?? 0);
    const osc = ctx.createOscillator();
    osc.type = t.type ?? 'sine';
    osc.frequency.setValueAtTime(t.freq, at);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, at + t.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(t.gain, at + (t.attack ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, at + t.dur);
    let last: AudioNode = osc.connect(g);
    if (t.lowpass) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = t.lowpass;
      last = g.connect(f);
    }
    this.send(last, to, t.echo);
    osc.start(at);
    osc.stop(at + t.dur + 0.03);
  }

  private hiss(h: Hiss, to?: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx || !this.on) return;
    const at = ctx.currentTime + Math.max(0, h.at ?? 0);
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = h.freq;
    f.Q.value = h.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(h.gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + h.dur);
    source.connect(f).connect(g);
    this.send(g, to, h.echo);
    source.start(at, Math.random() * 0.8, h.dur + 0.02);
  }
}
