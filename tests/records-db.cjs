// Isolated, disposable PostgreSQL. Never run this fixture against a school database.
// Set PGLITE_MODULE to a locally installed @electric-sql/pglite if it isn't on NODE_PATH.
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const db=new PGlite();
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const call=(before,after)=>db.query('select public.save_school_class($1,$2,$3,$4,$5,$6,$7)',[uid(8),'Editada',uid(1),'','',before.map(uid),after.map(uid)]);
try{
await db.exec(`create role anon;create role authenticated;create schema aula_private;
create function aula_private.admin() returns boolean language sql as $$select current_setting('test.actor')='admin'$$;
create table profiles(id uuid primary key,role text);
create table classes(id uuid primary key default gen_random_uuid(),title text,instructor_id uuid,description text,color_bg text);
create table subject_enrollments(class_id uuid,student_id uuid references profiles,unique(class_id,student_id));
create table wellness_reports(id uuid primary key,student_id uuid,status text,admin_notes text);
alter table wellness_reports enable row level security;
create policy manage_wellness on wellness_reports for all to authenticated using(aula_private.admin()) with check(aula_private.admin());
create policy own_wellness on wellness_reports for select to authenticated using(true);
grant usage on schema aula_private to authenticated;
grant select,update,insert,delete on all tables in schema public to authenticated;
insert into profiles values ('${uid(1)}','teacher'),('${uid(2)}','student'),('${uid(3)}','estudiante'),('${uid(4)}','student');
insert into classes(id,title) values ('${uid(8)}','Original');
insert into subject_enrollments values ('${uid(8)}','${uid(2)}'),('${uid(8)}','${uid(4)}');
insert into wellness_reports values ('${uid(9)}','${uid(2)}','pending',null);`);
await db.exec(fs.readFileSync('supabase/migrations/20261210133000_matricula_bienestar.sql','utf8'));
await db.exec("set role authenticated;set test.actor='student'");
await assert.rejects(call([2],[3]));
const note=()=>db.query('select save_private_wellness_note($1,$2)',[uid(9),'Privado']);
await assert.rejects(note());
await db.exec("set test.actor='admin'");
await assert.rejects(call([2],[99]));
assert.equal((await db.query('select title from classes')).rows[0].title,'Original');
await call([2],[3,3]);
assert.deepEqual((await db.query('select student_id from subject_enrollments order by student_id')).rows.map(r=>r.student_id),[uid(3),uid(4)]);
await note();
assert.equal((await db.query('select admin_notes from wellness_reports')).rows[0].admin_notes,'Privado');
await db.exec("set test.actor='student'");
assert.equal((await db.query('select * from wellness_reports')).rows.length,0);
await db.exec('set role anon');await assert.rejects(note());await assert.rejects(call([],[]));
console.log('OK matrícula, concurrencia, reversión, roles y notas privadas en PostgreSQL aislado');
}finally{await db.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});