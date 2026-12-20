import test from "node:test";
import assert from "node:assert/strict";
import "../story.js";
import "../questions.js";
import "../legacyquestions.js";
import "../engine.js";
const { newGame, step, score } = globalThis.Exam;
test("complete bilingual data", () => {
  assert.equal(Object.keys(Story).length, 183);
  assert.equal(Object.keys(Questions).length, 60);
  assert.equal(Object.keys(Exam.bank(1)).length, 45);
  for (const m of "MPCN")
    for (const level of "123")
      assert.equal(
        Object.keys(Questions).filter((k) => k.startsWith(m + level)).length,
        5,
      );
  for (const q of Object.values(Questions)) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options[q.key] && q.en && q.es && q.why.en && q.why.es);
  }
});
test("rotating nine unique questions, all levels", () => {
  for (const seed of [0, 0.35, 0.6, 0.89]) {
    const { deck } = newGame(() => seed);
    assert.equal(new Set(deck).size, 9);
    assert.equal(deck.map((k) => k[1]).join(""), "112233333");
    assert.equal(
      deck.map((k) => k[0]).join(""),
      ["MPCNMPCNM", "PCNMPCNMP", "CNMPCNMPC", "NMPCNMPCN"][
        Math.floor(seed * 4)
      ],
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
const toQuestion = (s) => {
  while (s.phase !== "question") s = step(s, "next");
  return s;
};
const right = (s) => Questions[s.deck[s.a + s.f]].key;
test("rapid answer keeps left", () => {
  const s = toQuestion(newGame());
  assert.equal(Exam.CLOCK, 120000);
  assert.equal(s.version, 3);
  assert.equal(s.left, 120000);
  const after = step(s, right(s), 5000);
  assert.equal(after.left, 115000);
  assert.equal(after.a, 1);
  assert.equal(after.timedOut, undefined);
});
test("elapsed over the clock expires with no life lost", () => {
  const s = toQuestion(newGame());
  const after = step(s, right(s), 120000);
  assert.equal(after.left, 0);
  assert.equal(after.timedOut, true);
  assert.equal(after.a, 0);
  assert.equal(after.f, 0);
  assert.equal(after.line, "TO.01");
  assert.equal(after.queue.at(-1), "result");
});
test("expire on question ends in defeat", () => {
  let s = step(toQuestion(newGame()), "expire", 700);
  assert.equal(s.left, 0);
  const ids = [];
  while (s.phase !== "result") {
    ids.push(s.line);
    s = step(s, "next");
  }
  assert.deepEqual(ids.slice(0, 6), [
    "TO.01",
    "TO.02",
    "TO.03",
    "TO.04",
    "TO.05",
    "TO.06",
  ]);
  assert.equal(ids[6], "D.01");
  assert.ok(!ids.includes("correction"));
  assert.equal(s.f, 0);
  assert.equal(step(s, "expire"), s);
  assert.equal(step(s, 0, 999), s);
});
test("expire outside question is ignored", () => {
  const s = newGame();
  assert.equal(step(s, "expire", 500), s);
  const q = toQuestion(s);
  const after = step(q, right(q));
  assert.equal(step(after, "expire", 500), after);
});
test("story, correction and pause never subtract", () => {
  const q = toQuestion(newGame());
  const wrong = step(q, (right(q) + 1) % 4, 1000);
  assert.equal(wrong.phase, "story");
  let s = wrong;
  while (s.phase !== "question") {
    s = step(s, "next", 999999);
    assert.equal(s.left, wrong.left);
  }
  assert.equal(step(newGame(), "next", 999999).left, 120000);
});
test("v1 and v2 ignore elapsed", () => {
  for (const version of [1, 2]) {
    const g = newGame();
    const deck = version === 2 ? g.deck : Object.keys(Exam.bank(1)).slice(0, 9);
    let s = toQuestion({ ...g, version, deck, left: null });
    const key = Exam.bank(version)[s.deck[0]].key;
    s = step(s, key, 9999999);
    assert.equal(s.left, null);
    assert.equal(s.timedOut, undefined);
    assert.equal(s.a + s.f, 1);
    const q = toQuestion(s);
    assert.equal(step(q, "expire", 5), q);
  }
});
test("252 routes still pass with the clock running", () => {
  let ends = 0;
  function walk(s) {
    while (!["question", "result"].includes(s.phase)) s = step(s, "next", 1000);
    if (s.phase === "result") return void ends++;
    const key = right(s);
    for (const c of [key, (key + 1) % 4]) walk(step(s, c, 1000));
  }
  walk(newGame());
  assert.equal(ends, 252);
});
