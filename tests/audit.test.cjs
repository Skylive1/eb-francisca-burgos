const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const load=()=>import('../src/lib/schoolRecords.mjs');
test('La edición envía matrícula previa y nueva en una sola transacción, sin reintentar por separado',async()=>{
 const {saveClass}=await load();
 const calls=[],db={rpc:async(name,args)=>{calls.push([name,args]);return {error:{code:'PGRST202'}}}};
 await assert.rejects(saveClass(db,{id:1,enrolledStudents:[{id:'a'},{id:'b'}]},{title:'Curso',selectedStudents:['b','c','c']}),/actualización/);
 assert.equal(calls.length,1);assert.equal(calls[0][0],'save_school_class');
 assert.deepEqual(calls[0][1].p_before,['a','b']);assert.deepEqual(calls[0][1].p_after,['b','c']);
});
test('Una escritura sin fila confirmada no se anuncia como exitosa',async()=>{
 const {confirmed}=await load();
 const query=data=>({select:()=>({single:async()=>({data})})});
 await assert.rejects(confirmed(query(null)));
 assert.deepEqual(await confirmed(query({id:1})),{id:1});
});
test('Bienestar conserva la identidad fuera del listado oculto y no reenvía conversaciones a IA',async()=>{
 const {displayReport,submitReport}=await load();
 assert.equal(displayReport({is_anonymous:true,profiles:{full_name:'Privado'}}).profiles,null);
 assert.equal(fs.readFileSync('src/components/Dashboard/BuzonBienestar.jsx','utf8').includes('geminiService'),false);
 await assert.rejects(submitReport({auth:{getUser:async()=>({data:{user:null}})}},'texto',true));
 const db={auth:{getUser:async()=>({data:{user:{id:'s'}}})},from:()=>({insert:async()=>({error:Error('denegado')})})};
 await assert.rejects(submitReport(db,'texto',false),/denegado/);
});
test('El tutor rechaza visitantes, perfiles sin autorización y entradas vacías antes de contactar al proveedor',async()=>{
 const handler=require('../api/tutor.js');
 for(const [auth,role,message,status] of [['','student','hola',401],['Bearer test',null,'hola',403],['Bearer test','teacher',' ',400],['Bearer test','student','hola',200]]){
 let called=0;
 const res={setHeader(){},status(n){this.code=n;return this},json(o){this.body=o}};
 await handler({method:'POST',headers:{authorization:auth},body:{message}},res,{role:async()=>role,answer:async()=>{called++;return 'Respuesta'}});
 assert.equal(res.code,status);assert.equal(called,status===200?1:0);
 }
});
test('El navegador no incorpora la clave de Gemini ni almacena respuestas de la API en caché',()=>{
 assert.doesNotMatch(fs.readFileSync('src/lib/geminiService.js','utf8'),/VITE_GEMINI_API_KEY/);
 const listeners={};require('vm').runInNewContext(fs.readFileSync('public/sw.js','utf8'),{URL,self:{location:{origin:'https://school.test'},addEventListener:(k,fn)=>listeners[k]=fn}});
 for(const path of ['/api/news','/api/tutor','/rest/v1/profiles','/storage/v1/object/sign/a','https://outside.test/a']){
 let cached=false;listeners.fetch({request:{method:'GET',url:new URL(path,'https://school.test').href,headers:{get:()=>null,has:()=>false}},respondWith:()=>{cached=true}});
 assert.equal(cached,false,path)
 }
});
test('El Vlog filtra por categoría real y solo incrusta reproductores permitidos',async()=>{
 const {visiblePosts,embedUrl,webUrl}=await import('../src/lib/vlog.mjs');
 const rows=[{id:1,category:'Arte'},{id:2,category:'literatura'}];
 assert.deepEqual(visiblePosts(rows,'arte'),[rows[0]]);
 assert.equal(embedUrl('https://youtu.be/abcdefghijk'),'https://www.youtube-nocookie.com/embed/abcdefghijk');
 assert.equal(embedUrl('https://youtube.com.invalid/watch?v=abcdefghijk'),null);
 assert.equal(webUrl('javascript:alert(1)'),null);
});

test('Salir del portal no borra los registros de inventario y becas ni los de otra cuenta',()=>{
 assert.doesNotMatch(fs.readFileSync('src/App.tsx','utf8'),/localStorage\.clear\(/);
});
test('Administración distingue consultas de admisión de inscripciones y confirma cambios por fila',()=>{
 assert.match(fs.readFileSync('src/components/Admin/AdminModules.jsx','utf8'),/<Admissions/);
 assert.match(fs.readFileSync('src/components/Profesor/GestorInscripciones.jsx','utf8'),/eq\('id', id\)\.select\('id'\)\.single/);
});
