import assert from 'node:assert/strict';
import { chromium } from 'file:///C:/Users/mikem/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs';
import { createServer } from 'vite';

const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const user = { id, aud: 'authenticated', role: 'authenticated', email: 'history@example.com', app_metadata: {}, user_metadata: { full_name: 'History Player' }, created_at: '2026-01-01T00:00:00Z' };
const standard = { id: 'standard', startedAt: '2026-10-20T12:00:00Z', updatedAt: '2026-10-20T12:00:00Z', bossIndex: 1, opponent: 'Standard boss', elo: 150, color: 'w', pgn: '1. e4 e5', result: 'win', reason: 'Checkmate', moveTimesMs: [1200, 3200] };
const freestyle = { ...standard, id: 'freestyle', opponent: 'Freestyle boss', pgn: '[Variant "Chess960"]\n[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"]\n\n1. e4 e5 *' };
const human = { id: 'human-game', white_id: other, black_id: id, white_name: 'Human opponent', black_name: 'History Player', white_rating: 1350, black_rating: 1250, is_bot: false, created_at: '2026-10-22T12:00:00Z', finished_at: '2026-10-22T12:10:00Z', pgn: '1. e4 e5', ply_count: 2, minutes: 5, result: '0-1', rated: true };
const practice = { ...human, id: 'practice-game', white_id: id, black_id: null, black_name: 'Practice bot', is_bot: true, result: '1/2-1/2', rated: false, created_at: '2026-10-21T12:00:00Z' };
const ongoing = { ...human, id: 'ongoing-game', white_name: 'Active opponent', result: null, finished_at: null, created_at: '2026-10-23T12:00:00Z' };
const server = await createServer({ define: {
  'import.meta.env.VITE_SUPABASE_DEV_URL': JSON.stringify('https://history-check.supabase.co'),
  'import.meta.env.VITE_SUPABASE_DEV_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_test'),
}, server: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.BRAVE_PATH ? { executablePath: process.env.BRAVE_PATH } : { channel: 'msedge' }) });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && /same key|React/.test(message.text())) errors.push(message.text()); });
  let reads = 0, writes = 0, failedWrites = 0, rejectUploads = false;
  let cloud = [standard, freestyle];
  let homeGame = null, homeReads = 0;
  const requests = [];
  await page.route('https://history-check.supabase.co/**', async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith('/app_heartbeat')) requests.push(url.pathname);
    let data;
    if (url.pathname.endsWith('/player_progress')) data = { progress: {} };
    else if (url.pathname.endsWith('/player_games')) data = cloud.map(game => ({ game: Object.fromEntries(Object.entries(game).reverse()) }));
    else if (url.pathname.endsWith('/save_player_game')) {
      if (rejectUploads) {
        failedWrites++;
        return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Offline"}' });
      }
      writes++;
      data = route.request().postDataJSON().p_game;
      cloud = [data, ...cloud.filter(game => game.id !== data.id)];
    }
    else if (url.pathname.endsWith('/online_players')) data = { rating: 1250, alias: 'HistoryPilot', nationality: 'DK' };
    else if (url.pathname.endsWith('/app_heartbeat')) data = 'player';
    else if (url.pathname.endsWith('/online_state')) data = { game: human, server_now: new Date().toISOString() };
    else if (url.pathname.endsWith('/online_games')) {
      assert.equal(url.searchParams.get('or'), `(white_id.eq.${id},black_id.eq.${id})`, 'history is scoped to the signed-in player');
      reads++;
      assert.ok(!url.searchParams.get('select').split(',').includes('pgn'), 'front-page history excludes full PGNs');
      data = url.searchParams.get("result") === "is.null" ? homeGame : [ongoing, human, practice];
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    else if (url.pathname.endsWith('/multiplayer')) { homeReads++; data = { game: homeGame, server_now: new Date().toISOString() }; }
    else if (url.pathname.endsWith('/user')) data = user;
    else throw new Error(`Unexpected request ${url.pathname}`);
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(data) });
  });
  await page.addInitScript(({ user, matches }) => {
    localStorage.setItem('sb-history-check-auth-token', JSON.stringify({ access_token: 'fake', refresh_token: 'fake', expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user }));
    localStorage.setItem('neon-knights-sound-v1', 'off');
    localStorage.setItem('neon-knights-music-v1', 'off');
    localStorage.setItem('arcade-gambit-storage-notice-v1', 'acknowledged');
    const key = `arcade-chess-history-v1:${user.id}`;
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(matches));
  }, { user, matches: [standard, freestyle] });
  await page.clock.install();
  await page.goto(server.resolvedUrls.local[0]);
  await page.clock.runFor(1000);
  await page.getByRole('button', { name: 'Your games', exact: true }).first().click();
  const card = page.locator('.history-page');
  const allTypes = page.getByRole('button', { name: 'All game types' });
  const choose = title => card.getByRole('link', { name: new RegExp(title) }).click();
  await card.getByRole('heading', { name: 'Choose a game type' }).waitFor();
  assert.equal(await card.getByRole('navigation', { name: 'Game types' }).getByRole('link').count(), 4);
  assert.equal(await card.locator('.history-item').count(), 0);
  await choose('Online vs\\. people');
  await card.getByText('2 saved', { exact: true }).waitFor();
  assert.equal(writes, 0, 'cached games already saved in the cloud are not uploaded again, regardless of key order');
  const idleRequests = requests.length;
  await page.clock.fastForward(90000);
  await page.waitForTimeout(250);
  assert.equal(requests.length, idleRequests, '90 seconds idle produces no Supabase requests');
  await page.evaluate(() => { for (let i = 0; i < 12; i++) { window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')); } });
  await page.waitForTimeout(250);
  assert.equal(requests.length, idleRequests, 'focus and reconnect bursts never refresh home');
  for (const [title, opponents] of [['Standard Battle', ['Standard boss']], ['Freestyle Battle', ['Freestyle boss']], ['Online bot practice', ['Practice bot']], ['Online vs\\. people', ['Active opponent', 'Human opponent']]]) {
    await allTypes.click();
    await choose(title);
    await card.getByText(opponents[0], { exact: true }).waitFor();
    assert.deepEqual(await card.locator('.history-item > span:first-child > strong').allTextContents(), opponents);
  }
  const finished = card.locator('.history-item').filter({ hasText: 'Human opponent' });
  assert.ok((await finished.innerText()).includes('Victory'));
  assert.ok((await finished.innerText()).includes('You played Black'));
  assert.equal(await finished.getByRole('link', { name: 'Replay & analyze' }).getAttribute('href'), '#online/review/human-game/history');
  assert.equal(await finished.getByRole('link', { name: 'Opponent history' }).getAttribute('href'), '#history/opponent/human-game');
  assert.equal(await card.getByRole('link', { name: 'Opponent history' }).count(), 1, 'only the completed human match links to its opponent');
  assert.equal(await card.getByRole('button', { name: 'Resume game' }).count(), 1);
  const search = card.getByRole('searchbox');
  await search.fill('victory');
  assert.equal(await card.locator('.history-item').count(), 1);
  await search.fill('');
  await allTypes.click();
  await card.scrollIntoViewIfNeeded();
  const before = await card.boundingBox();
  const previousReads = reads;
  await Promise.all([
    page.waitForResponse(response => response.url().includes('/online_games')),
    card.getByRole('button', { name: 'Refresh saved data', exact: true }).click(),
  ]);
  assert.ok(reads > previousReads);
  assert.equal((await card.boundingBox()).y, before.y, 'background refresh does not move the history card');
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 650 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const lastType = await card.getByRole('link', { name: /Freestyle Battle/ }).boundingBox();
    assert.ok(lastType && lastType.y >= 0 && lastType.y + lastType.height <= viewport.height);
  }
  cloud = cloud.map(match => match.id === 'standard' ? { ...match, updatedAt: '2030-01-01T00:00:00Z' } : match);
  rejectUploads = true;
  await page.evaluate(({ id }) => {
    const key = `arcade-chess-history-v1:${id}`;
    const matches = JSON.parse(localStorage.getItem(key));
    const match = matches.find(match => match.id === 'standard');
    match.pgn = '1. e4 e5 2. Nf3';
    match.updatedAt = '2026-10-28T12:00:00Z';
    localStorage.setItem(key, JSON.stringify(matches));
    localStorage.setItem(`${key}:pending`, JSON.stringify(["standard"]));
  }, { id });
  await page.reload();
  await page.clock.runFor(1000);
  await card.getByRole('button', { name: 'Refresh saved data', exact: true }).click();
  await page.getByText('Game history is saved on this device.', { exact: false }).waitFor();
  assert.ok(failedWrites > 0, 'unsaved local changes are attempted');
  assert.ok(await page.evaluate(id => JSON.parse(localStorage.getItem(`arcade-chess-history-v1:${id}`)).find(match => match.id === 'standard').pgn.includes('Nf3'), id), 'a newer cloud timestamp cannot overwrite a pending local move');
  await page.reload();
  await page.clock.runFor(1000);
  await card.getByRole('button', { name: 'Refresh saved data', exact: true }).waitFor();
  await page.waitForFunction(() => ![...document.querySelectorAll('button')].some(button => button.textContent === 'Refresh saved data' && button.disabled));
  rejectUploads = false;
  await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/save_player_game') && response.ok()),
    card.getByRole('button', { name: 'Refresh saved data', exact: true }).click(),
  ]);
  await page.getByText('Game history is saved on this device.', { exact: false }).waitFor({ state: 'hidden' });
  assert.equal(writes, 1, 'only the unsaved match is uploaded on reconnect');
  assert.ok(cloud.find(match => match.id === 'standard').pgn.includes('Nf3'), 'clock differences do not discard an unsaved move');
  await choose('Freestyle Battle');
  await card.getByRole('link', { name: 'Replay & analyze' }).click();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('button', { name: 'What if?', exact: true }).click();
  await page.locator('[data-square=c7]').click();
  await page.locator('[data-square=c5]').click();
  await page.getByRole('button', { name: 'Show position after c5' }).waitFor();
  await page.getByRole('button', { name: 'Return to game' }).click();
  assert.equal(await page.getByRole('slider', { name: 'Replay position' }).inputValue(), '1');
  assert.match(await page.locator('[data-square=c7]').getAttribute('aria-label'), /Black p/);
  await page.getByRole('button', { name: 'Back to game history' }).click();
  await page.waitForURL('**/#history/freestyle');
  await allTypes.click();
  await choose('Online vs\\. people');
  await finished.getByRole('link', { name: 'Replay & analyze' }).click();
  await page.getByRole('button', { name: 'What if?', exact: true }).click();
  await page.getByRole('button', { name: 'Return to game' }).click();
  await page.getByRole('button', { name: 'Back to game history' }).click();
  await page.waitForURL('**/#history/human');
  await page.goto(`${server.resolvedUrls.local[0]}#home`);
  for (const hiddenAtExpiry of [false, true]) {
    const disconnected = new Date(Date.now() - 14000).toISOString();
    homeGame = { ...ongoing, black_seen_at: disconnected, white_seen_at: disconnected, black_disconnected_at: disconnected, white_disconnected_at: disconnected };
    await page.reload();
    await page.clock.runFor(500);
    await page.getByRole('timer', { name: 'Seconds before auto-resign' }).waitFor();
    const initialRequests = requests.length;
    await page.clock.fastForward(90000);
    await page.evaluate(() => { window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')); });
    await page.waitForTimeout(250);
    assert.equal(requests.length, initialRequests, 'even an expired active game never contacts Supabase from home');
    assert.equal(homeReads, 0, 'home never invokes the multiplayer Edge Function');
  }
  const guest = await browser.newPage();
  await guest.goto(`${server.resolvedUrls.local[0]}#history/human`);
  const guestCard = guest.getByRole('region', { name: 'Online vs. people' });
  await guestCard.getByText('Sign in to see your online games.').waitFor();
  assert.equal(await guestCard.locator('.history-item').count(), 0, 'guest cannot see account history');
  assert.deepEqual(errors, []);
  console.log('PASS history type picker, per-type search, replay branches and return routes, explicit refresh, request budget, and account isolation');
} finally { await browser?.close(); await server.close(); }
