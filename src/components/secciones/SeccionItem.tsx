import { useState } from 'react';
import { MoreHorizontal, ChevronUp, ChevronDown, Trash2, Pencil, Copy, Users } from 'lucide-react';
import { SeccionBadge } from './SeccionBadge';
import { LetraConAcordes } from './LetraConAcordes';
import { BottomSheet } from '../layout/BottomSheet';
import { SeccionForm } from './SeccionForm';
import { Tooltip } from '../ui/Tooltip';
import type { Seccion, TipoSeccion } from '../../domain';

interface SeccionItemProps {
  seccion: Seccion;
  canEdit: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onDuplicate: () => Promise<void>;
  onUpdate: (data: { tipo: TipoSeccion; letra: string; descripcion: string | null }) => Promise<void>;
  /** Abre el selector de secciones simultáneas. */
  onSimultanea: () => void;
  /** Etiquetas de las otras secciones que se cantan a la vez que esta. */
  companeras: string[];
}

const menuItemBase = 'w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl text-sm font-medium transition-colors';

export function SeccionItem({
  seccion, canEdit, canMoveUp, canMoveDown,
  onMoveUp, onMoveDown, onDelete, onDuplicate, onUpdate,
  onSimultanea, companeras,
}: SeccionItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const closeAndRun = (fn: () => void) => {
    setMenuOpen(false);
    setTimeout(fn, 150);
  };

  return (
    <>
      <div className={`bg-surface rounded-xl border overflow-hidden ${companeras.length > 0 ? 'border-violet-300' : 'border-line'}`}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <SeccionBadge tipo={seccion.tipo} />
              {companeras.length > 0 && (
                <Tooltip content={`Se canta a la vez con: ${companeras.join(', ')}`}>
                  <span className="shrink-0 inline-flex items-center justify-center rounded-full bg-violet-500/15 text-violet-300 p-1">
                    <Users className="w-3.5 h-3.5" />
                  </span>
                </Tooltip>
              )}
            </div>
            {canEdit && (
              <div className="flex items-center shrink-0">
                <button
                  onClick={onMoveUp}
                  disabled={!canMoveUp}
                  title="Mover arriba"
                  className="min-h-[44px] min-w-[36px] flex items-center justify-center text-ink-subtle hover:text-ink rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronUp className="w-[18px] h-[18px]" />
                </button>
                <button
                  onClick={onMoveDown}
                  disabled={!canMoveDown}
                  title="Mover abajo"
                  className="min-h-[44px] min-w-[36px] flex items-center justify-center text-ink-subtle hover:text-ink rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronDown className="w-[18px] h-[18px]" />
                </button>
                <button
                  onClick={() => { onDuplicate(); }}
                  title="Duplicar"
                  className="min-h-[44px] min-w-[36px] flex items-center justify-center text-ink-subtle hover:text-ink rounded-lg transition-colors"
                >
                  <Copy className="w-[18px] h-[18px]" />
                </button>
                <button
                  onClick={() => setMenuOpen(true)}
                  className="min-h-[44px] min-w-[36px] flex items-center justify-center text-ink-subtle hover:text-ink rounded-lg transition-colors"
                >
                  <MoreHorizontal className="w-[18px] h-[18px]" />
                </button>
              </div>
            )}
          </div>
          <LetraConAcordes letra={seccion.letra} />
          {seccion.descripcion && (
            <p className="mt-3 text-sm text-ink-muted italic whitespace-pre-wrap">{seccion.descripcion}</p>
          )}
        </div>
      </div>

      <BottomSheet isOpen={menuOpen} onClose={() => setMenuOpen(false)} title="Opciones de sección">
        <div className="flex flex-col gap-1">
          <button onClick={() => closeAndRun(() => setEditOpen(true))} className={`${menuItemBase} text-ink hover:bg-surface-2`}>
            <Pencil className="w-5 h-5 text-accent" />
            Editar sección
          </button>
          <button onClick={() => closeAndRun(onSimultanea)} className={`${menuItemBase} text-ink hover:bg-surface-2`}>
            <Users className="w-5 h-5 text-violet-300" />
            Cantar al mismo tiempo
          </button>
          <button onClick={() => closeAndRun(onDelete)} className={`${menuItemBase} text-danger-ink hover:bg-danger-soft`}>
            <Trash2 className="w-5 h-5" />
            Eliminar
          </button>
        </div>
      </BottomSheet>

      <BottomSheet isOpen={editOpen} onClose={() => setEditOpen(false)} title="Editar sección">
        <SeccionForm
          seccion={seccion}
          onGuardar={async (data) => { await onUpdate(data); setEditOpen(false); }}
          onCancelar={() => setEditOpen(false)}
        />
      </BottomSheet>
    </>
  );
}
