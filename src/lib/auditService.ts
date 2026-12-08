import { supabase } from './supabaseClient';

export interface DeviceInfo {
  deviceType: string;
  os: string;
  browser: string;
  label: string;
}

/**
 * Identifica automáticamente el tipo de equipo, sistema operativo y navegador real
 * desde el que el usuario está operando.
 */
export function detectDeviceInfo(): DeviceInfo {
  if (typeof navigator === 'undefined') {
    return {
      deviceType: 'Desconocido',
      os: 'Desconocido',
      browser: 'Desconocido',
      label: 'Dispositivo desconocido',
    };
  }

  const ua = navigator.userAgent || '';
  const uaData = (navigator as unknown as { userAgentData?: { mobile?: boolean; platform?: string } }).userAgentData;
  const isElectron = /Electron/i.test(ua);

  // 1. Tipo de dispositivo
  const isIPad =
    /iPad/i.test(ua) ||
    (navigator.platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1);
  const isTablet = isIPad || (/Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)));
  const isMobile =
    !isTablet && (Boolean(uaData?.mobile) || /Mobi|iPhone|iPod|Windows Phone/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua)));

  let deviceType = 'PC / Laptop';
  if (isElectron) deviceType = 'App de Escritorio';
  else if (isTablet) deviceType = 'Tablet';
  else if (isMobile) deviceType = 'Teléfono Móvil';

  // 2. Sistema operativo
  let os = uaData?.platform || 'Desconocido';
  if (/Windows NT 10\.0/i.test(ua)) os = 'Windows 10/11';
  else if (/Windows NT 6\.3/i.test(ua)) os = 'Windows 8.1';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Android\s?([\d.]+)?/i.test(ua)) {
    const match = ua.match(/Android\s?([\d.]+)/i);
    os = match?.[1] ? `Android ${match[1].split('.')[0]}` : 'Android';
  } else if (/iPhone/i.test(ua)) {
    const match = ua.match(/OS\s([\d_]+)/i);
    const ver = match?.[1] ? match[1].split('_')[0] : '';
    os = ver ? `iPhone (iOS ${ver})` : 'iPhone (iOS)';
  } else if (isIPad || /iPod/i.test(ua)) {
    os = 'iPadOS / iOS';
  } else if (/CrOS/i.test(ua)) {
    os = 'ChromeOS';
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  // 3. Navegador
  let browser = 'Navegador Web';
  if (isElectron) browser = 'App Institucional';
  else if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) {
    const isBrave = Boolean((navigator as unknown as { brave?: unknown }).brave);
    browser = isBrave ? 'Brave' : 'Google Chrome';
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = 'Safari';
  }

  const label = `${deviceType} • ${browser} en ${os}`;
  return { deviceType, os, browser, label };
}

/**
 * Devuelve una etiqueta legible del dispositivo detectado automáticamente.
 */
export function detectDeviceLabel(): string {
  return detectDeviceInfo().label;
}

export interface AuditEventInput {
  action: string;
  entity: string;
  entityId?: string | null;
  details?: string | Record<string, unknown>;
}

/**
 * Registra un evento de auditoría del Aula Virtual en public.audit_logs.
 * Avisa si la operación principal se completó sin registro de auditoría.
 */
export async function logAuditEvent({
  action,
  entity,
  entityId = null,
  details = '',
}: AuditEventInput): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) throw new Error('Sesión no disponible');

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const userRole = profile?.role || (user.user_metadata?.role as string) || 'user';
    const serializedDetails =
      typeof details === 'string' ? { summary: details } : details;

    const { error } = await supabase.from('audit_logs').insert({
      user_id: user.id,
      user_role: userRole,
      action,
      entity,
      entity_id: entityId ? String(entityId) : null,
      details: serializedDetails,
      user_agent: detectDeviceLabel(),
    });
    if (error) throw error;
  } catch (err) {
    window.dispatchEvent(new CustomEvent('school-warning',{detail:'La operación no quedó registrada en auditoría. Informa a administración.'}));
    console.warn('[Audit] No se pudo registrar evento de auditoría:', err);
  }
}
