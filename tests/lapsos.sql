begin;
do $$
declare a uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); c uuid:=gen_random_uuid(); g uuid:=gen_random_uuid();
begin
 insert into auth.users(id,email,raw_user_meta_data) select x,x||'@example.invalid','{}'::jsonb from unnest(array[a,t,d]) x;
 update public.profiles set role='teacher' where id=t;
 update public.profiles set role='admin' where id=d;
 insert into public.classes(id,title,instructor_id) values(c,'QA',t);
 insert into public.subject_enrollments(student_id,class_id) values(a,c);
 perform set_config('request.jwt.claim.sub',d::text,true);
 set local role authenticated;
 update public.system_settings set value='{"1er Lapso":true,"2do Lapso":false,"3er Lapso":false}' where key='active_terms';
 if not found then raise exception 'admin bloqueado';end if;
 begin
  update public.system_settings set value='{}' where key='active_terms';
  raise exception 'configuracion incompleta aceptada';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',t::text,true);
 if not aula_private.term_open('1er Lapso') or aula_private.term_open('2do Lapso') or not aula_private.term_open('Revisión') then raise exception 'lectura docente';end if;
 update public.system_settings set value=value where key='active_terms';
 if found then raise exception 'docente cambia lapsos';end if;
 insert into public.grades(id,student_id,class_id,teacher_id,subject,term,score) values(g,a,c,t,'QA','1er Lapso',15);
 begin
  insert into public.grades(student_id,class_id,teacher_id,subject,term,score) values(a,c,t,'QA','2do Lapso',15);
  raise exception 'alta cerrada';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',d::text,true);
 update public.system_settings set value=jsonb_set(value,'{1er Lapso}','false') where key='active_terms';
 perform set_config('request.jwt.claim.sub',t::text,true);
 if aula_private.term_open('Revisión') then raise exception 'revision abierta';end if;
 update public.grades set score=17 where id=g;
 if found then raise exception 'edicion cerrada';end if;
 delete from public.grades where id=g;
 if found then raise exception 'borrado cerrado';end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if exists(select from public.system_settings) then raise exception 'configuracion visible';end if;
 if not exists(select from public.grades where id=g and score=15) then raise exception 'lectura del alumno';end if;
 reset role;
end $$;
rollback;
select 'OK permisos, cierre, lectura y reversión' as resultado;
