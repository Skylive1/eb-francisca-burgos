const caracas = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas' });
export function dayKey(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) return value;
  const d = new Date(value);
  return Number.isNaN(+d) ? '' : caracas.format(d);
}
export const dateOf = (key) => new Date(key + 'T12:00:00Z');
export const shift = (key, n) => new Date(+dateOf(key) + 86400000 * n).toISOString().slice(0, 10);
export const monday = (key) => shift(key, -((dateOf(key).getUTCDay() + 6) % 7));
export const format = (key, options) =>
  dateOf(key).toLocaleDateString('es-VE', { ...options, timeZone: 'UTC' });

export function summarize(tasks, submissions, attempts, today) {
  const counts = new Map(tasks.map((t) => [t.id, { received: 0, left: 0 }]));
  for (const row of submissions) {
    const c = counts.get(row.task_id);
    if (!c) continue;
    c.received++;
    if (row.score == null && row.status !== 'calificado') c.left++;
  }
  for (const row of attempts) {
    const c = counts.get(row.quiz_id);
    if (c) c.received++;
  }
  const rank = (t) => (t.overdue ? 2 : t.day ? 0 : 1);
  return tasks
    .map((t) => {
      const day = dayKey(t.due_date),
        count = counts.get(t.id);
      return { ...t, ...count, day, overdue: !!day && day < today, done: count.received > 0 };
    })
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.day.localeCompare(b.day) ||
        String(a.title).localeCompare(String(b.title), 'es'),
    );
}

export async function readAll(query) {
  const rows = [];
  for (;;) {
    const { data, error } = await query().range(rows.length, rows.length + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}
async function batches(ids, query) {
  const rows = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    rows.push(...(await readAll(() => query(batch))));
  }
  return rows;
}
export async function loadAgenda(db, classes, studentId) {
  const tasks = await batches(
    classes.map((c) => c.id),
    (ids) => db.from('tasks').select('id,title,class_id,type,due_date').in('class_id', ids).order('id'),
  );
  const scoped = (q) => (studentId ? q.eq('student_id', studentId) : q);
  const ids = (quiz) => tasks.filter((t) => (t.type === 'cuestionario') === quiz).map((t) => t.id);
  const [submissions, attempts] = await Promise.all([
    batches(ids(false), (batch) =>
      scoped(db.from('task_submissions').select('task_id,status,score').in('task_id', batch))
        .order('task_id')
        .order('student_id'),
    ),
    batches(ids(true), (batch) =>
      scoped(db.from('quiz_attempts').select('quiz_id').in('quiz_id', batch))
        .order('quiz_id')
        .order('student_id'),
    ),
  ]);
  return { tasks, submissions, attempts };
}
