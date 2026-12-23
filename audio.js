globalThis.Sound = (() => {
  let context,
    music,
    effects,
    noise,
    musicOn,
    tension = 0;
  function tone(
    hz,
    duration,
    volume,
    type = "sine",
    delay = 0,
    end = hz,
    bus = effects,
  ) {
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    const t = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, t);
    oscillator.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + Math.min(0.01, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(gain).connect(bus);
    oscillator.start(t);
    oscillator.stop(t + duration);
  }
  // Latido de graves: seno corto pasado por un filtro paso bajo.
  function thump(delay) {
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 140;
    filter.connect(music);
    tone(62, 0.22, 0.3 * tension, "sine", delay, 38, filter);
  }
  // ---- Música: pistas de music/ con fundido cruzado ----
  // Elementos <audio> sueltos (sin fetch ni Web Audio) para que también suene en file://.
  const LEVEL = 0.42,
    FADE = 1800,
    OVERLAP = 2.4;
  const voices = [],
    resumeAt = {};
  let wanted, pump, last, nextBeat, duckTo = 1,
    duckUntil = 0,
    duck = 1;
  function play(voice) {
    voice.el.play()?.catch(() => {
      // Sin gesto del jugador el navegador lo bloquea: se reintenta en `configure`.
      const i = voices.indexOf(voice);
      if (i >= 0 && !document.hidden) voices.splice(i, 1);
    });
  }
  function begin(name, at = 0) {
    const el = new globalThis.Audio(`music/${name}.mp3`);
    el.volume = 0;
    if (at) el.currentTime = at;
    const voice = { el, name, level: 0, out: false };
    voices.push(voice);
    play(voice);
  }
  function mix() {
    if (!musicOn || !wanted || document.hidden || !globalThis.Audio) return;
    if (!voices.some((v) => v.name === wanted && !v.out))
      begin(wanted, resumeAt[wanted]);
    if (!pump) {
      last = globalThis.performance.now();
      pump = setInterval(step, 50);
    }
  }
  function step() {
    const now = globalThis.performance.now(),
      dt = now - last;
    last = now;
    duck += ((now < duckUntil ? duckTo : 1) - duck) * Math.min(1, dt / 130);
    for (const v of [...voices]) {
      if (v.name !== wanted || !musicOn) v.out = true;
      // Bucle: la siguiente vuelta entra antes de que acabe esta. La victoria suena una vez.
      else if (
        !v.out &&
        v.name !== "victory-fades" &&
        v.el.duration - v.el.currentTime < OVERLAP
      ) {
        v.out = v.looped = true;
        begin(v.name);
      }
      v.level = Math.min(1, Math.max(0, v.level + ((v.out ? -1 : 1) * dt) / FADE));
      v.el.volume = Math.min(1, v.level * duck * LEVEL);
      v.el.playbackRate = 1 + 0.08 * tension;
      if (v.out && !v.level) {
        v.el.pause();
        resumeAt[v.name] =
          v.looped || v.name === "victory-fades" ? 0 : v.el.currentTime;
        voices.splice(voices.indexOf(v), 1);
      }
    }
    // Latido cuando queda menos de la mitad del tiempo.
    if (context && musicOn && tension >= 0.5 && !(now < nextBeat)) {
      thump(0);
      thump(0.2);
      nextBeat = now + 1500 - 700 * tension;
    }
    if (!voices.length) {
      clearInterval(pump);
      pump = null;
    }
  }
  function setMusic(name) {
    wanted = name;
    mix();
  }
  document.addEventListener("visibilitychange", () => {
    for (const v of voices) document.hidden ? v.el.pause() : play(v);
    mix();
  });
  // t en [0, 1]: 0 es la música base; a partir de 0,5 se suma el latido.
  function setTension(t) {
    tension = Math.round(Math.min(1, Math.max(0, Number(t) || 0)) * 20) / 20;
  }
  function configure(enabled, sound) {
    musicOn = enabled;
    mix();
    if (!globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      music = context.createGain();
      music.connect(context.destination);
      effects = context.createGain();
      effects.connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = 2 * Math.random() - 1;
    }
    if (context.state === "suspended") context.resume();
    effects.gain.value = sound ? 1 : 0;
    music.gain.value = enabled ? 1 : 0;
  }
  function rustle(hz, duration, volume, delay = 0) {
    const src = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      env = context.createGain();
    const at = context.currentTime + delay;
    src.buffer = noise;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    env.gain.setValueAtTime(volume, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter).connect(env).connect(effects);
    src.start(at, 0, duration);
  }
  function knock(hz, delay = 0) {
    rustle(hz * 5, 0.11, 0.32, delay);
    tone(hz, 0.24, 0.14, "triangle", delay, hz * 0.45);
  }
  function bell(delay = 0) {
    for (const ratio of [1, 2.01, 2.73, 4.2])
      tone(392 * ratio, 2.7, 0.075 / ratio, "sine", delay);
  }
  function key() {
    knock(780);
    knock(450, 0.14);
    tone(1630, 0.32, 0.034, "sine", 0.17);
  }
  function scrape() {
    rustle(620, 0.85, 0.26);
    tone(103, 0.52, 0.045, "triangle", 0, 247);
  }
  const cues = {
    start: bell,
    "A5.17": bell,
    "TO.01": bell,
    "F5.04": () => {
      knock(85);
      bell(0.19);
    },
    "Q.OK": key,
    "02.01": key,
    "D.08": key,
    "Q.NO": () => {
      rustle(4400, 0.15, 0.28);
      knock(970, 0.06);
    },
    question: () =>
      [0, 0.12, 0.19, 0.39].forEach((t) => rustle(3400, 0.17, 0.08, t)),
    "01.08": () => {
      scrape();
      knock(162, 0.6);
    },
    "02.08": () => knock(225),
    "A1.03": () => {
      rustle(820, 0.3, 0.3);
      tone(1280, 0.43, 0.04, "sine", 0.15);
    },
    "A2.02": () => {
      scrape();
      knock(110, 0.46);
    },
    "A5.04": scrape,
    "A3.05": () => {
      tone(1400, 0.65, 0.085);
      tone(2790, 0.4, 0.025);
    },
    "A4.06": () => {
      rustle(1020, 0.9, 0.42);
      for (let i = 0; i < 10; i++)
        tone(470 + i * 62, 0.1, 0.036, "sine", 0.14 + i * 0.047, 1200);
    },
    "F1.02": () => {
      knock(490);
      [0.25, 0.39, 0.49, 0.56, 0.61].forEach((t) =>
        rustle(1100, 0.065, 0.17, t),
      );
    },
    "F2.03": () => {
      rustle(3100, 0.4, 0.16);
      knock(145, 0.13);
      rustle(1720, 0.48, 0.12, 0.2);
    },
    "F3.02": () => {
      tone(60, 0.85, 0.049, "sawtooth");
      scrape();
    },
    "F3.09": () => {
      knock(116);
      tone(84, 0.86, 0.12, "sine", 0.1, 38);
    },
    "F4.04": () => {
      knock(320);
      rustle(6000, 0.13, 0.19, 0.08);
      tone(115, 0.18, 0.07, "triangle", 0, 23);
    },
    "V.02": () => {
      knock(820);
      knock(560, 0.55);
    },
    "V.09": () =>
      [0, 0.15, 0.52].forEach((t) => tone(1900, 0.18, 0.035, "sine", t, 3100)),
  };
  function playCue(id) {
    if (!context || !Object.hasOwn(cues, id)) return;
    // La música se aparta para dejar oír el golpe.
    duckTo = id === "F4.04" ? 0 : 0.26;
    duckUntil = globalThis.performance.now() + (id === "F4.04" ? 1800 : 650);
    cues[id]();
  }
  return { configure, playCue, setMusic, setTension };
})();
