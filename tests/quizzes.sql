-- Ejecutar después de la migración con el propietario de la base de ensayo.
begin;
do $$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); t uuid:=gen_random_uuid();
 c uuid:=gen_random_uuid(); q uuid:=gen_random_uuid(); v uuid; result jsonb;
 questions jsonb:='{"duracion":30,"preguntas":[{"texto":"A","respuestas":["a","b"],"correcta":0},{"texto":"B","respuestas":["c","d"],"correcta":1}]}';
begin
 insert into auth.users(id,email,raw_user_meta_data)
 select x,x||'@example.invalid','{}'::jsonb from unnest(array[a,b,t]) x;
 update public.profiles set role='teacher' where id=t;
 insert into public.classes(id,title,instructor_id) values(c,'Prueba de cuestionario',t);
 insert into public.subject_enrollments(student_id,class_id) values(a,c);
 perform set_config('request.jwt.claim.sub',t::text,true);
 set local role authenticated;
 insert into public.tasks(id,title,class_id,points,type,data) values(q,'Prueba',c,20,'cuestionario',questions);
 if not exists(select from public.quiz_keys where quiz_id=q and solutions='[0,1]'::jsonb) then raise exception 'Clave inaccesible'; end if;
 select (data->>'revision')::uuid into strict v from public.tasks where id=q;
 begin
   update public.tasks set data='{"preguntas":[]}' where id=q;
   raise exception 'Se aceptó un cuestionario vacío';
 exception when check_violation then null; end;
 update public.tasks set data=questions where id=q;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if exists(select from public.quiz_keys where quiz_id=q) or exists(select from public.tasks where id=q and data::text like '%correcta%') then raise exception 'Solución visible'; end if;
 begin
   insert into public.quiz_attempts(quiz_id,student_id,score,correct_answers,answers_data) values(q,a,100,2,'[]');
   raise exception 'Nota manual aceptada';
 exception when insufficient_privilege then null; end;
 begin perform public.submit_quiz(q,v,'[0,1]'); raise exception 'Versión anterior aceptada'; exception when check_violation then null; end;
 select (data->>'revision')::uuid into strict v from public.tasks where id=q;
 perform set_config('request.jwt.claim.sub',b::text,true);
 begin perform public.submit_quiz(q,v,'[0,1]'); raise exception 'Sin matrícula'; exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',a::text,true);
 begin perform public.submit_quiz(q,v,'[0]'); raise exception 'Longitud'; exception when check_violation then null; end;
 begin perform public.submit_quiz(q,v,'[2,1]'); raise exception 'Índice'; exception when check_violation then null; end;
 begin perform public.submit_quiz(q,v,'["0",1]'); raise exception 'Tipo'; exception when check_violation then null; end;
 result:=public.submit_quiz(q,v,'[0,null]');
 if result->>'score' is distinct from '50' or result->>'correct_answers' is distinct from '1'
    or result#>>'{answers_data,0,isCorrect}' is distinct from 'true'
    or result#>>'{answers_data,1,isCorrect}' is distinct from 'false'
    or result::text like '%correcta%' then raise exception 'Resultado incorrecto'; end if;
 begin perform public.submit_quiz(q,v,'[0,1]'); raise exception 'Doble intento'; exception when unique_violation then null; end;
 if not exists(select from public.quiz_attempts where quiz_id=q and student_id=a and score=50) then raise exception 'Intento no guardado'; end if;
 perform set_config('request.jwt.claim.sub',t::text,true);
 delete from public.quiz_attempts where quiz_id=q;
 if not found then raise exception 'No se pudo habilitar el reintento'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if public.submit_quiz(q,v,'[0,1]')->>'score' is distinct from '100' then raise exception 'Reintento incorrecto'; end if;
 reset role;
 if (select count(*) from public.audit_logs where entity_id=q::text and action='completar_cuestionario')<>2 then raise exception 'Auditoría'; end if;
end $$;
rollback;
