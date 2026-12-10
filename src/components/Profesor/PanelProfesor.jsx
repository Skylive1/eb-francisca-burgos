import React from 'react';
import PortalAula from '../Aula/PortalAula';
import { readAll } from '../Aula/agenda.mjs';

async function misClases(db, userId) {
  const classes = await readAll(() =>
    db
      .from('classes')
      .select('*, subject_enrollments(count)')
      .eq('instructor_id', userId)
      .order('title')
      .order('id'),
  );
  return classes.map((c) => ({ ...c, titulo: c.title, alumnos: c.subject_enrollments?.[0]?.count ?? 0 }));
}

export default function PanelProfesor(props) {
  return <PortalAula {...props} teacher loadClasses={misClases} />;
}
