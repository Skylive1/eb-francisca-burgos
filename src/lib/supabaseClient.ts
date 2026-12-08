import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Falta configurar Supabase.');
export const supabase = createClient(url, key);
export const createIsolatedAuthClient = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'school-signup' }
});

export async function schoolAction(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('aula-segura', { body });
  if (error || !data) throw new Error('No se pudo completar la operación. Comprueba los datos, la conexión y el estado de la cuenta.');
  return data;
}

export function schoolRoute(role: unknown) {
  switch (role) {
    case 'admin': case 'director': return '/admin';
    case 'teacher': case 'profesor': return '/profesor';
    case 'student': case 'estudiante': return '/dashboard';
    default: return null;
  }
}

export async function login(identifier: string, password: string) {
  const id = identifier.trim();
  const result = id.includes('@')
    ? await supabase.auth.signInWithPassword({ email: id, password })
    : await supabase.auth.setSession(await schoolAction({ action: 'login', id, password }));
  if (result.error || !result.data.user) throw new Error('Acceso denegado');
  const { data } = await supabase.from('profiles').select('role').eq('id', result.data.user.id).single();
  const route = schoolRoute(data?.role);
  if (!route) {
    await supabase.auth.signOut({scope:'local'});
    throw new Error('Perfil no autorizado');
  }
  return route;
}

export async function privateUrl(bucket: 'task-submissions'|'enrollments', stored: string) {
  const marker = '/storage/v1/object/public/' + bucket + '/';
  const path = stored.includes(marker) ? decodeURIComponent(stored.split(marker)[1].split('?')[0]) : stored;
  if (!path || path.includes('://') || path.split('/').includes('..')) throw new Error('Archivo inválido');
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 120);
  if (error || !data) throw new Error('No se pudo abrir el archivo privado.');
  return data.signedUrl;
}

export async function openPrivate(event: React.MouseEvent, bucket: 'task-submissions'|'enrollments', stored: string) {
  event.preventDefault();
  const tab = window.open('about:blank','_blank');
  if (tab) tab.opener = null;
  try {
    const link = await privateUrl(bucket, stored);
    if (tab) tab.location.replace(link);
    else window.location.assign(link);
  } catch {
    tab?.close();
    window.alert('No se pudo acceder al archivo. Comprueba tu sesión y tus permisos.');
  }
}