/* Burger Boss — chiptune audio engine (WebAudio, no assets).
   - 4 voices: two pulse leads, a triangle bass, a noise drum.
   - Lookahead step sequencer for looping music (distinct theme per world).
   - Short-envelope SFX synthesized on the fly.
   Songs are authored as space-separated token strings; see SONGS below. */
(function () {
  "use strict";
  const BB = window.BB;

  let ac = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let started = false;
  let muted = false;

  function ensure() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
    musicGain = ac.createGain();
    musicGain.gain.value = 0.5;
    musicGain.connect(master);
    sfxGain = ac.createGain();
    sfxGain.gain.value = 0.75;
    sfxGain.connect(master);
  }

  // resume on first gesture
  function resume() {
    ensure();
    if (ac.state === "suspended") ac.resume();
    started = true;
  }
  BB.on("anykey", resume);
  window.addEventListener("pointerdown", resume, { once: false });

  // ---------- note math ----------
  const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(name) {
    // "C4", "Ds4", "Ab3"
    const m = /^([A-G])([sb]?)(-?\d)$/.exec(name);
    if (!m) return null;
    let n = NOTES[m[1]];
    if (m[2] === "s") n += 1;
    if (m[2] === "b") n -= 1;
    const oct = parseInt(m[3], 10);
    return n + (oct + 1) * 12;
  }
  const freqCache = {};
  function freq(name) {
    if (freqCache[name] != null) return freqCache[name];
    const mm = midi(name);
    const f = mm == null ? 0 : 440 * Math.pow(2, (mm - 69) / 12);
    freqCache[name] = f;
    return f;
  }

  // ---------- pulse wave with adjustable duty ----------
  const dutyWaves = {};
  function pulseWave(duty) {
    const key = duty.toFixed(2);
    if (dutyWaves[key]) return dutyWaves[key];
    const n = 24;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      // Fourier series of a pulse of given duty
      real[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
    }
    const w = ac.createPeriodicWave(real, imag, { disableNormalization: false });
    dutyWaves[key] = w;
    return w;
  }

  // ---------- one-shot voice ----------
  function playTone(opts) {
    if (!ac || muted) return;
    const t = opts.t != null ? opts.t : ac.currentTime;
    const dur = opts.dur;
    const dest = opts.dest || sfxGain;
    const osc = ac.createOscillator();
    if (opts.duty != null) osc.setPeriodicWave(pulseWave(opts.duty));
    else osc.type = opts.type || "square";
    const g = ac.createGain();
    const vol = opts.vol != null ? opts.vol : 0.25;

    // pitch
    if (opts.f1 != null && opts.f0 != null) {
      osc.frequency.setValueAtTime(opts.f0, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.f1), t + dur);
    } else {
      osc.frequency.setValueAtTime(opts.f || 440, t);
      if (opts.vib) {
        // vibrato
        const lfo = ac.createOscillator();
        const lg = ac.createGain();
        lfo.frequency.value = opts.vib;
        lg.gain.value = opts.vibDepth || 6;
        lfo.connect(lg).connect(osc.frequency);
        lfo.start(t); lfo.stop(t + dur + 0.02);
      }
    }
    // envelope
    const a = opts.a != null ? opts.a : 0.005;
    const d = opts.d != null ? opts.d : dur;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.01, d));
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function playNoise(opts) {
    if (!ac || muted) return;
    const t = opts.t != null ? opts.t : ac.currentTime;
    const dur = opts.dur || 0.12;
    const dest = opts.dest || sfxGain;
    const len = Math.ceil(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filt = ac.createBiquadFilter();
    filt.type = opts.filter || "highpass";
    filt.frequency.value = opts.cutoff || 2000;
    const g = ac.createGain();
    const vol = opts.vol != null ? opts.vol : 0.2;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt).connect(g).connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // ---------- SFX library ----------
  const SFX = {
    menu() { playTone({ duty: 0.5, f: 660, dur: 0.06, vol: 0.18 }); },
    move() { playTone({ duty: 0.5, f: 880, dur: 0.05, vol: 0.14 }); },
    jump() {
      playTone({ duty: 0.5, f0: 300, f1: 720, dur: 0.16, vol: 0.2, d: 0.16 });
    },
    land() { playNoise({ dur: 0.06, cutoff: 1200, filter: "lowpass", vol: 0.12 }); },
    swing() {
      playNoise({ dur: 0.09, cutoff: 3200, filter: "highpass", vol: 0.16 });
      playTone({ duty: 0.25, f0: 520, f1: 900, dur: 0.08, vol: 0.1 });
    },
    hit() {
      // meaty spatula connect
      playTone({ duty: 0.5, f0: 420, f1: 120, dur: 0.12, vol: 0.28 });
      playNoise({ dur: 0.08, cutoff: 900, filter: "lowpass", vol: 0.2 });
    },
    throwT() {
      playTone({ duty: 0.25, f0: 700, f1: 400, dur: 0.1, vol: 0.16 });
    },
    splat() {
      playNoise({ dur: 0.14, cutoff: 700, filter: "lowpass", vol: 0.22 });
      playTone({ duty: 0.5, f0: 260, f1: 90, dur: 0.12, vol: 0.14 });
    },
    defeat() {
      playTone({ duty: 0.5, f0: 500, f1: 160, dur: 0.22, vol: 0.22 });
      playNoise({ dur: 0.12, cutoff: 1400, filter: "bandpass", vol: 0.14 });
    },
    pickup() {
      playTone({ duty: 0.5, f: 784, dur: 0.07, vol: 0.2 });
      playTone({ duty: 0.5, f: 1047, dur: 0.09, vol: 0.2, t: (ac ? ac.currentTime : 0) + 0.07 });
    },
    oneup() {
      const t0 = ac ? ac.currentTime : 0;
      ["E5", "G5", "C6", "E6"].forEach((n, i) =>
        playTone({ duty: 0.5, f: freq(n), dur: 0.1, vol: 0.2, t: t0 + i * 0.09 })
      );
    },
    die() {
      const t0 = ac ? ac.currentTime : 0;
      playTone({ duty: 0.5, f0: 500, f1: 380, dur: 0.16, vol: 0.24, t: t0 });
      playTone({ duty: 0.5, f0: 360, f1: 90, dur: 0.5, vol: 0.24, t: t0 + 0.18 });
    },
    bosshit() {
      playTone({ duty: 0.12, f0: 300, f1: 140, dur: 0.14, vol: 0.26 });
      playNoise({ dur: 0.1, cutoff: 1600, filter: "bandpass", vol: 0.18 });
    },
    clear() {
      const t0 = ac ? ac.currentTime : 0;
      ["C5", "E5", "G5", "C6", "G5", "C6"].forEach((n, i) =>
        playTone({ duty: 0.5, f: freq(n), dur: 0.14, vol: 0.22, t: t0 + i * 0.12 })
      );
    },
    pause() { playTone({ duty: 0.5, f: 440, dur: 0.08, vol: 0.16 }); },
  };
  BB.sfx = (name) => { ensure(); if (SFX[name]) SFX[name](); };

  // ---------- music sequencer ----------
  // token: note "C4", "-" sustain-extend, "." or "0" rest.
  function parse(str) { return str.trim().split(/\s+/); }

  let song = null;
  let step = 0;
  let nextTime = 0;
  let timer = null;
  const LOOKAHEAD = 0.12;
  const TICK = 0.025;

  function scheduleChannel(seq, i, when, stepDur, kind) {
    const tok = seq[i % seq.length];
    if (!tok || tok === "." || tok === "0" || tok === "-") return;
    // legato: extend while following tokens are "-"
    let gate = stepDur;
    let k = i + 1;
    while (seq[k % seq.length] === "-") { gate += stepDur; k++; }
    if (kind === "drum") {
      if (tok === "K") { // kick
        playTone({ duty: 0.5, f0: 160, f1: 45, dur: 0.13, vol: 0.3, dest: musicGain, t: when });
      } else if (tok === "S") { // snare
        playNoise({ dur: 0.12, cutoff: 1800, filter: "highpass", vol: 0.22, dest: musicGain, t: when });
        playTone({ duty: 0.5, f0: 320, f1: 180, dur: 0.06, vol: 0.1, dest: musicGain, t: when });
      } else if (tok === "H") { // hat
        playNoise({ dur: 0.04, cutoff: 7000, filter: "highpass", vol: 0.1, dest: musicGain, t: when });
      } else if (tok === "h") { // soft hat
        playNoise({ dur: 0.03, cutoff: 8000, filter: "highpass", vol: 0.05, dest: musicGain, t: when });
      }
      return;
    }
    const f = freq(tok);
    if (!f) return;
    const cfg = {
      p1: { duty: 0.5, vol: 0.16 },
      p2: { duty: 0.25, vol: 0.12 },
      tri: { type: "triangle", vol: 0.22 },
    }[kind];
    playTone({
      f, dur: gate * 0.92, vol: cfg.vol, duty: cfg.duty, type: cfg.type,
      dest: musicGain, t: when, a: 0.006, d: gate * 0.9,
    });
  }

  function scheduler() {
    if (!song) return;
    const stepDur = 60 / song.bpm / 4; // 16th notes
    while (nextTime < ac.currentTime + LOOKAHEAD) {
      const s = step;
      if (song.p1) scheduleChannel(song.p1, s, nextTime, stepDur, "p1");
      if (song.p2) scheduleChannel(song.p2, s, nextTime, stepDur, "p2");
      if (song.tri) scheduleChannel(song.tri, s, nextTime, stepDur, "tri");
      if (song.noi) scheduleChannel(song.noi, s, nextTime, stepDur, "drum");
      nextTime += stepDur;
      step++;
    }
  }

  BB.music = {
    play(name) {
      ensure();
      if (muted) { song = SONGS[name] || null; return; }
      const s = SONGS[name];
      if (!s) return;
      if (song === s) return;
      song = s;
      step = 0;
      nextTime = ac.currentTime + 0.06;
      if (!timer) timer = setInterval(scheduler, TICK * 1000);
    },
    stop() { song = null; },
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.9;
    },
    toggleMute() { this.setMuted(!muted); return muted; },
    isMuted: () => muted,
  };

  // ---------- SONGS (compiled below) ----------
  function C(obj) {
    const o = {};
    o.bpm = obj.bpm;
    if (obj.p1) o.p1 = parse(obj.p1);
    if (obj.p2) o.p2 = parse(obj.p2);
    if (obj.tri) o.tri = parse(obj.tri);
    if (obj.noi) o.noi = parse(obj.noi);
    return o;
  }

  const SONGS = (BB.SONGS = {});

  // Title — bright, marquee-ish fanfare loop
  SONGS.title = C({
    bpm: 132,
    p1: "C5 . E5 G5 C6 . G5 E5  A5 . C6 E6 D6 . B5 G5  F5 . A5 C6 E6 . D6 C6  G5 . E5 C5 D5 . G4 B4",
    p2: "E4 . G4 C5 E5 . C5 G4  C5 . E5 G5 F5 . D5 B4  A4 . C5 E5 G5 . F5 E5  B4 . G4 E4 F4 . D4 G4",
    tri: "C3 - G3 - C3 - E3 -  A2 - E3 - A2 - C3 -  F2 - C3 - F2 - A2 -  G2 - D3 - G2 - B2 -",
    noi: "K H h H S H h H  K H h H S H h H  K H h H S H h H  K H h H S H K K",
  });

  // World 1 — city: upbeat, bouncy walking bass
  SONGS.world1 = C({
    bpm: 138,
    p1: "E5 . E5 . C5 E5 . G5  . G4 . . C5 . D5 E5  . B4 . C5 . A4 . .  E5 . E5 . C5 E5 . G5",
    p2: "G4 . G4 . E4 G4 . B4  . E4 . . G4 . A4 B4  . G4 . A4 . E4 . .  G4 . G4 . E4 G4 . B4",
    tri: "C3 . G2 . C3 . G2 .  A2 . E2 . A2 . E2 .  F2 . C3 . F2 . C3 .  G2 . D3 . G2 . B2 .",
    noi: "K h H h S h H h  K h H h S h H h  K h H h S h H h  K h H h S h K H",
  });

  // Boss — tense, driving
  SONGS.boss = C({
    bpm: 150,
    p1: "C5 C5 Ds5 F5 C5 C5 G5 F5  Ds5 Ds5 F5 G5 Gs5 . G5 F5  C5 C5 Ds5 F5 C5 C5 As5 Gs5  G5 F5 Ds5 D5 C5 . . .",
    p2: "C4 C4 Ds4 F4 C4 C4 G4 F4  Ds4 Ds4 F4 G4 Gs4 . G4 F4  C4 C4 Ds4 F4 C4 C4 As4 Gs4  G4 F4 Ds4 D4 C4 . . .",
    tri: "C2 C2 C2 C2 C2 C2 C2 C2  Ds2 Ds2 Ds2 Ds2 F2 F2 F2 F2  C2 C2 C2 C2 Gs1 Gs1 Gs1 Gs1  G1 G1 G1 G1 C2 C2 C2 C2",
    noi: "K H S H K H S H  K H S H K H S H  K H S H K H S H  K S K S K S K S",
  });

  // World 2 — Patty Plant (factory): mechanical, staccato, A-minor, pumping
  SONGS.world2 = C({
    bpm: 128,
    p1: "A4 . A4 C5 . A4 . E5 . D5 C5 . A4 . C5 D5 E5 . E5 G5 . E5 . A5 . G5 E5 . D5 . C5 D5",
    p2: "C4 . C4 E4 . C4 . A4 . F4 E4 . C4 . E4 F4 G4 . G4 B4 . G4 . C5 . B4 G4 . F4 . E4 F4",
    tri: "A2 A2 E2 E2 A2 A2 E2 E2 F2 F2 C2 C2 F2 F2 C2 C2 C2 C2 G2 G2 C3 C3 G2 G2 F2 F2 G2 G2 A2 A2 E2 E2",
    noi: "K H S H K H S H K H S H K H S H K H S H K H S H K H S H K S K S",
  });

  // World 3 — Frosty Freezer (icy): sparse, bright bell arpeggios, airy C-major
  SONGS.world3 = C({
    bpm: 112,
    p1: "C5 . E5 . G5 . E5 . C5 . G5 . C6 . B5 . A5 . F5 . A5 . C6 . G5 . E5 . D5 . G5 .",
    p2: "E4 . . . G4 . . . C4 . . . E4 . . . F4 . . . A4 . . . B3 . . . D4 . . .",
    tri: "C3 . . . . . . . G2 . . . . . . . A2 . . . . . . . F2 . . . . . . .",
    noi: "h . . . h . . . h . . . h . . . h . . . h . . . h . . . h . . H",
  });

  // World 4 — Magma Grill (cave): dark, driving, E-minor with chromatic bite
  SONGS.world4 = C({
    bpm: 148,
    p1: "E5 E5 F5 E5 D5 . E5 . G5 . F5 E5 D5 . B4 . E5 E5 G5 As5 A5 . G5 . F5 E5 D5 C5 B4 . E5 .",
    p2: "E4 E4 F4 E4 D4 . E4 . G4 . F4 E4 D4 . B3 . E4 E4 G4 As4 A4 . G4 . F4 E4 D4 C4 B3 . E4 .",
    tri: "E1 E1 E1 E1 E1 E1 E1 E1 E1 E1 E1 E1 C2 C2 B1 B1 E1 E1 E1 E1 E1 E1 E1 E1 D2 D2 C2 C2 B1 B1 E1 E1",
    noi: "K H S H K H S H K H S H K S K S K H S H K H S H K S K S K S K S",
  });
})();
