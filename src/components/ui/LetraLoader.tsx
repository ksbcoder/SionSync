import { BorderBeam } from 'border-beam';
import { BotAsistente } from './BotAsistente';

// Una barra "esqueleto" con barrido de luz (shimmer), simula contenido cargando.
function Shimmer({ className = '' }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-surface-3 ${className}`}>
      <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
    </div>
  );
}

// Cada bloque imita una sección de la letra escribiéndose: un "badge" y varias
// líneas de ancho variable, como versos. El retraso escalonado da sensación de
// que la letra va apareciendo poco a poco.
const BLOQUES = [
  ['w-full', 'w-11/12', 'w-4/5', 'w-2/3'],
  ['w-full', 'w-5/6', 'w-3/4'],
];

/**
 * Loader bonito para la generación de letra con IA. A diferencia de OrbeLoader,
 * se queda dentro de la hoja (no tapa toda la pantalla) y muestra el resultado
 * "formándose": el bot asistente trabajando dentro de un recuadro con brillo
 * que respira, y un esqueleto de secciones con shimmer.
 *
 * El brillo se fija en tema oscuro, el único de la app (en `auto` seguiría el
 * tema del sistema).
 */
export function LetraLoader({ text = 'La IA está buscando la letra...' }: { text?: string }) {
  return (
    <div className="flex flex-col gap-4 py-2">
      <BorderBeam size="pulse-inner" colorVariant="ocean" theme="dark">
        <div className="flex items-center gap-3.5 bg-surface border border-accent-line rounded-xl px-3.5 py-2.5 text-accent">
          <BotAsistente state="working" />
          <span className="text-sm font-medium">{text}</span>
        </div>
      </BorderBeam>

      {BLOQUES.map((lineas, b) => (
        <div key={b} className="border border-line rounded-xl p-3 flex flex-col gap-2.5">
          <Shimmer className="h-5 w-24 rounded-md" />
          {lineas.map((ancho, l) => (
            <Shimmer key={l} className={`h-3 rounded-sm ${ancho}`} />
          ))}
        </div>
      ))}
    </div>
  );
}
