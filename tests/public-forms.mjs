// Optional browser regression. Requires Playwright and Chrome. Only the local
// Vite frontend is reachable. All API, storage and mail responses are fixtures.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createServer} from 'vite';
const {chromium}=createRequire(import.meta.url)('playwright');
process.env.VITE_SUPABASE_URL='https://school.invalid';
process.env.VITE_SUPABASE_ANON_KEY='test-public-key';
const app=await createServer({server:{host:'127.0.0.1',port:0,open:false,hmr:false},
  cacheDir:'node_modules/.vite-public-tests',optimizeDeps:{entries:['index.html']},logLevel:'error'});
let browser;
try {
  await app.listen();
  const base='http://127.0.0.1:'+app.httpServer.address().port;
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage({serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(60000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let newsFail=true,mailFail=true,mail=0,registrations=0,uploads=0,attempts=0;
  const delivery={serviceId:'test',templateId:'test',publicKey:'test',params:{}};
  await page.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname;
    const reply=(json,status=200)=>route.fulfill({json,status});
    if(url.origin===base){
      if(path==='/api/contact')return reply({delivery});
      if(path==='/api/admissions'){registrations++;return reply({success:true,delivery},201)}
      if(req.method()==='GET'&&!path.startsWith('/api/'))return route.continue();
    }
    if(url.hostname==='api.emailjs.com'){
      mail++;
      return route.fulfill({body:mailFail?'Denied':'OK',status:mailFail?403:200});
    }
    if(url.hostname==='school.invalid'){
      if(path.endsWith('/school_news'))return newsFail?reply({message:'offline'},503):reply([]);
      if(path.endsWith('/school_events'))return reply(newsFail?[{
        id:'demo',title:'Encuentro escolar',description:'Prueba de evento',link_url:'javascript:alert(1)',
        created_at:'2026-01-01T00:00:00Z',event_date:'2026-01-08'
      }]:[]);
      if(path.includes('/object/enrollments/')){uploads++;return reply({Key:path,Id:'fixture'})}
      if(path.endsWith('/rest/v1/enrollments')){
        attempts++;
        assert.equal(req.postDataJSON()[0].status,'pending');
        return attempts===1?reply({message:'denied'},403):reply(null,201);
      }
    }
    return route.abort();
  });
  const fill=async data=>{for(const [name,value] of Object.entries(data))await page.locator('[name="'+name+'"]').fill(value)};
  await page.goto(base+'/');
  await page.getByRole('button',{name:/Encuentro escolar/}).click();
  await page.getByRole('dialog').getByText('Prueba de evento').waitFor();
  assert.equal(await page.getByRole('dialog').locator('a').count(),0);
  await page.keyboard.press('Escape');
  newsFail=false;
  await page.getByRole('button',{name:'Reintentar'}).click();
  await page.getByText('No hay noticias ni eventos publicados.').waitFor();
  await page.goto(base+'/contacto');
  await fill({name:'Familia',email:'qa@example.invalid',message:'Consulta'});
  await page.locator('[name=subject]').selectOption('otro');
  await page.locator('form button').click();
  await page.locator('form [role=alert]').waitFor();
  assert.equal(await page.locator('[name=message]').inputValue(),'Consulta');
  mailFail=false;
  await page.locator('form button').click();
  await page.getByText(/Mensaje enviado/).waitFor();
  assert.equal(await page.locator('[name=message]').inputValue(),'');
  mailFail=true;
  await page.goto(base+'/admisiones');
  await fill({parentName:'Familia',email:'qa@example.invalid',phone:'04125550123',studentName:'Estudiante'});
  await page.locator('[name=grade]').selectOption('1er-grado');
  await page.locator('form button').click();
  await page.getByText(/No vuelva a enviar/).waitFor();
  assert.deepEqual([registrations,mail],[1,3]);
  await page.goto(base+'/inscripcion');
  const next=()=>page.getByRole('button',{name:'Siguiente',exact:true}).click();
  await next();
  assert.equal(await page.locator('[name=estudianteNombre]:invalid').count(),1);
  await fill({estudianteNombre:'Estudiante',estudianteCedula:'V-100',estudianteFechaNac:'2013-07-11'});
  await page.locator('[name=estudianteGrado]').selectOption('1er-anio');
  await next();
  await fill({representanteNombre:'Familia',representanteCedula:'V-200',representanteTelefono:'04125550123',representanteEmail:'incorrecto'});
  await next();
  assert.equal(await page.locator('[name=representanteEmail]:invalid').count(),1);
  await fill({representanteEmail:'qa@example.invalid'});
  await next();
  const file={name:'prueba.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\n%%EOF')};
  await page.locator('#cupo').setInputFiles({...file,buffer:Buffer.alloc(0)});
  await page.getByText(/Elija un archivo con contenido/).waitFor();
  for(const id of ['cupo','partida'])await page.locator('#'+id).setInputFiles(file);
  await next();
  await fill({pagoReferencia:'123'});
  await page.locator('#comprobante').setInputFiles(file);
  const finish=()=>page.getByRole('button',{name:/Finalizar Proceso/}).click();
  await finish();
  await page.locator('form [role=alert]').waitFor();
  await finish();
  await page.getByText('¡Solicitud Registrada!').waitFor();
  assert.deepEqual([uploads,attempts],[3,2]);
  const [download]=await Promise.all([
    page.waitForEvent('download',{timeout:30000}),
    page.getByRole('button',{name:'Descargar Planilla'}).click()
  ]);
  assert.equal((await readFile(await download.path())).subarray(0,5).toString(),'%PDF-');
  if(process.env.TEST_PLANILLA)await download.saveAs(process.env.TEST_PLANILLA);
  assert.deepEqual(errors,[]);
  console.log('Noticias, contacto, admisión e inscripción verificados con servicios simulados.');
} finally {
  await browser?.close();
  await app.close();
}
