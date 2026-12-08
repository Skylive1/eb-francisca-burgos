begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); r uuid:=gen_random_uuid(); i int;
begin
 if exists(select from storage.buckets where id in ('enrollments','task-submissions') and public) then raise exception 'Archivos públicos';end if;
 insert into auth.users(id,email,raw_user_meta_data) select x,x||'@example.invalid','{}'::jsonb from unnest(array[a,b,d]) x;
 update public.profiles set role='admin' where id=d;
 for i in 1..13 loop
  if public.school_login_allowed(a::text) is distinct from (i<=12) then raise exception 'Límite de intentos';end if;
 end loop;
 perform set_config('request.jwt.claim.sub',a::text,true);
 set local role authenticated;
 insert into public.wellness_reports(student_id,topic,message,status,is_anonymous,priority) values(a,'Prueba','Prueba','pending',false,'normal');
 begin
  insert into public.profile_requests(user_id,field_name,new_value,status) values(a,'password','{"value":"prueba","reason":"   "}','pending');
  raise exception 'Razón vacía permitida';
 exception when insufficient_privilege then null;end;
 insert into public.profile_requests(id,user_id,field_name,new_value,status) values(r,a,'password','{"value":"prueba","reason":"Prueba"}','pending');
 begin perform public.reject_school_request(r);raise exception 'Rechazo no autorizado';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select from public.wellness_reports where student_id=a) then raise exception 'Bienestar ajeno visible';end if;
 perform set_config('request.jwt.claim.sub',d::text,true);
 if not exists(select from public.wellness_reports where student_id=a) then raise exception 'Falta acceso administrativo';end if;
 reset role;
 update auth.users set encrypted_password='synthetic-test-only',raw_app_meta_data=jsonb_build_object('school_actor',d,'school_request',r) where id=a;
 set constraints all immediate;
 if not exists(select from public.profile_requests where id=r and status='approved') or not exists(select from public.notifications where user_id=a) or not exists(select from public.audit_logs where entity_id=r::text) then raise exception 'Cambio de clave incompleto';end if;
 perform set_config('request.jwt.claim.sub','',true);
 perform set_config('request.jwt.claims','{}',true);
 set local role anon;
 insert into public.admissions(parent_name,email,phone,student_name,grade,message) values('Prueba','prueba@example.invalid','000','Prueba','1','Prueba');
 if exists(select from storage.objects where bucket_id in ('enrollments','task-submissions')) then raise exception 'Archivos privados visibles';end if;
 reset role;
end $$;
rollback;
select 'OK bienestar, razón, permisos, contraseña, auditoría, límite, admisiones y archivos. Prueba revertida' as resultado;