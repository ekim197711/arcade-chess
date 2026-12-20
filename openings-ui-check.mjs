import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { OPENING_COURSE } from "./src/openingCourse.ts";
import { checkOpenings } from "./opening-ui-fixture.mjs";

const total = OPENING_COURSE.length;

await checkOpenings(async page => {
  // Shorten scripted replies only in this full-library run. The interaction
  // checks exercise the normal delay, including premoves and history.
  await page.evaluate(() => {
    const schedule = window.setTimeout.bind(window);
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay === 850 ? 10 : delay, ...args);
  });
  for (const [index, lesson] of OPENING_COURSE.entries()) {
    const { guide: { side, steps }, source } = lesson;
    const game = new Chess();
    game.loadPgn(source.moves);
    const moves = game.history({ verbose: true }).slice(0, side === "w" ? 9 : 10);
    assert.equal(moves.at(-1).color, side);
    assert.equal(steps.length, 5);
    await page.getByRole("searchbox").fill(lesson.name);
    const card = page.locator(".opening-choice").filter({ has: page.getByText(lesson.name, {exact: true}) });
    await card.click();
    await page.locator(".opening-board").waitFor();
    assert(page.url().endsWith("#openings/" + lesson.id));
    assert.equal(await page.locator(".opening-source a").getAttribute("href"), source.url);
    for (const [step, move] of moves.filter(m => m.color === side).entries()) {
      await page.locator(".hint-from").waitFor();
      assert.equal(await page.locator(".hint-from").getAttribute("data-square"), move.from);
      assert.equal(await page.locator(".hint-to").getAttribute("data-square"), move.to);
      assert((await page.locator(".opening-instruction").innerText()).includes(steps[step]));
      await page.locator(".hint-from").dispatchEvent("click");
      await page.locator(".hint-to").dispatchEvent("click");
    }
    await page.getByText("Lesson completed", { exact: true }).waitFor();
    assert.deepEqual(await page.locator(".opening-score button").allTextContents(), moves.map(move => move.san));
    assert.equal(await page.locator("[data-square]:disabled").count(), 64);
    await page.getByText("Choose another lesson").click();
    await card.locator(".opening-done").waitFor();
    assert.equal(await page.locator(".opening-total span").textContent(), `${index + 1} / ${total} completed`);
    console.log("PASS", lesson.name);
  }
  await page.reload();
  await page.getByText(`${total} / ${total} completed`, { exact: true }).waitFor();
});
