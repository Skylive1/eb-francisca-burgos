const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
test('Ambos listados eligen al instructor por su clave foránea',()=>{
  for(const f of ['Dashboard/PantallaPrincipal.jsx','Admin/GestionClases.jsx']){
    const s=fs.readFileSync(path.join(root,'src/components',f),'utf8');
    assert.ok(s.includes('profiles!classes_instructor_id_fkey(full_name)'),f);
    assert.ok(!s.includes('*, profiles(full_name)'),f);
  }
});
test('Solo se confirma el cambio de lapso devuelto por el servidor',async()=>{
  const {saveTerms}=await import('../src/lib/academicTerms.mjs');
  const terms={'1er Lapso':true,'2do Lapso':true,'3er Lapso':true};
  const db=result=>({from:()=>({update(){return this},eq(){return this},select(){return this},maybeSingle:async()=>result})});
  await assert.rejects(saveTerms(db({error:{message:'denegado'}}),terms,'1er Lapso'));
  await assert.rejects(saveTerms(db({data:null}),terms,'1er Lapso'));
  const value={...terms,'1er Lapso':false};
  assert.deepEqual(await saveTerms(db({data:{value}}),terms,'1er Lapso'),value);
  assert.equal(terms['1er Lapso'],true);
});

test('Una nota denegada o sin fila confirmada nunca se anuncia como guardada',async()=>{
  const {saveGrade}=await import('../src/lib/academicTerms.mjs');
  const item={student_id:'s',class_id:'c',term:'1er Lapso',score:15,partial_scores:[15]};
  function mock(lookup,result) {
    return {from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>lookup,
      update(){return this},insert(){return this},single:async()=>result})};
  }
  await assert.rejects(saveGrade(mock({error:Error('lectura')},{data:{id:1}}),item),/lectura/);
  await assert.rejects(saveGrade(mock({data:{id:1}},{data:null}),item),/confirmó/);
  await assert.rejects(saveGrade(mock({data:null},{error:Error('permiso')}),item),/confirmó/);
  await saveGrade(mock({data:null},{data:{id:1}}),item);
  await saveGrade(mock({data:{id:1}},{data:{id:1}}),item);
});
test('Los lapsos sin configuración válida no se dan por abiertos',async()=>{
  const {readTerms}=await import('../src/lib/academicTerms.mjs');
  const db={from:()=>({select(){return this},eq(){return this},maybeSingle:async()=>({data:{value:{}}})})};
  await assert.rejects(readTerms(db),/configuración/);
});
