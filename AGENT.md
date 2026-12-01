# Agent Guide

## Product purpose

Arcade Gambit is a browser-based chess arcade centered on human Standard and Chess960 matches, with independent cartoon boss ladders for solo play. The UI uses a dark navy arena, cyan/lime accents, original AI artwork, and square mechanical controls. The home page intentionally scrolls and exposes every play/learning mode through prominent cards and visible controls. Game boards remain limited by the available viewport.

## Product requirements and direction

- **Boss ladders:** Standard and Freestyle have independent 59-rung ladders, from 100 to 3000 Elo in increments of 50. The selected/current rung is brought into view automatically. Winning clears the rung and unlocks the next one only in that game's mode.
- **Bosses:** Each rung has a distinct name, rating, palette/personality, animated portrait, and rotating taunts that jokingly insult the player. Keep the tone playful rather than hateful or personal.
- **Visual style:** Keep the dark, near-black Amiga-inspired look with cobalt/cyan/magenta/lime accents, pixel details, beveled panels, copper-bar effects, and animated sprites. Keep the board easy to distinguish from its surroundings and respect reduced-motion preferences.
- **Chess:** Legal moves, check/checkmate/draws, history, and promotion use `chess.js`. The player controls White; the bot controls Black. Captures have a short animated duel/effect and sound.
- **Audio:** `src/jukeboxMusic.ts` owns a single audio player and rotates six original smooth downtempo instrumentals from `public/music/jukebox/`, two per home/ladder/battle area, advancing at song end without immediate repeats. `src/jukeboxTracks.ts` defines the playlist; Settings shows the title and Next song control. Music loads after interaction, pauses when hidden/muted and resumes without restarting the current song. Preserve independent SFX/music volume and autoplay retry. `scripts/compose-jukebox.py` reproducibly renders the soundtrack with NumPy and ffmpeg. Run `node jukebox-music-check.mjs` and `node jukebox-music-ui-check.mjs` for playback changes. Board effects and previews use the WAV files declared by manifests in `public/sound-board-theme/`, through `src/soundThemes.ts`; UI effects use Web Audio synthesis. Button clicks use six synthesized mechanical jukebox keys from `src/jukeboxClicks.ts`, randomly selected without consecutive repeats; they follow SFX mute/volume, support keyboard activation, and skip disabled buttons and chessboard squares. Keep both sound selectors aligned with the manifest inventory.
- **Accounts:** Optional Google, GitHub, Facebook OAuth or email/password accounts and cloud progress use Supabase. Configure each requested provider separately in Supabase. Email signup requires confirmation; password recovery returns to the app to set a new password. Guest progress works without configuration and is stored locally. See `.env.example`, `README.md`, and `supabase/schema.sql` for setup.
- **Human multiplayer:** Signed-in players choose 3, 5, 10 or 15 minutes per side (no increment). Match the nearest available overall online Elo within the same time control; after 20 seconds, fall back to unrated server-owned bot practice. Human and fallback games share ladder board styling, drag, size, piece/board/sound selectors, battle music, and legal-at-execution cancelable premoves. A disconnected player has 20 seconds to return before forfeiting; clocks continue, the server checks deadlines before refreshing presence, and heartbeats never change move versions. Supabase validates moves, owns clocks and commits results/ratings atomically. Completed online games are visible to other signed-in players; existing boss archives remain private.

## Architecture

- `src/App.tsx`: app UI, ladder/progression, game flow, auth and progress sync.
- `src/ArenaHome.tsx`: scrollable human-first home with direct Standard/Freestyle boss cards, opening lessons and Gambit Academy, plus player progress. All play is free of coin/credit gates.
- `src/LaserDuel.tsx`: locally animated AI chess artwork on home only. Active games keep the extra board space. Preserve pause, saved preference and reduced-motion support.
- `src/ScreenFit.tsx`, `src/PagedItems.tsx`, `src/arena.css`: viewport layout, bounded collection pages and the current UI. Legacy styles load before the arena overrides.
- `src/progress.ts`: independent ladder counts, legacy migrations, guest merges, and queued result application.
- `src/bot.ts`: local lightweight minimax/search opponent.
- `src/bot.worker.ts`: runs bot search off the UI thread; the UI has a legal-move fallback if worker startup fails.
- `src/OnlinePlay.tsx`, `src/onlineChess.ts`, `src/online.css`: human matchmaking, both clocks, online board, reconnect/resume, and personal/community history.
- `supabase/multiplayer.sql`, `supabase/functions/multiplayer/`: server-only pairing, legal Standard and Chess960 chess, authoritative clock/result transactions, internal online Elo and practice bot. Apply the SQL after `schema.sql`, then deploy the function in each environment.
- `src/styles.css`: base layout and component styling.
- `src/amiga.css`: Amiga/demoscene graphics and ladder layout/animation.
- `src/light.css`: layout and component styles for the newer home, ladder, and battle UI; imported before `src/amiga.css`, which applies the dark Amiga palette.
- `supabase/schema.sql`: row-level security, atomic/idempotent progress RPCs, and progression migration.

## UI palette

- Use the semantic text, surface, border, control and status variables in `src/ui-colors.css` for new UI styles. Keep foreground/background pairs together; avoid hardcoded component text colors. Theme overrides belong on `.app-shell`. Chessboard palettes remain independently selectable. Verify settings text contrast with `node settings-palette-check.mjs`.
- `src/arena.css` owns current button surfaces, cyan hover lighting, pressed depth, selected/disabled states and keyboard focus. Keep primary clock keys square and avoid applying generic control effects to `[data-square]` or spatial resize grips. Board palettes remain independent. Legacy jukebox presentation CSS is no longer imported; music and mechanical click audio remain enabled.

## Important behavior and data rules

- Boss ratings are **progression labels, not calibrated Elo strengths**. The current local bot is a prototype, not a production-strength engine. Do not claim that a 100 or 3000 label corresponds to a real rating; Stockfish WebAssembly would be needed for dependable strength calibration.
- `bossesDefeated` counts Standard rungs cleared and `freestyleBossesDefeated` counts Freestyle rungs cleared (each 0–59); rung indexes are 0–58. Wins/losses and streak statistics remain account totals. Keep unlock checks, profile migration, and database limits aligned.
- Progress has `progressionVersion: 3`. Previous shared-ladder clears migrate to Standard; Freestyle starts at zero. Pending events carry their mode; events without a mode belong to Standard. If changing ladder size, rung spacing, or index semantics, update together: boss generation, client migration constants in `src/progress.ts`, `supabase/schema.sql` migration/defaults/RPC validation, and this documentation.
- Cloud game results and guest merges must continue using the idempotent RPCs. Avoid replacing them with whole-object client upserts, which can lose concurrent updates. Preserve/retry queued local events.
- Never put a Supabase service-role key in frontend code or a `VITE_` variable. Only the public anon/publishable key belongs in the browser.
- Guest saves are local browser storage, not cookies. Account progress is isolated by user ID.
- Debug mode and its Settings option are development-only: exactly `localhost` or `127.0.0.1` as the URL hostname. Every other hostname forces debug off, ignoring a saved enabled preference and refusing to restore saved debug matches.
- Online Elo is separate from review estimates and ladder labels. It starts at 1200 and uses FIDE rapid/blitz scoring probabilities and adult K coefficients, applied per game. It is not an official FIDE rating. Bot games never change human Elo. Never expose service-role credentials or grant clients direct writes to online games, queues, seats, or ratings.
- Online player moves render optimistically with immediate sound; reconcile against the confirmed move prefix and restore the server position on rejection. Never blindly resend an uncertain move or finalize results/ratings locally. Home snapshots are read-only and must not invoke multiplayer or renew presence; show resume, confirmed resignation, and the server-timed auto-resign countdown. Finished online matches show a summary with both players' accuracy using the same engine/cache as review, plus review and same-clock matchmaking actions.
- All battle boards preserve selection and dragging across opponent moves while the selected piece remains yours. Premoves form an unlimited ordered queue with a projected board for planning successive moves with the same piece. Execute only one queued move per actual turn, validate it against the real position, and cancel the remaining queue on illegality or server rejection. Escape, right-click, and the cancel button clear the queue. Keep promotion choice explicit at execution.
- Right-button press cancels premoves immediately. `BoardAnnotations` adds local translucent arrows by right-dragging on battle, review and final-position boards. Repeat an arrow to toggle it off; plain right-click, left-click, Escape and actual position changes clear arrows. Use the actual position as its key, so cancelling a projected premove does not interrupt an arrow gesture. Keep the overlay transparent to piece input and free of network calls.
- Review assistance badges describe heuristic indicators, not calibrated cheating probabilities. Never invent missing move times or claim certainty from a short engine search. Boss timing is device-measured and less trusted; online timing is appended by the locked server commit, once per legal committed ply. Legacy plies stay null, heartbeats and failed/stale moves add no timing entries, and fast premoves or long interruptions do not strengthen timing suspicion.

## Development and verification

- Install dependencies with `npm install`.
- Run locally with `npm run dev`.
- Validate production output with `npm run build` and dependency advisories with `npm audit`.
- If changing chess/bot logic, smoke-test that the bot returns legal moves at low and high settings. If changing ladder/progress behavior, verify 100, 150, 2950, and 3000 Elo indexing and account/guest migration.
- Make focused changes, preserve TypeScript strictness, keep mobile layouts usable, and retain keyboard accessibility and reduced-motion support.

## Front-page traffic constraint

- Home performs one cached, bounded initial snapshot (four database reads; online history is a fifth read only when Game history is opened); never add focus/reconnect refreshes, polling, expiry inspections, automatic uploads or SDK database retries. Refresh saved data is the explicit network action. Cache failures as well as successes to prevent remount retry storms.
- Fetch history in pages of 50 only on demand, render 50 rows initially, and preserve the durable account-specific pending-save IDs across reloads. Flush at most five history saves or progress events per action. Preserve normal save-on-move behavior outside home. Run `node frontpage-budget-check.mjs` for the healthy, large-cache and failing-server cases.

- Browser rendering budget: home has at most 12 parade actors, using 112x112 thumbnails; cycle the roster at route boundaries rather than mounting all bosses. Small ladder portraits also use thumbnails. Do not decode full-resolution character artwork for tiny UI images. Bubble events from the child dance animation must not trigger React state updates. Run the isolated Firefox responsiveness check for changes to this path.

## Human Freestyle and home quick starts

- Human Standard and Freestyle (Chess960) share time controls and the overall rating pool, but matchmaking must match both the clock and variant. The server selects a legal random setup. Supabase's `multiplayer-freestyle.sql` runs after the existing multiplayer, roles and transport migrations; reapply it after rerunning those older files.
- `supabase/functions/multiplayer/rules.ts` imports the same `src/chess.ts` implementation as the client, resolved in Deno through the function's `deno.json`. Keep browser and server rules aligned, including king-to-rook Chess960 castling and variant-tagged PGNs.
- `OnlineQuickStart` is shared by signed-in and guest home cards. Starting a new match is an explicit click; never enqueue a player on home mount. Preserve the active-game Resume/Resign controls.

## Shared board UI

- `src/BoardShared.tsx` owns `ChessBoardFrame`, interactive square artwork, board panel surfaces and premove cancellation controls for boss, online and academy chess. Human and boss games use the same coordinate frame, loading state, size preference and resize grip. Keep mode-specific layouts and game rules in their existing components. Use `PromotionMenu` for every playable board, including promotion at premove execution.
- `src/boardShared.css` derives paired last-move fills from the selected board palette. The origin is slightly darker than the destination on both light and dark squares. Preserve separate guidance fills and hollow legal-destination markers. Run `node board-consistency-check.mjs` and `node movement-highlights-check.mjs` when changing these interactions.

## Dedicated game history

- Game history navigates to `#history`; do not mount personal history rows on home. Keep personal games scoped to the active account, with bounded paging and explicit refresh. History browsing also defers pending progress uploads until explicit refresh.
- Asteroid Solver and the historic/Legendary matches archive are retired from navigation and route handling. Legacy links fall back to home. Personal game history and personal game review remain available; page the saved games and moves instead of scrolling.

- Chess Pinball and Starship Rescue are retired from navigation and route handling. Legacy storage cleanup and SQL are retained for existing accounts; do not restore play links to those modes.
