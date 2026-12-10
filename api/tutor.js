// Only the server holds the provider credential. Never log prompts, replies or tokens.
const limits = new Map();
async function role(token) {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL,
    key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const headers = { apikey: key, Authorization: 'Bearer ' + token };
  const user = await fetch(url + '/auth/v1/user', { headers, signal: AbortSignal.timeout(8000) });
  if (!user.ok) return null;
  const { id } = await user.json();
  if (!id) return null;
  const response = await fetch(url + '/rest/v1/profiles?select=role&id=eq.' + encodeURIComponent(id), {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const value = (await response.json())[0]?.role;
  if (!['student', 'estudiante', 'teacher', 'profesor', 'admin', 'director'].includes(value)) return null;
  const now = Date.now();
  for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
  const bucket = limits.get(id) || { count: 0, until: now + 60000 };
  limits.set(id, bucket);
  return ++bucket.count > 12 ? 'limited' : value;
}
async function answer(message, history, role) {
  const key = process.env.GEMINI_API_KEY,
    model = process.env.GEMINI_MODEL;
  if (!key || !model || !/^[-a-zA-Z0-9.]+$/.test(model)) throw Error('configuration');
  const response = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text:
                'Eres el tutor del colegio Francisca Elena Burgos. Responde en español a consultas educativas de forma clara. El perfil es ' +
                role +
                '. No tienes acceso a expedientes, horarios ni acciones del colegio. No solicites datos personales.',
            },
          ],
        },
        contents: [...history, { role: 'user', content: message }].map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: 1200 },
      }),
    },
  );
  if (!response.ok) throw Error('provider');
  const body = await response.json();
  const text = body.candidates?.[0]?.content?.parts
    ?.filter((p) => !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
  if (!text) throw Error('empty');
  return text;
}
module.exports = async function tutor(req, res, services = { role, answer }) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });
  if (req.method !== 'POST') return fail(405, 'Método no permitido.');
  const token = req.headers?.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) return fail(401, 'Inicia sesión.');
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  const history = req.body?.history ?? [];
  if (
    !message ||
    message.length > 3000 ||
    !Array.isArray(history) ||
    history.length > 6 ||
    history.some(
      (m) =>
        !['user', 'assistant'].includes(m?.role) ||
        typeof m.content !== 'string' ||
        !m.content.trim() ||
        m.content.length > 3000,
    )
  )
    return fail(400, 'Revisa la consulta.');
  try {
    const role = await services.role(token);
    if (role === 'limited') return fail(429, 'Espera un minuto antes de volver a consultar.');
    if (!role) return fail(403, 'No se pudo verificar tu acceso.');
    return res.status(200).json({ text: await services.answer(message, history, role) });
  } catch {
    return fail(503, 'El tutor no está disponible en este momento. Intenta de nuevo más tarde.');
  }
};
