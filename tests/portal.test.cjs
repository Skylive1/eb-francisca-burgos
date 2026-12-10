const test = require('node:test');
const assert = require('node:assert/strict');
const contact = { name:'Prueba', email:'qa@example.invalid', subject:'Prueba', message:'<b>texto</b>' };
const admission = { parentName:'QA', email:contact.email, phone:'000', studentName:'QA', grade:'1' };
async function call(route, method, body, deps={}, browser=false) {
  const handler = require('../api/'+route+'.js');
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this}};
  await handler({method,body,headers:browser?{'x-school-delivery':'browser'}:{}},res,deps);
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
  assert.equal(r.code,200);assert.equal(sent.message,contact.message);assert.equal(sent.grade,contact.subject);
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

test('Los formularios rechazan controles, destinatarios múltiples y teléfonos sin cifras antes de enviar',async()=>{
  let calls=0;
  const deps={insert:async()=>{calls++},mail:async()=>{calls++}};
  for(const patch of [{name:'Ana\r\nBcc: otro'},{email:'ana,otra@example.invalid'},{message:'hola\0'}]){
    assert.equal((await call('contact','POST',{...contact,...patch},deps)).code,400);
  }
  for(const patch of [{grade:'1\nBcc: otro'},{phone:'ninguno'},{studentName:'x\0'}]){
    assert.equal((await call('admissions','POST',{...admission,...patch},deps)).code,400);
  }
  assert.equal(calls,0);
  const valid=await call('admissions','POST',{...admission,phone:'+58 (424) 555-0123',message:'Hola\r\nGracias'},deps,true);
  assert.equal(valid.code,201);
  assert.equal(valid.body.delivery.params.message,'Hola\r\nGracias');
});

test('El navegador recibe la plantilla original y el servidor no duplica el envío',async()=>{
  let mails=0,rows=0;
  const deps={mail:async()=>{mails++},insert:async()=>{rows++}};
  const a=await call('contact','POST',contact,deps,true);
  assert.equal(a.code,200);assert.equal(a.body.delivery.params.parentName,contact.name);
  assert.equal(a.body.delivery.params.grade,contact.subject);
  assert.equal(a.body.delivery.templateId,'template_q76xiya');
  assert.equal(a.body.success,undefined);
  const b=await call('admissions','POST',admission,deps,true);
  assert.equal(b.code,201);assert.equal(b.body.delivery.params.studentName,'QA');
  assert.equal(b.body.success,true);assert.equal(rows,1);assert.equal(mails,0);
});
