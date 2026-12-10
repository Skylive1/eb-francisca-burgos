const test = require('node:test');
const assert = require('node:assert/strict');
const helpers = () => import('../src/lib/quizzes.mjs');
const questions = [{texto:'A', respuestas:['a','b']},{texto:'B', respuestas:['x','y']}];
const item = {id:'q', data:{revision:'v1',preguntas:questions}};

test('El envío conserva el índice cero y las omisiones, y usa solo la nota confirmada', async () => {
  const {submitQuiz} = await helpers();
  const db = {rpc:async(name, args)=>{
    assert.equal(name,'submit_quiz');
    assert.deepEqual(args,{p_quiz:'q',p_revision:'v1',p_choices:[0,null]});
    return {data:{score:50,correct_answers:1,answers_data:questions}};
  }};
  assert.deepEqual(await submitQuiz(db,item,{0:0}),{score:50,correctas:1,total:2,detalles:questions});
  await assert.rejects(submitQuiz({rpc:async()=>({error:Error('denegado')})},item,{}),/denegado/);
  await assert.rejects(submitQuiz({rpc:async()=>({data:null})},item,{}));
  await assert.rejects(submitQuiz(db,{data:{preguntas:questions}},{}),/actualizar/i);
});

test('La edición usa la clave de la misma versión y conserva la selección al borrar opciones', async () => {
  const {editableQuestions,removeOption,validQuestions} = await helpers();
  const db = result => ({from:()=>({select(){return this},eq(){return this},single:async()=>result})});
  const q = await editableQuestions(db({data:{revision:'v1',solutions:[1,0]}}),item);
  assert.equal(q[0].correcta,1);
  assert.equal(questions[0].correcta,undefined);
  assert.ok(validQuestions(q));
  assert.ok(!validQuestions([]));
  assert.ok(!validQuestions([{...q[0],texto:' '}]));
  assert.ok(!validQuestions([{...q[0],respuestas:['a',' ']}]));
  const three={...q[0],respuestas:['a','b','c']};
  assert.equal(removeOption(three,0).correcta,0);
  assert.ok(!validQuestions([removeOption(three,1)]));
  assert.equal(three.respuestas.length,3);
  await assert.rejects(editableQuestions(db({data:{revision:'v2',solutions:[1,0]}}),item));
});
