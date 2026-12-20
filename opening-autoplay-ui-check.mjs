import assert from "node:assert/strict";
import { checkOpenings } from "./opening-ui-fixture.mjs";

await checkOpenings(async page => {
  const square = name => page.locator(`[data-square="${name}"]`);
  const button = name => page.getByRole("button", { name, exact: true }).filter({ visible: true });
  await page.getByRole("searchbox").fill("Italian");
  await page.locator(".opening-choice").click();
  await page.locator(".opening-board").waitFor();
  for (const [width, height] of [[1440, 900], [1024, 600], [390, 844], [360, 667]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const board = await page.locator(".opening-board").boundingBox();
    assert(Math.abs(board.height - board.width) < 1);
    assert.equal(await page.locator(".opening-board [data-square]").count(), 64);
    assert(await page.evaluate(() =>
      document.documentElement.scrollWidth <= innerWidth &&
      [...document.querySelectorAll(".opening-board [data-square]")].every(square => {
        const { left, top, width, height } = square.getBoundingClientRect();
        return document.elementFromPoint(left + width/2, top + height/2)?.closest("[data-square]") === square;
      })));
    assert.equal(await page.locator(".edge-label").count(), 16);
  }
  await page.setViewportSize({ width: 1024, height: 600 });
  await button("Flip board").click();
  await square("d2").click();
  await square("d4").click();
  await page.getByText(/d4 is legal/).waitFor();
  assert.equal(await page.locator(".opening-score button").count(), 0);
  await square("e2").dragTo(square("e4"));
  await button("e4").waitFor();
  await square("g1").click();
  await square("f3").click();
  await button("Cancel premove").waitFor();
  await page.keyboard.press("Escape");
  await button("e5").waitFor();
  assert.equal(await page.locator(".opening-score button").count(), 2);
  await square("g1").press("Enter");
  await square("f3").press("Space");
  await button("Nf3").waitFor();
  await square("f1").click();
  await square("c4").click();
  await button("Bc4").waitFor();
  await button("Restart").click();
  await page.waitForTimeout(1000);
  assert.equal(await page.locator(".opening-score button").count(), 0);
  const origin = await square("c1").boundingBox();
  const target = await square("g5").boundingBox();
  await page.mouse.move(origin.x + 10, origin.y + 10);
  await page.mouse.down({button:"right"});
  await page.mouse.move(target.x + 10, target.y + 10);
  await page.mouse.up({button:"right"});
  await page.locator(".board-thought-arrow").waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".board-thought-arrow").count(), 0);
  console.log("PASS shared board layouts, retry, drag, keyboard, premove cancellation and execution, restart and annotations");
});
