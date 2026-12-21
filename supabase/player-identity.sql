-- Apply after roles, multiplayer-transport, multiplayer-freestyle and account-deletion.
begin;

create or replace function public.valid_player_nationality(code text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(code = any(string_to_array('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW', ' ')), false);
$$;

alter table public.online_players add column if not exists alias text;
alter table public.online_players add column if not exists nationality text;
alter table public.online_games add column if not exists white_nationality text;
alter table public.online_games add column if not exists black_nationality text;
create unique index if not exists online_players_alias_unique on public.online_players(lower(alias));

-- Legacy display names originated in OAuth metadata and must not be carried forward.
update public.online_players set display_name = coalesce(alias, 'Player')
where display_name is distinct from coalesce(alias, 'Player');
alter table public.online_players drop constraint if exists online_players_public_identity;
alter table public.online_players add constraint online_players_public_identity check (
  display_name = coalesce(alias, 'Player') and (
    (alias is null and nationality is null) or
    (alias is not null and alias collate "C" ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$'
      and public.valid_player_nationality(nationality))
  )
);

-- Keep the chess position and outcome headers. Remove identity and other unneeded tags.
create or replace function public.online_public_pgn(score text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(score, '^[[:blank:]]*\[(?!(Variant|SetUp|FEN|Result) )[^\r\n]*\][[:blank:]]*\r?\n?', '', 'gn');
$$;

update public.online_games g set
  white_name = case when g.white_id is null then 'Deleted user' else coalesce(w.alias, 'Player') end,
  black_name = case when g.is_bot then 'Arcade practice bot' when g.black_id is null then 'Deleted user' else coalesce(b.alias, 'Player') end,
  white_nationality = w.nationality, black_nationality = b.nationality,
  pgn = public.online_public_pgn(g.pgn), version = g.version + 1
from public.online_games old_game
left join public.online_players w on w.user_id = old_game.white_id
left join public.online_players b on b.user_id = old_game.black_id
where g.id = old_game.id and (
  g.white_name is distinct from (case when g.white_id is null then 'Deleted user' else coalesce(w.alias, 'Player') end)
  or g.black_name is distinct from (case when g.is_bot then 'Arcade practice bot' when g.black_id is null then 'Deleted user' else coalesce(b.alias, 'Player') end)
  or g.white_nationality is distinct from w.nationality or g.black_nationality is distinct from b.nationality
  or g.pgn is distinct from public.online_public_pgn(g.pgn)
);
create or replace function public.online_clear_deleted_identity()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.white_id is null then new.white_nationality := null; end if;
  if new.black_id is null then new.black_nationality := null; end if;
  return new;
end;
$$;
drop trigger if exists online_clear_deleted_identity on public.online_games;
create trigger online_clear_deleted_identity before update of white_id, black_id on public.online_games
for each row execute function public.online_clear_deleted_identity();

create or replace function public.validate_player_alias(candidate text)
returns void language plpgsql immutable set search_path = '' as $$
declare
  folded text := lower(candidate);
  compact text := regexp_replace(translate(folded, '0134578', 'oieastb'), '[^a-z0-9]', '', 'g');
begin
  if candidate is null or candidate collate "C" !~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,19}$' then
    raise exception 'Use 3–20 letters, numbers, hyphens or underscores. Start with a letter or number.' using errcode = '22023';
  end if;
  if compact ~ '(fuck|phuck|shit|bitch|cunt|nigg|fagg|whore|slut|retard|kike|chink|trann|nazi|hitler|kkk|porn|pedophile|paedophile|dickhead|motherf|asshole|bastard|wanker|hurensohn|scheisse|connard|putain|pute|mierda|pendejo|putamadre|luder|knep)'
     or translate(folded, '0134578', 'oieastb') ~ '(^|[_-])(ass|dick|cock|twat|fag|spic|puta|puto|sex|anal)([_-]|$)'
     or compact ~ '^(admin|administrator|moderator|support|arcadegambit|system|deleteduser|player|guest|guestplayer|arcadepracticebot)[0-9]*$'
     or regexp_replace(folded, '[_-]', '', 'g') ~ '^(admin|administrator|moderator|support|arcadegambit|system|deleteduser|player|guest|guestplayer|arcadepracticebot)[0-9]*$' then
    raise exception 'Choose a different alias. That name is inappropriate or reserved.' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.check_player_alias(p_alias text, p_nationality text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare
  candidate text := btrim(p_alias);
  account auth.users;
  identity_part text;
  folded text := regexp_replace(lower(candidate), '[^a-z0-9]', '', 'g');
begin
  perform public.validate_player_alias(candidate);
  if not public.valid_player_nationality(p_nationality) then raise exception 'Choose a nationality.' using errcode = '22023'; end if;
  if auth.uid() is not null then
    select * into account from auth.users where id = auth.uid();
    for identity_part in select unnest(array[
      split_part(account.email, '@', 1), account.raw_user_meta_data->>'full_name',
      account.raw_user_meta_data->>'name', account.raw_user_meta_data->>'given_name', account.raw_user_meta_data->>'family_name'
    ]) loop
      identity_part := regexp_replace(lower(identity_part), '[^a-z0-9]', '', 'g');
      if length(identity_part) >= 3 and (
        position(identity_part in folded) > 0 or
        regexp_replace(folded, '[0-9]+$', '') = regexp_replace(identity_part, '[0-9]+$', '')
      ) then
        raise exception 'Choose an alias that does not include your real name or email.' using errcode = '22023';
      end if;
    end loop;
  end if;
  if exists (select 1 from public.online_players p
    where lower(p.alias) = lower(candidate) and p.user_id is distinct from auth.uid()) then
    raise exception 'That alias is already taken.' using errcode = '23505';
  end if;
end;
$$;

create or replace function public.save_player_identity(p_alias text, p_nationality text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  candidate text := btrim(p_alias);
  prior public.online_players;
begin
  perform public.app_require_active();
  perform public.check_player_alias(candidate, p_nationality);
  perform pg_advisory_xact_lock(77412001);
  select * into prior from public.online_players where user_id = me;
  if prior.alias is distinct from candidate or prior.nationality is distinct from p_nationality then
    -- Take game locks before the rating row, as the result commit does.
    perform 1 from public.online_games where me in (white_id, black_id) order by id for update;
    insert into public.online_players(user_id, alias, nationality, display_name)
      values(me, candidate, p_nationality, candidate)
      on conflict(user_id) do update set alias = excluded.alias, nationality = excluded.nationality,
        display_name = excluded.display_name;
    update public.online_games set white_name = candidate, white_nationality = p_nationality, version = version + 1 where white_id = me;
    update public.online_games set black_name = candidate, black_nationality = p_nationality, version = version + 1 where black_id = me;
  end if;
  return jsonb_build_object('alias', candidate, 'nationality', p_nationality);
exception when unique_violation then
  raise exception 'That alias is already taken.' using errcode = '23505';
end;
$$;
revoke all on function public.valid_player_nationality(text), public.online_public_pgn(text),
  public.online_clear_deleted_identity(), public.validate_player_alias(text),
  public.check_player_alias(text,text), public.save_player_identity(text,text) from public, anon, authenticated;
grant execute on function public.check_player_alias(text,text) to anon, authenticated;
grant execute on function public.save_player_identity(text,text) to authenticated;

create or replace function public.online_join_variant(p_user uuid, p_name text, p_minutes integer, p_cancel boolean, p_mode text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.online_players; other public.online_players; q public.online_queue; g public.online_games;
  opponent uuid; white_user uuid; black_user uuid; stamp timestamptz := clock_timestamp();
  initial_fen text; initial_pgn text := '';
begin
  perform public.app_require_active(p_user);
  if p_mode is null or p_mode not in ('standard','freestyle') or p_cancel is null then raise exception 'Invalid play style'; end if;
  if p_user is null or p_minutes is null or p_minutes not in (3,5,10,15) then raise exception 'Invalid matchmaking request'; end if;
  -- Serialize pairing, cancellation and fallback, so a user can never occupy two games.
  perform pg_advisory_xact_lock(77412001);
  select * into me from public.online_players where user_id=p_user;
  select games.* into g from public.online_games games join public.online_seats seats on games.id=seats.game_id where seats.user_id=p_user;
  if g.id is not null then return jsonb_build_object('game',to_jsonb(g),'profile',to_jsonb(me)); end if;
  if p_cancel then
    delete from public.online_queue where user_id=p_user;
    return jsonb_build_object('game',null,'queued',false,'profile',to_jsonb(me),'server_now',stamp);
  end if;
  if me.alias is null then
    raise exception 'Choose a public alias and nationality before playing online.' using errcode = '42501';
  end if;
  delete from public.online_queue where last_seen < stamp - interval '15 seconds';
  insert into public.online_queue(user_id,minutes,mode) values(p_user,p_minutes,p_mode) on conflict(user_id) do update
    set last_seen=stamp, minutes=p_minutes, mode=p_mode, queued_at=case when public.online_queue.minutes=p_minutes and public.online_queue.mode=p_mode then public.online_queue.queued_at else stamp end;
  select * into q from public.online_queue where user_id=p_user;
  select queue.user_id into opponent from public.online_queue queue join public.online_players players on players.user_id=queue.user_id
    where players.alias is not null and queue.user_id<>p_user and queue.minutes=p_minutes and queue.mode=p_mode and queue.last_seen>=stamp-interval '15 seconds'
      and not exists(select 1 from public.online_seats seats where seats.user_id=queue.user_id)
    order by abs(players.rating-me.rating),queue.queued_at,queue.user_id limit 1;
  if opponent is null and stamp < q.queued_at+interval '20 seconds' then
    return jsonb_build_object('game',null,'queued',true,'profile',to_jsonb(me),'fallback_at',q.queued_at+interval '20 seconds','server_now',stamp);
  end if;
  initial_fen := 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  if p_mode='freestyle' then
    initial_fen := public.online_freestyle_fen(floor(random()*960)::integer);
    initial_pgn := '[Variant "Chess960"]' || chr(10) || '[SetUp "1"]' || chr(10) || '[FEN "' || initial_fen || '"]' || chr(10) || chr(10) || '*';
    initial_fen := initial_fen || ' chess960';
  end if;
  if opponent is null then
    insert into public.online_games(white_id,white_name,black_name,white_nationality,white_rating,black_rating,is_bot,minutes,white_ms,black_ms,mode,fen,pgn)
      values(p_user,me.alias,'Arcade practice bot',me.nationality,me.rating,me.rating,true,p_minutes,p_minutes*60000,p_minutes*60000,p_mode,initial_fen,initial_pgn) returning * into g;
  else
    select * into other from public.online_players where user_id=opponent;
    white_user:=case when random()<.5 then p_user else opponent end;
    black_user:=case when white_user=p_user then opponent else p_user end;
    insert into public.online_games(white_id,black_id,white_name,black_name,white_nationality,black_nationality,white_rating,black_rating,minutes,white_ms,black_ms,mode,fen,pgn)
      values(white_user,black_user,case when white_user=p_user then me.alias else other.alias end,
        case when black_user=p_user then me.alias else other.alias end,
        case when white_user=p_user then me.nationality else other.nationality end,
        case when black_user=p_user then me.nationality else other.nationality end,
        case when white_user=p_user then me.rating else other.rating end,
        case when black_user=p_user then me.rating else other.rating end,p_minutes,p_minutes*60000,p_minutes*60000,p_mode,initial_fen,initial_pgn) returning * into g;
    insert into public.online_seats values(opponent,g.id);
  end if;
  insert into public.online_seats values(p_user,g.id);
  delete from public.online_queue where user_id in(p_user,opponent);
  return jsonb_build_object('game',to_jsonb(g),'profile',to_jsonb(me),'server_now',stamp);
end;
$$;

-- Keep older clients' signatures but never consume their supplied name.
create or replace function public.online_join(p_user uuid, p_name text, p_minutes integer, p_cancel boolean default false)
returns jsonb language sql security definer set search_path = '' as $$
  select public.online_join_variant(p_user, null, p_minutes, p_cancel, 'standard');
$$;

create or replace function public.online_matchmake(p_minutes integer, p_cancel boolean default false)
returns jsonb language sql security definer set search_path = '' as $$
  select public.online_matchmake(p_minutes, p_cancel, 'standard');
$$;

create or replace function public.online_matchmake(p_minutes integer, p_cancel boolean, p_mode text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_active();
  return public.online_join_variant(auth.uid(), null, p_minutes, p_cancel, p_mode)
    || jsonb_build_object('server_now', clock_timestamp());
end;
$$;

create table if not exists public.player_reports (
  id bigint generated always as identity primary key,
  game_id uuid not null references public.online_games(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('abuse','inappropriate-alias','unfair-play','other')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (reporter_id <> reported_id),
  unique(game_id, reporter_id)
);
create index if not exists player_reports_unreviewed on public.player_reports(id desc) where reviewed_at is null;
alter table public.player_reports enable row level security;
revoke all on public.player_reports from public, anon, authenticated;

create or replace function public.report_online_player(p_game uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); peer uuid;
begin
  perform public.app_require_active();
  if p_reason is null or p_reason not in ('abuse','inappropriate-alias','unfair-play','other') then
    raise exception 'Choose a report reason.' using errcode = '22023';
  end if;
  select case when white_id = me then black_id else white_id end into peer
  from public.online_games where id = p_game and not is_bot and result is not null and me in (white_id, black_id);
  if peer is null then raise exception 'You can only report your opponent after a completed human match.' using errcode = '42501'; end if;
  insert into public.player_reports(game_id, reporter_id, reported_id, reason) values (p_game, me, peer, p_reason)
    on conflict (game_id, reporter_id) do nothing;
end;
$$;

create or replace function public.admin_player_reports(p_before bigint default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_active();
  if public.app_role() is distinct from 'administrator' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(queue) order by queue.id desc), '[]') from (
    select r.id, r.game_id, r.reason, r.created_at, r.reported_id,
      coalesce(p.alias,'Player') as alias, p.nationality
    from public.player_reports r left join public.online_players p on p.user_id = r.reported_id
    where r.reviewed_at is null and (p_before is null or r.id < p_before)
    order by r.id desc limit 25
  ) queue);
end;
$$;

create or replace function public.admin_review_player_report(p_report bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_active();
  if public.app_role() is distinct from 'administrator' then raise exception 'Administrator access required' using errcode = '42501'; end if;
  update public.player_reports set reviewed_at = now() where id = p_report and reviewed_at is null;
end;
$$;

create or replace function public.admin_users(p_search text default '', p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.app_require_active();
  if public.app_role() is distinct from 'administrator' then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_offset is null or p_offset < 0 or p_search is null or length(p_search)>200 then raise exception 'Invalid search'; end if;
  return (select coalesce(jsonb_agg(row_to_json(t)), '[]') from (
    select u.id, coalesce(p.alias, 'Player ' || left(u.id::text, 8)) as alias, p.nationality,
      case when a.user_id is not null and u.email_confirmed_at is not null then 'administrator' else 'user' end as role,
      u.email_confirmed_at is not null as verified,
      case when u.banned_until > now() and r.kind = 'banned' then 'banned'
        when u.banned_until > now() then 'suspended' else 'active' end as status,
      case when u.banned_until > now() and coalesce(r.kind,'') <> 'banned' then u.banned_until else null end as until,
      case when u.banned_until > now() then r.reason else null end as reason
    from auth.users u left join public.app_administrators a on a.user_id=u.id
      left join public.app_account_restrictions r on r.user_id=u.id
      left join public.online_players p on p.user_id=u.id
    where not coalesce(u.is_anonymous,false) and (
      position(lower(p_search) in lower(coalesce(p.alias, 'Player ' || left(u.id::text, 8)))) > 0
      or u.id::text = lower(p_search))
    order by u.created_at desc,u.id limit 50 offset p_offset
  ) t);
end;
$$;

revoke all on function public.report_online_player(uuid,text), public.admin_player_reports(bigint),
  public.admin_review_player_report(bigint) from public, anon, authenticated;
grant execute on function public.report_online_player(uuid,text), public.admin_player_reports(bigint),
  public.admin_review_player_report(bigint) to authenticated;

-- Retired scores previously accepted arbitrary public names. Keep private data
-- for account erasure, but close the retired public interface.
do $$
begin
  if to_regprocedure('public.pinball_leaderboard()') is not null then
    revoke all on function public.pinball_leaderboard() from public, anon, authenticated;
  end if;
  if to_regprocedure('public.save_pinball_score(integer,text)') is not null then
    revoke all on function public.save_pinball_score(integer,text) from public, anon, authenticated;
  end if;
end;
$$;

create or replace function public.online_social(
  p_action text default 'state', p_game uuid default null, p_peer uuid default null,
  p_body text default null, p_enabled boolean default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); peer uuid := p_peer; a uuid; b uuid;
  g public.online_games; f public.online_friendships;
  enabled boolean; items jsonb; messages jsonb := '[]'; reactions jsonb := '[]';
begin
  if to_regprocedure('public.app_require_active(uuid)') is not null then
    perform public.app_require_active(); -- account-access-guard
  end if;
  if me is null then raise exception 'Sign in to use friends and chat'; end if;
  if p_action is null or p_action not in ('state','request','accept','remove','emoji','chat','preferences') then
    raise exception 'Invalid social action';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 92714));
  if p_game is not null then
    select * into g from public.online_games where id = p_game;
    if g.id is null or g.is_bot or (me is distinct from g.white_id and me is distinct from g.black_id) then
      raise exception 'Social features are available to human match participants only';
    end if;
    peer := case when me = g.white_id then g.black_id else g.white_id end;
  end if;
  if peer = me then raise exception 'Choose another player'; end if;
  if peer is not null then
    a := least(me, peer); b := greatest(me, peer);
    -- Serialize both directions, including accepting/removing while sending.
    perform pg_advisory_xact_lock(hashtextextended(a::text || b::text, 92715));
    select * into f from public.online_friendships where player_a = a and player_b = b;
  end if;
  if p_action = 'preferences' then
    if p_enabled is null then raise exception 'Choose an emoji preference'; end if;
    insert into public.online_social_preferences values(me, p_enabled)
      on conflict(user_id) do update set emojis_enabled = excluded.emojis_enabled;
  elsif p_action = 'request' then
    if g.id is null then raise exception 'Add friends from a shared human match'; end if;
    insert into public.online_friendships values(a, b, me, false) on conflict do nothing;
  elsif p_action = 'accept' then
    if f.requested_by is null or f.requested_by = me then raise exception 'No incoming friend request'; end if;
    update public.online_friendships set accepted = true where player_a = a and player_b = b;
  elsif p_action = 'remove' then
    delete from public.online_friendships where player_a = a and player_b = b;
    -- Removing a friend also clears the conversation for both players.
    delete from public.online_social_messages where kind = 'chat' and game_id is null
      and ((sender_id = me and recipient_id = peer) or (sender_id = peer and recipient_id = me));
  elsif p_action in ('emoji', 'chat') then
    if peer is null then raise exception 'Choose a player'; end if;
    if p_action = 'chat' and g.id is null and not coalesce(f.accepted, false) then raise exception 'Lobby chat is available after both players become friends'; end if;
    if p_body is null or char_length(trim(p_body)) not between 1 and 500 then raise exception 'Messages must contain 1 to 500 characters'; end if;
    if p_action = 'emoji' then
      if g.id is null then raise exception 'Reactions require a shared human match'; end if;
      if p_body not in ('👍','😮','😠','😂','👏','🤝','😊','😎','🤔','😅','😭','😱','🙄','😴','🔥','🎉','💯','❤️','💔','🤯','😬','🤨','😉','🥳','🤓','😈','😇','😤','🥲','😢','🤩','😳','😵','🙃','🫡','🤫','🙏','💪','✌️','🤞','👀','🧠','⚡','🏆','🎯','♟️','👑','💥','♔','♕','♖','♗','♘','♙','♚','♛','♜','♝','♞','🛡️','⚔️','🧩') then raise exception 'Choose an available emoji'; end if;
      if exists(select 1 from public.online_social_preferences where user_id in (me, peer) and not emojis_enabled) then
        raise exception 'Emoji reactions are turned off';
      end if;
    end if;
    if exists(select 1 from public.online_social_messages where sender_id = me and kind = p_action
      and created_at > clock_timestamp() - case when p_action = 'emoji' then interval '2 seconds' else interval '1 second' end) then
      raise exception 'Please wait a moment before sending again';
    end if;
    insert into public.online_social_messages(sender_id, recipient_id, game_id, kind, body)
      values(me, peer, p_game, p_action, trim(p_body));
  end if;
  select coalesce((select emojis_enabled from public.online_social_preferences where user_id = me), true) into enabled;
  select coalesce(jsonb_agg(row_to_json(t)), '[]') into items from (
    select case when player_a = me then player_b else player_a end as user_id,
      coalesce(p.alias, 'Player') as name, p.nationality, accepted, requested_by
    from public.online_friendships s left join public.online_players p
      on p.user_id = case when player_a = me then player_b else player_a end
    where me in (player_a, player_b)
    order by accepted, p.display_name, s.player_a, s.player_b
  ) t;
  if peer is not null then
    select * into f from public.online_friendships where player_a = a and player_b = b;
    if f.accepted or g.id is not null then
      select coalesce(jsonb_agg(row_to_json(t) order by t.id), '[]') into messages from (
        select id, sender_id, kind, body, created_at from public.online_social_messages
        where (kind = 'chat' or (kind = 'emoji' and enabled and p_game is not null)) and ((sender_id = me and recipient_id = peer) or (sender_id = peer and recipient_id = me))
          and (game_id = p_game or (game_id is null and p_game is null))
        order by id desc limit 50
      ) t;
    end if;
    if enabled and g.id is not null then
      select coalesce(jsonb_agg(row_to_json(t) order by t.id), '[]') into reactions from (
        select id, sender_id, body, created_at from public.online_social_messages
        where kind = 'emoji' and game_id = p_game and created_at > clock_timestamp() - interval '8 seconds'
        order by id desc limit 4
      ) t;
    end if;
  end if;
  return jsonb_build_object('friends', items, 'messages', messages, 'reactions', reactions,
    'emojis_enabled', enabled, 'peer_emojis_enabled', coalesce((select emojis_enabled from public.online_social_preferences where user_id = peer), true));
end;
$$;
revoke all on function public.online_social(text, uuid, uuid, text, boolean) from public, anon;
grant execute on function public.online_social(text, uuid, uuid, text, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
