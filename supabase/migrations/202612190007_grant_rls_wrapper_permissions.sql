-- UNI-CO STORE: explicitly grant execute on invoker wrappers used by RLS.
grant execute on function public.has_store_role(uuid, public.store_member_role[]) to anon, authenticated;
grant execute on function public.is_conversation_participant(uuid) to anon, authenticated;
grant execute on function public.has_public_share_for_product(uuid) to anon, authenticated;
grant execute on function public.can_read_product_share(uuid, uuid) to anon, authenticated;
grant execute on function public.has_public_shared_product_from_store(uuid) to anon, authenticated;
