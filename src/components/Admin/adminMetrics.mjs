// Group longer ranges without inventing activity between recorded dates.
export function chartIntervals(points) {
  if (!points) return null;
  const size = points.length <= 31 ? 1 : points.length <= 180 ? 7 : 30;
  const result = [];
  for (let i = 0; i < points.length; i += size) {
    const group = points.slice(i, i + size);
    result.push({
      date: group[0].date,
      end: group[group.length - 1].date,
      count: group.reduce((total, item) => total + item.count, 0)
    });
  }
  return result;
}

// Only ignore the four exact, unchanged examples created by the old local client.
const examples = [
  ['08-15', 'Inscripción Año Escolar 2026-2027', 150, 'paid'],
  ['09-01', 'Mensualidad Septiembre 2026', 50, 'paid'],
  ['10-01', 'Mensualidad Octubre 2026', 50, 'paid'],
  ['11-01', 'Mensualidad Noviembre 2026', 50, 'pending']
];
export function isLegacyExample(tx, studentId) {
  if (tx.student_id !== studentId || Object.keys(tx).length !== 7) return false;
  return examples.some(([day, concept, amount, status], i) =>
    tx.id === 'tx-seed-' + studentId + '-' + (i + 1) &&
    tx.concept === concept && tx.amount === amount && tx.status === status &&
    tx.due_date === '2026-' + day && tx.created_at === tx.due_date + 'T12:00:00.000Z'
  );
}
