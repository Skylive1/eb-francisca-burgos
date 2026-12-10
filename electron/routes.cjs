const path = require('node:path');
function localFile(raw, root) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'school:' || u.host !== 'portal' || u.username || u.password) return null;
    const route = decodeURIComponent(u.pathname);
    if (/[\\:\x00]/.test(route) || route.split('/').includes('..') || route.startsWith('/api/'))
      return null;
    const file = path.resolve(root, '.' + (path.extname(route) ? route : '/index.html'));
    return file.startsWith(path.resolve(root) + path.sep) ? file : null;
  } catch {
    return null;
  }
}
module.exports = { localFile };
