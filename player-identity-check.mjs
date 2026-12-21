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
  assert.equal((await join(white)).queued, true);
  const { game } = await join(black);
  assert.deepEqual(new Map([[game.white_name, game.white_nationality], [game.black_name, game.black_nationality]]),
    new Map([["RookPilot", "DK"], ["PawnRanger", "IE"]]));
  await save(white, "RookNavigator", "GB");
  const renamed = await row(legacy);
  assert.equal(renamed.white_name, "RookNavigator");
  assert.equal(renamed.white_nationality, "GB");
  assert.equal(renamed.pgn, scrubbed.pgn);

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
  assert.deepEqual(await as(admin, "select public.admin_player_reports() as data"), []);
  console.log("PASS public profile migration, aliases, flags, authenticated matchmaking, reports and account deletion.");
} finally {
  await db.close();
}
