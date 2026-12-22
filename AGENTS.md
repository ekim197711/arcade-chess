# Page layout

- The home page is intentionally scrollable. Show every available play and learning mode directly with prominent buttons/cards; do not hide them in a Practice submenu.

- Aim to make every page fully viewable within one screen without horizontal or vertical scrolling. Scrolling is acceptable for genuinely large pages, but first make good use of the available screen width.
- Use left and right side panels for buttons, controls, and extra metadata, following the layout of the historical game replay page. Keep primary game content in the center.
- Place the name and a link to the source in the right panel when that information is available.
- Make chessboards as large as the available screen space allows, while keeping the complete board and surrounding controls visible without scrolling. Limit board size by both available width and available viewport height; never let the board grow beyond that space.
- Check layouts at desktop, shorter laptop, and mobile viewport sizes. Adapt panel spacing and board size to fit each screen.

# Player identity and reporting

- Require a player-chosen public username alias and nationality during email signup and after first social sign-in. Returning accounts without a public profile must complete setup before joining human matchmaking.
- Validate aliases on the server, including case-insensitive uniqueness, allowed characters and length, profanity and common obfuscations, reserved names, and obvious matches to the account's private identity. Apply the same rules when players edit their aliases from their profile.
- Assign each registered player a unique numeric gamer tag on the server from a sequence starting at 1000. Assign tags to existing accounts as well. Display the tag next to the alias during human matches, for example `RookPilot #1000`, alongside the chosen nationality flag. Show the tag as read-only in Profile. Preserve it when the alias or email changes and never reassign a deleted account's tag.
- Store a verified email address privately for every registered account, including accounts created through social sign-in. Let players edit their email in Profile. Verify the new address before replacing the old address or using it for friend discovery. Keep email, provider names and profile pictures private. Never use them as public fallbacks or include them in multiplayer payloads, PGN metadata, administration lists, or analytics. Remove obsolete identity fields from shared records when migrating or deleting accounts.
- Offer private reporting after a completed human match. Resolve the reported player's gamer tag from the match on the server and show it with the report so administrators can identify the player after an alias change. Accept one report per participant per match, restrict review to administrators, and require human judgment for moderation decisions.

# Friends and invitations

- Let signed-in players send friend requests by gamer tag, alias, or email. Match tags exactly and resolve aliases case-insensitively. Resolve email addresses privately on the server and use the same confirmation message whether the address belongs to an account or receives an invitation.
- Send an in-app friend request for a registered player. When the email address belongs to someone who has yet to register, send a sign-up invitation that lets them accept the sender's friend request after they verify that address. Apply rate limits to invitations and prevent duplicate pending requests.
- Require the recipient to accept before creating the friendship. Let players add and remove friends, challenge friends to a match that the recipient can accept or decline, and chat privately with accepted friends. Enforce friendship, challenge and chat permissions on the server. Removing a friend closes their private friend conversation and preserves match chat under its existing participant rules.

# Browser preference

- Always open the app in Brave after starting it or making a large change.

# Chessboard standards

- Apply these rules to Battle (standard and Chess960), Online, Gambit Academy, Astroid, openings, historical games, reviews and final positions. Use the shared components. Static illustrations are not playable boards.
- Keep a8 light and a1 dark. Use the selected light and dark palette throughout. Draw ranks inside the left edge and files inside the bottom edge, flush left in each square. Use small white glyphs on dark squares and black on light squares. Never duplicate them outside the board.
- Offer Flip board without changing player identity, turn, clocks, game state or move legality. Rotate labels, hit targets, arrows and hints together. Respect saved theme, palette, piece set, motion and sound preferences.
- Right-drag to draw an arrow, repeat to toggle, and clear on left click, Escape or position change. Keep annotations local. Support click, tap, keyboard and drag moves, optional legal destination markers, capture indicators, last-move highlights and all four promotion choices.
- In alternating live play, queue visible premoves during the opponent turn. Cancel with right click, Escape or a button and revalidate before execution. Never submit moves from a historical position.
- Put selectable algebraic move history in the right panel. On small screens provide accessible panel controls. Support stepping back and forward and returning to live play without rewriting the game, stopping clocks or revealing engine lines in competitive play.
- In timed games show a large clock next to each corresponding side, emphasize the active timer and flag low time. Use server time and results online. Show connection loss, remaining reconnect time and timeout outcome. Never reset a clock on reload.
- Use the selected sound pack for moves, captures, castling, check, mate and timeout. Respect mute. Avoid duplicate sounds on rerenders and reconnects.
- Preserve each mode's rules. Untimed lessons need no countdown. Single-move puzzles use their own timer. Replays and final positions remain read-only and have no premoves or network forfeits.
- Test both orientations, mobile touch, desktop and short laptop layouts, promotion, premove cancellation, review during incoming moves and reconnects. Check all 64 squares remain visible and usable.

# Post-game analysis

- Use the same engine, grading thresholds, accuracy formula and controls for finished bot and human games, both colors and both standard and Chess960 positions. Keep engine guidance out of live competitive play.
- Grade every analyzed half-move from the mover's perspective. A top-score tie earns Best (★). Use the estimated loss against the best legal move in centipawns for Excellent (!, 1–19), Good (✓, 20–49), Inaccuracy (?!, 50–99), Mistake (?, 100–199) and Blunder (??, 200 or more). Keep thresholds in src/moveRating.ts. These are local estimates from a short search.
- Mark the played destination, move list and selected move with consistent icons and accessible labels. Distinguish pending and unavailable results. Never show a played-move badge on a hypothetical line.
- Show each side's accuracy, analyzed count, grade totals and a selectable advantage graph with a fixed White perspective. Support jumping to the next error, selecting a grade and stepping through best and played lines. Describe missed and allowed mate explicitly.
- Preserve the original game and timings. Keep partial results and replay available on engine failure. Do not infer cheating from accuracy, agreement or a single game.
- Test identical positions against both opponent types, grade boundaries, both orientations, mate, empty and partial games, small screens and returning from variations.
- Every game playback and analysis page must offer a visible What if? control. Let players start a separate variation with legal moves for either side from any replay position with legal moves, step through it, and return to the exact original replay position. Keep the recorded game, grades and timings intact.
