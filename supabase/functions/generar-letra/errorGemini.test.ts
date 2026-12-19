import { describe, it, expect } from 'vitest';
import { mensajeErrorGemini } from './errorGemini.ts';

// Respuesta real de Google del 19-dic-2026: el plan gratis no cubre la búsqueda
// de Google para el modelo. No trae QuotaFailure ni RetryInfo.
const SIN_CUOTA_REAL = JSON.stringify({
  error: {
    code: 429,
    message: 'You exceeded your current quota, please check your plan and billing details. ' +
      'For more information on this error, head to: https://aistudio.google.com/docs/rate-limits. ' +
      'To monitor your current usage, head to: https://aistudio.google.com/rate-limit. ',
    status: 'RESOURCE_EXHAUSTED',
    details: [{
      '@type': 'type.googleapis.com/google.rpc.Help',
      links: [{ description: 'Learn more about Gemini API quotas', url: 'https://aistudio.google.com/docs/rate-limits' }],
    }],
  },
});

function error429(violaciones: object[], retryDelay?: string): string {
  const details: object[] = [{ '@type': 'type.googleapis.com/google.rpc.QuotaFailure', violations: violaciones }];
  if (retryDelay) details.push({ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay });
  return JSON.stringify({ error: { code: 429, message: 'You exceeded your current quota.', status: 'RESOURCE_EXHAUSTED', details } });
}

describe('mensajeErrorGemini', () => {
  it('el 429 real sin detalle de cuota no dice "intenta más tarde": avisa que no está disponible', () => {
    const r = mensajeErrorGemini(429, SIN_CUOTA_REAL);
    expect(r.status).toBe(429);
    expect(r.error).not.toMatch(/intenta más tarde/i);
    expect(r.error).toMatch(/no está disponible/i);
    expect(r.error).not.toMatch(/\bIA\b/);
  });

  it('un 429 con "limit: 0" en el texto también es cuota en 0', () => {
    const cuerpo = JSON.stringify({ error: { code: 429, message: 'Quota exceeded for metric: x, limit: 0, model: y', status: 'RESOURCE_EXHAUSTED' } });
    expect(mensajeErrorGemini(429, cuerpo).error).toMatch(/no está disponible/i);
  });

  it('un 429 con una cuota de valor 0 es cuota en 0', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '0' }]);
    expect(mensajeErrorGemini(429, cuerpo).error).toMatch(/no está disponible/i);
  });

  it('el límite por minuto pide esperar los segundos que indica Google', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier', quotaValue: '10' }], '37.2s');
    const r = mensajeErrorGemini(429, cuerpo);
    expect(r.status).toBe(429);
    expect(r.error).toMatch(/38 segundos/);
  });

  it('el límite diario pide intentar mañana', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '20' }], '3600s');
    const r = mensajeErrorGemini(429, cuerpo);
    expect(r.error).toMatch(/límite de hoy/i);
    expect(r.error).toMatch(/mañana/i);
  });

  it('un 429 que no es JSON se queda con el aviso genérico de límite', () => {
    expect(mensajeErrorGemini(429, 'Too Many Requests').error).toBe('Hay demasiadas solicitudes en este momento. Intenta más tarde.');
  });

  it('otros errores devuelven 502', () => {
    expect(mensajeErrorGemini(500, '{}')).toEqual({ status: 502, error: 'No se pudo dividir la letra. Intenta de nuevo.' });
  });
});
