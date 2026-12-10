// Ejecutar con node --env-file=.env.local tests/public-access.mjs
import assert from 'node:assert/strict';
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_ANON_KEY;
assert.ok(url && key && !key.startsWith('sb_secret_'));
const tables='profiles notifications subject_enrollments classes lessons materials tasks grades task_submissions quiz_attempts quiz_keys student_class_access student_item_views profile_requests audit_logs enrollments admissions classroom_reports wellness_reports transactions qr_access_logs'.split(' ');
for(const table of tables){
 const r=await fetch(url+'/rest/v1/'+table+'?select=*&limit=1',{method:'HEAD',headers:{apikey:key,Prefer:'count=exact'}});
 console.log(table,r.status);
 assert.ok([401,403].includes(r.status),table+' permite consultar la tabla o no está disponible');
}
for(const action of ['approve','email','login','resetPassword','deleteUser']){
 const r=await fetch(url+'/functions/v1/aula-segura',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action,id:'test-invalid',password:'invalid'})});
 console.log(action,r.status);assert.equal(r.status,403);
}
