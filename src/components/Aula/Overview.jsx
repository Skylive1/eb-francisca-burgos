import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  Clock3,
  ClipboardList,
  FileCheck2,
  NotebookPen,
  Plus,
} from 'lucide-react';
import { Art, palette } from './Art';
import { dateOf, shift, monday, format } from './agenda.mjs';

export function illustration(c, index) {
  const name = c.title?.toLowerCase() || '';
  if (/biolog|natural|ambiente/.test(name)) return 3;
  if (/lengua|lectura|literatura|historia|inglés/.test(name)) return 4;
  if (/geometr/.test(name)) return 2;
  return index % 5;
}
export function group(c) {
  return [c.grade || c.grade_level, c.section].filter(Boolean).join(' · ');
}
export function Classes({ classes, teacher, enter }) {
  return classes.length ? (
    <div className="courses">
      {classes.map((c, index) => {
        const i = illustration(c, index),
          label = group(c);
        return (
          <button key={c.id} onClick={() => enter(c)}>
            <div className="book" style={{ background: palette[i][0], color: palette[i][1] }}>
              <Art i={i} />
              <strong>{teacher && label ? label : c.title}</strong>
              <span>{teacher && label ? c.title : label}</span>
            </div>
            <div className="book-foot">
              <span>
                {teacher ? c.alumnos + (c.alumnos === 1 ? ' estudiante' : ' estudiantes') : c.instructor}
              </span>
              <ArrowRight />
            </div>
          </button>
        );
      })}
    </div>
  ) : (
    <p className="empty">Todavía no tienes clases asignadas.</p>
  );
}
export function Heading({ title, subtitle, children }) {
  return (
    <div className="adm-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
export default function Overview({
  teacher,
  person,
  classes,
  rows,
  today,
  page,
  go,
  enter,
  openTask,
  create,
  labels,
  problem,
  retry,
  loading,
}) {
  const [pickedDay, setDay] = useState(null),
    [filter, setFilter] = useState('Todas');
  const day = pickedDay || today;
  const byId = new Map(classes.map((c, i) => [c.id, { ...c, i: illustration(c, i) }]));
  const pending = (t) => (teacher ? t.left > 0 : !t.done);
  const todo = rows.filter(pending);
  const total = teacher ? todo.reduce((n, t) => n + t.left, 0) : todo.length;
  const due = (d) =>
    !d
      ? 'Sin fecha'
      : d === today
        ? 'Hoy'
        : d === shift(today, 1)
          ? 'Mañana'
          : format(d, { day: 'numeric', month: 'short' });
  const action = teacher ? (
    <button className="adm-primary" disabled={!classes.length} onClick={create}>
      <Plus />
      Nueva actividad
    </button>
  ) : (
    <button className="adm-primary" onClick={() => go('tasks')}>
      <ClipboardList />
      Ver mis tareas
    </button>
  );
  const showAll = (id) => (
    <button className="link" onClick={() => go(id)}>
      Ver todas
      <ArrowRight />
    </button>
  );
  const status = problem ? (
    <p role="alert">
      No se pudieron consultar las actividades.{' '}
      <button className="link" onClick={retry}>
        Reintentar
      </button>
    </p>
  ) : loading ? (
    <p role="status">Consultando actividades…</p>
  ) : null;
  function row(t) {
    const c = byId.get(t.class_id);
    if (!c) return null;
    return (
      <button key={t.id} className="task row" onClick={() => openTask(t)}>
        <span className="tile" style={{ background: palette[c.i][0], color: palette[c.i][1] }}>
          {teacher ? <FileCheck2 /> : <NotebookPen />}
        </span>
        <span className="grow">
          <strong>{t.title}</strong>
          <small>{[c.title, teacher && group(c), teacher && due(t.day)].filter(Boolean).join(' · ')}</small>
        </span>
        {teacher ? (
          <span className={'status ' + (t.left ? '' : 'ok')}>
            {t.left
              ? t.left + ' por revisar'
              : t.received
                ? t.received + (t.received === 1 ? ' recibida' : ' recibidas')
                : 'Sin entregas'}
          </span>
        ) : (
          <span className={'deadline ' + (t.done ? 'ok' : t.day === today || t.overdue ? 'today' : '')}>
            {t.done ? 'Entregada' : t.overdue ? 'Vencida' : due(t.day)}
            {(t.done || t.overdue) && <small>{due(t.day)}</small>}
          </span>
        )}
        <ChevronRight />
      </button>
    );
  }
  const empty = (message) => <p className="empty">{message}</p>;
  const list = (items, message) => status || (items.length ? items.map(row) : empty(message));
  const selected = rows.filter((t) => t.day === day);
  const agenda = (
    <section className="adm-box agenda">
      <div className="head">
        <h2>Mi agenda</h2>
        <div className="arrows">
          <button aria-label="Semana anterior" onClick={() => setDay(shift(day, -7))}>
            <ChevronLeft />
          </button>
          <button aria-label="Semana siguiente" onClick={() => setDay(shift(day, 7))}>
            <ChevronRight />
          </button>
        </div>
      </div>
      {page === 'calendar' && (
        <label>
          Ir a la fecha{' '}
          <input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
      )}
      <div className="week">
        {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d, i) => {
          const key = shift(monday(day), i);
          return (
            <button
              key={key}
              aria-label={format(key, { dateStyle: 'full' })}
              aria-pressed={day === key}
              onClick={() => setDay(key)}
            >
              <small>{d}</small>
              <b>{dateOf(key).getUTCDate()}</b>
              {rows.some((t) => t.day === key) && <i />}
            </button>
          );
        })}
      </div>
      <div className="agenda-date">
        <span>{format(day, { dateStyle: 'full' })}</span>
        {day !== today && (
          <button className="link" onClick={() => setDay(null)}>
            Hoy
          </button>
        )}
      </div>
      {list(
        page === 'calendar' ? selected : selected.slice(0, 3),
        'Sin entregas programadas para este día.',
      )}
      {page !== 'calendar' && (
        <button className="link" onClick={() => go('calendar')}>
          Abrir calendario
          <ArrowRight />
        </button>
      )}
    </section>
  );
  const cards = <Classes {...{ classes, teacher, enter }} />;
  if (page === 'classes')
    return (
      <>
        <Heading title="Mis clases">{teacher && action}</Heading>
        {cards}
      </>
    );
  if (page === 'calendar')
    return (
      <>
        <Heading title="Calendario" subtitle="Fechas de entrega de tus clases" />
        <div className="pair calendar">
          {agenda}
          <section className="adm-box">
            <h2>Actividades</h2>
            {list(rows, 'Sin actividades registradas.')}
          </section>
        </div>
      </>
    );
  if (page === 'tasks')
    return (
      <>
        <Heading title={labels.tasks[0]}>{teacher && action}</Heading>
        <div className="tabs">
          {['Todas', 'Pendientes', teacher ? 'Sin revisiones pendientes' : 'Entregadas'].map((x) => (
            <button key={x} aria-pressed={filter === x} onClick={() => setFilter(x)}>
              {x}
            </button>
          ))}
        </div>
        <section className="adm-box">
          {list(
            rows.filter((t) => filter === 'Todas' || pending(t) === (filter === 'Pendientes')),
            'Sin actividades para este filtro.',
          )}
        </section>
      </>
    );
  const hour = Number(
    new Intl.DateTimeFormat('es-VE', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'America/Caracas',
    }).format(new Date()),
  );
  const greeting = teacher
    ? hour < 12
      ? 'Buenos días'
      : hour < 19
        ? 'Buenas tardes'
        : 'Buenas noches'
    : 'Hola';
  const date = format(today, { dateStyle: 'full' });
  return (
    <>
      <Heading
        title={greeting + ', ' + person.nombre.trim().split(/\s+/)[0]}
        subtitle={
          <>
            <CalendarDays />
            {date[0].toUpperCase() + date.slice(1)}
          </>
        }
      >
        {action}
      </Heading>
      <div className="pair">
        <section className="adm-box queue">
          <div className="head">
            <h2>{teacher ? 'Entregas por revisar' : 'Próximas entregas'}</h2>
            {showAll('tasks')}
          </div>
          {list(todo.slice(0, 3), 'Estás al día.')}
          {!status && (
            <div className="summary">
              <Clock3 />
              {teacher
                ? total +
                  (total === 1 ? ' entrega pendiente de revisión' : ' entregas pendientes de revisión')
                : todo.filter((t) => t.day === today).length +
                  ' para hoy · ' +
                  total +
                  (total === 1 ? ' pendiente' : ' pendientes') +
                  ' en total'}
            </div>
          )}
        </section>
        {agenda}
      </div>
      <div className="head class-head">
        <h2>Mis clases</h2>
        {showAll('classes')}
      </div>
      {cards}
      <div className="head class-head">
        <h2>Accesos rápidos</h2>
      </div>
      <div className="shortcuts">
        {(teacher ? ['boletin', 'estudiantes', 'seguimiento'] : ['boletin', 'bienestar', 'finanzas']).map(
          (id) => {
            const [label, I] = labels[id];
            return (
              <button key={id} onClick={() => go(id)}>
                <I />
                {label}
                <ArrowUpRight />
              </button>
            );
          },
        )}
      </div>
    </>
  );
}
