// Keep configuration and network access inside the request, after validation.
function fields(body, required) {
  const clean = {};
  for (const k of new Set([...required, 'message'])) {
    const value = body?.[k] ?? '';
    if (typeof value !== 'string' || value.length > (k === 'message' ? 8000 : 320)) return null;
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value) || (k !== 'message' && /[\r\n]/.test(value))) return null;
    clean[k] = value.trim();
    if (required.includes(k) && !clean[k]) return null;
  }
  if (!/^[^\s@,;<>:"\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(clean.email)) return null;
  if (clean.phone && (!/^\+?[\d ().-]+$/.test(clean.phone) || !/\d/.test(clean.phone))) return null;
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

// Identificadores públicos de la plantilla que ya usa el colegio.
// La clave privada opcional para clientes REST nunca se entrega al navegador.
function delivery(params) {
  return {
    serviceId: process.env.EMAILJS_SERVICE_ID || 'service_mer5y18',
    templateId: process.env.EMAILJS_TEMPLATE_ID || 'template_q76xiya',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '8hwM5ErrYtzPhV_Wa',
    params
  };
}

async function mail(params) {
  const config = delivery(params);
  const result = await fetch('https://api.emailjs.com/api/v1.0/email/send',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({service_id:config.serviceId,template_id:config.templateId,
      user_id:config.publicKey,template_params:params,accessToken:process.env.EMAILJS_PRIVATE_KEY}),
    signal:AbortSignal.timeout(15000)
  });
  if (!result.ok || (await result.text()).trim() !== 'OK') {
    throw Object.assign(Error('EmailJS no confirmó el envío'),{code:'EMAILJS_'+result.status});
  }
}

function method(req,res,allowed) {
  if (req.method === allowed) return true;
  res.setHeader('Allow',allowed);
  res.status(405).json({error:'Método no permitido.'});
  return false;
}

module.exports = {fields, method, mail, delivery, insert:row=>request('admissions',row),
  news:()=>request('school_news?select=id,title,content,image_url,link_url,gallery_urls,created_at&order=created_at.desc')};
