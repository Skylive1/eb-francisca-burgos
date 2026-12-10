const test = require('node:test'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const { localFile } = require('../electron/routes.cjs');
test('Escritorio resuelve rutas de React y recursos sin salir de dist', () => {
  const resolve = (u) => localFile(u, 'dist');
  for (const route of ['/admin-login', '/admin', '/portal?x=1'])
    assert.equal(resolve('school://portal' + route), path.resolve('dist/index.html'));
  assert.equal(resolve('school://portal/assets/app.js'), path.resolve('dist/assets/app.js'));
  for (const u of [
    'file:///private.txt',
    'school://other/x',
    'school://portal/..%2fsecret.txt',
    'school://portal/%5Csecret',
    'school://portal/api/tutor',
  ])
    assert.equal(resolve(u), null);
});
