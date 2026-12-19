import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { test } from "node:test";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = new URL("../index.html", import.meta.url).href;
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
    await click("new");
    await click("start");
    if (win) await click("skip");
    let answers = 0,
      corrections = 0,
      climax = false;
    for (let i = 0; i < 180; i++) {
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
    assert.ok(climax, "Exam close-up or detention note must appear");
    assert.equal(corrections, win ? 0 : 5);
    assert.match(
      await page.locator("main").innerText(),
      win ? /665/ : /después de clase/i,
    );
    await click("again");
    assert.deepEqual(errors, []);
  });
