import assert from 'node:assert/strict';
import {createServer} from 'vite';
const app=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{host:'127.0.0.1',port:0,open:false},logLevel:'error'});
try {
  await app.listen();
  const url='http://127.0.0.1:'+app.httpServer.address().port;
  for(const name of ['contact','admissions']){
    const res=await fetch(url+'/api/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    assert.equal(res.status,400);assert.ok((await res.json()).error);
  }
  const contact=await fetch(url+'/api/contact',{method:'POST',headers:{'Content-Type':'application/json','X-School-Delivery':'browser'},
    body:JSON.stringify({name:'QA',email:'qa@example.invalid',subject:'otro',message:'Sin envío'})});
  assert.equal(contact.status,200);
  const {delivery}=await contact.json();
  assert.ok(delivery.publicKey && delivery.serviceId && delivery.templateId);
  assert.equal(delivery.params.grade,'otro');
  assert.equal(delivery.accessToken,undefined);
  console.log('OK validación y preparación local del formulario, sin envío');
} finally {await app.close();}
