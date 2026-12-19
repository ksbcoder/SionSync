import { supabase } from './supabase';
import type { SeccionGenerada } from '../domain';

// SOLO PARA PROBAR en la rama feat/dividir-letra-ia: apunta a la copia de prueba
// de la función. Revertir este commit antes de unir la rama (debe ser generar-letra).
const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dividir-letra-prueba`;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

// Dividir la letra suele tardar pocos segundos, pero a veces se demora más.
// Por eso esta llamada usa su propio tiempo de espera amplio, en vez del cliente
// de Supabase (que corta a los 15s).
const TIMEOUT_MS = 60000;

export const iaRepository = {
  /** Pide a la IA que divida en secciones la letra pegada, sin cambiarle palabras. */
  async dividirLetra(letra: string): Promise<SeccionGenerada[]> {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');

    let resp: Response;
    try {
      resp = await fetch(FUNCTIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          apikey: ANON_KEY,
        },
        body: JSON.stringify({ letra }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === 'TimeoutError') {
        throw new Error('Tardó demasiado en responder. Intenta de nuevo.', { cause: e });
      }
      throw new Error('No se pudo conectar. Revisa tu conexión e intenta de nuevo.', { cause: e });
    }

    const cuerpo = await resp.json().catch(() => null);
    if (!resp.ok) {
      throw new Error(cuerpo?.error ?? 'No se pudo dividir la letra.');
    }
    return cuerpo?.secciones ?? [];
  },
};
