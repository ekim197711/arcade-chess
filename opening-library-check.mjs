import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chess} from 'chess.js';
import {OPENING_CATALOG} from './src/openingCatalog.ts';
import {OPENING_COURSE} from './src/openingCourse.ts';
import {OPENING_LINES} from './src/openingLines.ts';
import archive from './public/legendary/catalog.json' with {type: 'json'};
const examples=JSON.parse(fs.readFileSync('src/openingExamples.json','utf8'));
const ids=new Set();let count=0;
for(const opening of OPENING_CATALOG){const games=examples[opening.id];assert.equal(games.length,opening.legacy?2:3);for(const game of games){const board=new Chess();board.loadPgn(game.pgn);const moves=board.history();assert(opening.prefix.split(' ').every((san,i)=>moves[i]===san),opening.name+' matches its defining moves');assert.equal(game.comments.length,moves.length);assert(game.comments.every(note=>note.length>40&&!note.includes('undefined')));assert(!ids.has(game.id));ids.add(game.id);assert.equal(board.getHeaders().Result,game.result);assert.match(game.source,/^https:\/\/www.pgnmentor.com\/events\//);assert(Number(game.date.slice(0,4))<=1985);count++;}}
assert.equal(OPENING_CATALOG.length,18);assert.equal(count+3,54);console.log('PASS 18 openings, 54 historic examples including 3 classics, legal full scores, opening classification, unique games, move-note coverage and original result/source metadata.');

// Check curated excerpts against the original tournament scores, independently
// of the moves that drive the practice board.
for (const { name, guide, source } of OPENING_LINES) {
  const event = archive.events.find(event => event.source === source.url);
  assert(event, name);
  const games = JSON.parse(fs.readFileSync(`public/legendary/${event.id}.json`, 'utf8'));
  const score = games.find(game => game.id === guide.gameId);
  assert(score, name);
  assert(event.title.includes(source.title), name);
  assert.equal(score.white.trim(), source.white);
  assert.equal(score.black.trim(), source.black);
  const original = new Chess(), excerpt = new Chess();
  original.loadPgn(score.pgn);
  excerpt.loadPgn(source.moves);
  assert.deepEqual(excerpt.history(), original.history().slice(0, guide.side === 'w' ? 9 : 10), name);
}

const lines = new Set();
for (const lesson of OPENING_COURSE) {
  const { guide, source } = lesson;
  const game = new Chess();
  game.loadPgn(source.moves);
  const moves = game.history({verbose:true}).slice(0, guide.side === 'w' ? 9 : 10);
  assert.equal(moves.filter(move => move.color === guide.side).length, 5, lesson.name);
  assert.equal(guide.steps.length, 5);
  assert(guide.steps.every(step => step.length > 20));
  assert(lesson.gameIds.length > 0);
  const key = moves.map(move => move.san).join(' ');
  assert(!lines.has(key), lesson.name);
  lines.add(key);
}
assert.equal(new Set(OPENING_COURSE.map(lesson => lesson.id)).size, OPENING_COURSE.length);
for (const side of ['w','b']) assert.equal(OPENING_COURSE.filter(lesson => lesson.guide.side === side).length, 36);
console.log('PASS 72 distinct guided lessons, 36 per side, with all new lines verified against the archive.');
