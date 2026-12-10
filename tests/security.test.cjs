const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const vm=require('node:vm');
function load(file,context){
  const js=ts.transpileModule(fs.readFileSync(file,'utf8').replaceAll('import.meta.env','env'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const exports={};
  vm.runInNewContext(js,{exports,Response,crypto,console,...context});
  return exports;
}
function client(mock){
  return load('src/lib/supabaseClient.ts',{env:{VITE_SUPABASE_URL:'https://example.invalid',VITE_SUPABASE_ANON_KEY:'public'},require:()=>({createClient:()=>mock})});
}
for(const [role,path] of Object.entries({student:'/dashboard',teacher:'/profesor',admin:'/admin',director:'/admin',profesor:'/profesor',estudiante:'/dashboard'})){
 test('Entrada por cédula · '+role,async()=>{
  let verified=false;
  const db={functions:{invoke:async(name,{body})=>{assert.equal(name,'aula-segura');assert.equal(body.action,'login');return {data:{access_token:'ok'}}}},
    auth:{setSession:async tokens=>{verified=tokens.access_token==='ok';return {data:{user:{id:'me'}}}}},
    from:()=>{assert.ok(verified);return {select:()=>({eq:()=>({single:async()=>({data:{role}})})})}}};
  assert.equal(await client(db).login('V-123','example'),path);
 });
}
test('Un rol retirado no abre un panel y descarta la sesión local',async()=>{
 let closed=false;
 const db={auth:{signInWithPassword:async()=>({data:{user:{id:'old'}}}),signOut:async({scope})=>{closed=scope==='local'}},
   from:()=>({select:()=>({eq:()=>({single:async()=>({data:{role:'cafetin'}})})})})};
 await assert.rejects(client(db).login('old@example.invalid','example'),/Perfil no autorizado/);
 assert.equal(closed,true);
});
test('Sin conexión no se abre una sesión local',async()=>{
 const db={auth:{signInWithPassword:async()=>{throw Error('offline')}}};
 await assert.rejects(client(db).login('admin@example.invalid','example'),/offline/);
});
test('Archivo histórico y ruta nueva requieren firma temporal',async()=>{
 const db={storage:{from:bucket=>({createSignedUrl:async(path,ttl)=>{assert.equal(bucket,'task-submissions');assert.equal(ttl,120);return {data:{signedUrl:path}}}})}};
 for(const path of ['a/b.pdf','https://example.invalid/storage/v1/object/public/task-submissions/a/b.pdf'])
  assert.equal(await client(db).privateUrl('task-submissions',path),'a/b.pdf');
 await assert.rejects(client(db).privateUrl('enrollments','https://example.invalid/evil'));
});
test('Un fallo de seguimiento genera una advertencia y no inventa un acceso',async()=>{
 const warnings=[];
 const lib=load('src/lib/trackingService.ts',{require:()=>({supabase:{rpc:async()=>({error:Error('denied')})}}),window:{dispatchEvent:e=>warnings.push(e)},CustomEvent:class{}});
 assert.equal(await lib.registrarAccesoMateria('id'),false);assert.equal(warnings.length,1);
});
function edge(role,field){
 let handler,change;
 const db={auth:{getUser:async()=>({data:{user:{id:'actor'}}}),admin:{updateUserById:async(id,c)=>{change={id,...c};return {}}}},
 from:table=>{let columns;return {select(c){columns=c;return this},eq(){return this},async single(){return {data:table==='profiles'?{role}:columns==='status'?{status:'approved'}:{id:'request',user_id:'target',field_name:field,new_value:JSON.stringify({reason:'Prueba',value:'nuevo@example.invalid'})}}}}}};
 load('supabase/functions/aula-segura/index.ts',{require:()=>({createClient:()=>db}),Deno:{env:{get:()=>''},serve:fn=>handler=fn}});
 return {send:async body=>handler(new Request('https://example.invalid',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify(body)})),change:()=>change};
}
test('Un estudiante no puede autorizar su propia solicitud',async()=>{
 const h=edge('student','email');assert.equal((await h.send({action:'approve'})).status,403);assert.equal(h.change(),undefined);
});
test('La aprobación usa el destinatario y correo del reporte guardado',async()=>{
 const h=edge('admin','email');assert.equal((await h.send({action:'approve',userId:'other',email:'other@example.invalid'})).status,200);
 assert.equal(h.change().id,'target');assert.equal(h.change().email,'nuevo@example.invalid');assert.equal(h.change().app_metadata.school_actor,'actor');
});
test('La clave es obligatoria y no se copia a los metadatos',async()=>{
 const h=edge('admin','password');assert.equal((await h.send({action:'approve'})).status,403);
 assert.equal((await h.send({action:'approve',password:'example-123'})).status,200);
 assert.equal(h.change().password,'example-123');assert.ok(!JSON.stringify(h.change().app_metadata).includes('example-123'));
});

test('Solo dirección y administración gestionan otras cuentas escolares de rango inferior',async()=>{
 for(const action of ['deleteUser','resetPassword']){
 for(const [actor,target,id,allowed] of [['admin','student','other',true],['director','profesor','other',true],['student','teacher','other',false],['teacher','student','other',false],['admin','director','other',false],['director','admin','other',false],['admin','student','actor',false]]){
 let handler,calls=0;
 const mutate=async uid=>{calls++;assert.equal(uid,id);return {data:{user:{id:uid}}}};
 const db={auth:{getUser:async()=>({data:{user:{id:'actor'}}}),admin:{deleteUser:mutate,updateUserById:mutate}},
 from:()=>({select(){return this},eq(_,uid){this.uid=uid;return this},async single(){return {data:{id:this.uid,role:this.uid==='actor'?actor:target}}}})};
 load('supabase/functions/aula-segura/index.ts',{require:()=>({createClient:()=>db}),Deno:{env:{get:()=>''},serve:fn=>handler=fn}});
 const result=await handler(new Request('https://example.invalid',{method:'POST',headers:{Authorization:'Bearer test'},body:JSON.stringify({action,userId:id,password:'dummy-value'})}));
 assert.equal(result.status,allowed?200:403,[action,actor,target,id].join(' '));assert.equal(calls,Number(allowed));
 }
 }
});
