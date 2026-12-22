import { useState, useRef, useEffect } from 'react';
import { Plus, Check, X, RotateCcw } from 'lucide-react';
import { TouchButton } from '../ui/TouchButton';
import { LetraConAcordes } from './LetraConAcordes';
import { TIPOS_SECCION, extraerAcordes, reemplazarAcordes, tieneAcordes } from '../../domain';
import type { TipoSeccion, Seccion } from '../../domain';

interface SeccionFormProps {
  seccion?: Seccion;
  onGuardar: (data: { tipo: TipoSeccion; letra: string; descripcion: string | null }) => Promise<void>;
  onCancelar: () => void;
}

/**
 * Pone en mayúscula la primera letra del acorde y la que sigue a un separador,
 * conservando el resto (así la 'm' de menor queda en minúscula: 'am' → 'Am',
 * 'c/g' → 'C/G').
 */
function capitalizarAcorde(texto: string): string {
  return texto.replace(/(^|[\s\-—–,/])([a-z])/g, (_, sep, letra) => sep + letra.toUpperCase());
}

export function SeccionForm({ seccion, onGuardar, onCancelar }: SeccionFormProps) {
  const [tipo, setTipo] = useState<TipoSeccion>(seccion?.tipo ?? 'verso');
  const [letra, setLetra] = useState(seccion?.letra ?? '');
  const [descripcion, setDescripcion] = useState(seccion?.descripcion ?? '');
  const [saving, setSaving] = useState(false);

  // Modo "insertar acorde": recordamos dónde está el cursor en la letra para
  // meter el acorde justo ahí (puede caer a mitad de una palabra).
  //
  // Usamos el evento 'selectionchange' del documento en vez de onSelect/onClick
  // del textarea: en iOS el evento 'select' NO se dispara al mover solo el
  // cursor (sin seleccionar texto), así que la posición quedaba vieja y el
  // acorde caía al final de la palabra. 'selectionchange' sí sigue el cursor.
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const cursorPosRef = useRef(0);
  const [insertando, setInsertando] = useState(false);
  const [acordeNuevo, setAcordeNuevo] = useState('');

  // Cambio rápido: la fila de acordes actuales, editable de una sola vez.
  const acordesActuales = extraerAcordes(letra);
  const [secuencia, setSecuencia] = useState(() => extraerAcordes(seccion?.letra ?? '').join(' '));

  useEffect(() => {
    const actualizar = () => {
      const ta = textareaRef.current;
      if (ta && document.activeElement === ta) {
        cursorPosRef.current = ta.selectionStart ?? 0;
      }
    };
    document.addEventListener('selectionchange', actualizar);
    return () => document.removeEventListener('selectionchange', actualizar);
  }, []);

  const confirmarInsertar = () => {
    const simbolo = capitalizarAcorde(acordeNuevo.trim());
    if (!simbolo) { setInsertando(false); return; }
    const pos = Math.min(cursorPosRef.current, letra.length);
    const nueva = letra.slice(0, pos) + `[${simbolo}]` + letra.slice(pos);
    setLetra(nueva);
    setInsertando(false);
    setAcordeNuevo('');
    const nuevoCursor = pos + simbolo.length + 2; // detrás del acorde recién puesto
    cursorPosRef.current = nuevoCursor;
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (ta) { ta.focus(); ta.setSelectionRange(nuevoCursor, nuevoCursor); }
    });
  };

  const aplicarCambioRapido = () => {
    const nuevos = secuencia.trim().split(/\s+/).filter(Boolean).map(capitalizarAcorde);
    const nueva = reemplazarAcordes(letra, nuevos);
    setLetra(nueva);
    setSecuencia(extraerAcordes(nueva).join(' '));
  };

  const handleSubmit = async () => {
    if (!letra.trim()) return;
    setSaving(true);
    await onGuardar({ tipo, letra: letra.trim(), descripcion: descripcion.trim() || null });
    setSaving(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-sm font-medium text-ink mb-1">Tipo de sección</label>
        <select
          className="w-full border border-line-strong rounded-xl px-3 py-3 text-base bg-surface"
          value={tipo}
          onChange={e => setTipo(e.target.value as TipoSeccion)}
        >
          {Object.entries(TIPOS_SECCION).map(([key, { label }]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Letra</label>
        <textarea
          ref={textareaRef}
          className="w-full border border-line-strong rounded-xl px-3 py-3 text-base leading-relaxed resize-none font-mono"
          rows={6}
          placeholder="Escribe la letra aquí..."
          value={letra}
          onChange={e => setLetra(e.target.value)}
          style={{ minHeight: '150px' }}
        />

        {insertando ? (
          <div className="flex gap-2 items-center mt-2">
            <input
              className="flex-1 border border-line-strong rounded-lg px-3 py-2 text-base font-mono focus:outline-hidden focus:border-chord-light"
              placeholder="Ej: Am"
              value={acordeNuevo}
              onChange={e => setAcordeNuevo(capitalizarAcorde(e.target.value))}
              onKeyDown={e => {
                if (e.key === 'Enter') { e.preventDefault(); confirmarInsertar(); }
                else if (e.key === 'Escape') { setInsertando(false); setAcordeNuevo(''); }
              }}
              autoFocus
            />
            <button onClick={confirmarInsertar} className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-success-ink hover:bg-success-soft">
              <Check className="w-5 h-5" />
            </button>
            <button onClick={() => { setInsertando(false); setAcordeNuevo(''); }} className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-ink-subtle hover:bg-surface-2">
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setInsertando(true)}
            className="mt-2 inline-flex items-center gap-1.5 min-h-[40px] px-3 text-sm font-medium text-success-ink bg-success-soft border border-success-ink/30 rounded-lg hover:bg-success-soft-strong"
          >
            <Plus className="w-4 h-4" />
            Acorde en el cursor
          </button>
        )}
        <p className="mt-1.5 text-xs text-ink-subtle">
          Pon el cursor donde suene el acorde (puede ser a mitad de palabra) y pulsa «Acorde en el cursor».
        </p>
      </div>

      {tieneAcordes(letra) && (
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Vista previa</label>
          <div className="border border-line rounded-xl px-3 pt-2 pb-3 bg-surface-2">
            <LetraConAcordes letra={letra} />
          </div>
        </div>
      )}

      {acordesActuales.length > 0 && (
        <div className="border border-line rounded-xl p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-ink">Cambiar todos los acordes</span>
            <button
              onClick={() => setSecuencia(acordesActuales.join(' '))}
              className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
              title="Traer los acordes actuales"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Usar actuales
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {acordesActuales.map((a, i) => (
              <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-sm font-medium bg-success-soft text-chord-light">
                {a}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              className="flex-1 border border-line-strong rounded-lg px-3 py-2 text-base font-mono focus:outline-hidden focus:border-chord-light"
              placeholder="Ej: Do Re Mi Fa"
              value={secuencia}
              onChange={e => setSecuencia(capitalizarAcorde(e.target.value))}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); aplicarCambioRapido(); } }}
            />
            <button
              onClick={aplicarCambioRapido}
              className="min-h-[44px] px-4 text-sm font-medium text-ink border border-line-strong rounded-lg hover:bg-surface-2"
            >
              Aplicar
            </button>
          </div>
          <p className="text-xs text-ink-subtle">
            Reemplaza los acordes en orden, sin moverlos de sitio. Escribe la nueva lista separada por espacios.
          </p>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Descripción</label>
        <textarea
          className="w-full border border-line-strong rounded-xl px-3 py-3 text-base leading-relaxed resize-none"
          rows={2}
          placeholder="Opcional. Aparece como una nota al final de la sección."
          value={descripcion}
          onChange={e => setDescripcion(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <TouchButton variant="primary" fullWidth onClick={handleSubmit} disabled={saving || !letra.trim()}>
          {saving ? 'Guardando...' : 'Guardar'}
        </TouchButton>
        <TouchButton variant="secondary" fullWidth onClick={onCancelar}>
          Cancelar
        </TouchButton>
      </div>
    </div>
  );
}
