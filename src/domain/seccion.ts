export type TipoSeccion = 'verso' | 'coro' | 'pre-coro' | 'puente' | 'intro' | 'outro' | 'final' | 'otro';

export interface Seccion {
  id: string;
  cancion_id: string;
  tipo: TipoSeccion;
  orden: number;
  /** Letra en formato ChordPro: los acordes van incrustados entre corchetes. */
  letra: string;
  descripcion: string | null;
  /** Secciones con el mismo valor se cantan al mismo tiempo. NULL = no simultánea. */
  grupo_simultaneo: string | null;
  created_at: string;
}

export interface SeccionInsert {
  cancion_id: string;
  tipo: TipoSeccion;
  orden: number;
  letra: string;
  descripcion?: string | null;
  grupo_simultaneo?: string | null;
}

// Tope de la letra que se puede pegar en "Dividir letra con IA". Debe coincidir
// con LARGO_MAXIMO_LETRA de supabase/functions/generar-letra/dividirLetra.ts.
export const LARGO_MAXIMO_LETRA_IA = 6000;

// Una sección tal como la propone la IA, antes de guardarla (sin id ni canción).
export interface SeccionGenerada {
  tipo: TipoSeccion;
  letra: string;
}

// Etiquetas de sección en el tema oscuro: fondo pastel al 18 % (sufijo "2e") y
// texto pastel. Contraste del texto sobre su fondo: 6,2:1 o más, también en el
// modo presentación.
export const TIPOS_SECCION: Record<TipoSeccion, { label: string; bg: string; text: string }> = {
  verso:      { label: 'Verso',    bg: '#c7d2fe2e', text: '#c7d2fe' },
  coro:       { label: 'Coro',     bg: '#fde68a2e', text: '#fde68a' },
  'pre-coro': { label: 'Pre-Coro', bg: '#fbcfe82e', text: '#fbcfe8' },
  puente:     { label: 'Puente',   bg: '#d9f99d2e', text: '#d9f99d' },
  intro:      { label: 'Intro',    bg: '#a7f3d02e', text: '#a7f3d0' },
  outro:      { label: 'Outro',    bg: '#fed7aa2e', text: '#fed7aa' },
  final:      { label: 'Final',    bg: '#e9d5ff2e', text: '#e9d5ff' },
  otro:       { label: 'Otro',     bg: '#cbd5e12e', text: '#cbd5e1' },
};

export function calcularSiguienteOrden(secciones: { orden: number }[]): number {
  if (secciones.length === 0) return 0;
  return Math.max(...secciones.map(s => s.orden)) + 1;
}
