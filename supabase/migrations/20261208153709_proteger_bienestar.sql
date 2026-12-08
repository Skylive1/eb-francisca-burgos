begin;
revoke all on public.wellness_reports,public.transactions,public.qr_access_logs from public,anon;
alter table public.wellness_reports enable row level security;
do $$ declare p record; begin
 for p in select policyname from pg_policies where schemaname='public' and tablename='wellness_reports' loop
 execute format('drop policy %I on public.wellness_reports',p.policyname);end loop;
end $$;
create policy manage_wellness on public.wellness_reports for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy submit_wellness on public.wellness_reports for insert to authenticated with check(student_id=auth.uid() and status='pending' and admin_notes is null);
create policy own_wellness on public.wellness_reports for select to authenticated using(student_id=auth.uid());
create policy payment_review on public.transactions as restrictive for insert to authenticated with check(aula_private.admin() or (student_id=auth.uid() and status='in_review' and paid_at is null));
notify pgrst,'reload schema';
commit;