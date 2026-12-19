// =====================================================================
// SionSync — Edge Function: generar-letra
// ---------------------------------------------------------------------
// "Dividir letra con IA": recibe la letra que pegó el usuario y le pide a la
// IA de Google (Gemini) que la divida en secciones (intro, verso, coro,
// puente...). La IA NO busca ni escribe letra: solo ordena la que recibe, y
// el servidor descarta el resultado si cambió alguna palabra.
//
// La llama la app desde el navegador, así que:
//   - Responde al "preflight" CORS (la pregunta previa del navegador).
//   - Exige que el usuario esté autenticado (token de sesión válido).
//   - La clave secreta de Gemini vive aquí en el servidor, nunca viaja al
//     navegador. Se configura con: supabase secrets set GEMINI_API_KEY=...
//
// Cuerpo JSON esperado:  { "letra": "Verso 1:\n..." }
// Respuesta:             { "secciones": [ { tipo, letra } ] }
// =====================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';
import { mensajeErrorGemini } from './errorGemini.ts';
import { LARGO_MAXIMO_LETRA, construirPrompt, lineasInventadas } from './dividirLetra.ts';

// Tipos de sección que la app entiende (deben coincidir con TipoSeccion del front).
const TIPOS_VALIDOS = ['verso', 'coro', 'pre-coro', 'puente', 'intro', 'outro', 'final', 'otro'] as const;
type TipoSeccion = (typeof TIPOS_VALIDOS)[number];

// El modelo a veces nombra distinto el mismo tipo; lo llevamos a los nuestros.
const SINONIMOS: Record<string, TipoSeccion> = {
  estrofa: 'verso',
  strophe: 'verso',
  verse: 'verso',
  chorus: 'coro',
  estribillo: 'coro',
  precoro: 'pre-coro',
  'pre coro': 'pre-coro',
  prechorus: 'pre-coro',
  bridge: 'puente',
  introduccion: 'intro',
  introducción: 'intro',
  intro: 'intro',
  outro: 'outro',
  cierre: 'final',
  final: 'final',
  coda: 'final',
};

function normalizarTipo(valor: unknown): TipoSeccion {
  const t = String(valor ?? '').trim().toLowerCase();
  if ((TIPOS_VALIDOS as readonly string[]).includes(t)) return t as TipoSeccion;
  return SINONIMOS[t] ?? 'otro';
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

// Extrae el objeto JSON de la respuesta del modelo, aunque venga envuelto en
// texto o en un bloque ```json ... ```.
function extraerJSON(texto: string): unknown {
  const limpio = texto.replace(/```json/gi, '').replace(/```/g, '').trim();
  const ini = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  if (ini === -1 || fin === -1) throw new Error('La IA no devolvió un formato válido.');
  return JSON.parse(limpio.slice(ini, fin + 1));
}

// Modelo con cuota gratis. gemini-2.5-flash se retiró el 1-dic-2026 y en el plan
// gratis los modelos nuevos no incluyen la búsqueda de Google; por eso la IA ya
// no busca la letra, solo divide la que pega el usuario. Los modelos Gemini 3 y
// más nuevos no aceptan "temperature", así que no se envía.
const MODELO = 'gemini-3.5-flash-lite';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405);

  // 1) Verificar que quien llama tiene sesión válida.
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader) return json({ error: 'No autorizado.' }, 401);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: 'Sesión inválida o expirada.' }, 401);

  // 2) Leer entrada.
  let body: { letra?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Cuerpo de la petición inválido.' }, 400);
  }
  const letra = String(body.letra ?? '').trim();
  if (!letra) return json({ error: 'Pega la letra de la canción.' }, 400);
  if (letra.length > LARGO_MAXIMO_LETRA) {
    return json({ error: `La letra es muy larga: el máximo es ${LARGO_MAXIMO_LETRA} caracteres.` }, 400);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'Falta configurar GEMINI_API_KEY en el servidor.' }, 500);

  // 3) Pedirle a Gemini que divida la letra (sin búsqueda en internet).
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;
  let respGemini: Response;
  try {
    respGemini = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: construirPrompt(letra) }] }],
      }),
    });
  } catch {
    return json({ error: 'No se pudo contactar con el servicio de IA.' }, 502);
  }

  if (!respGemini.ok) {
    const detalle = await respGemini.text().catch(() => '');
    console.error('Gemini error', respGemini.status, detalle);
    const { status, error } = mensajeErrorGemini(respGemini.status, detalle, MODELO);
    return json({ error }, status);
  }

  // 4) Convertir la respuesta en secciones.
  const data = await respGemini.json();
  const texto: string =
    data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';

  let parsed: { secciones?: { tipo?: unknown; letra?: unknown }[] };
  try {
    parsed = extraerJSON(texto) as typeof parsed;
  } catch {
    return json({ error: 'La IA devolvió una respuesta que no se pudo leer. Intenta de nuevo.' }, 502);
  }

  const secciones = (parsed.secciones ?? [])
    .map((s) => ({ tipo: normalizarTipo(s.tipo), letra: String(s.letra ?? '').trim() }))
    .filter((s) => s.letra.length > 0);

  if (secciones.length === 0) {
    return json({ error: 'La IA no pudo dividir la letra. Intenta de nuevo o agrégala a mano.' }, 502);
  }

  // 5) La IA no puede cambiar la letra: si agregó o cambió palabras, se descarta.
  const inventadas = lineasInventadas(secciones, letra);
  if (inventadas.length > 0) {
    console.error('La IA cambió la letra', inventadas);
    return json({
      error: 'La IA cambió palabras de la letra, así que no se usó su resultado. Intenta de nuevo o divídela a mano.',
    }, 502);
  }

  return json({ secciones });
});
