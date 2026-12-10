import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { readAll } from '../Aula/agenda.mjs';
import { when } from './adminData.mjs';

export default function Admissions() {
  const [rows, setRows] = useState(null),
    [error, setError] = useState(false),
    [version, refresh] = useState(0),
    [search, setSearch] = useState('');
  useEffect(() => {
    let current = true;
    setRows(null);
    setError(false);
    readAll(() =>
      supabase
        .from('admissions')
        .select('id,created_at,parent_name,student_name,grade,phone,email,message')
        .order('created_at', { ascending: false })
        .order('id'),
    )
      .then((data) => {
        if (current) setRows(data);
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, [version]);
  const q = search.trim().toLowerCase();
  const visible = rows?.filter((r) =>
    [r.parent_name, r.student_name, r.grade].some((s) => s?.toLowerCase().includes(q)),
  );
  return (
    <section className="adm-box space-y-4">
      <h2>Consultas de admisión</h2>
      <p>Estas familias solicitaron información desde la web. La inscripción se tramita por separado.</p>
      <div className="adm-actions">
        <input
          type="search"
          aria-label="Buscar consultas de admisión"
          placeholder="Estudiante, representante o grado"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="adm-secondary" onClick={() => refresh((n) => n + 1)}>
          Actualizar consultas
        </button>
      </div>
      {error ? (
        <p role="alert">
          No se pudieron consultar las admisiones. Comprueba tus permisos y vuelve a intentar.
        </p>
      ) : !rows ? (
        <p role="status">Consultando…</p>
      ) : !visible.length ? (
        <p>Sin consultas para mostrar.</p>
      ) : (
        visible.map((r) => (
          <details className="border-t py-3" key={r.id}>
            <summary className="cursor-pointer font-semibold">
              {r.student_name} · {r.grade} · {when(r.created_at)}
            </summary>
            <p>
              {r.parent_name} · {r.phone} · {r.email}
            </p>
            <p className="whitespace-pre-wrap">{r.message}</p>
          </details>
        ))
      )}
    </section>
  );
}
