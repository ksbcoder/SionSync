import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Search, X, Plus } from 'lucide-react';
import { BottomSheet } from '../layout/BottomSheet';
import { OrbeLoader } from '../ui/OrbeLoader';
import { OrbePensante } from '../ui/OrbePensante';
import { useCanciones } from '../../hooks/useCanciones';
import { useRoles } from '../../hooks/useRoles';
import { useToast } from '../../hooks/useToast';
import type { Cancion } from '../../domain';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  sesionId: string;
  /** Ids de canciones que ya están en la sesión (se excluyen del listado). */
  idsEnSesion: Set<string>;
  /** Agrega las canciones elegidas a la sesión. Devuelve si salió bien. */
  onAgregar: (cancionIds: string[]) => Promise<boolean>;
}

export function AgregarCancionesSheet({ isOpen, onClose, sesionId, idsEnSesion, onAgregar }: Props) {
  const navigate = useNavigate();
  const { getCanciones } = useCanciones();
  const { canCreateCanciones } = useRoles();
  const { showToast } = useToast();
  const [catalogo, setCatalogo] = useState<Cancion[]>([]);
  // Hasta que termine la primera carga mostramos el loader; si no, el mensaje
  // de "no hay canciones" alcanza a verse al abrir el panel.
  const [cargado, setCargado] = useState(false);
  const [query, setQuery] = useState('');
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSeleccionados(new Set());
    getCanciones().then(data => {
      setCatalogo(data ?? []);
      setCargado(true);
    });
  }, [isOpen, getCanciones]);

  // Canciones del catálogo que aún no están en la sesión, filtradas por búsqueda.
  const disponibles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalogo
      .filter(c => !idsEnSesion.has(c.id))
      .filter(c => !q || c.titulo.toLowerCase().includes(q) || c.autor?.toLowerCase().includes(q));
  }, [catalogo, idsEnSesion, query]);

  const toggle = (id: string) => {
    setSeleccionados(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAgregar = async () => {
    if (seleccionados.size === 0) return;
    setGuardando(true);
    try {
      const ok = await onAgregar(Array.from(seleccionados));
      if (ok) {
        showToast(`${seleccionados.size} ${seleccionados.size === 1 ? 'canción agregada' : 'canciones agregadas'}`, 'success');
        onClose();
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Agregar canciones">
      <div className="flex flex-col gap-3">
        {canCreateCanciones && (
          <button
            onClick={() => navigate(`/cancion/nueva?sesion=${sesionId}`)}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-accent-line bg-accent-soft text-accent-strong hover:bg-accent-soft-strong transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span className="text-sm font-medium">Crear una canción nueva</span>
          </button>
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-subtle" />
          <input
            className="w-full h-11 pl-10 pr-10 bg-surface-2 border border-line rounded-xl text-base focus:outline-hidden focus:ring-2 focus:ring-accent"
            placeholder="Buscar en el catálogo..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink-muted"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!cargado ? (
          <OrbeLoader text="Cargando catálogo..." />
        ) : disponibles.length === 0 ? (
          <p className="text-sm text-ink-subtle py-4 text-center">
            {query ? `No se encontró "${query}"` : 'No hay más canciones en el catálogo para agregar'}
          </p>
        ) : (
          <div className="flex flex-col gap-1 max-h-[45vh] overflow-y-auto">
            {disponibles.map(cancion => {
              const selected = seleccionados.has(cancion.id);
              return (
                <button
                  key={cancion.id}
                  onClick={() => toggle(cancion.id)}
                  className={`w-full text-left p-3 rounded-xl transition-colors flex items-center justify-between gap-2 ${
                    selected ? 'bg-accent-soft border-2 border-accent' : 'hover:bg-surface-2 border border-line'
                  }`}
                >
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-ink wrap-break-word">{cancion.titulo}</span>
                    {cancion.autor ? (
                      <span className="block text-xs text-ink-subtle wrap-break-word">{cancion.autor}</span>
                    ) : (
                      cancion.descripcion && <span className="block text-xs text-ink-subtle italic wrap-break-word line-clamp-2">{cancion.descripcion}</span>
                    )}
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    {cancion.tonalidad && <span className="w-px h-8 bg-surface-3 self-center" aria-hidden="true" />}
                    {cancion.tonalidad && (
                      <span className="w-12 flex justify-center">
                        <span className="bg-accent-soft text-accent-strong px-2 py-0.5 rounded-full text-xs font-medium">
                          {cancion.tonalidad}
                        </span>
                      </span>
                    )}
                    {selected && <Check className="w-5 h-5 text-accent" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <button
          onClick={handleAgregar}
          disabled={guardando || seleccionados.size === 0}
          className="w-full min-h-[44px] rounded-lg bg-brand-500 text-white font-medium text-sm hover:bg-brand-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {guardando && (
            <OrbePensante state="solving" size={20} tono="sobre-indigo" label="Agregando..." />
          )}
          {guardando
            ? 'Agregando...'
            : seleccionados.size > 0
              ? `Agregar ${seleccionados.size} ${seleccionados.size === 1 ? 'canción' : 'canciones'}`
              : 'Selecciona canciones'}
        </button>
      </div>
    </BottomSheet>
  );
}
