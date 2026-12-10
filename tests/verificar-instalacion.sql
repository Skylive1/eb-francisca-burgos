-- Solo lectura. Los conteos de registros pueden variar con la actividad del colegio.
select json_build_object(
'funciones',(select count(*) from pg_proc where pronamespace='public'::regnamespace and proname in ('save_school_class','save_private_wellness_note','submit_quiz') and not has_function_privilege('anon',oid,'execute') and has_function_privilege('authenticated',oid,'execute')),
'claves',(select count(*) from public.quiz_keys),
'respuestas_visibles',(select count(*) from public.tasks where type='cuestionario' and jsonb_path_exists(data::jsonb,'$.preguntas[*].correcta')),
'intentos_previos',(select count(*) from public.quiz_attempts where not graded_on_server),
'pagos',(select count(*) from public.transactions),
'politicas',(select count(*) from pg_policies where policyname in ('private_wellness_review','teacher_keys','quiz_audit_server_only','finance_access','finance_read','finance_update','finance_report','finance_upload','finance_upload_scope','finance_read_files','finance_immutable','finance_keep','enrollment_upload','enrollment_scope','enrollment_update','enrollment_delete')),
'lectura_anon',has_table_privilege('anon','public.quiz_keys','select') or has_table_privilege('anon','public.transactions','select'),
'nota_directa',has_table_privilege('authenticated','public.quiz_attempts','insert') or has_table_privilege('authenticated','public.quiz_attempts','update'),
'archivos_publicos',(select count(*) from storage.buckets where id in ('enrollments','task-submissions') and public)
) as verificacion;
-- Simulación sin exportar identidades. Para las cinco columnas se espera true.
begin read only;
select set_config('request.jwt.claim.sub',(select id::text from public.profiles
 where role in ('student','estudiante') limit 1),true) is not null as perfil;
set local role authenticated;
select auth.uid() is not null as sesion,
 not exists(select from public.quiz_keys) as claves_ocultas,
 not exists(select from public.wellness_reports) as notas_privadas,
 not exists(select from public.transactions where student_id is distinct from auth.uid()) as pagos_aislados,
 not exists(select from storage.objects where bucket_id='enrollments') as adjuntos_privados;
rollback;
