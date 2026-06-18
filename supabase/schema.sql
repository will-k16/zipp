-- ============================================================================
-- Zipp — Supabase schema, RLS policies, triggers and RPC functions
-- Run this whole file once in the Supabase SQL Editor (Dashboard → SQL → New query).
-- Safe to re-run: it drops and recreates objects.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Extensions
-- ---------------------------------------------------------------------------
create extension if not exists pgcrypto;   -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

-- users — extends auth.users (1 row per account)
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique not null,
  bio         text,
  avatar_url  text,
  cred        integer not null default 10 check (cred >= 0),
  role        text not null default 'user' check (role in ('user','admin')),
  created_at  timestamptz not null default now(),
  shop_items  jsonb not null default '[]'::jsonb,
  suspended   boolean not null default false,
  deleted     boolean not null default false,
  username_changed_at timestamptz,
  uname_custom_color  text
);

-- temp_boards — defined before posts because posts.board_id references it
create table if not exists public.temp_boards (
  id                   uuid primary key default gen_random_uuid(),
  creator_id           uuid not null references public.users(id) on delete cascade,
  title                text not null check (char_length(title) <= 80),
  description          text check (char_length(description) <= 300),
  end_date             timestamptz not null,
  culmination_type     text not null check (culmination_type in
                         ('yes_no','poll','ranked','theme','sentiment','open_call','prediction','bracket')),
  culmination_options  jsonb,
  culmination_result   jsonb,
  is_active            boolean not null default true,
  cred_cost_paid       integer not null default 10,
  cross_post           boolean not null default false,
  created_at           timestamptz not null default now()
);

-- posts
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  board_id      uuid references public.temp_boards(id) on delete cascade,
  title         text check (char_length(title) <= 150),
  body          text check (char_length(body) <= 5000),
  image_url     text,
  is_anonymous  boolean not null default false,
  tags          text[] not null default '{}',
  cred_staked   integer not null check (cred_staked >= 1),
  cred_settled  boolean not null default false,
  score         integer not null default 0,
  admin_edited  boolean not null default false,
  deleted       boolean not null default false,
  flair         text,
  spoiler_text  text,
  created_at    timestamptz not null default now(),
  constraint post_needs_content check (body is not null or image_url is not null)
);

-- comments / replies
create table if not exists public.comments (
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references public.posts(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,
  body         text not null check (char_length(body) <= 2000),
  is_anonymous boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists idx_comments_post on public.comments(post_id);

-- votes — one per (post,user); spark | douse
create table if not exists public.votes (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  vote_type   text not null check (vote_type in ('spark','douse')),
  created_at  timestamptz not null default now(),
  unique (post_id, user_id)
);

-- tags — running post_count
create table if not exists public.tags (
  tag         text primary key,
  post_count  integer not null default 0
);

-- board_votes — one culmination vote per (board,user)
create table if not exists public.board_votes (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references public.temp_boards(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  choice      text not null,
  created_at  timestamptz not null default now(),
  unique (board_id, user_id)
);

-- daily_interaction_log — distinct post interactions per user (for the daily grant)
create table if not exists public.daily_interaction_log (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.users(id) on delete cascade,
  post_id   uuid not null references public.posts(id) on delete cascade,
  date      date not null,
  unique (user_id, post_id)
);

-- daily_cred_grants — max one +1 grant per user per UTC day
create table if not exists public.daily_cred_grants (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.users(id) on delete cascade,
  date      date not null,
  unique (user_id, date)
);

-- vouch_log
create table if not exists public.vouch_log (
  id            uuid primary key default gen_random_uuid(),
  from_user_id  uuid not null references public.users(id) on delete cascade,
  to_user_id    uuid not null references public.users(id) on delete cascade,
  amount        integer not null check (amount between 1 and 5),
  created_at    timestamptz not null default now()
);

-- shop_purchases — audit log of buys
create table if not exists public.shop_purchases (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  item_id     text not null,
  cred_spent  integer not null,
  created_at  timestamptz not null default now()
);

-- audit_log — admin actions
create table if not exists public.audit_log (
  id        uuid primary key default gen_random_uuid(),
  actor     text not null,
  action    text not null,
  target    text,
  reason    text,
  at        timestamptz not null default now()
);

-- Helpful indexes
create index if not exists idx_posts_board   on public.posts(board_id);
create index if not exists idx_posts_user    on public.posts(user_id);
create index if not exists idx_posts_created on public.posts(created_at desc);
create index if not exists idx_votes_post    on public.votes(post_id);
create index if not exists idx_bvotes_board  on public.board_votes(board_id);

-- ---------------------------------------------------------------------------
-- 2. Helper functions (security definer — bypass RLS internally)
-- ---------------------------------------------------------------------------

-- Is the current user an admin?
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;

-- Available Cred = total cred minus Cred reserved in unsettled stakes
create or replace function public.available_cred(p_user uuid)
returns integer language sql security definer set search_path = public stable as $$
  select greatest(0,
    (select cred from public.users where id = p_user)
    - coalesce((select sum(cred_staked) from public.posts
                where user_id = p_user and cred_settled = false and deleted = false), 0)
  )::integer;
$$;

-- ---------------------------------------------------------------------------
-- 3. Triggers
-- ---------------------------------------------------------------------------

-- Create a public.users profile row whenever a new auth user signs up.
-- The username is taken from the signUp options.data.username metadata.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, username)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username',''), 'user_' || substr(new.id::text, 1, 8))
  );
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Maintain the tags table when a post is created.
create or replace function public.handle_post_tags()
returns trigger language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if new.tags is not null then
    foreach t in array new.tags loop
      insert into public.tags(tag, post_count) values (t, 1)
      on conflict (tag) do update set post_count = public.tags.post_count + 1;
    end loop;
  end if;
  return new;
end; $$;

drop trigger if exists trg_post_tags on public.posts;
create trigger trg_post_tags
  after insert on public.posts
  for each row execute function public.handle_post_tags();

-- ---------------------------------------------------------------------------
-- 4. RPC functions for Cred-sensitive operations (called from the client)
-- ---------------------------------------------------------------------------

-- Cast / toggle / switch a vote, recompute score, and run the daily grant.
create or replace function public.cast_vote(p_post uuid, p_type text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_existing text;
  v_first boolean := false;
  v_score integer;
  v_granted boolean := false;
  v_today date := (now() at time zone 'utc')::date;
  v_count integer;
  v_author uuid;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if p_type not in ('spark','douse') then raise exception 'Invalid vote type'; end if;

  select user_id into v_author from public.posts where id = p_post and deleted = false;
  if v_author is null then raise exception 'Post not found'; end if;
  if v_author = v_uid then raise exception 'Cannot vote on your own post'; end if;

  select vote_type into v_existing from public.votes where post_id = p_post and user_id = v_uid;

  if v_existing is null then
    insert into public.votes(post_id, user_id, vote_type) values (p_post, v_uid, p_type);
    v_first := true;
  elsif v_existing = p_type then
    delete from public.votes where post_id = p_post and user_id = v_uid;       -- toggle off
  else
    update public.votes set vote_type = p_type where post_id = p_post and user_id = v_uid;  -- switch
  end if;

  select count(*) filter (where vote_type = 'spark')
       - count(*) filter (where vote_type = 'douse')
    into v_score from public.votes where post_id = p_post;
  update public.posts set score = v_score where id = p_post;

  -- daily interaction grant (only on the first-ever interaction with this post)
  if v_first then
    insert into public.daily_interaction_log(user_id, post_id, date)
    values (v_uid, p_post, v_today) on conflict (user_id, post_id) do nothing;

    select count(*) into v_count from public.daily_interaction_log
      where user_id = v_uid and date = v_today;

    if v_count >= 5 and not exists (
      select 1 from public.daily_cred_grants where user_id = v_uid and date = v_today
    ) then
      insert into public.daily_cred_grants(user_id, date) values (v_uid, v_today)
        on conflict (user_id, date) do nothing;
      update public.users set cred = cred + 1 where id = v_uid;
      v_granted := true;
    end if;
  end if;

  return jsonb_build_object('score', v_score, 'granted', v_granted);
end; $$;

-- Settle a post's 24h window: apply the score → Cred outcome table.
create or replace function public.settle_post(p_post uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare v record; v_net integer; v_stake integer; v_delta integer;
begin
  select * into v from public.posts where id = p_post;
  if v.id is null then raise exception 'Post not found'; end if;
  if v.user_id <> auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if v.cred_settled then return 0; end if;

  v_net := v.score; v_stake := v.cred_staked;
  if    v_net >= 10 then v_delta := floor(v_stake * 1.5);
  elsif v_net >= 3  then v_delta := v_stake;
  elsif v_net >= 0  then v_delta := 0;
  elsif v_net >= -4 then v_delta := -ceil(v_stake * 0.5);
  else                   v_delta := -v_stake;
  end if;

  update public.posts set cred_settled = true where id = p_post;
  update public.users set cred = greatest(0, cred + v_delta) where id = v.user_id;
  return v_delta;
end; $$;

-- Vouch Cred to another user (lifetime cap 5 per recipient).
create or replace function public.vouch_cred(p_to uuid, p_amount integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_total integer; v_avail integer;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if v_uid = p_to then raise exception 'Cannot vouch for yourself'; end if;
  if p_amount < 1 or p_amount > 5 then raise exception 'Amount must be 1-5'; end if;

  select coalesce(sum(amount), 0) into v_total
    from public.vouch_log where from_user_id = v_uid and to_user_id = p_to;
  if v_total + p_amount > 5 then raise exception 'Exceeds lifetime cap of 5'; end if;

  v_avail := public.available_cred(v_uid);
  if v_avail < p_amount then raise exception 'Insufficient Cred'; end if;

  insert into public.vouch_log(from_user_id, to_user_id, amount) values (v_uid, p_to, p_amount);
  update public.users set cred = cred - p_amount where id = v_uid;
  update public.users set cred = cred + p_amount where id = p_to;
end; $$;

-- Create a Temp Board (costs 10 Cred). Client passes the new id so it can navigate immediately.
create or replace function public.create_temp_board(
  p_id uuid, p_title text, p_description text, p_end timestamptz,
  p_type text, p_options jsonb, p_cross boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_cred integer;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  select cred into v_cred from public.users where id = v_uid;
  if v_cred < 10 then raise exception 'Need 10 Cred to create a board'; end if;

  insert into public.temp_boards(id, creator_id, title, description, end_date,
    culmination_type, culmination_options, cross_post)
  values (p_id, v_uid, p_title, p_description, p_end, p_type, p_options, p_cross);

  update public.users set cred = cred - 10 where id = v_uid;
  return p_id;
end; $$;

-- Buy a shop item. Cost is looked up server-side (do not trust the client).
create or replace function public.buy_shop_item(p_item text)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_items jsonb; v_avail integer; v_cost integer;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  v_cost := case p_item
    when 'border_bronze' then 5  when 'border_silver' then 15 when 'border_gold' then 30
    when 'uname_blue'  then 10 when 'uname_red' then 10 when 'uname_purple' then 10 when 'uname_green' then 10
    when 'uname_custom' then 20
    when 'spark_badge' then 20 when 'shroud_skin' then 8 when 'extended_bio' then 25 when 'post_flair' then 35
    else null end;
  if v_cost is null then raise exception 'Unknown item'; end if;

  select shop_items into v_items from public.users where id = v_uid;
  if v_items ? p_item then raise exception 'Already owned'; end if;

  v_avail := public.available_cred(v_uid);
  if v_avail < v_cost then raise exception 'Insufficient Cred'; end if;

  -- username colors are mutually exclusive — drop any existing one first
  if p_item like 'uname_%' then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into v_items
      from jsonb_array_elements_text(v_items) x where x not like 'uname_%';
  end if;

  update public.users
    set shop_items = v_items || to_jsonb(p_item), cred = cred - v_cost
    where id = v_uid;
  insert into public.shop_purchases(user_id, item_id, cred_spent) values (v_uid, p_item, v_cost);
end; $$;

-- ---------------------------------------------------------------------------
-- 5. Row-Level Security
-- ---------------------------------------------------------------------------
alter table public.users                 enable row level security;
alter table public.temp_boards           enable row level security;
alter table public.posts                 enable row level security;
alter table public.votes                 enable row level security;
alter table public.tags                  enable row level security;
alter table public.board_votes           enable row level security;
alter table public.daily_interaction_log enable row level security;
alter table public.daily_cred_grants     enable row level security;
alter table public.vouch_log             enable row level security;
alter table public.shop_purchases        enable row level security;
alter table public.audit_log             enable row level security;
alter table public.comments              enable row level security;

-- users: everyone can read profiles; you can update your own; admins update anyone.
drop policy if exists users_select on public.users;
create policy users_select on public.users for select using (true);
drop policy if exists users_update on public.users;
create policy users_update on public.users for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
drop policy if exists users_insert on public.users;
create policy users_insert on public.users for insert with check (id = auth.uid());

-- posts: read non-deleted (admins read all); author inserts/updates own; admins anything.
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select using (deleted = false or public.is_admin());
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert with check (user_id = auth.uid());
drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- votes: world-readable; you manage only your own rows.
drop policy if exists votes_select on public.votes;
create policy votes_select on public.votes for select using (true);
drop policy if exists votes_cud on public.votes;
create policy votes_cud on public.votes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- tags: world-readable; only admins write directly (counts are kept by trigger).
drop policy if exists tags_select on public.tags;
create policy tags_select on public.tags for select using (true);
drop policy if exists tags_write on public.tags;
create policy tags_write on public.tags for all
  using (public.is_admin()) with check (public.is_admin());

-- temp_boards: world-readable; creator or admin can update/close; creation via RPC.
drop policy if exists boards_select on public.temp_boards;
create policy boards_select on public.temp_boards for select using (true);
drop policy if exists boards_update on public.temp_boards;
create policy boards_update on public.temp_boards for update
  using (creator_id = auth.uid() or public.is_admin())
  with check (creator_id = auth.uid() or public.is_admin());
drop policy if exists boards_delete on public.temp_boards;
create policy boards_delete on public.temp_boards for delete using (public.is_admin());

-- board_votes: world-readable; you manage your own.
drop policy if exists bvotes_select on public.board_votes;
create policy bvotes_select on public.board_votes for select using (true);
drop policy if exists bvotes_cud on public.board_votes;
create policy bvotes_cud on public.board_votes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- daily logs / grants: you can read your own (writes happen via RPC).
drop policy if exists dil_select on public.daily_interaction_log;
create policy dil_select on public.daily_interaction_log for select using (user_id = auth.uid());
drop policy if exists dcg_select on public.daily_cred_grants;
create policy dcg_select on public.daily_cred_grants for select using (user_id = auth.uid());

-- vouch_log: read rows you're part of (writes via RPC).
drop policy if exists vouch_select on public.vouch_log;
create policy vouch_select on public.vouch_log for select
  using (from_user_id = auth.uid() or to_user_id = auth.uid() or public.is_admin());

-- shop_purchases: read your own (writes via RPC).
drop policy if exists shop_select on public.shop_purchases;
create policy shop_select on public.shop_purchases for select
  using (user_id = auth.uid() or public.is_admin());

-- audit_log: admins only, both read and write.
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select using (public.is_admin());
drop policy if exists audit_insert on public.audit_log;
create policy audit_insert on public.audit_log for insert with check (public.is_admin());

-- comments: world-readable; you manage your own; admins manage any.
drop policy if exists comments_select on public.comments;
create policy comments_select on public.comments for select using (true);
drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments for insert with check (user_id = auth.uid());
drop policy if exists comments_update on public.comments;
create policy comments_update on public.comments for update
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments for delete
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Grant execute on RPCs to logged-in users
-- ---------------------------------------------------------------------------
grant execute on function public.is_admin()                         to authenticated;
grant execute on function public.available_cred(uuid)               to authenticated;
grant execute on function public.cast_vote(uuid, text)              to authenticated;
grant execute on function public.settle_post(uuid)                  to authenticated;
grant execute on function public.vouch_cred(uuid, integer)          to authenticated;
grant execute on function public.create_temp_board(uuid, text, text, timestamptz, text, jsonb, boolean) to authenticated;
grant execute on function public.buy_shop_item(text)                to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Storage policies
--    First create the buckets in the dashboard (Storage → New bucket):
--      • post-images  (Public bucket ON)
--      • avatars      (Public bucket ON)
--    The "Public" toggle only grants READ. Uploading writes a row to
--    storage.objects, which is RLS-protected — these policies allow it.
-- ---------------------------------------------------------------------------
drop policy if exists "zipp upload post-images" on storage.objects;
create policy "zipp upload post-images" on storage.objects
  for insert to authenticated with check ( bucket_id = 'post-images' );

drop policy if exists "zipp upload avatars" on storage.objects;
create policy "zipp upload avatars" on storage.objects
  for insert to authenticated with check ( bucket_id = 'avatars' );

drop policy if exists "zipp read post-images" on storage.objects;
create policy "zipp read post-images" on storage.objects
  for select using ( bucket_id = 'post-images' );

drop policy if exists "zipp read avatars" on storage.objects;
create policy "zipp read avatars" on storage.objects
  for select using ( bucket_id = 'avatars' );

-- ============================================================================
-- Done.
-- ============================================================================
