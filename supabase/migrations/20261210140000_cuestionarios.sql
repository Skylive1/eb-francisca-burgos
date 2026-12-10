-- Requiere proteger_aula y el cliente descrito en docs/CUESTIONARIOS.md.
begin;
set local lock_timeout='5s';
lock table public.tasks, public.quiz_attempts in share row exclusive mode;

-- La clave se guarda antes de que la fila de tasks pueda verse por REST o Realtime.
create table public.quiz_keys (
 quiz_id uuid primary key references public.tasks(id) on delete cascade deferrable initially deferred,
 revision uuid not null,
 solutions jsonb not null
);
alter table public.quiz_keys enable row level security;
revoke all on public.quiz_keys from public,anon,authenticated;
grant select on public.quiz_keys to authenticated;
create policy teacher_keys on public.quiz_keys for select to authenticated using (
 exists(select from public.tasks t where t.id=quiz_id and t.type='cuestionario'
   and t.data->>'revision'=quiz_keys.revision::text and aula_private.teaches(t.class_id))
);

create function aula_private.split_quiz() returns trigger
language plpgsql security definer set search_path='' as $$
declare
 q jsonb; questions jsonb:='[]'; solutions jsonb:='[]'; v uuid:=gen_random_uuid();
begin
 if tg_op='UPDATE' and old.type='cuestionario' and
    (new.id<>old.id or new.type is distinct from old.type) then
   raise check_violation using message='Crea otra actividad para cambiar el tipo del cuestionario.';
 end if;
 if new.type is distinct from 'cuestionario' then return new; end if;
 if tg_op='UPDATE' and old.type='cuestionario' and new.data is not distinct from old.data
    and exists(select from public.quiz_keys k where k.quiz_id=old.id and k.revision::text=old.data->>'revision') then
   return new;
 end if;
 if jsonb_typeof(new.data->'preguntas') is distinct from 'array' or new.data->'preguntas'='[]' then
   raise check_violation using message='Faltan preguntas en el cuestionario '||new.id;
 end if;
 for q in select value from jsonb_array_elements(new.data->'preguntas') loop
   if jsonb_typeof(q->'texto') is distinct from 'string' or q->>'texto' !~ '[^[:space:]]'
      or jsonb_typeof(q->'respuestas') is distinct from 'array'
      or jsonb_array_length(q->'respuestas')<2
      or exists(select from jsonb_array_elements(q->'respuestas') r
                where jsonb_typeof(r)<>'string' or r#>>'{}' !~ '[^[:space:]]')
      or jsonb_typeof(q->'correcta') is distinct from 'number'
      or q->>'correcta' !~ '^[0-9]+$'
      or (q->>'correcta')::numeric>=jsonb_array_length(q->'respuestas') then
     raise check_violation using message='Revisa el enunciado, las opciones y la solución del cuestionario '||new.id;
   end if;
   questions:=questions||jsonb_build_array(q-'correcta');
   solutions:=solutions||jsonb_build_array(q->'correcta');
 end loop;
 if tg_op='INSERT' then
   -- Un INSERT con ON CONFLICT no debe sobrescribir la clave de otra tarea.
   insert into public.quiz_keys values(new.id,v,solutions);
 else
   insert into public.quiz_keys values(new.id,v,solutions)
   on conflict(quiz_id) do update set revision=excluded.revision,solutions=excluded.solutions;
 end if;
 new.data:=new.data||jsonb_build_object('revision',v,'preguntas',questions);
 return new;
end $$;
revoke all on function aula_private.split_quiz() from public,anon,authenticated;
create trigger split_quiz before insert or update of data,type,id on public.tasks
 for each row execute function aula_private.split_quiz();

-- La migración completa se revierte si una clave antigua no es válida.
update public.tasks set data=data where type='cuestionario';
set constraints all immediate;

-- Conservar los intentos históricos. Nunca recalificar con una versión posterior.
alter table public.quiz_attempts add column graded_on_server boolean not null default false;
drop policy attempt on public.quiz_attempts;
revoke insert,update on public.quiz_attempts from public,anon,authenticated;
create policy quiz_audit_server_only on public.audit_logs as restrictive for insert to authenticated
 with check(action is distinct from 'completar_cuestionario');

-- El índice único existente impide intentos simultáneos. Fallar si falta en esta instalación.
do $$
begin
 if not exists(select from pg_index i where i.indrelid='public.quiz_attempts'::regclass
   and i.indisunique and i.indisvalid and i.indpred is null and i.indexprs is null
   and i.indnkeyatts=2 and (select count(*) from pg_attribute a
     where a.attrelid=i.indrelid and a.attnum in (i.indkey[0],i.indkey[1])
       and a.attname in ('quiz_id','student_id'))=2) then
   create unique index quiz_attempt_one_per_student on public.quiz_attempts(quiz_id,student_id);
 end if;
end $$;

create function aula_private.submit_quiz(p_quiz uuid,p_revision uuid,p_choices jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 student uuid:=auth.uid(); task public.tasks%rowtype; solutions jsonb;
 q jsonb; choice jsonb; correct boolean; hits integer:=0; n integer; details jsonb:='[]'; result jsonb;
begin
 select * into task from public.tasks t where t.id=p_quiz and t.type='cuestionario'
   and aula_private.enrolled(t.class_id,student) for share;
 if not found or student is null then raise insufficient_privilege using message='Cuestionario no disponible.'; end if;
 select k.solutions into solutions from public.quiz_keys k where k.quiz_id=p_quiz and k.revision=p_revision;
 if not found or task.data->>'revision' is distinct from p_revision::text then
   raise check_violation using message='El cuestionario cambió. Vuelve a abrirlo.';
 end if;
 n:=jsonb_array_length(solutions);
 if jsonb_typeof(p_choices) is distinct from 'array' or jsonb_array_length(p_choices)<>n then
   raise check_violation using message='Cantidad de respuestas inválida.';
 end if;
 for i in 0..n-1 loop
   q:=task.data->'preguntas'->i;
   choice:=p_choices->i;
   if choice<>'null' and (jsonb_typeof(choice)<>'number' or choice::text !~ '^[0-9]+$'
      or choice::text::numeric>=jsonb_array_length(q->'respuestas')) then
     raise check_violation using message='Opción inválida.';
   end if;
   correct:=choice=solutions->i;
   if correct then hits:=hits+1; end if;
   details:=details||jsonb_build_array(jsonb_build_object('texto',q->'texto','respuestas',q->'respuestas',
     'userChoice',choice,'isCorrect',correct));
 end loop;
 insert into public.quiz_attempts as a(quiz_id,student_id,score,correct_answers,answers_data,graded_on_server)
 values(p_quiz,student,round(100.0*hits/n)::integer,hits,details,true)
 returning to_jsonb(a) into result;
 insert into public.audit_logs(user_id,user_role,action,entity,entity_id,details)
 values(student,aula_private.role_name(),'completar_cuestionario','quiz_attempts',p_quiz::text,
   jsonb_build_object('summary','Completó '||task.title||' ('||(result->>'score')||'%)','revision',p_revision));
 return result;
end $$;

create function public.submit_quiz(p_quiz uuid,p_revision uuid,p_choices jsonb) returns jsonb
language sql security invoker set search_path='' as $$
 select aula_private.submit_quiz(p_quiz,p_revision,p_choices)
$$;
revoke all on function aula_private.submit_quiz(uuid,uuid,jsonb),public.submit_quiz(uuid,uuid,jsonb) from public,anon;
grant execute on function aula_private.submit_quiz(uuid,uuid,jsonb),public.submit_quiz(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
