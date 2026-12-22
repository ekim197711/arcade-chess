-- Apply after player-identity.sql.
begin;

alter table public.online_players add column if not exists avatar text;
alter table public.online_players drop constraint if exists online_players_avatar;
alter table public.online_players add constraint online_players_avatar check (
  avatar is null or (alias is not null and avatar in ('king','queen','rook','bishop','knight','pawn'))
);
alter table public.online_games add column if not exists white_avatar text;
alter table public.online_games add column if not exists black_avatar text;

-- Pairing already serializes with profile saves. Clear the shared snapshots when
-- account deletion removes a seat's player ID.
create or replace function public.snapshot_online_avatars()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    select avatar into new.white_avatar from public.online_players where user_id = new.white_id;
    select avatar into new.black_avatar from public.online_players where user_id = new.black_id;
  else
    if new.white_id is null then new.white_avatar := null; end if;
    if new.black_id is null then new.black_avatar := null; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.snapshot_online_avatars() from public, anon, authenticated;
drop trigger if exists snapshot_online_avatars on public.online_games;
create trigger snapshot_online_avatars before insert or update of white_id, black_id on public.online_games
for each row execute function public.snapshot_online_avatars();

create or replace function public.save_player_profile(p_alias text, p_nationality text, p_avatar text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  identity jsonb;
begin
  perform public.app_require_active();
  if p_avatar is not null and p_avatar not in ('king','queen','rook','bishop','knight','pawn') then
    raise exception 'Choose a chess piece or use your initial.' using errcode = '22023';
  end if;
  identity := public.save_player_identity(p_alias, p_nationality);
  if exists (select 1 from public.online_players where user_id = me and avatar is distinct from p_avatar) then
    -- Use the same lock order as identity edits and result commits.
    perform 1 from public.online_games where me in (white_id, black_id) order by id for update;
    update public.online_players set avatar = p_avatar where user_id = me;
    update public.online_games set white_avatar = p_avatar, version = version + 1 where white_id = me;
    update public.online_games set black_avatar = p_avatar, version = version + 1 where black_id = me;
  end if;
  return identity || jsonb_build_object('avatar', p_avatar);
end;
$$;

create index if not exists online_games_white_human_history
  on public.online_games(white_id, created_at desc, id desc) where result is not null and not is_bot;
create index if not exists online_games_black_human_history
  on public.online_games(black_id, created_at desc, id desc) where result is not null and not is_bot;

create or replace function public.online_opponent_history(p_game uuid, p_before uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  peer uuid;
  before_date timestamptz;
  profile jsonb;
  page jsonb;
begin
  perform public.app_require_active();
  select case when white_id = me then black_id else white_id end into peer
  from public.online_games
  where id = p_game and not is_bot and result is not null and me in (white_id, black_id);
  if peer is null then
    raise exception 'Opponent history requires a completed human match between you and that player.' using errcode = '42501';
  end if;

  select jsonb_build_object('name', coalesce(alias, 'Player'), 'nationality', nationality,
    'avatar', avatar, 'rating', rating) into profile
  from public.online_players where user_id = peer;
  if profile is null then
    raise exception 'Opponent profile is unavailable.' using errcode = '42501';
  end if;

  if p_before is not null then
    select created_at into before_date from public.online_games
    where id = p_before and not is_bot and result is not null and peer in (white_id, black_id);
    if before_date is null then raise exception 'Invalid history cursor.' using errcode = '22023'; end if;
  end if;

  -- Fetch only the match summary. The existing replay loads the selected game.
  with recent as (
    (select id, created_at, 'w' as side, black_name as name, black_nationality as nationality,
      black_avatar as avatar, white_rating as rating, black_rating as other_rating,
      white_delta as delta, result, minutes, mode, ply_count, rated
     from public.online_games
     where white_id = peer and result is not null and not is_bot
       and (before_date is null or (created_at, id) < (before_date, p_before))
     order by created_at desc, id desc limit 51)
    union all
    (select id, created_at, 'b', white_name, white_nationality, white_avatar,
      black_rating, white_rating, black_delta, result, minutes, mode, ply_count, rated
     from public.online_games
     where black_id = peer and result is not null and not is_bot
       and (before_date is null or (created_at, id) < (before_date, p_before))
     order by created_at desc, id desc limit 51)
  )
  select jsonb_build_object(
    'games', coalesce(jsonb_agg(to_jsonb(r) - 'num' - 'total' order by created_at desc, id desc)
      filter (where r.num <= 50), '[]'::jsonb),
    'next_before', max(id::text) filter (where r.num = 50 and r.total > 50)
  ) into page
  from (select recent.*, row_number() over match_order as num, count(*) over () as total
        from recent window match_order as (order by created_at desc, id desc)) r;
  return page || jsonb_build_object('player', profile);
end;
$$;

revoke all on function public.save_player_profile(text,text,text), public.online_opponent_history(uuid,uuid)
  from public, anon, authenticated;
grant execute on function public.save_player_profile(text,text,text), public.online_opponent_history(uuid,uuid)
  to authenticated;
notify pgrst, 'reload schema';
commit;
