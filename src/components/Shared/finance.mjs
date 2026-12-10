// Ordenar siempre por una clave única al paginar. Descartar resultados parciales.
export async function readAll(query) {
  const rows = [];
  const ids = new Set();
  let expected;
  for (;;) {
    const {data, count, error} = await query().range(rows.length, rows.length + 499);
    if (error || !Array.isArray(data)) throw new Error('Consulta incompleta');
    expected ??= count;
    if (count !== expected) throw new Error('El total cambió durante la consulta');
    for (const row of data) {
      if (row.id == null || ids.has(row.id)) throw new Error('Página inconsistente');
      ids.add(row.id);
    }
    rows.push(...data);
    if (expected == null ? data.length < 500 : rows.length === expected) return rows;
    if (!data.length || rows.length > expected) throw new Error('Faltan registros');
  }
}

export function readStudents(db) {
  return readAll(() => db.from('profiles').select('id,full_name,grade,grade_level,id_card',{count:'exact'})
    .in('role',['student','estudiante']).order('full_name').order('id'));
}

export async function readTransactions(db, studentId) {
  if (arguments.length>1 && (typeof studentId!=='string'||!studentId.trim())) throw new Error('Falta el estudiante');
  return readAll(() => {
    const query = db.from('transactions').select('id,student_id,amount,concept,status,created_at,due_date,payment_reference,file_url',{count:'exact'});
    return (studentId ? query.eq('student_id',studentId) : query).order('created_at',{ascending:false}).order('id');
  });
}

export async function saveTransaction(query) {
  const {data,error} = await query.select('id').single();
  if (error || !data?.id) throw new Error('No se confirmó el movimiento');
  return data.id;
}

// Compatible con el filtro del resumen administrativo y reportes anteriores.
export const isReportedPayment = tx => tx.status === 'in_review' ||
  (tx.status === 'pending' && Boolean(tx.payment_reference || /^pago/i.test(tx.concept)));

export function reviewPatch(tx, approve) {
  if (approve) return {status:'paid', paid_at:new Date().toISOString()};
  // El esquema existente devuelve el movimiento a pendiente. Conservar el
  // comprobante y la referencia histórica sin dejar una referencia activa.
  const ref = tx.payment_reference && !tx.concept.includes('(Ref: '+tx.payment_reference+')')
    ? ' (Ref: '+tx.payment_reference+')' : '';
  return {status:'pending',paid_at:null,payment_reference:null,concept:'Reporte devuelto · '+tx.concept+ref};
}

export function reviewTransaction(table,tx,approve) {
  return saveTransaction(table.update(reviewPatch(tx,approve))
    .eq('id',tx.id).eq('student_id',tx.student_id).eq('status',tx.status));
}

export const validAmount = value => /^\d+(\.\d{1,2})?$/.test(String(value)) &&
  Number(value)>0 && Number.isSafeInteger(Math.round(Number(value)*100));

export function totals(rows) {
  const sums = {paid:0,pending:0,review:0};
  for (const row of rows) {
    const key = row.status === 'paid' ? 'paid' : row.status === 'in_review' ? 'review' :
      ['pending','overdue'].includes(row.status) ? 'pending' : null;
    if (key) sums[key] += Math.round(Number(row.amount)*100);
  }
  return Object.fromEntries(Object.entries(sums).map(([key,value])=>[key,value/100]));
}

export const escapeHtml = value => String(value ?? '').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
export const statusLabel = status => ({paid:'Pagado',pending:'Pendiente',overdue:'Vencido',in_review:'En revisión'})[status] || 'Sin clasificar';

export function receiptPath(value,studentId){
 const marker='/storage/v1/object/public/enrollments/';
 const path=value?.startsWith('https://') && value.includes(marker)
   ? decodeURIComponent(value.split(marker)[1].split('?')[0]) : value;
 const match=/^payments\/(?:(\w[\w-]*)\/)?([a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.(?:png|jpe?g))$/i.exec(path);
 if(!match||match[1] && match[1]!==studentId) throw new Error('Comprobante inválido');
 return path;
}
export function financeDate(value){
 if(!value)return 'Sin fecha';
 const d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(value)?value+'T12:00:00Z':value);
 return Number.isFinite(+d)?d.toLocaleDateString('es-VE',{timeZone:'America/Caracas'}):'Sin fecha';
}
