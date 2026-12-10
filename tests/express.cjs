const assert = require('node:assert/strict');
const { app } = require('../backend/dist/index.js');
const server = app.listen(0, '127.0.0.1', async () => {
  try {
    for (const [name, status] of [
      ['health', 200],
      ['contact', 400],
      ['admissions', 400],
      ['tutor', 401],
    ]) {
      const response = await fetch(
        'http://127.0.0.1:' + server.address().port + '/api/' + name,
        name === 'health'
          ? {}
          : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
      );
      assert.equal(response.status, status, name);
      await response.json();
      console.log(name, status);
    }
  } finally {
    server.close();
  }
});
