-- Replaces the ordered dhikr list of one category in a single transaction.
-- Called by PUT /api/admin/zikir/categories/:id/items

create or replace function public.zikir_set_category_items(
  p_category_id text,
  p_item_ids text[]
) returns void language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.zikir_categories where id = p_category_id) then
    raise exception 'category_not_found' using errcode = 'P0002';
  end if;

  delete from public.zikir_category_items where category_id = p_category_id;

  insert into public.zikir_category_items (category_id, item_id, sort_order)
  select p_category_id, t.item_id, t.ord::int
  from unnest(p_item_ids) with ordinality as t(item_id, ord);
end $$;

revoke execute on function public.zikir_set_category_items(text, text[])
  from public, anon, authenticated;
grant execute on function public.zikir_set_category_items(text, text[])
  to service_role;
