const test = require('node:test');
const assert = require('node:assert/strict');
const contact = { name:'Prueba', email:'qa@example.invalid', subject:'Prueba', message:'<b>texto</b>' };
const admission = { parentName:'QA', email:contact.email, phone:'000', studentName:'QA', grade:'1' };
async function call(route, method, body, deps={}) {
  const handler = require('../api/'+route+'.js');
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this}};
  await handler({method,body},res,deps);
  return res;
}
test('Las tres funciones arrancan y validan antes de conectar servicios',async()=>{
  for(const route of ['admissions','contact','news']){
    assert.equal((await call(route,'PUT')).code,405);
    if(route!=='news') for(const body of [undefined,{},null,{...contact,...admission,email:'   '}])
      assert.equal((await call(route,'POST',body)).code,400);
  }
});
test('Contacto solo confirma cuando el transporte acepta el mensaje',async()=>{
  let sent;
  const r=await call('contact','POST',contact,{mail:async m=>{sent=m}});
  assert.equal(r.code,200);assert.ok(sent.text.includes(contact.message));assert.equal(sent.html,undefined);
  assert.equal((await call('contact','POST',contact,{mail:async()=>{throw Error('SMTP')}})).code,502);
});
test('Admisión guardada y aviso fallido no invitan a repetir el registro',async()=>{
  let saved;
  const r=await call('admissions','POST',admission,{insert:async row=>{saved=row},mail:async()=>{throw Error('SMTP')}});
  assert.equal(saved.student_name,'QA');assert.equal(r.code,201);assert.equal(r.body.notified,false);
  const ok=await call('admissions','POST',admission,{insert:async()=>{},mail:async()=>{}});
  assert.equal(ok.body.notified,true);
});
test('Un fallo de registro impide el aviso de admisión',async()=>{
  let sent=false;
  const r=await call('admissions','POST',admission,{insert:async()=>{throw Error('DB')},mail:async()=>{sent=true}});
  assert.equal(r.code,502);assert.equal(sent,false);
});
test('Noticias devuelve la lista o comunica el fallo del origen',async()=>{
  assert.deepEqual((await call('news','GET',null,{news:async()=>[]})).body,[]);
  assert.equal((await call('news','GET',null,{news:async()=>{throw Error('DB')}})).code,502);
});
