// Traduce una respuesta de error de Gemini al mensaje que ve el usuario.
// Es una función pura (sin Deno ni red) para poder probarla con Vitest.

export interface RespuestaError {
  status: number;
  error: string;
}

interface Violacion {
  quotaId?: string;
  quotaValue?: string | number;
}

interface DetalleGoogle {
  '@type'?: string;
  violations?: Violacion[];
  retryDelay?: string;
}

const LIMITE_GENERICO = 'Hay demasiadas solicitudes en este momento. Intenta más tarde.';

function leerDetalles(cuerpo: string): DetalleGoogle[] | null {
  try {
    const datos = JSON.parse(cuerpo) as { error?: { details?: DetalleGoogle[] } };
    if (!datos?.error) return null;
    return Array.isArray(datos.error.details) ? datos.error.details : [];
  } catch {
    return null;
  }
}

// Los mensajes no nombran la IA, Google ni el modelo: para el usuario es una
// función más de la app. El detalle técnico queda en el registro del servidor.
export function mensajeErrorGemini(status: number, cuerpo: string): RespuestaError {
  if (status !== 429) return { status: 502, error: 'No se pudo dividir la letra. Intenta de nuevo.' };

  const sinCuota = {
    status: 429,
    error: 'Esta función no está disponible en este momento. Esperar no lo resuelve: avísale al administrador de la app.',
  };

  if (/limit:\s*0\b/i.test(cuerpo)) return sinCuota;

  const detalles = leerDetalles(cuerpo);
  if (detalles === null) return { status: 429, error: LIMITE_GENERICO };

  const violaciones = detalles
    .filter((d) => d['@type']?.endsWith('google.rpc.QuotaFailure'))
    .flatMap((d) => d.violations ?? []);
  const reintento = detalles.find((d) => d['@type']?.endsWith('google.rpc.RetryInfo'))?.retryDelay;

  // Google responde un 429 sin decir qué cuota se agotó cuando el plan gratis no
  // cubre la solicitud (p. ej. la búsqueda de Google en un modelo sin cuota
  // gratis). Si fuera un límite por uso, traería QuotaFailure o RetryInfo.
  if (violaciones.length === 0 && !reintento) return sinCuota;
  if (violaciones.some((v) => String(v.quotaValue) === '0')) return sinCuota;

  if (violaciones.some((v) => /PerDay/i.test(v.quotaId ?? ''))) {
    return { status: 429, error: 'Se alcanzó el límite de hoy. Intenta de nuevo mañana.' };
  }

  if (reintento || violaciones.some((v) => /PerMinute/i.test(v.quotaId ?? ''))) {
    const segundos = Math.ceil(parseFloat(reintento ?? ''));
    const espera = Number.isFinite(segundos) && segundos > 0 ? `${segundos} segundos` : 'un minuto';
    return { status: 429, error: `Hubo muchas solicitudes seguidas. Espera ${espera} e intenta de nuevo.` };
  }

  return { status: 429, error: LIMITE_GENERICO };
}
