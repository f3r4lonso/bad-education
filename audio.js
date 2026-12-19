globalThis.Sound = (() => {
  let context,
    music,
    timer,
    beat = 0;
  function tone(
    hz,
    duration,
    volume,
    type = "sine",
    delay = 0,
    end = hz,
    bus = context.destination,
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
  function bar() {
    const note = [110, 130.81, 164.81, 103.83, 110, 146.83, 123.47, 82.41][
      beat++ % 8
    ];
    tone(note, 3, 0.035, "sine", 0, note, music);
    tone(note * 3, 2, 0.014, "triangle", 0.38, note * 3, music);
  }
  function configure(enabled) {
    if (!globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      music = context.createGain();
      music.connect(context.destination);
    }
    if (context.state === "suspended") context.resume();
    music.gain.value = enabled ? 1 : 0;
    if (enabled && !timer) {
      bar();
      timer = setInterval(bar, 1750);
    }
    if (!enabled) {
      clearInterval(timer);
      timer = null;
    }
  }
  function playCue(id) {
    if (!context) return;
    if (["A5.17", "F5.04", "start"].includes(id)) {
      for (const ratio of [1, 2.01, 2.73])
        tone(392 * ratio, 2.7, 0.075 / ratio);
    } else if (
      ["F1.02", "F2.03", "F3.09", "F4.04", "02.08", "A2.02"].includes(id)
    ) {
      tone(175, 0.25, 0.18, "triangle", 0, 36);
      tone(1100, 0.07, 0.045, "sawtooth", 0, 80);
    } else if (id === "A3.05") tone(1400, 0.65, 0.085);
    else if (id === "01.08" || id === "A5.04")
      tone(130, 0.6, 0.035, "sawtooth", 0, 340);
    else if (id === "V.09") tone(1900, 0.3, 0.04, "sine", 0, 3100);
    else {
      tone(760, 0.06, 0.035, "triangle");
      tone(430, 0.08, 0.04, "triangle", id === "V.02" ? 0.55 : 0.1);
    }
  }
  return { configure, playCue };
})();
