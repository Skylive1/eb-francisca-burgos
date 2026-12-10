const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../src/components/Aula/agenda.mjs');
test('La agenda conserva fechas escolares y cambia de mes y año sin desplazar el día', async () => {
  const { dayKey, shift, monday } = await load();
  assert.equal(dayKey('2026-12-09'), '2026-12-09');
  assert.equal(dayKey('2026-12-10T02:00:00Z'), '2026-12-09');
  assert.equal(shift('2026-12-31', 1), '2027-01-01');
  assert.equal(monday('2027-01-03'), '2026-12-28');
});
test('Una nota cero cuenta como revisada y un cuestionario completado no pide corrección manual', async () => {
  const { summarize } = await load();
  const rows = summarize(
    [{ id: 1 }, { id: 2, type: 'cuestionario' }, { id: 3 }],
    [
      { task_id: 1, score: 0 },
      { task_id: 1, score: null },
      { task_id: 1, status: 'calificado' },
    ],
    [{ quiz_id: 2 }],
    '2026-12-09',
  );
  assert.deepEqual(
    rows.map((t) => [t.received, t.left, t.done]),
    [
      [3, 1, true],
      [1, 0, true],
      [0, 0, false],
    ],
  );
});
test('Primero las entregas próximas, después las sin fecha y por último las vencidas', async () => {
  const { summarize } = await load();
  assert.deepEqual(
    summarize(
      [{ id: 1, due_date: '2026-12-07' }, { id: 2 }, { id: 3, due_date: '2026-12-09' }],
      [],
      [],
      '2026-12-09',
    ).map((t) => t.id),
    [3, 2, 1],
  );
});
test('Una lectura denegada no se interpreta como una lista vacía', async () => {
  const { readAll } = await load();
  await assert.rejects(
    readAll(() => ({ range: async () => ({ error: new Error('denegada') }) })),
    /denegada/,
  );
});

test('La agenda consulta solo las clases indicadas y filtra ambas entregas por estudiante', async () => {
  const { loadAgenda } = await load();
  const calls = [];
  const db = {
    from(table) {
      const filters = { table };
      calls.push(filters);
      return {
        select() {
          return this;
        },
        order() {
          return this;
        },
        eq(k, v) {
          filters[k] = v;
          return this;
        },
        in(k, v) {
          filters[k] = v;
          return this;
        },
        range: async () => ({
          data:
            table === 'tasks'
              ? [
                  { id: 4, type: 'tarea' },
                  { id: 5, type: 'cuestionario' },
                ]
              : [],
        }),
      };
    },
  };
  await loadAgenda(db, [], 9);
  assert.equal(calls.length, 0);
  await loadAgenda(db, [{ id: 7 }], 9);
  assert.deepEqual(calls, [
    { table: 'tasks', class_id: [7] },
    { table: 'task_submissions', task_id: [4], student_id: 9 },
    { table: 'quiz_attempts', quiz_id: [5], student_id: 9 },
  ]);
});
test('La paginación conserva las entregas posteriores a la primera página', async () => {
  const { readAll } = await load();
  const data = Array.from({ length: 1001 }, (_, i) => i);
  const result = await readAll(() => ({ range: async (a, b) => ({ data: data.slice(a, b + 1) }) }));
  assert.deepEqual(result, data);
});
