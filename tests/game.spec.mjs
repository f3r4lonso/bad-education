import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { test } from "node:test";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = new URL("../index.html", import.meta.url).href;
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
      const failures = await page.evaluate(() => {
        const failures = [];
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
          };
          check("question");
          document.querySelectorAll("[data-choice]")[(q.key + 1) % 4].click();
          while (!document.querySelector(".review")) click("next");
          check("review");
          click("pause");
          click("menu");
        }
        return failures;
      });
      assert.deepEqual(
        failures,
        [],
        `${width} ${lang}: ${JSON.stringify(failures)}`,
      );
    }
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
  await page.evaluate(() => localStorage.setItem("be.run", '{"deck":[]}'));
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
