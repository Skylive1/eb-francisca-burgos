const test = require('node:test');
const assert = require('node:assert/strict');
const metrics = import('../src/components/Admin/adminMetrics.mjs');

test('Un fallo de consulta se distingue de una semana sin accesos', async () => {
  const {chartIntervals} = await metrics;
  assert.equal(chartIntervals(null), null);
  const empty = Array.from({length:7}, (_,date)=>({date,count:0}));
  assert.deepEqual(chartIntervals(empty).map(p=>p.count), Array(7).fill(0));
});

test('Los intervalos largos conservan cada acceso y el último día parcial', async () => {
  const {chartIntervals} = await metrics;
  for (const days of [30,90,180,365]) {
    const points = Array.from({length:days}, (_,date)=>({date,count:date%5}));
    const result = chartIntervals(points);
    const total = list => list.reduce((sum,p)=>sum+p.count,0);
    assert.equal(total(result),total(points));
    assert.equal(result[0].date,0);
    assert.equal(result.at(-1).end,days-1);
    assert.ok(result.length<=30);
  }
});

test('Solo se excluyen ejemplos financieros intactos del antiguo cliente', async () => {
  const {isLegacyExample} = await metrics;
  const tx = {id:'tx-seed-abc-4',student_id:'abc',amount:50,status:'pending',
    concept:'Mensualidad Noviembre 2026',due_date:'2026-11-01',created_at:'2026-11-01T12:00:00.000Z'};
  assert.equal(isLegacyExample(tx,'abc'),true);
  for (const change of [{id:'real'},{amount:51},{status:'paid'},{payment_reference:'123'},{concept:'Otro'}]) {
    assert.equal(isLegacyExample({...tx,...change},'abc'),false);
  }
  assert.equal(isLegacyExample(tx,'otro'),false);
});
