begin;
set local lock_timeout='5s';
alter table public.system_settings enable row level security;
revoke all on public.system_settings from public,anon,authenticated;
grant select,update(value) on public.system_settings to authenticated;
insert into public.system_settings(key,value)
values ('active_terms','{"1er Lapso":true,"2do Lapso":true,"3er Lapso":true}')
on conflict(key) do nothing;

create policy school_terms_read on public.system_settings for select to authenticated
using (key='active_terms' and aula_private.role_name() in ('admin','director','teacher','profesor'));
create policy school_terms_edit on public.system_settings for update to authenticated
using (key='active_terms' and aula_private.admin())
with check (key='active_terms' and aula_private.admin() and value is not null
 and jsonb_typeof(value->'1er Lapso')='boolean'
 and jsonb_typeof(value->'2do Lapso')='boolean'
 and jsonb_typeof(value->'3er Lapso')='boolean'
 and (value - '1er Lapso' - '2do Lapso' - '3er Lapso')='{}'::jsonb);

create function aula_private.term_open(period_name text) returns boolean
language sql stable security invoker set search_path='' as $$
 select aula_private.admin() or exists (
  select from public.system_settings where key='active_terms' and
  case when period_name='Revisión' then value @> '{"1er Lapso":true}' or value @> '{"2do Lapso":true}' or value @> '{"3er Lapso":true}'
       when period_name in ('1er Lapso','2do Lapso','3er Lapso') then value->period_name='true'::jsonb
       else false end
 )
$$;
revoke all on function aula_private.term_open(text) from public,anon;
grant execute on function aula_private.term_open(text) to authenticated;
create policy school_term_insert on public.grades as restrictive for insert to authenticated
with check (aula_private.term_open(term));
create policy school_term_update on public.grades as restrictive for update to authenticated
using (aula_private.term_open(term)) with check (aula_private.term_open(term));
create policy school_term_delete on public.grades as restrictive for delete to authenticated
using (aula_private.term_open(term));
commit;
