-- Aplicar en una transacción. Sustituye únicamente las políticas de las tablas indicadas.
begin;
set local lock_timeout='5s';
create schema if not exists aula_private;
revoke all on schema aula_private from public,anon,authenticated;
grant usage on schema aula_private to authenticated;
revoke execute on function public.delete_user(uuid) from public,anon,authenticated;
revoke execute on function public.confirm_user_on_signup(),public.handle_new_user() from public,anon,authenticated;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name,role,email,id_card)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name','Usuario'),'student',new.email,'') on conflict(id) do nothing;
 return new;
end $$;

create function aula_private.role_name() returns text language sql stable security definer set search_path='' as $$
 select role from public.profiles where id=auth.uid()
$$;
create function aula_private.admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(aula_private.role_name() in ('admin','director'),false)
$$;
create function aula_private.teaches(c uuid) returns boolean language sql stable security definer set search_path='' as $$
 select aula_private.admin() or (aula_private.role_name() in ('teacher','profesor') and exists(select from public.classes where id=c and instructor_id=auth.uid()))
$$;
create function aula_private.enrolled(c uuid,u uuid default auth.uid()) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.subject_enrollments e join public.profiles p on p.id=e.student_id where e.student_id=u and e.class_id=c and p.role in ('student','estudiante'))
$$;
create function aula_private.visible_profile(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select u=auth.uid() or aula_private.admin() or exists(
 select from public.subject_enrollments e join public.classes c on c.id=e.class_id
 where (e.student_id=u and c.instructor_id=auth.uid() and aula_private.role_name() in ('teacher','profesor'))
 or (e.student_id=auth.uid() and c.instructor_id=u))
$$;
-- El rol y los datos institucionales solo los modifica la administración.
create function aula_private.guard_profile() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user='authenticated' and not aula_private.admin() and
 (to_jsonb(new)-array['avatar_url','updated_at','xp','level']) is distinct from
 (to_jsonb(old)-array['avatar_url','updated_at','xp','level'])
 then raise insufficient_privilege using message='Solo puede editar su foto';end if;
 if current_user='authenticated' and new.email is distinct from old.email then raise insufficient_privilege using message='Cambie el correo mediante Auth';end if;
 return new;
end $$;
create trigger protect_profile before update on public.profiles for each row execute function aula_private.guard_profile();

do $$
declare n text; p record;
begin
 foreach n in array array['profiles','notifications','profile_requests','classes','subject_enrollments','lessons','materials','tasks','grades','task_submissions','quiz_attempts','student_class_access','student_item_views','audit_logs','classroom_reports','admissions','enrollments'] loop
  execute format('alter table public.%I enable row level security',n);
  execute format('revoke all on public.%I from public,anon,authenticated',n);
  execute format('grant select,insert,update,delete on public.%I to authenticated',n);
  for p in select policyname from pg_policies where schemaname='public' and tablename=n loop
   execute format('drop policy %I on public.%I',p.policyname,n);
  end loop;
 end loop;
end $$;
create policy profile_read on public.profiles for select to authenticated using(aula_private.visible_profile(id));
create policy profile_edit on public.profiles for update to authenticated using(id=auth.uid() or aula_private.admin()) with check(id=auth.uid() or aula_private.admin());
create policy profile_add on public.profiles for insert to authenticated with check(aula_private.admin());
create policy profile_delete on public.profiles for delete to authenticated using(aula_private.admin() and id<>auth.uid());
grant insert on public.admissions,public.enrollments to anon;
create policy intake on public.admissions for insert to anon,authenticated with check(true);
create policy intake on public.enrollments for insert to anon,authenticated with check(status='pending');
create policy manage on public.admissions for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy manage on public.enrollments for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy manage on public.classes for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy view_class on public.classes for select to authenticated using(aula_private.teaches(id) or aula_private.enrolled(id));
create policy manage on public.subject_enrollments for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy roster on public.subject_enrollments for select to authenticated using(student_id=auth.uid() or aula_private.teaches(class_id));
create policy manage on public.lessons for all to authenticated using(aula_private.teaches(class_id)) with check(aula_private.teaches(class_id));
create policy study on public.lessons for select to authenticated using(aula_private.enrolled(class_id));
create policy manage on public.materials for all to authenticated using(exists(select from public.lessons l where l.id=lesson_id and aula_private.teaches(l.class_id))) with check(exists(select from public.lessons l where l.id=lesson_id and aula_private.teaches(l.class_id)));
create policy study on public.materials for select to authenticated using(exists(select from public.lessons l where l.id=lesson_id and aula_private.enrolled(l.class_id)));
create policy manage on public.tasks for all to authenticated using(aula_private.teaches(class_id)) with check(aula_private.teaches(class_id) and (lesson_id is null or exists(select from public.lessons l where l.id=tasks.lesson_id and l.class_id=tasks.class_id)));
create policy study on public.tasks for select to authenticated using(aula_private.enrolled(class_id));
create policy manage on public.grades for all to authenticated using(aula_private.teaches(class_id)) with check(aula_private.admin() or (aula_private.teaches(class_id) and teacher_id=auth.uid() and aula_private.enrolled(class_id,student_id)));
create policy own on public.grades for select to authenticated using(student_id=auth.uid());
create policy reports on public.classroom_reports for all to authenticated using(aula_private.teaches(class_id)) with check(aula_private.teaches(class_id));
create policy own on public.classroom_reports for select to authenticated using(student_id=auth.uid());
create policy report on public.classroom_reports for insert to authenticated with check(student_id=auth.uid() and aula_private.enrolled(class_id));
create policy own on public.notifications for select to authenticated using(user_id=auth.uid() or aula_private.admin());
revoke update on public.notifications from authenticated;
grant update(read) on public.notifications to authenticated;
create policy mark_read on public.notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy send on public.notifications for insert to authenticated with check(aula_private.admin());
create policy review on public.audit_logs for select to authenticated using(aula_private.admin());
create policy log on public.audit_logs for insert to authenticated with check(user_id=auth.uid() and user_role=aula_private.role_name() and action not in ('calificar_entrega','aprobar_reporte_cuenta','rechazar_reporte_cuenta'));
create policy review on public.profile_requests for select to authenticated using(user_id=auth.uid() or aula_private.admin());
create policy request on public.profile_requests for insert to authenticated with check(user_id=auth.uid() and status='pending' and field_name in ('email','password') and length(btrim(new_value::jsonb->>'reason')) between 1 and 300 and length(btrim(new_value::jsonb->>'value'))>0);
create policy read_access on public.student_class_access for select to authenticated using(student_id=auth.uid() or aula_private.teaches(class_id));
create policy read_views on public.student_item_views for select to authenticated using(student_id=auth.uid() or aula_private.teaches(class_id));
create policy read_work on public.task_submissions for select to authenticated using(student_id=auth.uid() or exists(select from public.tasks t where t.id=task_id and aula_private.teaches(t.class_id)));
create policy submit on public.task_submissions for insert to authenticated with check(student_id=auth.uid() and score is null and feedback is null and status='entregado' and exists(select from public.tasks t where t.id=task_id and t.type is distinct from 'cuestionario' and aula_private.enrolled(t.class_id)));
create policy withdraw on public.task_submissions for delete to authenticated using((student_id=auth.uid() and score is null) or exists(select from public.tasks t where t.id=task_id and aula_private.teaches(t.class_id)));
revoke update on public.task_submissions from authenticated;
grant update(score,feedback,status) on public.task_submissions to authenticated;
create policy grade_work on public.task_submissions for update to authenticated using(exists(select from public.tasks t where t.id=task_id and aula_private.teaches(t.class_id))) with check(exists(select from public.tasks t where t.id=task_id and aula_private.teaches(t.class_id)));
create policy read_quiz on public.quiz_attempts for select to authenticated using(student_id=auth.uid() or exists(select from public.tasks t where t.id=quiz_id and aula_private.teaches(t.class_id)));
create policy attempt on public.quiz_attempts for insert to authenticated with check(student_id=auth.uid() and score between 0 and 100 and exists(select from public.tasks t where t.id=quiz_id and t.type='cuestionario' and aula_private.enrolled(t.class_id)));
create policy retry on public.quiz_attempts for delete to authenticated using(exists(select from public.tasks t where t.id=quiz_id and aula_private.teaches(t.class_id)));
create or replace function public.record_student_class_access(p_class_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not aula_private.enrolled(p_class_id) then raise insufficient_privilege;end if;
 insert into public.student_class_access(student_id,class_id,first_access_at,last_access_at,access_count)
 values(auth.uid(),p_class_id,now(),now(),1) on conflict(student_id,class_id) do update set last_access_at=now(),access_count=public.student_class_access.access_count+1;
end $$;
create or replace function public.record_student_item_view(p_class_id uuid,p_item_id uuid,p_item_type text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not aula_private.enrolled(p_class_id) or not (
 (p_item_type='material' and exists(select from public.materials m join public.lessons l on l.id=m.lesson_id where m.id=p_item_id and l.class_id=p_class_id))
 or exists(select from public.tasks t where t.id=p_item_id and t.class_id=p_class_id and p_item_type=case when t.type='cuestionario' then 'cuestionario' else 'tarea' end))
 then raise insufficient_privilege;end if;
 insert into public.student_item_views(student_id,class_id,item_id,item_type,first_viewed_at,last_viewed_at,view_count)
 values(auth.uid(),p_class_id,p_item_id,p_item_type,now(),now(),1) on conflict(student_id,item_id,item_type) do update set last_viewed_at=now(),view_count=public.student_item_views.view_count+1;
end $$;
revoke execute on function public.record_student_class_access(uuid),public.record_student_item_view(uuid,uuid,text) from public,anon;
grant execute on function public.record_student_class_access(uuid),public.record_student_item_view(uuid,uuid,text) to authenticated;

create function aula_private.grade_notice() returns trigger language plpgsql security definer set search_path='' as $$
declare t public.tasks%rowtype;
begin
 select * into strict t from public.tasks where id=new.task_id;
 if new.score is null or new.score not between 0 and coalesce(t.points,20) or new.status is distinct from 'calificado' then raise check_violation using message='Calificación fuera del rango de la tarea';end if;
 if (old.score,old.feedback,old.status) is not distinct from (new.score,new.feedback,new.status) then return new;end if;
 insert into public.notifications(user_id,title,message,type,link) values(new.student_id,'Tarea calificada · '||t.title,format('%s/%s puntos. %s',new.score,coalesce(t.points,20),coalesce(new.feedback,'')),'grade','aula-virtual');
 insert into public.audit_logs(user_id,user_role,action,entity,entity_id,details) values(auth.uid(),aula_private.role_name(),'calificar_entrega','task_submissions',new.id::text,jsonb_build_object('summary','Calificación guardada en '||t.title));
 return new;
end $$;
create trigger grade_notice after update of score,feedback,status on public.task_submissions for each row execute function aula_private.grade_notice();

-- La marca en app_metadata solo se escribe desde la API administrativa de Auth.
-- Si falla cualquier paso, Auth revierte también el cambio de credencial.
create function aula_private.resolve_request(r uuid,actor uuid,accepted boolean) returns void language plpgsql security definer set search_path='' as $$
declare q public.profile_requests%rowtype; ar text;
begin
 select role into ar from public.profiles where id=actor and role in ('admin','director');
 if ar is null then raise insufficient_privilege;end if;
 update public.profile_requests set status=case when accepted then 'approved' else 'rejected' end where id=r and status='pending' returning * into strict q;
 insert into public.notifications(user_id,title,message,type) values(q.user_id,'Solicitud de cuenta',case when not accepted then 'Tu solicitud fue rechazada.' when q.field_name='email' then 'Se actualizó tu correo de acceso.' else 'Se actualizó tu contraseña. Recíbela por el canal acordado con administración.' end,'profile_update');
 insert into public.audit_logs(user_id,user_role,action,entity,entity_id,details) values(actor,ar,case when accepted then 'aprobar_reporte_cuenta' else 'rechazar_reporte_cuenta' end,'profile_requests',r::text,jsonb_build_object('summary','Solicitud de '||q.field_name));
end $$;
create function public.reject_school_request(request_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin perform aula_private.resolve_request(request_id,auth.uid(),false);end $$;
revoke execute on function public.reject_school_request(uuid) from public,anon;
grant execute on function public.reject_school_request(uuid) to authenticated;
create function aula_private.sync_auth() returns trigger language plpgsql security definer set search_path='' as $$
declare r uuid; q public.profile_requests%rowtype;
begin
 if new.email is distinct from old.email then
  update public.profiles set email=new.email,updated_at=now() where id=new.id;
 end if;
 if new.raw_app_meta_data->>'school_request' is distinct from old.raw_app_meta_data->>'school_request' and new.raw_app_meta_data->>'school_request' is not null then
  r:=(new.raw_app_meta_data->>'school_request')::uuid;
  select * into strict q from public.profile_requests where id=r and user_id=new.id and status='pending' for update;
  if q.field_name='email' then
   select email into new.email from auth.users where id=new.id;
   if lower(new.email) is distinct from lower(btrim(q.new_value::jsonb->>'value')) then raise exception 'Correo diferente al solicitado';end if;
   update public.profiles set email=new.email,updated_at=now() where id=new.id;
  elsif q.field_name='password' then
   -- La función de servidor exige una contraseña válida en la misma llamada administrativa.
   if not exists(select from auth.users where id=new.id and encrypted_password is not null) then raise exception 'Falta contraseña';end if;
  else raise exception 'Tipo no permitido';end if;
  perform aula_private.resolve_request(r,(new.raw_app_meta_data->>'school_actor')::uuid,true);
 end if;
 return new;
end $$;
create constraint trigger sync_school_account after update on auth.users deferrable initially deferred for each row execute function aula_private.sync_auth();

-- Protección del acceso por cédula. La función solo admite llamadas del servidor.
create table aula_private.login_limits(key_hash text primary key,started timestamptz not null,attempts int not null);
alter table aula_private.login_limits enable row level security;
revoke all on aula_private.login_limits from public,anon,authenticated;
create function public.school_login_allowed(key_hash text) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from aula_private.login_limits where started<now()-interval '15 minutes';
 insert into aula_private.login_limits as lim values($1,now(),1) on conflict on constraint login_limits_pkey do update set attempts=lim.attempts+1 returning attempts into n;
 return n<=12;
end $$;
revoke execute on function public.school_login_allowed(text) from public,anon,authenticated;
grant execute on function public.school_login_allowed(text) to service_role;
revoke execute on all functions in schema aula_private from public,anon,authenticated;
grant execute on function aula_private.role_name(),aula_private.admin(),aula_private.teaches(uuid),aula_private.enrolled(uuid,uuid),aula_private.visible_profile(uuid) to authenticated;
create index if not exists aula_enrollment_class on public.subject_enrollments(class_id,student_id);
create index if not exists aula_notice_user on public.notifications(user_id,read);
create index if not exists aula_teacher on public.classes(instructor_id);
-- Las políticas restrictivas se combinan con las reglas previas de Storage.
update storage.buckets set public=false where id in ('enrollments','task-submissions');
create function aula_private.file_access(bucket text,path text,owner_key text,writing boolean) returns boolean language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then return false;end if;
 if bucket='enrollments' then return aula_private.admin();end if;
 if writing then return exists(select from public.tasks t where t.id::text=split_part(path,'/',1) and aula_private.enrolled(t.class_id));end if;
 return aula_private.admin() or owner_key=auth.uid()::text or exists(select from public.tasks t where t.id::text=split_part(path,'/',1) and aula_private.teaches(t.class_id));
end $$;
grant execute on function aula_private.file_access(text,text,text,boolean) to anon,authenticated;
create policy private_school_files on storage.objects as restrictive for select to public using(
 bucket_id not in ('enrollments','task-submissions') or aula_private.file_access(bucket_id,name,owner_id,false));
create policy upload_work on storage.objects for insert to authenticated with check(bucket_id='task-submissions' and owner_id=auth.uid()::text and exists(select from public.tasks t where t.id::text=split_part(name,'/',1) and aula_private.enrolled(t.class_id)));
create policy limit_school_upload on storage.objects as restrictive for insert to public with check(
 bucket_id<>'task-submissions' or aula_private.file_access(bucket_id,name,owner_id,true));
notify pgrst,'reload schema';
commit;