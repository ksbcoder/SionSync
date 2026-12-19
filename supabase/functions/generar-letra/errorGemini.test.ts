import { describe, it, expect } from 'vitest';
import { mensajeErrorGemini } from './errorGemini.ts';

const MODELO = 'gemini-prueba';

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
  it('el 429 real sin detalle de cuota no dice "intenta más tarde": avisa que el plan gratis no lo cubre', () => {
    const r = mensajeErrorGemini(429, SIN_CUOTA_REAL, MODELO);
    expect(r.status).toBe(429);
    expect(r.error).not.toMatch(/intenta más tarde/i);
    expect(r.error).toMatch(/plan gratis/i);
  });

  it('un 429 con "limit: 0" en el texto también es plan gratis sin cuota', () => {
    const cuerpo = JSON.stringify({ error: { code: 429, message: 'Quota exceeded for metric: x, limit: 0, model: y', status: 'RESOURCE_EXHAUSTED' } });
    expect(mensajeErrorGemini(429, cuerpo, MODELO).error).toMatch(/plan gratis/i);
  });

  it('un 429 con una cuota de valor 0 es plan gratis sin cuota', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '0' }]);
    expect(mensajeErrorGemini(429, cuerpo, MODELO).error).toMatch(/plan gratis/i);
  });

  it('el límite por minuto pide esperar los segundos que indica Google', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerMinutePerProjectPerModel-FreeTier', quotaValue: '10' }], '37.2s');
    const r = mensajeErrorGemini(429, cuerpo, MODELO);
    expect(r.status).toBe(429);
    expect(r.error).toMatch(/38 segundos/);
  });

  it('el límite diario pide intentar mañana', () => {
    const cuerpo = error429([{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '20' }], '3600s');
    const r = mensajeErrorGemini(429, cuerpo, MODELO);
    expect(r.error).toMatch(/límite diario/i);
    expect(r.error).toMatch(/mañana/i);
  });

  it('un 429 que no es JSON se queda con el aviso genérico de límite', () => {
    expect(mensajeErrorGemini(429, 'Too Many Requests', MODELO).error).toBe('Se alcanzó el límite de uso de la IA. Intenta más tarde.');
  });

  it('otros errores devuelven 502', () => {
    expect(mensajeErrorGemini(500, '{}', MODELO)).toEqual({ status: 502, error: 'La IA no pudo procesar la solicitud.' });
  });
});
