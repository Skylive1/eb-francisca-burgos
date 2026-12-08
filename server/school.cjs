// Keep configuration and network access inside the request, after validation.
function fields(body, required) {
  const clean = {};
  for (const k of [...required, 'message']) {
    const value = body?.[k] ?? '';
    if (typeof value !== 'string' || value.length > (k === 'message' ? 8000 : 320)) return null;
    clean[k] = value.trim();
    if (required.includes(k) && !clean[k]) return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email) || /[\r\n]/.test(clean.subject || '')) return null;
  return clean;
}

async function request(path, row) {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw Error('Supabase no configurado');
  const res = await fetch(new URL('/rest/v1/' + path, url), {
    method: row ? 'POST' : 'GET',
    headers: { apikey: key, 'Content-Type':'application/json', Prefer:'return=minimal' },
    body: row ? JSON.stringify(row) : undefined,
    signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) throw Error('Supabase HTTP ' + res.status);
  if (!row) return res.json();
}

async function mail({subject, text}) {
  const user = process.env.EMAIL_USER, pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    const err = Error('Correo no configurado');
    err.code = 'MAIL_CONFIG';
    throw err;
  }
  const transport = require('nodemailer').createTransport({
    service:'gmail', auth:{user,pass}, connectionTimeout:10000, greetingTimeout:10000, socketTimeout:15000
  });
  const result = await transport.sendMail({from:user,to:process.env.ADMIN_EMAIL || user,subject,text});
  if (!result.accepted?.length) throw Error('Sin destinatario aceptado');
}

function method(req,res,allowed) {
  if (req.method === allowed) return true;
  res.setHeader('Allow',allowed);
  res.status(405).json({error:'Método no permitido.'});
  return false;
}

module.exports = {fields, method, mail, insert:row=>request('admissions',row),
  news:()=>request('school_news?select=*&order=created_at.desc')};
