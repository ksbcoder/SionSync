// Lógica pura de "Dividir letra con IA": el texto que se le pide a la IA y la
// comprobación de que no cambió la letra. Sin Deno ni red, para probarla con Vitest.

// Tope de la letra pegada, para acotar lo que se manda a la IA. La app usa el mismo.
export const LARGO_MAXIMO_LETRA = 6000;

export function construirPrompt(letra: string): string {
  return `Eres un asistente para músicos de iglesia. Te paso la letra de una canción tal como
la pegó el usuario. Tu ÚNICA tarea es dividirla en secciones.

Reglas (síguelas SIEMPRE):
- NO cambies, corrijas, traduzcas, completes ni agregues palabras. Copia cada renglón
  exactamente como está.
- Respeta el orden de la letra de principio a fin. No reordenes ni resumas.
- Cada sección tiene un "tipo" (uno de: intro, verso, pre-coro, coro, puente, outro, final, otro)
  y una "letra" (sus renglones separados por \\n).
- Un bloque de renglones separado por una línea en blanco = EXACTAMENTE una sección.
- Si la letra trae etiquetas como "Coro:", "Verso 2" o "[Puente]", úsalas para elegir el tipo
  y NO las copies dentro de la letra.
- Si la letra indica que una sección se repite, como "(Coro)", "Coro x2" o "Repetir coro",
  escribe otra vez el texto completo de esa sección en ese lugar, como una sección aparte,
  tantas veces como indique.
- Quita los acordes y las notas musicales (por ejemplo "G", "D/F#" o "[Em]"): deja solo la letra.
- Si un bloque no tiene etiqueta, deduce el tipo por su lugar y por si se repite: el bloque
  que se repite igual suele ser el coro.

Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, con esta forma exacta:
{"secciones": [{"tipo": "verso", "letra": "renglón 1\\nrenglón 2"}]}

Letra:
<<<
${letra}
>>>`;
}

// Deja solo letras y números, sin tildes ni mayúsculas, y quita los acordes entre
// corchetes, para comparar la letra sin que importen la puntuación ni los renglones.
function normalizar(texto: string): string {
  return texto
    .replace(/\[[^\]]*\]/g, ' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Devuelve los renglones de las secciones que NO salen de la letra pegada (palabras
 * agregadas o cambiadas). Vacío = la IA solo reordenó en secciones lo que ya estaba.
 * Se compara contra el texto completo, así que se aceptan el coro repetido y los
 * renglones unidos o partidos distinto.
 */
export function lineasInventadas(secciones: { letra: string }[], letraOriginal: string): string[] {
  const fuente = ` ${normalizar(letraOriginal)} `;
  const inventadas = new Set<string>();
  for (const { letra } of secciones) {
    for (const renglon of letra.split('\n')) {
      const n = normalizar(renglon);
      if (n && !fuente.includes(` ${n} `)) inventadas.add(renglon.trim());
    }
  }
  return [...inventadas];
}
