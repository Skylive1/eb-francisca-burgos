const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const finance = () => import('../src/components/Shared/finance.mjs');
const local = () => import('../src/components/Admin/localRecords.mjs');

test('ambas vistas de pagos excluyen copias del navegador, semillas y destinos de prueba', () => {
  for (const file of ['Admin/GestionFinanzas.jsx','Dashboard/FinanzasEstudiante.jsx']) {
    const source = fs.readFileSync('src/components/'+file,'utf8');
    assert.equal(/local_transactions_|tx-seed-|0412-555-1234|V-12.345.678|mock-/.test(source),false);
  }
});
test('paginación completa incluso si el servidor limita las páginas, sin fusionar por concepto', async () => {
  const {readAll} = await finance();
  const rows = Array.from({length:151},(_,id)=>({id,concept:'Igual'}));
  assert.deepEqual(await readAll(()=>({range:start=>({data:rows.slice(start,start+40),count:151})})),rows);
  await assert.rejects(readAll(()=>({range:start=>start ? {error:{message:'denegado'}} : {data:[rows[0]],count:151}})));
  await assert.rejects(readAll(()=>({range:()=>({data:[rows[0]],count:2})})));
});
test('una escritura exige la fila confirmada y la revisión comprueba estado e identidad',async()=>{
  const {saveTransaction,reviewTransaction}=await finance();
  const filters={};
  const mock=result=>({update(){return this},eq(k,v){filters[k]=v;return this},select(){return this},single(){return result}});
  for(const answer of [{error:{message:'denegado'}},{data:null},{data:{}}]) await assert.rejects(saveTransaction(mock(answer)));
  const tx={id:'a',student_id:'b',status:'in_review',concept:'Pago',payment_reference:'abc',file_url:'payments/img.png'};
  await reviewTransaction(mock({data:{id:'a'}}),tx,true);
  assert.deepEqual(filters,{id:'a',student_id:'b',status:'in_review'});
});
test('devolver a pendiente conserva el comprobante y la referencia sin repetir la revisión',async()=>{
  const {reviewPatch,isReportedPayment}=await finance();
  const tx={status:'in_review',concept:'Pago',payment_reference:'abc',file_url:'payments/img.png'};
  const returned={...tx,...reviewPatch(tx,false)};
  assert.equal(returned.status,'pending');
  assert.equal(returned.file_url,tx.file_url);
  assert.match(returned.concept,/abc/);
  assert.equal(isReportedPayment(returned),false);
  assert.equal(isReportedPayment({status:'pending',concept:'Pago anterior'}),true);
});
test('separar importes pagados, vencidos y en revisión, escapar texto y validar montos',async()=>{
  const {totals,escapeHtml,validAmount}=await finance();
  assert.deepEqual(totals([{status:'paid',amount:'10.25'},{status:'overdue',amount:2},{status:'pending',amount:3},{status:'in_review',amount:'10'}]),{paid:10.25,pending:5,review:10});
  assert.equal(escapeHtml('<script>&'),'&lt;script&gt;&amp;');
  for(const bad of ['',0,-1,'1.345','Infinity']) assert.equal(validAmount(bad),false);
  assert.equal(validAmount('10.25'),true);
});
test('expedientes locales por cuenta, sin importar datos compartidos ni pisar otra pestaña',async()=>{
  const {openRecords}=await local();
  const map=new Map([['colegio_scholarships','[{"id":"old"}]']]);
  const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const first=openRecords(storage,'u','becas',{scholarships:[]});
  const stale=openRecords(storage,'u','becas',{scholarships:[]});
  assert.deepEqual(first.data.scholarships,[]);
  first.save({scholarships:[{id:'a'}]});
  assert.throws(()=>stale.save({scholarships:[]}));
  assert.deepEqual(openRecords(storage,'v','becas',{scholarships:[]}).data.scholarships,[]);
  assert.deepEqual(openRecords(storage,'u','becas',{scholarships:[]}).data.scholarships,[{id:'a'}]);
  storage.setItem=()=>{throw Error('quota')};
  assert.throws(()=>first.save({scholarships:[]}));
  assert.throws(()=>openRecords(storage,'','becas',{scholarships:[]}));
});
test('inventario excluye préstamos simultáneos y cuenta cada equipo en mantenimiento una vez',async()=>{
  const {canLoan,maintenanceCount,visibleScholarships}=await local();
  const asset={id:'a',status:'good'};
  assert.equal(canLoan(asset,[{assetId:'a',status:'active'}]),false);
  assert.equal(canLoan(asset,[{assetId:'a',status:'returned'}]),true);
  assert.equal(maintenanceCount([{...asset,status:'maintenance'}],[{assetId:'a',status:'in_process'}]),1);
  assert.deepEqual(visibleScholarships([{status:'approved'},{status:'pending'}],'active_scholarships'),[{status:'approved'}]);
});
test('el historial de estudiante limita la consulta a su propia cuenta',async()=>{
  const {readTransactions}=await finance();
  const filters=[];
  const query={from(){return this},select(){return this},eq(k,v){filters.push([k,v]);return this},order(){return this},range(){return {data:[],count:0}}};
  assert.deepEqual(await readTransactions(query,'alumno'),[]);
  assert.deepEqual(filters,[['student_id','alumno']]);
  await assert.rejects(readTransactions(query,''));
});
test('el visor limita la firma a comprobantes del alumno o históricos de pagos',async()=>{
  const {receiptPath}=await finance();
  assert.equal(receiptPath('payments/a/recibo.png','a'),'payments/a/recibo.png');
  assert.equal(receiptPath('https://host/storage/v1/object/public/enrollments/payments/0.45.jpg','a'),'payments/0.45.jpg');
  for(const path of ['admissions/id.png','payments/b/id.png','payments/../id.png','payments/%2e%2e/id.png','payments/file.html'])
    assert.throws(()=>receiptPath(path,'a'));
});
test('las fechas financieras respetan Caracas y las fechas sin hora',async()=>{
  const {financeDate}=await finance();
  assert.equal(financeDate('2026-09-01'),financeDate('2026-09-02T02:00:00Z'));
  assert.equal(financeDate(null),'Sin fecha');
});
