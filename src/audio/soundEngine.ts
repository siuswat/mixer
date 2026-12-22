import { PourSoundType } from '../types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private motorOsc: OscillatorNode | null = null;
  private gearOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private gearGain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private muted = false;
  private initialized = false;

  unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.4;
    master.connect(ctx.destination);

    // Low 1200W brushed motor hum
    const motorOsc = ctx.createOscillator();
    motorOsc.type = 'sawtooth';
    motorOsc.frequency.value = 65;
    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 260;
    const motorGain = ctx.createGain();
    motorGain.gain.value = 0;
    motorOsc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(master);
    motorOsc.start();

    // Planetary gear whir harmonic
    const gearOsc = ctx.createOscillator();
    gearOsc.type = 'triangle';
    gearOsc.frequency.value = 180;
    const gearGain = ctx.createGain();
    gearGain.gain.value = 0;
    gearOsc.connect(gearGain);
    gearGain.connect(master);
    gearOsc.start();

    // Airflow / batter swoosh noise
    const bufLen = ctx.sampleRate * 1.5;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 420;
    noiseFilter.Q.value = 1.6;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSrc.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.motorOsc = motorOsc;
    this.gearOsc = gearOsc;
    this.motorGain = motorGain;
    this.gearGain = gearGain;
    this.noiseFilter = noiseFilter;
    this.noiseGain = noiseGain;
    this.initialized = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.4, this.ctx.currentTime, 0.04);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  updateMotor(effectiveSpeed: number, motorWatts: number, maxSpeed = 8, maxWatts = 1200): void {
    if (!this.ctx || !this.motorOsc || !this.gearOsc || !this.motorGain || !this.gearGain || !this.noiseFilter || !this.noiseGain) {
      return;
    }

    const t = this.ctx.currentTime;
    const active = effectiveSpeed > 0.08;
    const speedNorm = Math.min(1, effectiveSpeed / (maxSpeed * 1.06));
    const loadNorm = Math.min(1, motorWatts / maxWatts);

    if (!active) {
      this.motorGain.gain.setTargetAtTime(0, t, 0.09);
      this.gearGain.gain.setTargetAtTime(0, t, 0.08);
      this.noiseGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }

    // Heavier dough deepens the pitch slightly while boosting low-end torque rumble
    const baseFreq = 58 + speedNorm * 112 - loadNorm * 18;
    this.motorOsc.frequency.setTargetAtTime(baseFreq, t, 0.06);
    this.motorGain.gain.setTargetAtTime(0.08 + speedNorm * 0.14 + loadNorm * 0.09, t, 0.08);

    this.gearOsc.frequency.setTargetAtTime(160 + speedNorm * 320, t, 0.06);
    this.gearGain.gain.setTargetAtTime(0.025 + speedNorm * 0.065, t, 0.08);

    this.noiseFilter.frequency.setTargetAtTime(340 + speedNorm * 720, t, 0.08);
    this.noiseGain.gain.setTargetAtTime(0.03 + speedNorm * 0.08, t, 0.08);
  }

  playDialClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1150, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.028);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.036);
  }

  playHeadLatch(lifted: boolean): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(lifted ? 190 : 140, t);
    osc.frequency.exponentialRampToValueAtTime(lifted ? 290 : 75, t + 0.085);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  playToolSnap(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(1480, t + 0.05);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playPour(kind: PourSoundType): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    if (kind === 'solid') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.11);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.14);
    } else {
      const dur = kind === 'powder' ? 0.18 : 0.22;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(kind === 'powder' ? 1800 : 620, t);
      if (kind === 'liquid') {
        flt.frequency.exponentialRampToValueAtTime(1250, t + dur);
      }
      flt.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      src.start(t);
    }
  }

  playCompleteChord(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const start = t + idx * 0.07;
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.18, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.72);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.76);
    });
  }
}
