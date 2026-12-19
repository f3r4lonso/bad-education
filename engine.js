globalThis.Exam = (() => {
  const scene = (name) =>
    Object.keys(Story).filter((id) => id.startsWith(name + "."));
  function newGame(random = Math.random) {
    const start = Math.floor(random() * 3);
    const deck = [];
    for (let i = 0; i < 9; i++) {
      const group = "MPC"[(start + i) % 3] + "112233333"[i];
      const candidates = Object.keys(Questions).filter(
        (k) => k.startsWith(group) && !deck.includes(k),
      );
      deck.push(candidates[Math.floor(random() * candidates.length)]);
    }
    return advance({
      deck,
      a: 0,
      f: 0,
      best: 0,
      streak: 0,
      bonus: 0,
      choice: null,
      queue: [...scene("01"), ...scene("02"), "RULES", "turn"],
    });
  }
  function advance(s) {
    const [id, ...queue] = s.queue;
    if (id === "turn") {
      const n = s.a + s.f;
      return advance({
        ...s,
        choice: null,
        queue: n < 3 ? ["Q." + s.deck[n][0], "question"] : ["question"],
      });
    }
    if (!Story[id] && !["question", "correction", "result"].includes(id))
      throw Error("Invalid scene");
    return {
      ...s,
      queue,
      phase: Story[id] ? "story" : id,
      line: Story[id] ? id : null,
    };
  }
  function step(s, action) {
    if (action === "skip" && /^0[12]\./.test(s.line))
      return advance({ ...s, queue: ["RULES", "turn"] });
    if (action === "next" && ["story", "correction"].includes(s.phase))
      return advance(s);
    if (s.phase !== "question" || ![0, 1, 2, 3].includes(action)) return s;
    const ok = Questions[s.deck[s.a + s.f]].key === action;
    const a = s.a + Number(ok),
      f = s.f + Number(!ok),
      streak = ok ? s.streak + 1 : 0;
    const queue = ok
      ? ["Q.OK", ...scene("A" + a)]
      : ["Q.NO", ...scene("F" + f), "correction"];
    if (a === 5 || f === 5) queue.push(...scene(a === 5 ? "V" : "D"), "result");
    else queue.push("turn");
    return advance({
      ...s,
      choice: action,
      a,
      f,
      streak,
      best: Math.max(s.best, streak),
      bonus: s.bonus + (streak > 1 ? 10 : 0),
      queue,
    });
  }
  function score(s) {
    return 100 * s.a + s.bonus + (s.a === 5 ? 25 * (5 - s.f) : 0);
  }
  return { newGame, step, score };
})();
