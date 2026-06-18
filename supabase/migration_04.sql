-- ============================================================================
-- Zipp — migration 04
-- Cosmetics are now collectible: you keep every color/border you buy and choose
-- which is active per group. Adds active_* columns and stops buy_shop_item from
-- dropping previously-owned items in a group.
-- Run this whole file once in the Supabase SQL Editor. Safe to re-run.
-- ============================================================================

-- ---- which cosmetic is active in each group --------------------------------
alter table public.users add column if not exists active_uname   text;
alter table public.users add column if not exists active_border  text;
alter table public.users add column if not exists active_pborder text;

-- ---- buy: keep everything, set the new item active -------------------------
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
    when 'pborder_blue' then 6 when 'pborder_pink' then 6 when 'pborder_green' then 6
    when 'pborder_custom' then 18
    else null end;
  if v_cost is null then raise exception 'Unknown item'; end if;

  select shop_items into v_items from public.users where id = v_uid;
  if v_items ? p_item then raise exception 'Already owned'; end if;

  v_avail := public.available_cred(v_uid);
  if v_avail < v_cost then raise exception 'Insufficient Cred'; end if;

  -- keep all previously-owned items; the new purchase becomes the active one
  update public.users set
    shop_items     = v_items || to_jsonb(p_item),
    cred           = cred - v_cost,
    active_uname   = case when p_item like 'uname_%'   then p_item else active_uname   end,
    active_border  = case when p_item like 'border_%'  then p_item else active_border  end,
    active_pborder = case when p_item like 'pborder_%' then p_item else active_pborder end
    where id = v_uid;
  insert into public.shop_purchases(user_id, item_id, cred_spent) values (v_uid, p_item, v_cost);
end; $$;

grant execute on function public.buy_shop_item(text) to authenticated;

-- ============================================================================
-- Done.
-- ============================================================================
