export function validQuestions(questions) {
  return Array.isArray(questions) && questions.length > 0 && questions.every(q =>
    typeof q.texto === 'string' && q.texto.trim() &&
    Array.isArray(q.respuestas) && q.respuestas.length >= 2 &&
    q.respuestas.every(r => typeof r === 'string' && r.trim()) &&
    Number.isInteger(q.correcta) && q.correcta >= 0 && q.correcta < q.respuestas.length
  );
}

export function removeOption(question, index) {
  const key = question.correcta;
  return {
    ...question,
    respuestas: question.respuestas.filter((_, i) => i !== index),
    correcta: key === index ? null : key > index ? key - 1 : key,
  };
}

export async function editableQuestions(db, item) {
  const {data, error} = await db.from('quiz_keys').select('revision,solutions').eq('quiz_id', item.id).single();
  if (error || !data?.revision || data.revision !== item.data?.revision) {
    throw new Error('No se pudo obtener la clave vigente. Actualiza la clase y vuelve a intentarlo.');
  }
  return item.data.preguntas.map((q, i) => ({
    ...q, respuestas: [...q.respuestas], correcta: data.solutions[i],
  }));
}

export function quizResult(row) {
  if (!Array.isArray(row?.answers_data) || !Number.isInteger(row.score) || !Number.isInteger(row.correct_answers)) {
    throw new Error('No se pudo confirmar el resultado.');
  }
  return {score:row.score, correctas:row.correct_answers, total:row.answers_data.length, detalles:row.answers_data};
}

export async function submitQuiz(db, item, answers) {
  if (!item.data?.revision) throw new Error('Es necesario actualizar el cuestionario antes de enviarlo.');
  const {data,error} = await db.rpc('submit_quiz', {
    p_quiz:item.id, p_revision:item.data.revision,
    p_choices:item.data.preguntas.map((_, i) => answers[i] ?? null),
  });
  if (error) throw error;
  return quizResult(data);
}

// Solo para que el docente pruebe su propia actividad. No escribe un intento.
export async function previewQuiz(db, item, answers) {
  const questions = await editableQuestions(db,item);
  const detalles = questions.map((q,i) => ({...q,userChoice:answers[i],isCorrect:q.correcta===answers[i]}));
  const correctas = detalles.filter(q=>q.isCorrect).length;
  return {score:Math.round(100*correctas/questions.length),correctas,total:questions.length,detalles};
}
