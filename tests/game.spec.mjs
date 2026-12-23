import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = new URL("../index.html", import.meta.url).href;
// ---- Figuras de tiza ----
const figureIds = [
  "M1-3",
  "M3-3",
  "M1-4",
  "M3-1",
  "M2-4",
  "P2-3",
  "P2-4",
  "P3-2",
  "P1-4",
  "P3-1",
  "C1-4",
  "C3-3",
  "N3-3",
];
test("Figures.for draws the listed questions and nothing else", async () => {
  await import("../questions.js");
  await import("../figures.js");
  const { Figures, Questions } = globalThis;
  for (const id of Object.keys(Questions)) {
    const en = Figures.for(id, "en"),
      es = Figures.for(id, "es");
    if (!figureIds.includes(id)) {
      assert.equal(en, null, id);
      assert.equal(es, null, id);
      continue;
    }
    for (const svg of [en, es]) {
      assert.match(
        svg,
        /^<div class="figure"><svg viewBox="0 0 240 140" role="img" aria-label="[^"<>]{12,}"/,
        id,
      );
      assert.ok(!/<text|<foreignObject/i.test(svg), `${id} has no text`);
      assert.match(svg, /<\/svg><\/div>$/, id);
    }
    const label = (s) => s.match(/aria-label="([^"]+)"/)[1];
    assert.notEqual(label(en), label(es), `${id} label is translated`);
  }
  assert.equal(Figures.for("nope"), null);
});
test("all questions and explanations fit both languages and viewports", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  for (const [width, height] of [
    [360, 640],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    for (const lang of ["en", "es"]) {
      await page.evaluate((lang) => {
        localStorage.setItem(
          "be.options",
          JSON.stringify({ lang, music: false, sound: false }),
        );
        localStorage.removeItem("be.run");
      }, lang);
      await page.reload();
      const failures = await page.evaluate(({ ids, wide, lang }) => {
        const failures = [];
        const box = (el) => el.getBoundingClientRect();
        const overlap = (a, b) =>
          a.left < b.right - 0.5 &&
          b.left < a.right - 0.5 &&
          a.top < b.bottom - 0.5 &&
          b.top < a.bottom - 0.5;
        // La figura: solo en las preguntas listadas, con etiqueta en el idioma
        // actual, sin pisar texto ni botones, bajo el enunciado (360) o a su
        // izquierda (1280).
        const figureProblem = (id) => {
          const fig = document.querySelector(".board .figure");
          if (!ids.includes(id)) return fig ? "unexpected figure" : "";
          if (!fig) return "missing figure";
          const svg = fig.querySelector("svg");
          if (svg?.getAttribute("aria-label") !== Figures.for(id, lang).match(/aria-label="([^"]+)"/)[1])
            return "label";
          const f = box(svg),
            p = box(document.querySelector(".board p")),
            board = box(document.querySelector(".board"));
          if (f.width < 120 || f.height < 70) return "too small";
          if (f.left < board.left || f.right > board.right || f.top < board.top || f.bottom > board.bottom)
            return "outside board";
          if (wide ? f.right > p.left : f.top < p.bottom) return "placement";
          const others = [
            ...document.querySelectorAll(
              ".board p, .board .bar > *, .examiner, button, .review",
            ),
          ];
          if (others.some((el) => overlap(f, box(el)))) return "overlap";
          return "";
        };
        const click = (id) =>
          document.querySelector(`[data-action="${id}"]`).click();
        const start = Exam.newGame;
        for (const [id, q] of Object.entries(Questions)) {
          Exam.newGame = () => ({ ...start(), deck: [id] });
          click("new");
          if (document.querySelector("[data-action=confirm]")) click("confirm");
          click("start");
          click("skip");
          click("next");
          click("next");
          const check = (phase) => {
            const rect = (selector) =>
              document.querySelector(selector).getBoundingClientRect();
            const buttons = [...document.querySelectorAll("button")];
            if (
              (rect(".examiner").bottom > rect(".board p").top &&
                rect(".examiner").left < rect(".board p").right) ||
              document.documentElement.scrollWidth > innerWidth ||
              buttons.some(
                (b) =>
                  b.getBoundingClientRect().height < 44 ||
                  b.getBoundingClientRect().bottom > globalThis.innerHeight + 1,
              )
            )
              failures.push([id, phase, document.documentElement.scrollHeight]);
            const problem = figureProblem(id);
            if (problem) failures.push([id, phase, problem]);
          };
          check("question");
          document.querySelectorAll("[data-choice]")[(q.key + 1) % 4].click();
          while (!document.querySelector(".review")) click("next");
          check("review");
          click("pause");
          click("menu");
        }
        return failures;
      }, { ids: figureIds, wide: width > 760, lang });
      assert.deepEqual(
        failures,
        [],
        `${width} ${lang}: ${JSON.stringify(failures)}`,
      );
    }
  }
});
test("chalk board: dusty filter, irregular shadow, real readable text", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 1280, height: 720 },
  ]) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(url);
    await page.evaluate(() =>
      localStorage.setItem(
        "be.options",
        JSON.stringify({ lang: "es", music: false, sound: false }),
      ),
    );
    await page.reload();
    await page.evaluate(() => document.fonts.load("20px Chalk"));
    const info = await page.evaluate(() => {
      const start = Exam.newGame;
      Exam.newGame = () => ({ ...start(), deck: ["P2-4"] });
      for (const a of ["new", "start", "skip", "next", "next"])
        document.querySelector(`[data-action="${a}"]`).click();
      const board = document.querySelector(".board"),
        p = board.querySelector("p");
      const lum = (c) => {
        const [r, g, b] = c
          .match(/\d+(\.\d+)?/g)
          .slice(0, 3)
          .map((v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const filterId = (globalThis.getComputedStyle(p).filter.match(/#([\w-]+)/) || [])[1];
      const filter = filterId && document.getElementById(filterId);
      return {
        shadows: globalThis.getComputedStyle(board).textShadow.split(/,(?![^(]*\))/).length,
        turbulence: !!filter?.querySelector("feTurbulence"),
        font: document.fonts.check("20px Chalk"),
        title: globalThis.getComputedStyle(board.querySelector(".bar strong")).fontFamily,
        figureFilter: !!document.querySelector(".figure svg [filter]"),
        // Píxel más claro medido en la pizarra: rgb(70,86,79); margen de seguridad.
        contrast: (lum(globalThis.getComputedStyle(p).color) + 0.05) / (lum("rgb(74,90,83)") + 0.05),
        size: parseFloat(globalThis.getComputedStyle(p).fontSize),
        text: p.textContent.length > 20,
      };
    });
    assert.ok(info.shadows >= 3, `text-shadow layers ${info.shadows}`);
    assert.ok(info.turbulence, "chalk filter uses feTurbulence");
    assert.ok(info.font, "chalk font is loaded");
    assert.match(info.title, /^Chalk/, "the subject is written in chalk");
    assert.ok(info.figureFilter, "figure strokes use the chalk filter");
    assert.ok(info.contrast >= 4.5, `contrast ${info.contrast}`);
    assert.ok(info.size >= 16, `font ${info.size}`);
    assert.ok(info.text);
    assert.deepEqual(errors, []);
  }
});
test("legacy saves keep original questions and three-subject rotation", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto(url);
  await page.evaluate(() => {
    localStorage.setItem("be.options", JSON.stringify({ lang: "en" }));
    localStorage.setItem(
      "be.run",
      JSON.stringify({
        version: 1,
        deck: [
          "M1-1",
          "P1-1",
          "C2-1",
          "M2-1",
          "P3-1",
          "C3-1",
          "M3-1",
          "P3-2",
          "C3-2",
        ],
        moves: ["skip", "next", "next"],
      }),
    );
  });
  await page.reload();
  await page.click("[data-action=resume]");
  assert.match(
    await page.locator(".board").innerText({ timeout: 1500 }),
    /24 francs/,
  );
  assert.equal(await page.locator(".figure").count(), 0, "v1 shows no figures");
});
test("pause, language, mute, reload, invalid save and longest prompt", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.setDefaultTimeout(1800);
  await page.goto(url);
  const click = (id) => page.locator(`[data-action="${id}"]`).click();
  await click("es");
  await click("new");
  await click("start");
  await click("skip");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const key = await page.evaluate(() => {
    const q = Questions[document.querySelector("[data-id]").dataset.id];
    q.es = Object.values(Questions).sort(
      (a, b) => b.es.length - a.es.length,
    )[0].es;
    return q.key;
  });
  await click("pause");
  await click("resume");
  assert.equal(await page.locator(".board").count(), 1);
  for (const b of await page.locator("[data-choice]").all())
    await b.click({ trial: true });
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= 360 &&
        document.querySelectorAll("[data-choice]").length === 4,
    ),
  );
  await page
    .locator("[data-choice]")
    .nth((key + 1) % 4)
    .click();
  await click("next");
  const before = await page.locator("section").innerText();
  await page.reload();
  await click("resume");
  assert.equal(await page.locator("section").innerText(), before);
  for (
    let i = 0;
    i < 8 &&
    (await page.locator("main").getAttribute("data-phase")) !== "correction";
    i++
  )
    await click("next");
  const id = await page.locator("[data-id]").getAttribute("data-id");
  await click("pause");
  await click("options");
  await click("en");
  await click("sound");
  assert.match(await page.locator("[data-action=sound]").innerText(), /Off/);
  await click("back");
  await click("resume");
  assert.match(await page.locator("section").innerText(), /Correct answer/);
  assert.equal(await page.locator("[data-id]").getAttribute("data-id"), id);
  assert.ok((await page.locator(".review").innerText()).includes("✗"));
  // El guardado se inyecta antes del script: al descargar, visibilitychange guarda la partida viva.
  await page.addInitScript(() => localStorage.setItem("be.run", '{"deck":[]}'));
  await page.reload();
  assert.equal(await page.locator("[data-action=resume]").count(), 0);
  await click("options");
  assert.match(await page.locator("[data-action=sound]").innerText(), /Off/);
});
for (const win of [true, false])
  test(win ? "Desktop victory" : "Mobile defeat", async (t) => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: win
        ? { width: 1280, height: 720 }
        : { width: 360, height: 640 },
    });
    page.setDefaultTimeout(2500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (id) => page.locator(`[data-action="${id}"]`).click();
    await page.goto(url);
    await click(win ? "en" : "es");
    if (!win) {
      await click("options");
      await click("captions");
      await click("back");
    }
    await click("new");
    await click("start");
    if (win) await click("skip");
    let answers = 0,
      corrections = 0,
      climax = false;
    const shots = new Set();
    for (let i = 0; i < 180; i++) {
      const shot = await page.locator("main").getAttribute("data-shot");
      shots.add(shot);
      if (
        !win &&
        (await page.evaluate((id) => Story[id]?.voice === "FX", shot))
      ) {
        assert.equal(await page.locator(".dialogue").count(), 0, shot);
        await page.waitForFunction(
          (id) => document.querySelector("main").dataset.shot !== id,
          shot,
        );
        continue;
      }
      const phase = await page.locator("main").getAttribute("data-phase");
      if (phase === "result") break;
      if (await page.locator(win ? ".detail" : ".note").count()) climax = true;
      if (phase === "question") {
        const key = await page.evaluate(
          () => Questions[document.querySelector("[data-id]").dataset.id].key,
        );
        assert.equal(await page.locator("[data-choice]").count(), 4);
        await page
          .locator("[data-choice]")
          .nth(win ? key : (key + 1) % 4)
          .click();
        answers++;
      } else {
        if (phase === "correction") corrections++;
        await click("next");
      }
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    assert.equal(answers, 5);
    if (!win)
      for (const id of ["F1.02", "F2.03", "F3.09", "F4.04", "F5.04"])
        assert.ok(shots.has(id), id);
    assert.ok(climax, "Exam close-up or detention note must appear");
    assert.equal(corrections, win ? 0 : 5);
    assert.match(
      await page.locator("main").innerText(),
      win ? /665/ : /después de clase/i,
    );
    await click("again");
    assert.deepEqual(errors, []);
  });

// ---- Cámara en los golpes ----
const shakeLines = {
  "F1.02": "shake-f1",
  "F2.03": "shake-f2",
  "F3.09": "shake-f3",
  "F4.04": "shake-f4",
  "F5.04": "shake-f5",
};
async function shakePage(t, { reduced = false, options = {} } = {}) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await (
    await browser.newContext({
      viewport: { width: 1280, height: 720 },
      reducedMotion: reduced ? "reduce" : "no-preference",
    })
  ).newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") page.errors.push(m.text());
  });
  await page.goto(url);
  await page.evaluate(
    (o) =>
      localStorage.setItem(
        "be.options",
        JSON.stringify({ lang: "en", music: false, sound: false, ...o }),
      ),
    options,
  );
  await page.reload();
  return page;
}
// Juega una derrota (respuestas erróneas) y devuelve las clases shake-* vistas por línea.
async function defeatRun(page) {
  await page.evaluate(() => {
    globalThis.__seen = {};
    const main = document.querySelector("main");
    new globalThis.MutationObserver(() => {
      const c = [...main.classList].filter((x) => x.startsWith("shake-"));
      const seen = (globalThis.__seen[main.dataset.shot] ??= []);
      for (const x of c) if (!seen.includes(x)) seen.push(x);
    }).observe(main, { attributes: true });
  });
  await act(page, "new");
  await act(page, "start");
  await act(page, "skip");
  for (let i = 0; i < 180; i++) {
    const p = await phase(page);
    if (p === "result") break;
    if (p === "question") {
      const key = await page.evaluate(
        () => Questions[document.querySelector("[data-id]").dataset.id].key,
      );
      await page.locator("[data-choice]").nth((key + 1) % 4).click();
    } else await act(page, "next");
  }
  return page.evaluate(() => globalThis.__seen);
}
test("motion on: every hit gets its own shake class and drops it on animationend", async (t) => {
  const page = await shakePage(t);
  const seen = await defeatRun(page);
  for (const [line, cls] of Object.entries(shakeLines))
    assert.deepEqual(seen[line], [cls], line);
  // Las demás líneas nunca tiemblan.
  for (const [line, list] of Object.entries(seen))
    if (!shakeLines[line]) assert.deepEqual(list, [], line);
  assert.deepEqual(page.errors, []);
});
test("the shake class is removed when the animation ends, not on line change", async (t) => {
  const page = await shakePage(t);
  await act(page, "new");
  await act(page, "start");
  await act(page, "skip");
  for (let i = 0; i < 100; i++) {
    if ((await phase(page)) === "question") {
      const key = await page.evaluate(
        () => Questions[document.querySelector("[data-id]").dataset.id].key,
      );
      await page.locator("[data-choice]").nth((key + 1) % 4).click();
    } else if (
      (await page.locator("main").getAttribute("data-shot")) === "F1.02"
    )
      break;
    else await act(page, "next");
  }
  const main = page.locator("main");
  assert.equal(await main.getAttribute("data-shot"), "F1.02");
  assert.match(await main.getAttribute("class"), /shake-f1/);
  await page.waitForFunction(
    () => !document.querySelector("main").classList.contains("shake-f1"),
  );
  assert.equal(await main.getAttribute("data-shot"), "F1.02");
  assert.deepEqual(page.errors, []);
});
for (const [name, opts] of [
  ["prefers-reduced-motion", { reduced: true }],
  ["motion option off", { options: { motion: false } }],
])
  test(`no shake with ${name}`, async (t) => {
    const page = await shakePage(t, opts);
    const seen = await defeatRun(page);
    assert.ok(seen["F1.02"], "the run reaches F1.02");
    for (const [line, list] of Object.entries(seen))
      assert.deepEqual(list, [], line);
    assert.deepEqual(page.errors, []);
  });
test("motion option: on by default, off under reduced motion, persists", async (t) => {
  const page = await shakePage(t);
  await act(page, "options");
  const btn = page.locator('[data-action="motion"]');
  assert.match(await btn.innerText(), /On/);
  assert.ok((await btn.boundingBox()).height >= 44);
  await btn.click();
  assert.match(await btn.innerText(), /Off/);
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage["be.options"]).motion),
    false,
  );
  await page.reload();
  await act(page, "options");
  assert.match(await btn.innerText(), /Off/);
  const reduced = await shakePage(t, { reduced: true, options: {} });
  await act(reduced, "options");
  assert.match(await reduced.locator('[data-action="motion"]').innerText(), /Off/);
});
// ---- Reloj (v3) ----
const clockPage = async (
  t,
  viewport = { width: 1280, height: 720 },
  lang = "en",
) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(2500);
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") page.errors.push(m.text());
  });
  await page.clock.install();
  await page.goto(url);
  await page.evaluate(
    (lang) =>
      localStorage.setItem(
        "be.options",
        JSON.stringify({ lang, music: false, sound: false }),
      ),
    lang,
  );
  await page.reload();
  return page;
};
const act = (page, id) => page.locator(`[data-action="${id}"]`).click();
const phase = (page) => page.locator("main").getAttribute("data-phase");
const left = async (page) =>
  Number(await page.locator("main").getAttribute("data-left"));
async function toQuestion(page) {
  await act(page, "new");
  await act(page, "start");
  await act(page, "skip");
  while ((await phase(page)) !== "question") await act(page, "next");
}
test("clock only runs on a visible question", async (t) => {
  const page = await clockPage(t);
  await act(page, "new");
  await act(page, "start");
  await act(page, "skip");
  assert.equal(await left(page), 120);
  assert.equal(await page.locator(".clock").count(), 0);
  await page.clock.runFor(10000);
  assert.equal(await left(page), 120);
  while ((await phase(page)) !== "question") await act(page, "next");
  const clock = page.locator(".clock");
  assert.equal(await clock.getAttribute("role"), "timer");
  assert.match(await clock.getAttribute("aria-label"), /Time left/);
  assert.equal(await left(page), 120);
  await page.clock.runFor(10000);
  const after = await left(page);
  assert.ok(after >= 108 && after <= 111, `left ${after}`);
  assert.match(await clock.innerText(), /1:5\d|1:4\d/);
  // Reloj de bolsillo: la aguja avanza con el tiempo.
  assert.ok(await clock.evaluate((e) => parseFloat(e.style.getPropertyValue("--turn")) >= 24));
  assert.deepEqual(page.errors, []);
});
test("tension is clamped, muted and off in dialogue", async (t) => {
  const page = await clockPage(t);
  const result = await page.evaluate(() => {
    const out = {};
    delete globalThis.AudioContext;
    try {
      globalThis.Sound.setTension(2);
      globalThis.Sound.setTension(-1);
      out.noContext = true;
    } catch {
      out.noContext = false;
    }
    let oscillators = 0;
    const node = () => ({
      connect: (n) => n,
      gain: {
        value: 1,
        setValueAtTime() {},
        cancelScheduledValues() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
        setTargetAtTime() {},
      },
    });
    globalThis.AudioContext = class {
      currentTime = 0;
      state = "running";
      sampleRate = 8000;
      destination = node();
      createGain = node;
      createBiquadFilter = () => ({ ...node(), frequency: { value: 0 } });
      createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
      createOscillator() {
        oscillators++;
        return {
          ...node(),
          frequency: {
            setValueAtTime() {},
            exponentialRampToValueAtTime() {},
          },
          start() {},
          stop() {},
        };
      }
    };
    globalThis.Sound.configure(false, false);
    globalThis.Sound.setTension(1);
    globalThis.Sound.setTension(0);
    out.oscillators = oscillators;
    return out;
  });
  assert.equal(result.noContext, true);
  assert.equal(result.oscillators, 0);
  assert.deepEqual(page.errors, []);
});
const spyTension = (page) =>
  page.evaluate(() => {
    globalThis.__tension = [];
    const original = globalThis.Sound.setTension;
    globalThis.Sound.setTension = (v) => {
      globalThis.__tension.push(v);
      return original(v);
    };
  });
const lastTension = (page) =>
  page.evaluate(() => globalThis.__tension.at(-1));
test("tension follows the clock: 0 in dialogue, > 0 on a timed question", async (t) => {
  const page = await clockPage(t);
  await spyTension(page);
  await act(page, "new");
  await act(page, "start");
  assert.equal(await lastTension(page), 0, "dialogue line");
  await act(page, "skip");
  while ((await phase(page)) !== "question") await act(page, "next");
  await page.clock.runFor(40000);
  assert.ok((await lastTension(page)) > 0, "question with time spent");
  const key = await page.evaluate(
    () => Questions[document.querySelector("[data-id]").dataset.id].key,
  );
  await page.locator("[data-choice]").nth(key).click();
  assert.equal(await lastTension(page), 0, "dialogue after answering");
  assert.deepEqual(page.errors, []);
});
test("a v2 save has no clock, so no tension", async (t) => {
  const page = await clockPage(t);
  await page.evaluate(() => {
    const deck = [];
    for (let i = 0; i < 9; i++) {
      const group = "MPCN"[i % 4] + "112233333"[i];
      deck.push(
        Object.keys(Questions).find(
          (k) => k.startsWith(group) && !deck.includes(k),
        ),
      );
    }
    localStorage.setItem(
      "be.run",
      JSON.stringify({ version: 2, deck, moves: [] }),
    );
  });
  await page.reload();
  await spyTension(page);
  await act(page, "resume");
  await act(page, "skip");
  while ((await phase(page)) !== "question") await act(page, "next");
  await page.clock.runFor(20000);
  assert.equal(await page.locator(".clock").count(), 0);
  assert.equal(await lastTension(page), 0);
  assert.deepEqual(page.errors, []);
});
test("the TO.01 cue (bell) is registered and plays", async (t) => {
  const page = await clockPage(t);
  const rings = await page.evaluate(() => {
    let oscillators = 0;
    const node = () => ({
      connect: (n) => n,
      gain: {
        value: 1,
        setValueAtTime() {},
        cancelScheduledValues() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
        setTargetAtTime() {},
      },
    });
    globalThis.AudioContext = class {
      currentTime = 0;
      state = "running";
      sampleRate = 8000;
      destination = node();
      createGain = node;
      createBiquadFilter = () => ({ ...node(), frequency: { value: 0 } });
      createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
      createOscillator() {
        oscillators++;
        return {
          ...node(),
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          start() {},
          stop() {},
        };
      }
    };
    globalThis.Sound.configure(false, true);
    globalThis.Sound.playCue("TO.01");
    return oscillators;
  });
  assert.equal(rings, 4, "bell = four partials");
});
test("system reduced motion is not frozen by unrelated clicks", async (t) => {
  const page = await shakePage(t, { options: {} });
  await act(page, "options");
  await act(page, "back");
  assert.equal(
    await page.evaluate(
      () => "motion" in JSON.parse(localStorage["be.options"]),
    ),
    false,
    "motion not persisted before the player toggles it",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await act(page, "options");
  assert.match(await page.locator('[data-action="motion"]').innerText(), /Off/);
  await page.locator('[data-action="motion"]').click();
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage["be.options"]).motion),
    true,
  );
});
test("pause and hidden tab stop the clock", async (t) => {
  const page = await clockPage(t);
  await toQuestion(page);
  await page.clock.runFor(5000);
  await act(page, "pause");
  await page.clock.runFor(30000);
  await act(page, "resume");
  const v0 = await left(page);
  assert.ok(v0 >= 113 && v0 <= 116, `left ${v0}`);
  const visibility = (hidden) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        get: () => hidden,
        configurable: true,
      });
      document.dispatchEvent(new globalThis.Event("visibilitychange"));
    }, hidden);
  await visibility(true);
  await page.clock.runFor(30000);
  await visibility(false);
  const v1 = await left(page);
  assert.ok(v0 - v1 <= 1, `${v0} -> ${v1}`);
  await page.clock.runFor(3000);
  assert.ok(v1 - (await left(page)) >= 2);
  assert.deepEqual(page.errors, []);
});
test("reload keeps spent time", async (t) => {
  const page = await clockPage(t);
  await toQuestion(page);
  await page.clock.runFor(21000);
  await page.reload();
  await act(page, "resume");
  const v = await left(page);
  assert.ok(v <= 100 && v >= 95, `left ${v}`);
  assert.equal(await phase(page), "question");
  assert.deepEqual(page.errors, []);
});
test("expiry reaches defeat without losing a heart", async (t) => {
  const page = await clockPage(t);
  await toQuestion(page);
  await page.clock.runFor(125000);
  assert.equal(await phase(page), "story");
  assert.match(await page.locator("main").getAttribute("data-shot"), /^TO\./);
  for (const hud of await page.locator(".hud").all())
    assert.match(await hud.getAttribute("aria-label"), /5\/5/);
  for (let i = 0; i < 60 && (await phase(page)) !== "result"; i++)
    await act(page, "next");
  assert.equal(await phase(page), "result");
  assert.match(await page.locator("main").innerText(), /See me after class/);
  assert.equal(await page.evaluate(() => localStorage.getItem("be.run")), null);
  assert.deepEqual(page.errors, []);
});
test("language and options do not reset the clock", async (t) => {
  const page = await clockPage(t, { width: 360, height: 640 });
  await toQuestion(page);
  await page.clock.runFor(10000);
  await act(page, "pause");
  await act(page, "options");
  await act(page, "es");
  await act(page, "sound");
  await act(page, "back");
  await act(page, "resume");
  const v = await left(page);
  assert.ok(v >= 108 && v <= 111, `left ${v}`);
  assert.match(
    await page.locator(".clock").getAttribute("aria-label"),
    /Tiempo restante/,
  );
  await page.clock.runFor(5000);
  assert.ok(v - (await left(page)) >= 4);
  assert.deepEqual(page.errors, []);
});
test("low clock is flagged and the last seconds still answer", async (t) => {
  const page = await clockPage(t);
  await toQuestion(page);
  await page.clock.runFor(85000);
  assert.equal(await page.locator(".clock.low").count(), 0);
  await page.clock.runFor(10000);
  assert.equal(await page.locator(".clock.low").count(), 1);
  const key = await page.evaluate(
    () => Questions[document.querySelector("[data-id]").dataset.id].key,
  );
  await page.locator("[data-choice]").nth(key).click();
  assert.equal(await page.locator(".clock").count(), 0);
  await page.clock.runFor(60000);
  assert.notEqual(await page.locator("main").getAttribute("data-shot"), "");
  assert.ok(
    !/^TO\./.test(await page.locator("main").getAttribute("data-shot")),
  );
  assert.deepEqual(page.errors, []);
});
test("an answer past the budget expires and a later expire is ignored", async (t) => {
  const page = await clockPage(t);
  const result = await page.evaluate(() => {
    let s = Exam.newGame(() => 0);
    s = Exam.step(s, "skip");
    while (s.phase !== "question") s = Exam.step(s, "next");
    const key = Exam.bank(s.version)[s.deck[0]].key;
    const early = Exam.step(s, key, s.left - 1);
    const late = Exam.step(s, key, s.left);
    const again = Exam.step(late, "expire", 5);
    return {
      early: [early.a, early.timedOut ?? false, early.left],
      late: [late.a, late.f, late.timedOut, late.left],
      same: again === late,
    };
  });
  assert.deepEqual(result.early, [1, false, 1]);
  assert.deepEqual(result.late, [0, 0, true, 0]);
  assert.ok(result.same);
});
test("v1 and v2 saves have no clock; v3 saves validate partial", async (t) => {
  const page = await clockPage(t);
  const save = (run) =>
    page.addInitScript(
      (run) => localStorage.setItem("be.run", JSON.stringify(run)),
      run,
    );
  const deck2 = await page.evaluate(() => Exam.newGame().deck);
  const plain = ["skip", "next", "next"];
  const pairs = plain.map((a) => [a, 0]);
  await save({ version: 2, deck: deck2, moves: plain });
  await page.reload();
  await act(page, "resume");
  assert.equal(await phase(page), "question");
  assert.equal(await page.locator(".clock").count(), 0);
  assert.equal(await page.locator("main").getAttribute("data-left"), null);
  for (const partial of [-1, 200000, "x"]) {
    await save({ version: 3, deck: deck2, moves: pairs, partial });
    await page.reload();
    assert.equal(
      await page.locator("[data-action=resume]").count(),
      0,
      partial,
    );
  }
  await save({ version: 3, deck: deck2, moves: pairs, partial: 30000 });
  await page.reload();
  await act(page, "resume");
  const v = await left(page);
  assert.ok(v >= 89 && v <= 90, `left ${v}`);
  assert.deepEqual(page.errors, []);
});
for (const [name, viewport] of [
  ["desktop", { width: 1280, height: 720 }],
  ["mobile", { width: 360, height: 640 }],
])
  test(`clock screenshot ${name}`, async (t) => {
    const page = await clockPage(t, viewport);
    await toQuestion(page);
    await page.clock.runFor(95000);
    const dir = new URL(
      "../.superpowers/sdd/2026-12-20-tiempo-arte/",
      import.meta.url,
    );
    await page.screenshot({
      path: new URL(`task-3-${name}.png`, dir).pathname.replace(
        /^\/(\w:)/,
        "$1",
      ),
    });
    const small = await page.evaluate(
      () =>
        [...document.querySelectorAll("button")].filter(
          (b) => b.getBoundingClientRect().height < 44,
        ).length,
    );
    assert.equal(small, 0);
    assert.deepEqual(page.errors, []);
  });

test("expiring and reloading during the TO scene keeps the game", async (t) => {
  const page = await clockPage(t);
  await toQuestion(page);
  // Más de un periodo de 250 ms de margen: el intervalo puede caer entre 120000 y 120130.
  await page.clock.runFor(120600);
  assert.match(await page.locator("main").getAttribute("data-shot"), /^TO\./);
  const ms = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("be.run")).moves.at(-1),
  );
  assert.equal(ms[0], "expire");
  assert.ok(ms[1] <= 120000, `ms ${ms[1]}`);
  await page.reload();
  await act(page, "resume");
  assert.match(await page.locator("main").getAttribute("data-shot"), /^TO\./);
  assert.deepEqual(page.errors, []);
});
test("reload mid-second saves the exact spent time on unload", async (t) => {
  const page = await clockPage(t);
  // Como Safari/móvil: visibilitychange no avisa al descargar, solo pagehide.
  await page.addInitScript(() => {
    const add = document.addEventListener.bind(document);
    document.addEventListener = (type, ...rest) =>
      type === "visibilitychange" ? undefined : add(type, ...rest);
  });
  await page.reload();
  await toQuestion(page);
  await page.clock.runFor(2400);
  const before = await page.evaluate(
    () => JSON.parse(localStorage.getItem("be.run")).partial,
  );
  await page.reload();
  const after = await page.evaluate(
    () => JSON.parse(localStorage.getItem("be.run")).partial,
  );
  assert.ok(after >= 2400 && after > before, `before ${before} after ${after}`);
  await act(page, "resume");
  const v = await left(page);
  assert.ok(v <= 118 && v >= 116, `left ${v}`);
  assert.deepEqual(page.errors, []);
});

// ---- Arte v3 ----
test("v3 art: every listed line shows its own scene, undimmed and without actors", async (t) => {
  const md = await readFile(
    new URL("../docs/art/scenes.md", import.meta.url),
    "utf8",
  );
  const listed = [
    ...md.matchAll(/^\| (\S+) \|.*`(docs\/art\/v3\/[a-z0-9-]+\.webp)`/gm),
  ].map((m) => [m[1], m[2]]);
  assert.equal(listed.length, 49);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("requestfailed", (r) => errors.push(r.url()));
  await page.goto(url);
  await page.evaluate(() =>
    localStorage.setItem(
      "be.options",
      JSON.stringify({ lang: "es", music: false, sound: false, motion: false }),
    ),
  );
  await page.reload();
  const seen = await page.evaluate(async () => {
    const scene = document.querySelector("#scene");
    const click = (id) =>
      document.querySelector(`[data-action="${id}"]`).click();
    const shot = async () => {
      await scene.decode();
      return {
        src: scene.getAttribute("src"),
        width: scene.naturalWidth,
        filter: globalThis.getComputedStyle(scene).filter,
        actors: document.querySelectorAll(".actor").length,
      };
    };
    const seen = {};
    click("credits");
    seen["CR.04"] = await shot();
    click("menu");
    const lines = Object.keys(Story).filter((id) =>
      /^(0[12]|Q|A\d|F\d|V|TO|D)\./.test(id),
    );
    const start = Exam.newGame;
    Exam.newGame = () => ({
      ...start(),
      phase: "story",
      line: lines[0],
      queue: [...lines.slice(1), "result"],
    });
    click("new");
    click("start");
    for (const id of lines) {
      if (document.querySelector("main").dataset.shot !== id)
        throw Error("expected " + id);
      seen[id] = await shot();
      click("next");
    }
    return seen;
  });
  for (const [id, src] of listed)
    assert.deepEqual(
      seen[id],
      { src, width: 1440, filter: "none", actors: 0 },
      id,
    );
  // Las líneas sin escena propia conservan su arte.
  const ids = listed.map(([id]) => id);
  for (const [id, s] of Object.entries(seen))
    if (!ids.includes(id)) assert.ok(!s.src.includes("/v3/"), id);
  assert.equal(seen["02.06"].src, "assets/hearts.webp");
  assert.equal(seen["02.06"].actors, 0);
  assert.equal(seen["F1.04"].actors, 1);
  assert.deepEqual(errors, []);
});
test("portrait phones: the bar never covers the scene", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  await page.goto(url);
  await page.evaluate(() =>
    localStorage.setItem("be.options", JSON.stringify({ lang: "es" })),
  );
  await page.reload();
  await page.click("[data-action=new]");
  await page.click("[data-action=start]");
  const gap = () =>
    page.evaluate(() => {
      const box = (q) => document.querySelector(q).getBoundingClientRect();
      const bars = [...document.querySelectorAll("nav > *")].map(
        (e) => e.getBoundingClientRect().bottom,
      );
      return bars.length ? box(".stage").top - Math.max(...bars) : null;
    });
  assert.ok((await gap()) >= 0, "introducción");
  await page.click("[data-action=skip]");
  for (let i = 0; i < 9 && !(await page.$("[data-choice]")); i++)
    await page.click("[data-action=next]");
  await page.click("[data-choice]");
  await page.waitForSelector(".hud");
  await page.waitForFunction(() => !document.querySelector(".board"));
  assert.ok((await gap()) >= 0, "corazones");
});
test("v3 art: the next scene is preloaded", async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  const asked = [];
  page.on("request", (r) => asked.push(r.url().split("/").pop()));
  await page.goto(url);
  for (const id of ["es", "new", "start"]) await act(page, id);
  await page.waitForTimeout(200);
  assert.ok(asked.includes("01-04.webp"));
  assert.ok(!asked.includes("v-10.webp"), "no descarga todo de golpe");
  await act(page, "skip");
  await act(page, "next");
  await act(page, "next");
  assert.equal(await phase(page), "question");
  await page.waitForTimeout(200);
  assert.ok(asked.includes("q-ok.webp") && asked.includes("q-no.webp"));
});

// ---- Música ----
test("each part of the story plays its own track, even on file://", async (t) => {
  const browser = await chromium.launch({
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("requestfailed", (r) => errors.push(r.url()));
  await page.addInitScript(() => {
    const Real = globalThis.Audio;
    globalThis.__audio = [];
    globalThis.Audio = class extends Real {
      constructor(src) {
        super(src);
        globalThis.__audio.push(this);
      }
    };
  });
  await page.goto(url);
  const playing = async (name) => {
    await page.waitForFunction(
      (name) => {
        const on = globalThis.__audio.filter((a) => !a.paused);
        return (
          on.length === 1 &&
          on[0].src.endsWith(`/${name}.mp3`) &&
          on[0].currentTime > 0 &&
          on[0].volume > 0.2
        );
      },
      name,
      { timeout: 9000 },
    );
  };
  await act(page, "en");
  await playing("empty-room");
  await act(page, "new");
  await act(page, "start");
  await act(page, "skip");
  await playing("tick-tock");
  // Bucle: cerca del final entra otra vuelta de la misma pista.
  await page.evaluate(() => {
    const a = globalThis.__audio.find((a) => !a.paused);
    a.currentTime = a.duration - 1.5;
  });
  await page.waitForTimeout(2600);
  await playing("tick-tock");
  for (let i = 0; i < 150; i++) {
    const p = await phase(page);
    if (p === "result") break;
    if (p === "question") {
      const key = await page.evaluate(
        () => Questions[document.querySelector("[data-id]").dataset.id].key,
      );
      await page.locator("[data-choice]").nth(key).click();
    } else await act(page, "next");
  }
  assert.ok(
    await page.evaluate(() =>
      globalThis.__audio.some((a) => a.src.endsWith("pixelated-panic.mp3")),
    ),
    "la última respuesta suena a pánico",
  );
  await playing("victory-fades");
  assert.match(await page.locator("#scene").getAttribute("src"), /v-09/);
  await act(page, "menu");
  await playing("empty-room");
  await act(page, "options");
  await act(page, "music");
  await page.waitForFunction(() => globalThis.__audio.every((a) => a.paused));
  assert.deepEqual(errors, []);
});
