begin;
alter table public.transactions enable row level security;
revoke all on public.transactions from public, anon, authenticated;
grant select,insert,update on public.transactions to authenticated;

-- Las reglas restrictivas también limitan políticas permisivas heredadas.
create policy finance_access on public.transactions for all to authenticated
 using (aula_private.admin() or student_id=auth.uid())
 with check (aula_private.admin() or student_id=auth.uid());
create policy finance_read on public.transactions as restrictive for select to authenticated
 using (aula_private.admin() or (student_id=auth.uid() and aula_private.role_name() in ('student','estudiante')));
create policy finance_update on public.transactions as restrictive for update to authenticated
 using (aula_private.admin()) with check (aula_private.admin());
create policy finance_report on public.transactions as restrictive for insert to authenticated
 with check (aula_private.admin() or (
   student_id=auth.uid() and aula_private.role_name() in ('student','estudiante')
   and status='in_review' and paid_at is null and amount>0 and amount<10000000000000 and amount=round(amount,2)
   and length(trim(payment_reference))>0 and length(trim(concept))>0
   and file_url ~ ('^payments/'||auth.uid()::text||'/[a-zA-Z0-9_-]+[.](png|jpg|jpeg)$')
 ));

create policy finance_upload on storage.objects for insert to authenticated
 with check (bucket_id='enrollments' and owner_id=auth.uid()::text and
 name ~ ('^payments/'||auth.uid()::text||'/[a-zA-Z0-9_-]+[.](png|jpg|jpeg)$'));
create policy finance_upload_scope on storage.objects as restrictive for insert to public
 with check (bucket_id<>'enrollments' or name not like 'payments/%' or
 (auth.uid() is not null and owner_id=auth.uid()::text and
 name ~ ('^payments/'||auth.uid()::text||'/[a-zA-Z0-9_-]+[.](png|jpg|jpeg)$')));
create policy finance_read_files on storage.objects for select to authenticated
 using (bucket_id='enrollments' and aula_private.admin());
create policy finance_immutable on storage.objects as restrictive for update to public
 using (bucket_id<>'enrollments' or name not like 'payments/%')
 with check (bucket_id<>'enrollments' or name not like 'payments/%');
create policy finance_keep on storage.objects as restrictive for delete to public
 using (bucket_id<>'enrollments' or name not like 'payments/%');
-- El formulario público usa nombres aleatorios. Solo admite altas, sin
-- listar, reemplazar ni descargar los documentos privados de otras familias.
create policy enrollment_upload on storage.objects for insert to anon,authenticated
 with check (bucket_id='enrollments' and
 name ~ '^(cupos|partidas|pagos)/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](pdf|jpeg|png|webp)$');
create policy enrollment_scope on storage.objects as restrictive for insert to anon,authenticated
 with check (bucket_id<>'enrollments' or name like 'payments/%' or
 name ~ '^(cupos|partidas|pagos)/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}[.](pdf|jpeg|png|webp)$');
create policy enrollment_update on storage.objects as restrictive for update to public
 using (bucket_id<>'enrollments' or aula_private.file_access(bucket_id,name,owner_id,true))
 with check (bucket_id<>'enrollments' or aula_private.file_access(bucket_id,name,owner_id,true));
create policy enrollment_delete on storage.objects as restrictive for delete to public
 using (bucket_id<>'enrollments' or aula_private.file_access(bucket_id,name,owner_id,true));
notify pgrst,'reload schema';
commit;
