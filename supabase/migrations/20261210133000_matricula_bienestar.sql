begin;
-- Las notas internas comparten fila con el mensaje. Solo administración necesita leerla.
-- El buzón inserta sin solicitar la fila de vuelta.
drop policy if exists own_wellness on public.wellness_reports;
create policy private_wellness_review on public.wellness_reports as restrictive
 for select to authenticated using (aula_private.admin());

-- Una operación por materia. Se modifica solo la diferencia indicada en el editor.
create or replace function public.save_school_class(
 p_id uuid, p_title text, p_instructor uuid, p_description text, p_color text,
 p_before uuid[], p_after uuid[]
) returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if not coalesce(aula_private.admin(),false) then raise insufficient_privilege; end if;
 if nullif(trim(p_title),'') is null or p_before is null or p_after is null
    or array_position(p_before,null) is not null or array_position(p_after,null) is not null
    or not exists(select from public.profiles where id=p_instructor and role in ('teacher','profesor'))
 then raise exception 'Datos de materia inválidos'; end if;
 if p_id is null then
   if cardinality(p_before)>0 then raise exception 'Matrícula inicial inválida'; end if;
   insert into public.classes(title,instructor_id,description,color_bg)
    values(trim(p_title),p_instructor,p_description,p_color) returning id into strict v_id;
 else
   update public.classes set title=trim(p_title),instructor_id=p_instructor,
    description=p_description,color_bg=p_color where id=p_id returning id into strict v_id;
 end if;
 if exists(select from unnest(p_after) as a(s) where not (s=any(p_before))
    and not exists(select from public.profiles where id=s and role in ('student','estudiante')))
 then raise exception 'Comprueba los estudiantes seleccionados'; end if;
 insert into public.subject_enrollments(class_id,student_id)
 select distinct v_id,s from unnest(p_after) as a(s) where not (s=any(p_before))
 and not exists(select from public.subject_enrollments where class_id=v_id and student_id=s);
 delete from public.subject_enrollments where class_id=v_id and student_id=any(p_before)
 and not (student_id=any(p_after));
 return v_id;
end $$;
revoke all on function public.save_school_class(uuid,text,uuid,text,text,uuid[],uuid[]) from public,anon;
grant execute on function public.save_school_class(uuid,text,uuid,text,text,uuid[],uuid[]) to authenticated;
-- No se guarda ninguna nota hasta que exista la política de lectura privada.
create or replace function public.save_private_wellness_note(p_id text,p_note text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not coalesce(aula_private.admin(),false) then raise insufficient_privilege; end if;
 if nullif(trim(p_note),'') is null then raise exception 'Nota vacía'; end if;
 update public.wellness_reports set admin_notes=trim(p_note),
   status=case when status='pending' then 'in_progress' else status end where id::text=p_id;
 if not found then raise exception 'Reporte no disponible'; end if;
end $$;
revoke all on function public.save_private_wellness_note(text,text) from public,anon;
grant execute on function public.save_private_wellness_note(text,text) to authenticated;
notify pgrst,'reload schema';
commit;