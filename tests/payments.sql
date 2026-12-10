begin;
grant usage on schema storage to authenticated;
grant select,insert on storage.objects to authenticated,anon;
set local role anon;
insert into storage.objects(bucket_id,name) values('enrollments','partidas/'||gen_random_uuid()||'.pdf');
do $$
begin
 if exists(select from storage.objects where bucket_id='enrollments') then raise exception 'Lectura pública'; end if;
 begin
  insert into storage.objects(bucket_id,name) values('enrollments','payments/otro.jpg');
  raise exception 'Comprobante anónimo aceptado';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); n int;
begin
 insert into auth.users(id,email,raw_user_meta_data)
 select x,x||'@example.invalid','{}'::jsonb from unnest(array[a,b,d]) x;
 update public.profiles set role='director' where id=d;
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 insert into storage.objects(bucket_id,name,owner_id) values('enrollments','payments/'||a||'/test.jpg',a::text);
 begin
  insert into storage.objects(bucket_id,name,owner_id) values('enrollments','payments/'||b||'/test.jpg',a::text);
  raise exception 'Carga ajena aceptada';
 exception when insufficient_privilege then null; end;
 insert into public.transactions(student_id,amount,concept,status,payment_reference,file_url)
 values(a,5,'Pago','in_review','test','payments/'||a||'/test.jpg');
 if (select count(*) from public.transactions where student_id=a)<>1 then raise exception 'Falta el pago propio'; end if;
 begin
  insert into public.transactions(student_id,amount,concept,status) values(a,-5,'Pago','paid');
  raise exception 'Se aceptó un pago sin revisión';
 exception when insufficient_privilege then null; end;
 update public.transactions set status='paid' where student_id=a;
 get diagnostics n=row_count;
 if n<>0 then raise exception 'Autoaprobación'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select from public.transactions where student_id=a) then raise exception 'Historial ajeno'; end if;
 perform set_config('request.jwt.claim.sub',d::text,true);
 update public.transactions set status='paid',paid_at=now() where student_id=a;
 get diagnostics n=row_count;
 if n<>1 then raise exception 'Falta aprobación administrativa'; end if;
end $$;
rollback;
