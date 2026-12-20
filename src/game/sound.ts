/**
 * Hệ thống âm thanh tổng hợp Web Audio API cho "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Không phụ thuộc file MP3 bên ngoài, chạy mượt offline
 * - Hỗ trợ âm thanh định hướng (stereo panning) và suy giảm theo khoảng cách
 * - Tách riêng âm lượng nhạc nền (music) và hiệu ứng (SFX)
 */

import type { AudioSettings, SurfaceType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Các vòng lặp nền
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private oxygenGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private heartbeatTimer = 0;
  private musicTimer = 0;
  private musicStep = 0;
  private ambienceStarted = false;
  private musicDuckUntil = 0;

  private settings: AudioSettings = {
    muted: false,
    musicVolume: 0.55,
    sfxVolume: 0.8,
    voiceEnabled: true,
    subtitlesEnabled: true,
  };

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(next: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...next };
    this.applyGains();
    if (this.settings.muted || !this.settings.voiceEnabled) {
      this.stopSpeech();
    }
  }

  /** Khởi tạo AudioContext sau tương tác đầu tiên của người chơi */
  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.createNoiseBuffer();
      this.applyGains();
      this.startAmbienceLoops();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private applyGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.muted ? 0 : 1, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.7, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.04);
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private startAmbienceLoops(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || !this.musicGain || this.ambienceStarted) return;
    this.ambienceStarted = true;

    // Gió lạnh hành tinh
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 1.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.03;
    windSrc.connect(windFilter).connect(this.windGain).connect(this.sfxGain);
    windSrc.start();

    // Mưa đầu tiên (mặc định tắt)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 1600;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.sfxGain);
    rainSrc.start();

    // Tiếng máy tạo oxy âm ỉ
    const oxyOsc = this.ctx.createOscillator();
    oxyOsc.type = 'triangle';
    oxyOsc.frequency.value = 62;
    const oxyFilter = this.ctx.createBiquadFilter();
    oxyFilter.type = 'lowpass';
    oxyFilter.frequency.value = 160;
    this.oxygenGain = this.ctx.createGain();
    this.oxygenGain.gain.value = 0;
    oxyOsc.connect(oxyFilter).connect(this.oxygenGain).connect(this.sfxGain);
    oxyOsc.start();

    // Nhạc nền trầm (ambient drone)
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.value = 55;
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 82.4;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 210;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.06;
    this.droneOsc1.connect(droneFilter);
    this.droneOsc2.connect(droneFilter);
    droneFilter.connect(this.droneGain).connect(this.musicGain);
    this.droneOsc1.start();
    this.droneOsc2.start();
  }

  /** Cập nhật âm nền & nhạc động mỗi frame */
  public updateAmbience(
    dt: number,
    params: {
      day: number;
      isNight: boolean;
      chased: boolean;
      lowHealth: boolean;
      raining: boolean;
      radiationStorm: boolean;
      oxygenDistanceFactor: number; // 0 xa -> 1 ngay cạnh máy
      blackout: boolean;
      playing: boolean;
    }
  ): void {
    if (!this.ctx || !this.ambienceStarted || !this.windGain || !this.rainGain || !this.oxygenGain || !this.droneGain || !this.droneOsc1 || !this.droneOsc2) return;
    const now = this.ctx.currentTime;
    const ducked = now < this.musicDuckUntil;

    const windTarget = params.radiationStorm
      ? 0.14
      : params.isNight
        ? 0.075
        : params.playing
          ? 0.04
          : 0.025;
    this.windGain.gain.setTargetAtTime(windTarget, now, 0.25);

    this.rainGain.gain.setTargetAtTime(params.raining && params.playing ? 0.075 : 0, now, 0.4);
    this.oxygenGain.gain.setTargetAtTime(
      params.playing && !params.blackout ? params.oxygenDistanceFactor * 0.06 : 0,
      now,
      0.2
    );

    // Chỉnh cao độ & độ căng của drone theo ngày và tình huống
    if (ducked) {
      this.droneGain.gain.setTargetAtTime(0.005, now, 0.08);
    } else if (params.chased) {
      this.droneOsc1.frequency.setTargetAtTime(46.2, now, 0.2);
      this.droneOsc2.frequency.setTargetAtTime(69.3, now, 0.2);
      this.droneGain.gain.setTargetAtTime(0.18, now, 0.12);
    } else if (params.isNight && params.day >= 4) {
      this.droneOsc1.frequency.setTargetAtTime(49, now, 0.6);
      this.droneOsc2.frequency.setTargetAtTime(51.9, now, 0.6); // nhịp lệch rợn người
      this.droneGain.gain.setTargetAtTime(0.11, now, 0.4);
    } else {
      this.droneOsc1.frequency.setTargetAtTime(55, now, 0.8);
      this.droneOsc2.frequency.setTargetAtTime(82.4, now, 0.8);
      this.droneGain.gain.setTargetAtTime(params.playing ? 0.06 : 0.045, now, 0.5);
    }

    // Nhịp nhạc: yên bình (ngày 1-3), rợn ngắt quãng (ngày 4-5), dồn dập (truy đuổi / ngày 10)
    if (params.playing && !ducked && !this.settings.muted) {
      const interval = params.chased ? 0.24 : params.day === 10 && params.isNight ? 0.34 : params.day <= 3 ? 1.5 : 1.15;
      this.musicTimer -= dt;
      if (this.musicTimer <= 0) {
        this.musicTimer = interval;
        this.playMusicPulse(params.day, params.isNight, params.chased);
      }
    }

    // Tiếng tim đập khi máu thấp hoặc bị truy đuổi
    if (params.playing && (params.lowHealth || params.chased) && !this.settings.muted) {
      const bpmInterval = params.lowHealth && params.chased ? 0.46 : params.lowHealth ? 0.6 : 0.72;
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = bpmInterval;
        this.playHeartbeat(params.lowHealth ? 0.42 : 0.24);
      }
    }
  }

  private playMusicPulse(day: number, isNight: boolean, chased: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    if (chased) {
      const bass = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const notes = [55, 58.27, 55, 51.91, 61.74, 55, 49, 55];
      const f = notes[this.musicStep % notes.length];
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(f, now);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.19);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      bass.connect(filter).connect(gain).connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.22);
      this.musicStep++;
      return;
    }

    if (day <= 3) {
      // Nhạc piano synth ấm nhẹ, cho cảm giác yên bình & kỳ vĩ
      const scale = [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 246.94];
      const f = scale[this.musicStep % scale.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isNight ? f * 0.5 : f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
      osc.connect(gain).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.4);
      this.musicStep++;
      return;
    }

    // Ngày 4+: âm kim loại xa & hợp âm lạc tông nhẹ
    if (this.musicStep % 2 === 0 || isNight) {
      const darkScale = [110, 116.54, 138.59, 103.83, 155.56, 98];
      const f = darkScale[this.musicStep % darkScale.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 1.0);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(isNight ? 0.055 : 0.035, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(gain).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.1);
    }
    this.musicStep++;
  }

  /** Tạo node pan âm thanh trái/phải và suy giảm theo khoảng cách */
  private connectSpatial(node: AudioNode, pan = 0, distanceGain = 1): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = Math.max(0, Math.min(1.5, distanceGain));
    if (typeof this.ctx!.createStereoPanner === 'function') {
      const panner = this.ctx!.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(g).connect(panner).connect(this.sfxGain!);
    } else {
      node.connect(g).connect(this.sfxGain!);
    }
    return g;
  }

  public playFootstep(surface: SurfaceType, running = false): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (surface === 'ice' || surface === 'snow') {
      filter.type = 'bandpass';
      filter.frequency.value = surface === 'ice' ? 2100 + Math.random() * 500 : 1200 + Math.random() * 350;
      filter.Q.value = 1.4;
      gain.gain.value = running ? 0.14 : 0.08;
    } else if (surface === 'metal') {
      filter.type = 'bandpass';
      filter.frequency.value = 420 + Math.random() * 80;
      filter.Q.value = 5.5;
      gain.gain.value = running ? 0.16 : 0.1;
    } else if (surface === 'water') {
      filter.type = 'lowpass';
      filter.frequency.value = 780 + Math.random() * 200;
      gain.gain.value = running ? 0.16 : 0.11;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 600 + Math.random() * 180;
      gain.gain.value = running ? 0.13 : 0.07;
    }

    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now, Math.random() * 1.2, 0.09);
  }

  public playBreath(heavy = false): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 760 : 520, now);
    filter.Q.value = 2.4;
    const gain = this.ctx.createGain();
    const peak = heavy ? 0.085 : 0.032;
    const dur = heavy ? 0.34 : 0.52;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(gain).connect(this.sfxGain);
    src.start(now, Math.random(), dur + 0.02);
  }

  public playHeartbeat(volume = 0.32): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.15].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
      osc.frequency.exponentialRampToValueAtTime(30, now + offset + 0.12);
      gain.gain.setValueAtTime(volume * (idx === 0 ? 1 : 0.72), now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      osc.connect(gain).connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    });
  }

  public playActionBuild(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [220, 330, 440, 554.37];
    freqs.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.09, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.25);
    });
  }

  public playMetalDoor(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.35);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 340;
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(f).connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playHeal(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      g.gain.setValueAtTime(0.11, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.38);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.4);
    });
  }

  public playRadioStatic(duration = 0.55, volume = 0.16, pan = 0): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1950, now);
    filter.Q.value = 1.2;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter).connect(env);
    this.connectSpatial(env, pan, 1);
    src.start(now, 0, duration + 0.02);
  }

  public playDoorKnock(pan = 0): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.24, 0.48].forEach((offset) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(118, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.09);
      g.gain.setValueAtTime(0.32, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(g);
      this.connectSpatial(g, pan, 1);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  public playWhisper(pan = 0, distanceGain = 0.9): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(680, now);
    f1.frequency.linearRampToValueAtTime(1450, now + 0.45);
    f1.frequency.linearRampToValueAtTime(520, now + 1.0);
    f1.Q.value = 8;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    src.connect(f1).connect(g);
    this.connectSpatial(g, pan, distanceGain);
    src.start(now, Math.random() * 0.5, 1.15);
  }

  public playCreatureStep(pan = 0, distanceGain = 0.5): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(84 + Math.random() * 18, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.12);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    this.connectSpatial(g, pan, distanceGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playCreatureGrowl(pan = 0, distanceGain = 0.9): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(74, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.72);
    osc2.frequency.setValueAtTime(78.5, now);
    osc2.frequency.exponentialRampToValueAtTime(39, now + 0.72);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(360, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(f);
    osc2.connect(f);
    f.connect(g);
    this.connectSpatial(g, pan, distanceGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.8);
    osc2.stop(now + 0.8);
  }

  /** Cú hù tâm lí (ngày 4-5): dừng nhạc đột ngột + rít nhiễu + bass trầm */
  public playPsychologicalSting(pan = 0): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.musicDuckUntil = now + 2.4;

    // Bass slam trầm thấp
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(31, now + 1.1);
    sg.gain.setValueAtTime(0.45, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    sub.connect(sg).connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.3);

    // Dây đàn rít lệch tông
    const screech = this.ctx.createOscillator();
    const scg = this.ctx.createGain();
    screech.type = 'sawtooth';
    screech.frequency.setValueAtTime(980, now);
    screech.frequency.exponentialRampToValueAtTime(610, now + 0.5);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1400;
    scg.gain.setValueAtTime(0.16, now);
    scg.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    screech.connect(f).connect(scg);
    this.connectSpatial(scg, pan, 1);
    screech.start(now);
    screech.stop(now + 0.58);

    this.playRadioStatic(0.45, 0.24, pan);
  }

  /** Âm thanh jumpscare cực mạnh khi sinh vật chạm vào người chơi */
  public playJumpscare(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.musicDuckUntil = now + 3.0;

    // Tiếng hét méo mó tần số cao
    [740, 1080, 1490].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (i === 1 ? 0.52 : 1.28), now + 0.78);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.88);
    });

    // Tiếng va đập mạnh + tiếng rít nhiễu sóng
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.55, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(ng).connect(this.sfxGain);
    noise.start(now, 0, 0.78);

    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.65);
    bg.gain.setValueAtTime(0.65, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    boom.connect(bg).connect(this.sfxGain);
    boom.start(now);
    boom.stop(now + 0.7);
  }

  public playSealActivate(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [146.83, 220, 293.66, 440, 587.33].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      g.gain.setValueAtTime(0.11, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + i * 0.05);
      osc.stop(now + 0.92);
    });
  }

  public playMetalClangFar(pan = -0.6): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(192, now + 0.65);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 540;
    f.Q.value = 9;
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(f).connect(g);
    this.connectSpatial(g, pan, 0.7);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  /** Tiếng nổ trầm điện ảnh cho cutscene intro bùng nổ */
  public playCinematicBoom(intensity = 1): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 1.5);
    sg.gain.setValueAtTime(0.55 * intensity, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
    sub.connect(sg).connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.7);

    const blast = this.ctx.createBufferSource();
    blast.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(1200, now);
    f.frequency.exponentialRampToValueAtTime(140, now + 1.4);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.42 * intensity, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    blast.connect(f).connect(bg).connect(this.sfxGain);
    blast.start(now, 0, 1.5);
  }

  /** Tiếng phóng tàu vũ trụ rền vang */
  public playRocketLaunch(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(180, now);
    f.frequency.exponentialRampToValueAtTime(760, now + 2.5);
    f.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.02, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.8);
    g.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
    src.connect(f).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 3.5);
  }

  public playAutoPickup(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      g.gain.setValueAtTime(0.09, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.14);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.15);
    });
  }

  public playMineHit(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playCraftSuccess(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25, 783.99].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      g.gain.setValueAtTime(0.12, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.25);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.26);
    });
  }

  public playFlareBoom(): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    this.playCinematicBoom(0.8);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.65);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  /** Hợp âm nền điện ảnh khác biệt rõ giữa các cảnh kết */
  public playEndingChord(mood: 'hope' | 'sad' | 'mystery' | 'dread'): void {
    if (!this.ctx || !this.musicGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const chords: Record<typeof mood, number[]> = {
      hope: [261.63, 329.63, 392.0, 523.25],     // C major ấm áp hi vọng
      sad: [220.0, 261.63, 329.63, 392.0],       // A minor buồn lắng
      mystery: [196.0, 293.66, 369.99, 440.0],   // G Lydian kỳ bí thiêng liêng
      dread: [73.42, 77.78, 110.0, 116.54],      // Lệch tông rợn người
    };
    const freqs = chords[mood];
    const dur = mood === 'dread' ? 3.8 : 4.6;
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();
      osc.type = mood === 'dread' ? 'sawtooth' : mood === 'hope' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      if (mood === 'dread') {
        osc.frequency.linearRampToValueAtTime(f * 0.94, now + dur);
      }
      filter.type = 'lowpass';
      filter.frequency.value = mood === 'hope' ? 1400 : mood === 'dread' ? 340 : 900;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime((mood === 'hope' ? 0.08 : 0.06) / (idx === 0 ? 0.85 : 1), now + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(filter).connect(gain).connect(this.musicGain!);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    });
  }

  /** Tiếng chim hót nhẹ ở cảnh bình minh Kết Tốt */
  public playBirdChirp(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const base = 1850 + Math.random() * 650;
    [0, 0.11].forEach((offset, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base + i * 280, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base + 520 + i * 220, now + offset + 0.07);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.055, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(g).connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  /** Tiếng ping radio vọng không lời đáp trong Kết Xấu */
  public playBeaconPing(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1040, now);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** Đọc lời dẫn tiếng Việt trầm chậm qua Web Speech API (nếu trình duyệt hỗ trợ) */
  public speak(text: string, tone: 'serious' | 'whisper' | 'calm' = 'serious'): void {
    if (this.settings.muted || !this.settings.voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      const voices = window.speechSynthesis.getVoices();
      const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
      if (viVoice) utter.voice = viVoice;
      utter.rate = tone === 'whisper' ? 0.78 : tone === 'serious' ? 0.88 : 0.95;
      utter.pitch = tone === 'whisper' ? 0.45 : tone === 'serious' ? 0.68 : 0.82;
      utter.volume = Math.min(1, this.settings.sfxVolume * (tone === 'whisper' ? 0.48 : 0.85));
      window.speechSynthesis.speak(utter);
    } catch {
      // Bỏ qua nếu trình duyệt chặn TTS
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Bỏ qua
      }
    }
  }
}

export const sound = new SoundEngine();
