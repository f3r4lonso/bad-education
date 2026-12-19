import test from "node:test";
import assert from "node:assert/strict";
import "../story.js";
import "../questions.js";
import "../engine.js";
const { newGame, step, score } = globalThis.Exam;
test("complete bilingual data", () => {
  assert.equal(Object.keys(Story).length, 175);
  assert.equal(Object.keys(Questions).length, 45);
  for (const q of Object.values(Questions)) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options[q.key] && q.en && q.es && q.why.en && q.why.es);
  }
});
test("rotating nine unique questions, all levels", () => {
  for (const seed of [0, 0.45, 0.89]) {
    const { deck } = newGame(() => seed);
    assert.equal(new Set(deck).size, 9);
    assert.equal(deck.map((k) => k[1]).join(""), "112233333");
    assert.equal(
      deck.map((k) => k[0]).join(""),
      ["MPC", "PCM", "CMP"][Math.floor(seed * 3)].repeat(3),
    );
  }
});
test("252 routes, one charge per turn and correction before loss", () => {
  let ends = 0;
  function walk(s, a, f) {
    const ids = [];
    while (!["question", "result"].includes(s.phase)) {
      assert.ok(ids.length < 100);
      if (s.phase === "story") assert.ok(Story[s.line]);
      ids.push(s.line || s.phase);
      s = step(s, "next");
    }
    if (f === 5)
      assert.ok(
        ids.indexOf("correction") >= 0 &&
          ids.indexOf("D.01") > ids.indexOf("correction"),
      );
    if (a === 5) assert.ok(ids.includes("V.01"));
    if (a === 5 || f === 5) {
      assert.equal(s.phase, "result");
      if (!f) assert.equal(score(s), 665);
      ends++;
      return;
    }
    assert.equal(s.phase, "question");
    const key = Questions[s.deck[a + f]].key;
    for (const choice of [key, (key + 1) % 4]) {
      const after = step(s, choice);
      assert.equal(step(after, choice), after);
      assert.equal(after.a, a + Number(choice === key));
      assert.equal(after.f, f + Number(choice !== key));
      walk(after, after.a, after.f);
    }
  }
  walk(newGame(), 0, 0);
  assert.equal(ends, 252);
});
