export async function confirmed(query, columns = 'id') {
  const { data, error } = await query.select(columns).single();
  if (error) throw error;
  if (!data) throw Error('No se confirmó el cambio. Actualiza la lista antes de reintentar.');
  return data;
}

export async function saveClass(db, original, form) {
  const { data, error } = await db.rpc('save_school_class', {
    p_id: original?.id ?? null,
    p_title: form.title.trim(),
    p_instructor: form.instructor_id,
    p_description: form.description || '',
    p_color: form.color_bg || null,
    p_before: original?.enrolledStudents.map((e) => e.id) || [],
    p_after: [...new Set(form.selectedStudents)],
  });
  if (error?.code === 'PGRST202')
    throw Error('Falta instalar la actualización de matrícula en Supabase. No se cambió la materia.');
  if (error) throw error;
  if (!data) throw Error('No se confirmó la operación. Actualiza la lista antes de reintentar.');
  return data;
}

export function displayReport(report) {
  return report.is_anonymous ? { ...report, profiles: null, student_id: null } : report;
}
export async function submitReport(db, text, hidden) {
  const message = text.trim();
  if (!message) throw Error('Escribe un mensaje.');
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw Error('Inicia sesión.');
  const { error } = await db.from('wellness_reports').insert({
    student_id: user.id,
    topic: message.length > 50 ? message.slice(0, 47) + '...' : message,
    message,
    is_anonymous: hidden,
    priority: 'normal',
    status: 'pending',
  });
  if (error) throw error;
}
