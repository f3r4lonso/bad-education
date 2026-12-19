(() => {
  const main = document.querySelector("main"),
    scene = document.querySelector("#scene");
  const nav = document.querySelector("nav"),
    section = document.querySelector("section");
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem("be." + key));
    } catch {
      return null;
    }
  }
  function store(key, value) {
    try {
      if (value) localStorage.setItem("be." + key, JSON.stringify(value));
      else localStorage.removeItem("be." + key);
    } catch {
      /* Storage can be disabled for local files. */
    }
  }
  const saved = read("options");
  const pref = {
    lang: saved?.lang === "es" ? "es" : "en",
    captions: saved?.captions !== false,
    sound: saved?.sound !== false,
    music: saved?.music !== false,
  };
  // Replay inputs instead of trusting a stored score, line or life count.
  let moves = [];
  function loadGame() {
    const run = read("run");
    if (
      run?.version !== 1 ||
      !Array.isArray(run.deck) ||
      run.deck.length !== 9 ||
      new Set(run.deck).size !== 9 ||
      !run.deck.every(
        (k) => typeof k === "string" && Object.hasOwn(Questions, k),
      ) ||
      !Array.isArray(run.moves) ||
      run.moves.length > 300
    )
      return null;
    let s = { ...Exam.newGame(), deck: run.deck };
    for (const action of run.moves) {
      const after = Exam.step(s, action);
      if (after === s || after.phase === "result") return null;
      s = after;
    }
    moves = run.moves;
    return s;
  }
  let state = loadGame(),
    screen = ["en", "es"].includes(saved?.lang) ? "menu" : "language",
    back = "menu";
  const t = (key, values = {}) =>
    Story[key][pref.lang].replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const button = (id, label, primary = false) =>
    `<button data-action="${id}" class="${primary ? "primary" : ""}">${label}</button>`;
  const next = () => button("next", t("NEXT") + " ▸", true);
  const img = (name) => `assets/${name}.webp`;
  const ref = (name) => `docs/art/reference/${name}.webp`;
  const title = "docs/art/reference/title-screen.jpeg";
  const reveals = {
    A1: [3, img("hit-prof-01-wig")],
    A2: [2, img("hit-prof-02-chair")],
    A3: [5, ref("hit-prof-03-pendulum")],
    A4: [6, ref("hit-prof-04-chemistry")],
    A5: [5, ref("hit-prof-05-reversal")],
    F1: [2, img("ruler")],
    F2: [3, img("book")],
    F3: [6, ref("hit-player-03-wall")],
    F4: [1, "docs/art/reference/hit-player-04-shadow.jpeg"],
    F5: [1, img("hit-player-05-blackout")],
  };
  function background(id) {
    const [group, num] = id.split(".");
    if (group === "01" || (group === "D" && +num >= 7))
      return ref("bg-corridor");
    if (group === "V") return ref("end-win");
    if (group === "F1") return img(+num === 1 ? "hands" : "ruler");
    if (reveals[group] && +num >= reveals[group][0]) return reveals[group][1];
    return ref("bg-classroom");
  }
  function hud(name, n) {
    return (
      `<div class="hud" aria-label="${t("LIFE", { name, n })}">${name}<div class="hearts">` +
      Array.from(
        { length: 5 },
        (_, i) => `<img alt="" src="${img(i < n ? "full" : "empty")}">`,
      ).join("") +
      "</div></div>"
    );
  }
  function portrait(id, voice) {
    const group = id.split(".")[0];
    const teacher = voice === "S";
    const mood = teacher
      ? ({ A1: 4, A2: 4, A3: 2, A4: 5, A5: 3, F3: 1, F4: 3, "02": 1 }[group] ??
        0)
      : ({
          A1: 4,
          A2: 4,
          A3: 3,
          A4: 4,
          A5: 4,
          F1: 1,
          F2: 1,
          F3: 2,
          F4: 3,
          F5: 5,
          D: 5,
          V: 4,
        }[group] ?? 0);
    return `<img class="portrait" alt="" src="${img((teacher ? "steiner" : "andrin") + mood)}">`;
  }
  function dialogue(id) {
    if (id === "D.02")
      return `<div class="note">${t(id)}</div><div class="bar">${next()}</div>`;
    const voice = Story[id].voice;
    const speaker =
      voice === "S" ? "Rudolf Steiner" : voice === "A" ? "Andrin" : "";
    const mark =
      id === "Q.OK" ? t("CORRECT") : id === "Q.NO" ? t("INCORRECT") : "";
    return `<div class="dialogue">${speaker ? portrait(id, voice) : ""}<div class="copy">
      ${speaker || mark ? `<strong>${speaker || mark}</strong>` : ""}<p>${t(id)}</p></div>${next()}</div>`;
  }
  const option = (v) =>
    pref.lang === "es"
      ? v.replace(/(\d)\.(\d)/g, "$1,$2").replace("%", " %")
      : v;
  function exam(s) {
    const reviewing = s.phase === "correction";
    const n = s.a + s.f - Number(reviewing),
      id = s.deck[n],
      q = Questions[id];
    const top = `<div class="bar" data-id="${id}"><strong>${t("SUBJECT." + id[0])}</strong>${t("ROUND", { n: n + 1 })}</div>`;
    if (reviewing)
      return `${top}<p>${q[pref.lang]}</p><strong>${t("ANSWER", { answer: option(q.options[q.key]) })}</strong>
       <div class="bar"><span>${q.why[pref.lang]}</span>${next()}</div>`;
    return `${top}<p>${q[pref.lang]}</p><div class="answers">${q.options
      .map(
        (v, i) =>
          `<button data-choice="${i}"><b>${"ABCD"[i]}</b>${option(v)}</button>`,
      )
      .join("")}</div>`;
  }
  function menu() {
    const languages = button("en", "English") + button("es", "Español");
    switch (screen) {
      case "language":
        return `<h2>English / Español</h2>${languages}`;
      case "menu":
        return (
          `<i>${t("MOTTO")}</i>` +
          button("new", t("NEW"), true) +
          (state ? button("resume", t("RESUME")) : "") +
          button("options", t("OPTIONS")) +
          button("credits", t("CREDITS"))
        );
      case "notice":
        return (
          `<p>${t("CONTENT")}</p><small>${t("NOTICE")}</small>` +
          button("start", t("START"), true) +
          button("menu", t("BACK"))
        );
      case "replace":
        return (
          `<p>${t("REPLACE")}</p>` +
          button("confirm", t("CONFIRM")) +
          button("menu", t("CANCEL"))
        );
      case "credits":
        return (
          [1, 2, 3, 4, 5].map((i) => `<p>${t("CR.0" + i)}</p>`).join("") +
          button("menu", t("BACK"))
        );
      case "pause":
        return (
          button("resume", t("RETURN"), true) +
          button("options", t("OPTIONS")) +
          button("menu", t("MENU"))
        );
      case "options":
        return (
          `<h2>${t("LANGUAGE")}</h2>` +
          languages +
          ["sound", "music", "captions"]
            .map((k) =>
              button(k, t(k.toUpperCase()) + ": " + t(pref[k] ? "ON" : "OFF")),
            )
            .join("") +
          button("back", t("BACK"))
        );
      case "result":
        return (
          `<h2>${t(state.a === 5 ? "WIN" : "LOSS")}</h2>${portrait(state.a === 5 ? "V" : "D", "A")}
        <p>${t("SCORE", { score: Exam.score(state) })}</p><p>${t("TOTAL", { correct: state.a, total: state.a + state.f })}</p>
        <p>${t("STREAK", { streak: state.best })}</p>` +
          button("again", t("AGAIN"), true) +
          button("menu", t("MENU"))
        );
    }
  }
  function render() {
    document.documentElement.lang = pref.lang;
    const playing = screen === "play";
    const id = state?.line || "";
    const intro = /^0[12]\./.test(id);
    main.dataset.phase = playing ? state.phase : screen;
    main.className =
      id === "A5.08" && playing
        ? "detail"
        : screen === "result" ||
            ["F5.04", "A5.04", "V.10", "F3.09", "F4.05", "F4.06"].includes(id)
          ? "dark"
          : "";
    const src = playing
      ? background(id)
      : screen === "result" ||
          screen === "pause" ||
          (screen === "options" && back === "pause")
        ? background(id)
        : title;
    if (scene.getAttribute("src") !== src) scene.src = src;
    section.className = playing ? "" : "menu";
    nav.innerHTML = "";
    if (playing) {
      const pause = button("pause", t("PAUSE"));
      nav.innerHTML = intro
        ? pause + button("skip", t("SKIP"))
        : /^[VD]\./.test(id)
          ? pause
          : hud("Andrin", 5 - state.f) + pause + hud("Steiner", 5 - state.a);
    }
    const content = playing ? (id ? dialogue(id) : exam(state)) : menu();
    section.innerHTML = `<div class="panel">${content}</div>`;
  }
  function act(action) {
    switch (action) {
      case "es":
      case "en":
        pref.lang = action;
        if (screen === "language") screen = "menu";
        break;
      case "new":
        screen = state ? "replace" : "notice";
        break;
      case "confirm":
        screen = "notice";
        break;
      case "start":
      case "again":
        state = Exam.newGame();
        moves = [];
        screen = "play";
        break;
      case "sound":
      case "music":
      case "captions":
        pref[action] = !pref[action];
        break;
      case "resume":
        screen = "play";
        break;
      case "options":
        back = screen;
        screen = "options";
        break;
      case "back":
        screen = back;
        break;
      case "menu":
        if (state?.phase === "result") state = null;
        screen = "menu";
        break;
      case "credits":
      case "pause":
        screen = action;
        break;
      default:
        if (screen !== "play") return;
        if (!move(action)) return;
        if (state.phase === "result") screen = "result";
    }
    Sound.configure(pref.music);
    if (pref.sound && action === "start") Sound.playCue("start");
    if (screen !== "language") store("options", pref);
    if (screen === "result") store("run", null);
    if (screen === "play")
      store("run", { version: 1, deck: state.deck, moves });
    render();
  }
  function move(action) {
    const after = Exam.step(state, action);
    if (after === state) return false;
    state = after;
    moves.push(action);
    if (Story[state.line]?.voice === "FX") {
      if (pref.sound) Sound.playCue(state.line);
      if (!pref.captions) return move("next");
    }
    return true;
  }
  main.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) act(b.dataset.action ?? Number(b.dataset.choice));
  });
  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape") {
      const exit = {
        play: "pause",
        pause: "resume",
        options: "back",
        credits: "menu",
        notice: "menu",
        replace: "menu",
      };
      if (exit[screen]) act(exit[screen]);
    } else if (screen === "play" && /^[1-4]$/.test(e.key))
      act(Number(e.key) - 1);
    else if (
      ["Enter", " "].includes(e.key) &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      section.querySelector(".primary")?.click();
    }
  });
  render();
})();
