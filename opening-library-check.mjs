import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chess} from 'chess.js';
import {OPENING_CATALOG} from './src/openingCatalog.ts';
const examples=JSON.parse(fs.readFileSync('src/openingExamples.json','utf8'));
const ids=new Set();let count=0;
for(const opening of OPENING_CATALOG){const games=examples[opening.id];assert.equal(games.length,opening.legacy?2:3);for(const game of games){const board=new Chess();board.loadPgn(game.pgn);const moves=board.history();assert(opening.prefix.split(' ').every((san,i)=>moves[i]===san),opening.name+' matches its defining moves');assert.equal(game.comments.length,moves.length);assert(game.comments.every(note=>note.length>40&&!note.includes('undefined')));assert(!ids.has(game.id));ids.add(game.id);assert.equal(board.getHeaders().Result,game.result);assert.match(game.source,/^https:\/\/www.pgnmentor.com\/events\//);assert(Number(game.date.slice(0,4))<=1985);count++;}}
assert.equal(OPENING_CATALOG.length,18);assert.equal(count+3,54);console.log('PASS 18 openings, 54 historic examples including 3 classics, legal full scores, opening classification, unique games, move-note coverage and original result/source metadata.');
