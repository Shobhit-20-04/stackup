-- Add user-scoped DELETE policy on public.chat_messages so authenticated learners can safely clear their own conversation history.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'chat_messages'
      and policyname = 'Users can delete their own chat messages'
  ) then
    create policy "Users can delete their own chat messages"
      on public.chat_messages for delete
      to authenticated
      using (auth.uid() = user_id);
  end if;
end $$;
