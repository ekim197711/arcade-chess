import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createJukebox } from "./src/jukeboxMusic.ts";
import { JUKEBOX_TRACKS, OUTCOME_TRACKS } from "./src/jukeboxTracks.ts";

const metadata = JSON.parse(readFileSync("public/music/jukebox/upbeat-manifest.json", "utf8"));
const outcomes = Object.entries(OUTCOME_TRACKS).map(([scene, track]) => ({ ...track, scene }));
assert.equal(metadata.length, JUKEBOX_TRACKS.length + outcomes.length);
for (const track of [...JUKEBOX_TRACKS, ...outcomes]) {
  const file = metadata.find(item => item.id === track.id);
  assert.equal(file.title, track.title);
  assert.equal(file.scene, track.scene);
  assert(file.peak < .9 && file.rms > .1);
  assert(readFileSync(`public${file.src}`).length > 90_000);
  if (outcomes.includes(track)) assert(file.duration > 6 && file.duration < 16);
  else assert(file.bpm >= 120 && file.duration > 30);
}

let audio, hidden = false, creates = 0, plays = 0;
const events = new Map();
const player = createJukebox(() => {
  creates++;
  audio = {
    paused: true, ended: false, src: "", loop: true, volume: 0, currentTime: 0,
    addEventListener: (name, callback) => events.set(name, callback),
    pause() { this.paused = true; },
    load() { this.ended = false; this.currentTime = 0; },
    play() { plays++; this.paused = false; return Promise.resolve(); },
  };
  return audio;
}, () => hidden, () => 0);

const settle = () => new Promise(resolve => setImmediate(resolve));
async function end() {
  audio.ended = true;
  audio.paused = true;
  events.get("ended")();
  await settle();
}

player.setVolume(.5);
assert.equal(creates, 0);
player.start("home");
await settle();
assert.equal(audio.loop, false);
assert.equal(audio.volume, .15);
const first = audio.src;
player.start("home");
await settle();
assert.equal(plays, 1);
await end();
assert.notEqual(audio.src, first);
await end();
assert.equal(audio.src, first);
player.next();
await settle();
assert.notEqual(audio.src, first);
assert.equal(creates, 1);

player.start("roster");
await settle();
assert.match(audio.src, /boss-at-the-door/);
audio.currentTime = 17;
player.stop();
assert.equal(audio.paused, true);
player.start("roster", { id: "match-1", track: "win" });
await settle();
assert.match(audio.src, /crown-the-champion/);
await end();
assert.match(audio.src, /boss-at-the-door/);
assert.equal(audio.currentTime, 17);
player.start("roster", { id: "match-1", track: "win" });
assert.match(audio.src, /boss-at-the-door/, "Result cue only plays once");

player.start("online", { id: "match-2", track: "online-loss" });
await settle();
assert.match(audio.src, /reset-and-reload/);
player.start("openings");
await settle();
assert.match(audio.src, /first-move-mambo/, "Leaving a result interrupts the cue");
player.start("roster");
await settle();
assert.equal(audio.currentTime, 17);

player.setVolume(0);
assert.equal(audio.volume, 0);
player.setVolume(3);
assert.equal(audio.volume, .3);
player.stop();
const mutedPlays = plays;
await end();
assert.equal(plays, mutedPlays);
hidden = true;
player.start("home");
await settle();
assert.equal(plays, mutedPlays);
hidden = false;
player.start("home");
await settle();
assert.equal(player.isPlaying(), true);

let blocked = true, attempts = 0;
const retry = createJukebox(() => ({
  ...audio, paused: true, ended: false,
  play() { attempts++; return blocked ? Promise.reject(new Error("Autoplay blocked")) : Promise.resolve(); },
  pause() {}, load() {}, addEventListener() {},
}), () => false, () => 0);
retry.start("home");
await settle();
blocked = false;
retry.start("home");
await settle();
assert.equal(attempts, 2);
retry.stop();
console.log("PASS eleven instrumental assets, playlist rotation, mode changes, pause and resume, one-shot outcomes, mute, volume and autoplay retry.");
