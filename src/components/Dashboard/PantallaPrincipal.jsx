import React from 'react';
import PortalAula from '../Aula/PortalAula';
import { readAll } from '../Aula/agenda.mjs';

async function misClases(db, userId) {
  const rows = await readAll(() =>
    db.from('subject_enrollments').select('class_id').eq('student_id', userId).order('class_id'),
  );
  const ids = [...new Set(rows.map((r) => r.class_id))];
  if (!ids.length) return [];
  const classes = await readAll(() =>
    db
      .from('classes')
      .select('*, profiles!classes_instructor_id_fkey(full_name)')
      .in('id', ids)
      .order('title')
      .order('id'),
  );
  return classes.map((c) => ({
    ...c,
    titulo: c.title,
    instructor: c.profiles?.full_name || 'Sin docente',
    colorFondo: c.color_bg || 'bg-blue-200',
  }));
}

export default function PantallaPrincipal(props) {
  return <PortalAula {...props} loadClasses={misClases} />;
}
