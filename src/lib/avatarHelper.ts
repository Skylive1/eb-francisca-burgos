export const INSTITUCION_AVATAR = '/Fondo-Nuevo.png';

export interface AvatarInfo {
  src: string;
  isDefault: boolean;
  imgClass: string;
}

export interface ChangeRequestPayload {
  value: string;
  device: string;
  reason: string;
}

export function isDefaultOrPlaceholderAvatar(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower === '/fondo-nuevo.png' ||
    lower === '/gotica_perfil.png' ||
    lower === '/anonymous-avatar.png' ||
    lower.includes('ui-avatars.com')
  );
}

export function getAvatarInfo(url?: string | null): AvatarInfo {
  if (isDefaultOrPlaceholderAvatar(url)) {
    return {
      src: INSTITUCION_AVATAR,
      isDefault: true,
      imgClass: 'object-contain p-1 bg-white',
    };
  }
  return {
    src: url as string,
    isDefault: false,
    imgClass: 'object-cover',
  };
}

export function handleAvatarError(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.getAttribute('src') === INSTITUCION_AVATAR) return;
  img.onerror = null;
  img.src = INSTITUCION_AVATAR;
  img.classList.remove('object-cover');
  img.classList.add('object-contain', 'p-1', 'bg-white');
}

/**
 * Serializa una solicitud de cambio de correo o contraseña incluyendo
 * el dispositivo y la razón obligatoria dentro de profile_requests.new_value.
 */
export function encodeChangeRequestPayload(payload: ChangeRequestPayload): string {
  return JSON.stringify({
    value: payload.value.trim(),
    device: payload.device.trim(),
    reason: payload.reason.trim(),
  });
}

/**
 * Parsea profile_requests.new_value soportando tanto el formato estructurado JSON
 * como solicitudes antiguas guardadas como texto simple.
 */
export function parseChangeRequestPayload(raw?: string | null): ChangeRequestPayload {
  if (!raw) {
    return { value: '', device: '', reason: '' };
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        return {
          value: typeof parsed.value === 'string' ? parsed.value : '',
          device: typeof parsed.device === 'string' ? parsed.device : '',
          reason: typeof parsed.reason === 'string' ? parsed.reason : '',
        };
      }
    } catch {
      // Fallback a texto plano
    }
  }
  return { value: trimmed, device: '', reason: '' };
}

/**
 * Redimensiona y comprime una imagen de perfil a un cuadrado optimizado (JPEG ~35-70 KB)
 * para que cualquier foto de celular o PC suba rápido y sin errores de tamaño.
 */
export function compressAvatarFile(file: File, maxSize = 400, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('El archivo debe ser una imagen (JPG, PNG o WebP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('La imagen supera los 10 MB permitidos.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('No se pudo procesar la imagen en el navegador.'));
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, maxSize, maxSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };

    img.src = objectUrl;
  });
}
