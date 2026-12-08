export const LAPSOS = ['1er Lapso','2do Lapso','3er Lapso'];

function confirmed({data,error}) {
  if (error) throw new Error(error.message || 'Error de permisos.');
  if (!data || !LAPSOS.every(k => typeof data.value?.[k] === 'boolean')) {
    throw new Error('No se pudo confirmar la configuración. Vuelve a cargar los períodos.');
  }
  return data.value;
}

export async function readTerms(db) {
  return confirmed(await db.from('system_settings').select('value').eq('key','active_terms').maybeSingle());
}

export async function saveTerms(db,previous,term) {
  if (!LAPSOS.includes(term)) throw new Error('Período desconocido.');
  const value = {...previous,[term]:!previous[term]};
  // Si otra persona cambió la fila, no sobrescribimos su versión.
  return confirmed(await db.from('system_settings').update({value})
    .eq('key','active_terms').eq('value',JSON.stringify(previous)).select('value').maybeSingle());
}

export async function saveGrade(db,item) {
  const {data:existing,error}=await db.from('grades').select('id')
    .eq('student_id',item.student_id).eq('class_id',item.class_id).eq('term',item.term).maybeSingle();
  if (error) throw error;
  const write=existing
    ? db.from('grades').update({score:item.score,partial_scores:item.partial_scores}).eq('id',existing.id)
    : db.from('grades').insert(item);
  const result=await write.select('id').single();
  if (result.error || !result.data?.id) throw new Error('No se confirmó la nota. Revisa si el período está abierto y vuelve a consultar las notas.');
}
