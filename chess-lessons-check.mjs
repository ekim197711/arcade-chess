import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { createServer } from "vite";
import { chromium } from "file:///C:/Users/mikem/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs";
import { ALL_CHESS_LESSONS } from "./src/chessLessons.ts";

// Each line must stay legal, leave the turn with the student after a reply,
// and use a reply before every turn except the last.
for (const lesson of ALL_CHESS_LESSONS) {
  for (const exercise of lesson.exercises) {
    const side = new Chess(exercise.position).turn();
    let lines = [new Chess(exercise.position)];
    for (const [index, turn] of exercise.turns.entries()) {
      const label = `${lesson.id}: ${turn.prompt}`;
      assert.equal(Boolean(turn.reply), index < exercise.turns.length - 1, label);
      assert(turn.answers.length > 0, label);
      lines = lines.flatMap(position => turn.answers.map(san => {
        assert.equal(position.turn(), side, label);
        assert(!position.isGameOver(), label);
        assert(position.moves().includes(san), `${label} (${san})`);
        const next = new Chess(position.fen());
        next.move(san, { strict: true });
        if (turn.reply) {
          assert(next.moves().includes(turn.reply), label);
          next.move(turn.reply, { strict: true });
        }
        return next;
      }));
    }
  }
}

const server = await createServer({ server: { host: "127.0.0.1", port: 0, watch: null } });
const viewports = [[1440, 900], [1024, 600], [390, 844], [320, 640], [844, 390]];
const progressKey = "arcade-chess-lessons-v1:guest";
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe" });
  const errors = [];
  for (const [width, height] of viewports) {
    const touch = width <= 390;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, reducedMotion: "reduce" });
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(7000);
    await page.addInitScript(() => {
      localStorage.setItem("arcade-gambit-storage-notice-v1", "acknowledged");
      localStorage.setItem("arcade-gambit-analytics-consent-v1", "denied");
      localStorage.setItem("neon-knights-music-v1", "off");
      localStorage.setItem("neon-knights-sound-v1", "off");
    });
    const go = route => page.goto(server.resolvedUrls.local[0] + "#" + route);
    const button = name => page.getByRole("button", { name, exact: true });
    const square = name => page.locator(`.lesson-board [data-square="${name}"]`);
    const activate = target => touch ? target.tap() : target.click();
    const move = async (from, to) => {
      await activate(square(from));
      await activate(square(to));
    };
    const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? "{}"), progressKey);
    const fit = async locator => {
      const box = await locator.boundingBox();
      assert(box && box.width > 0 && box.height > 0 && box.x >= -1 && box.y >= -1, `Visible at ${width}×${height}`);
      assert(box.x + box.width <= width + 1 && box.y + box.height <= height + 1, `Fits ${width}×${height}: ${JSON.stringify(box)}`);
      return box;
    };

    await go("home");
    await activate(button("Chess Lessons"));
    await page.locator(".lesson-library").waitFor();
    await fit(page.locator(".lesson-card").last());
    await activate(button("Start course"));
    const board = page.locator(".lesson-board");
    await board.waitFor();
    const frame = await fit(board);
    assert(Math.abs(frame.width - frame.height) < 2 && frame.width >= 150, `Playable space at ${width}×${height}`);
    assert.equal(await board.locator("[data-square]").count(), 64);
    for (const corner of ["a1", "a8", "h1", "h8"]) await fit(square(corner));
    assert.match(await square("a8").getAttribute("class"), /square-light/);
    assert.match(await square("a1").getAttribute("class"), /square-dark/);
    await activate(button("Flip board"));
    assert.equal(await board.locator("[data-square]").first().getAttribute("data-square"), "h1");
    assert.match(await square("a8").getAttribute("class"), /square-light/);
    if (touch) {
      await activate(button("Concept"));
      assert(await page.getByText(/White moves first, then players alternate/).isVisible());
      await activate(button("Guide"));
    } else if (width === 1440) {
      const origin = await square("e2").boundingBox(), target = await square("f4").boundingBox();
      await page.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2);
      await page.mouse.down({ button: "right" });
      await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
      await page.mouse.up({ button: "right" });
      await page.getByRole("img", { name: "Arrow from e2 to f4" }).waitFor();
    }

    await move("d2", "d4");
    assert.equal(await page.getByRole("img", { name: "Arrow from e2 to f4" }).count(), 0);
    await page.getByText("d4 is legal. Try a move that meets the exercise goal.").waitFor();
    assert.deepEqual(await saved(), {});
    await activate(button("Show hint"));
    assert.equal(await page.locator(".lesson-hint-square").count(), 2);
    if (touch) await move("e2", "e4");
    else {
      await square("e2").focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
    }
    await page.getByText("Exercise complete", { exact: true }).waitFor();
    assert.equal((await saved())["board-and-pawns"], 1);

    if (await button("Moves").isVisible()) await activate(button("Moves"));
    await activate(button("Starting position"));
    await activate(button("What if?"));
    await move("d2", "d4");
    if (await button("Moves").isVisible()) await activate(button("Moves"));
    await activate(button("Previous move"));
    assert.equal(await square("d2").getAttribute("data-piece"), "wp");
    await activate(button("Next move"));
    assert.equal(await square("d4").getAttribute("data-piece"), "wp");
    await activate(button("Return to lesson"));
    assert.equal(await square("e2").getAttribute("data-piece"), "wp");
    assert.equal(await square("d2").getAttribute("data-piece"), "wp");
    assert.equal((await saved())["board-and-pawns"], 1);

    await page.reload();
    await page.getByText("Exercise 2 of 2", { exact: true }).waitFor({ state: "attached" });
    await move("e5", "d6");
    await page.getByText("Lesson complete", { exact: true }).waitFor();
    await activate(button("All lessons"));
    await page.getByText(`1 / ${ALL_CHESS_LESSONS.length} lessons completed`, { exact: true }).waitFor();
    await activate(page.getByRole("button", { name: /Advanced strategy/ }));
    await activate(page.getByRole("button", { name: /Underpromotion and forcing moves/ }));
    await move("e7", "e8");
    await page.getByRole("menu", { name: "Promote your pawn" }).waitFor();
    assert.equal(await page.getByRole("menuitem", { name: /^Promote to / }).count(), 4);
    await activate(page.getByRole("menuitem", { name: "Promote to Knight" }));
    await page.getByText("Exercise complete", { exact: true }).waitFor();
    assert.equal((await saved()).underpromotion, 1);

    await go("lessons/opening-principles");
    await board.waitFor();
    if (touch) await move("e2", "e4");
    else {
      const from = await square("e2").boundingBox(), to = await square("e4").boundingBox();
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
      await page.mouse.up();
    }
    await activate(button("Show reply"));
    assert.equal(await square("e5").getAttribute("data-piece"), "bp");
    assert.equal((await saved())["opening-principles"], undefined);

    await activate(button("All lessons"));
    await activate(page.getByRole("button", { name: /Escape from traps and gambits/ }));
    await fit(page.locator(".lesson-card").last());
    await activate(page.getByRole("button", { name: /Stop Scholar’s Mate/ }));
    await page.getByText("Black to move", { exact: true }).waitFor();
    assert.equal(await board.locator("[data-square]").first().getAttribute("data-square"), "h1");
    await move("g7", "g6");
    await activate(button("Show reply"));
    assert.equal(await square("f3").getAttribute("data-piece"), "wq");
    await move("g8", "f6");
    await page.getByText("Exercise complete", { exact: true }).waitFor();
    assert.equal((await saved())["scholars-mate-defense"], 1);
    await activate(button("All lessons"));
    await activate(page.getByRole("button", { name: /Use traps and gambits/ }));
    await fit(page.locator(".lesson-card").last());
    await activate(page.getByRole("button", { name: /Punish an exposed f7/ }));
    await move("h5", "f7");
    await page.getByText("Lesson complete", { exact: true }).waitFor();
    assert.equal((await saved())["use-scholars-mate"], 1);
    assert.equal((await saved())["scholars-mate-defense"], 1);
    await page.close();
    console.log(`Chess Lessons passed at ${width}×${height}`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
