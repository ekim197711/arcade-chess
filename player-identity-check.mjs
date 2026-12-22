import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "./.tmp/ladder-check/node_modules/@electric-sql/pglite/dist/index.js";

const db = new PGlite();
try {
  await db.exec(`
    create schema auth;
    create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz,
      is_anonymous boolean default false, created_at timestamptz default now(),
      raw_user_meta_data jsonb default '{}', banned_until timestamptz);
    create role anon; create role authenticated; create role service_role;
    create function auth.uid() returns uuid language sql as $$
      select nullif(current_setting('test.uid',true),'')::uuid
    $$;
    grant usage on schema auth to authenticated;
  `);
  const apply = async file => db.exec(await readFile(`supabase/${file}.sql`, "utf8"));
  for (const file of ["schema", "multiplayer", "social", "administration", "roles",
    "multiplayer-transport", "multiplayer-freestyle", "account-deletion"]) await apply(file);
  const [white, black, admin, guest] = Array.from({ length: 4 }, () => crypto.randomUUID());
  await db.query(`insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data,is_anonymous)
    values ($1,'white-private@example.com',now(),'{"full_name":"Alice Private"}',false),
           ($2,'black-private@example.com',now(),'{"name":"Bob Private"}',false),
           ($3,'staff-private@example.com',now(),'{}',false), ($4,null,null,'{}',true)`, [white, black, admin, guest]);
  await db.query("insert into public.app_administrators(user_id) values($1)", [admin]);
  await db.query("insert into public.online_players(user_id,display_name) values($1,'Alice Private'),($2,'black-private@example.com')", [white, black]);
  const legacyPgn = '[White "Alice Private"]\n[Black "black-private@example.com"]\n[Annotator "Alice Private"]\n[Result "1-0"]\n\n1. e4 e5 1-0';
  const legacy = (await db.query(`insert into public.online_games
    (white_id,black_id,white_name,black_name,white_rating,black_rating,minutes,white_ms,black_ms,result,pgn)
    values($1,$2,'Alice Private','black-private@example.com',1200,1200,5,299000,297000,'1-0',$3)
    returning id`, [white, black, legacyPgn])).rows[0].id;
  await apply("player-identity");
  await apply("player-identity");
  await apply("opponent-history");
  await apply("opponent-history");
  const row = async id => (await db.query("select * from public.online_games where id=$1", [id])).rows[0];
  const scrubbed = await row(legacy);
  assert.equal(scrubbed.white_name, "Player");
  assert.equal(scrubbed.black_name, "Player");
  assert.equal(scrubbed.pgn, '[Result "1-0"]\n\n1. e4 e5 1-0');
  assert.equal(scrubbed.white_ms, 299000);

  async function as(id, sql, args = [], role = id ? "authenticated" : "anon") {
    await db.query("select set_config('test.uid',$1,false)", [id ?? ""]);
    await db.exec(`set role ${role}`);
    try { return (await db.query(sql, args)).rows[0]?.data; }
    finally { await db.exec("reset role"); }
  }
  const save = (id, alias, flag) => as(id, "select public.save_player_identity($1,$2) as data", [alias, flag]);
  const saveProfile = (id, alias, flag, avatar) =>
    as(id, "select public.save_player_profile($1,$2,$3) as data", [alias, flag, avatar]);
  const opponentHistory = (id, match = legacy, before = null) =>
    as(id, "select public.online_opponent_history($1,$2) as data", [match, before]);
  const join = id => as(id, "select public.online_matchmake(5,false,'freestyle') as data");
  await assert.rejects(join(null), /permission denied/);
  await assert.rejects(join(guest), /restricted/);
  await assert.rejects(join(white), /public alias and nationality/i);
  await assert.rejects(save(white, "AlicePrivate", "DK"), /real name/);
  await assert.rejects(save(white, "white_private", "DK"), /email/);
  await assert.rejects(save(white, "f-u-c-k", "DK"), /inappropriate/);
  await assert.rejects(save(white, "Player_123", "DK"), /reserved/);
  await assert.rejects(save(white, "RookPilot", "ZZ"), /nationality/);
  await as(null, "select public.check_player_alias('SpicyRook','DK')");
  assert.deepEqual(await save(white, "RookPilot", "DK"), { alias: "RookPilot", nationality: "DK" });
  await assert.rejects(save(black, "rookpilot", "IE"), /taken/);
  await save(black, "PawnRanger", "IE");
  await assert.rejects(saveProfile(null, "PawnRanger", "IE", "rook"), /permission denied/);
  await assert.rejects(saveProfile(black, "PawnRanger", "IE", "https://example.invalid/image"), /chess piece/);
  await assert.rejects(saveProfile(black, "rookpilot", "IE", "rook"), /taken/);
  assert.deepEqual(await saveProfile(black, "PawnRanger", "IE", "knight"),
    { alias: "PawnRanger", nationality: "IE", avatar: "knight" });
  assert.equal((await row(legacy)).black_avatar, "knight");
  assert.equal((await join(white)).queued, true);
  const { game } = await join(black);
  assert.deepEqual(new Map([[game.white_name, game.white_nationality], [game.black_name, game.black_nationality]]),
    new Map([["RookPilot", "DK"], ["PawnRanger", "IE"]]));
  assert.equal(game.white_id === black ? game.white_avatar : game.black_avatar, "knight");
  await saveProfile(black, "PawnRanger", "IE", null);
  assert.equal((await row(legacy)).black_avatar, null);
  await saveProfile(black, "PawnRanger", "IE", "knight");
  await save(white, "RookNavigator", "GB");
  const renamed = await row(legacy);
  assert.equal(renamed.white_name, "RookNavigator");
  assert.equal(renamed.white_nationality, "GB");
  assert.equal(renamed.pgn, scrubbed.pgn);

  await assert.rejects(opponentHistory(null), /permission denied/);
  await assert.rejects(opponentHistory(guest), /restricted/);
  await assert.rejects(opponentHistory(admin), /completed human match/);
  await assert.rejects(opponentHistory(white, game.id), /completed human match/);
  await assert.rejects(opponentHistory(white, legacy, game.id), /invalid history cursor/i);
  const bot = (await db.query(`insert into public.online_games
    (white_id, white_name, black_name, white_rating, black_rating, minutes, white_ms, black_ms, result, is_bot)
    values ($1, 'PawnRanger', 'Arcade practice bot', 1200, 1200, 5, 0, 0, '1-0', true) returning id`, [black])).rows[0].id;
  await assert.rejects(opponentHistory(black, bot), /completed human match/);
  await db.query(`insert into public.online_games
    (white_id, black_id, white_name, black_name, white_rating, black_rating, minutes, white_ms, black_ms, result, mode)
    select case when i % 2 = 0 then $1::uuid else $2::uuid end,
      case when i % 2 = 0 then $2::uuid else $1::uuid end,
      case when i % 2 = 0 then 'PawnRanger' else 'StaffPlayer' end,
      case when i % 2 = 0 then 'StaffPlayer' else 'PawnRanger' end,
      1300, 1250, 5, 100, 200, '1-0', 'freestyle'
    from generate_series(1,53) i`, [black, admin]);
  const first = await opponentHistory(white);
  assert.deepEqual(first.player, { name: "PawnRanger", nationality: "IE", avatar: "knight", rating: 1200 });
  assert.equal(first.games.length, 50);
  assert.equal(first.next_before, first.games.at(-1).id);
  const second = await opponentHistory(white, legacy, first.next_before);
  assert.equal(second.next_before, null);
  const allGames = [...first.games, ...second.games];
  assert.equal(new Set(allGames.map(g => g.id)).size, 54);
  assert.deepEqual(new Set(allGames.map(g => g.side)), new Set(["w", "b"]));
  assert.equal(allGames.at(-1).id, legacy);
  assert.equal(allGames.at(-1).avatar, null);
  assert.ok(!allGames.some(g => g.id === game.id || g.id === bot));
  assert.deepEqual(Object.keys(first.games[0]).sort(),
    ["avatar", "created_at", "delta", "id", "minutes", "mode", "name", "nationality", "other_rating", "ply_count", "rated", "rating", "result", "side"]);
  assert.equal((await opponentHistory(black)).player.name, "RookNavigator");
  await saveProfile(white, "RookNavigator", "GB", "pawn");
  assert.equal((await row(legacy)).white_avatar, "pawn");

  const report = (id, match = legacy, reason = "abuse") =>
    as(id, "select public.report_online_player($1,$2)", [match, reason]);
  await assert.rejects(report(white, game.id), /completed human match/);
  await assert.rejects(report(admin), /completed human match/);
  await assert.rejects(report(null), /permission denied/);
  await report(white);
  await report(white, legacy, "other");
  await report(black);
  await assert.rejects(as(white, "select public.admin_player_reports()"), /Administrator/);
  await assert.rejects(as(white, "select count(*) from public.player_reports"), /permission denied/);
  const reports = await as(admin, "select public.admin_player_reports() as data");
  assert.equal(reports.length, 2);
  assert.deepEqual(reports.map(item => item.alias).sort(), ["PawnRanger", "RookNavigator"]);
  await as(admin, "select public.admin_review_player_report($1)", [reports[0].id]);
  assert.equal((await as(admin, "select public.admin_player_reports() as data")).length, 1);
  assert.doesNotMatch(JSON.stringify(await as(admin, "select public.admin_users() as data")), /Private|@example/);
  await as(white, "select public.delete_own_account()");
  const erased = await row(legacy);
  assert.equal(erased.white_name, "Deleted user");
  assert.equal(erased.white_nationality, null);
  assert.equal(erased.white_avatar, null);
  assert.equal(erased.black_avatar, "knight");
  await assert.rejects(opponentHistory(black), /completed human match/);
  assert.deepEqual(await as(admin, "select public.admin_player_reports() as data"), []);
  console.log("PASS public profiles, avatars, matchmaking, match-gated opponent history, paging, reports and account deletion.");
} finally {
  await db.close();
}
