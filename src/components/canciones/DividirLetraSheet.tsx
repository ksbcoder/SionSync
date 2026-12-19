import { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowLeft } from 'lucide-react';
import { useDividirLetra } from '../../hooks/useDividirLetra';
import { useToast } from '../../hooks/useToast';
import { BottomSheet } from '../layout/BottomSheet';
import { TouchButton } from '../ui/TouchButton';
import { LetraLoader } from '../ui/LetraLoader';
import { SeccionBadge } from '../secciones/SeccionBadge';
import { LARGO_MAXIMO_LETRA_IA, type SeccionGenerada } from '../../domain';

interface DividirLetraSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAplicar: (secciones: SeccionGenerada[]) => void;
  /** Avisa cuando la IA empieza (true) y termina (false) de dividir, salga bien o mal. */
  onProcesandoChange?: (procesando: boolean) => void;
}

const EJEMPLO = 'Verso 1:\nPrimer renglón de la letra\nSegundo renglón\n\nCoro:\n...';

export function DividirLetraSheet({ isOpen, onClose, onAplicar, onProcesandoChange }: DividirLetraSheetProps) {
  const { loading, dividirLetra } = useDividirLetra();
  const { showToast } = useToast();
  const [texto, setTexto] = useState('');
  const [secciones, setSecciones] = useState<SeccionGenerada[] | null>(null);

  // Al cerrar la hoja se empieza de cero la próxima vez. La ref evita que una
  // respuesta que llega después de cerrar quede guardada para la próxima apertura.
  const abiertaRef = useRef(isOpen);
  useEffect(() => {
    abiertaRef.current = isOpen;
    if (!isOpen) {
      setTexto('');
      setSecciones(null);
    }
  }, [isOpen]);

  const largo = texto.trim().length;
  const excedido = largo > LARGO_MAXIMO_LETRA_IA;

  const dividir = async () => {
    onProcesandoChange?.(true);
    const res = await dividirLetra(texto.trim());
    onProcesandoChange?.(false);
    if (!res || !abiertaRef.current) return; // el error ya se mostró como aviso
    if (res.length === 0) {
      showToast('La IA no pudo dividir la letra. Intenta de nuevo o agrégala a mano.', 'error');
      return;
    }
    setSecciones(res);
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Dividir letra con IA">
      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {loading && <LetraLoader text="La IA está dividiendo la letra..." />}

        {!loading && !secciones && (
          <>
            <p className="text-sm text-gray-600 shrink-0">
              Pega la letra completa. La IA solo la divide en secciones: no cambia ni agrega palabras.
            </p>
            <textarea
              className="w-full flex-1 min-h-48 border border-gray-300 rounded-xl px-3 py-3 text-base leading-relaxed resize-none focus:outline-hidden focus:ring-2 focus:ring-brand-300"
              placeholder={EJEMPLO}
              value={texto}
              onChange={e => setTexto(e.target.value)}
              aria-label="Letra de la canción"
            />
            {excedido && (
              <p className="text-xs text-danger shrink-0">
                La letra es muy larga: el máximo es {LARGO_MAXIMO_LETRA_IA} caracteres y tiene {largo}.
              </p>
            )}
            <TouchButton
              variant="primary"
              fullWidth
              className="shrink-0"
              disabled={largo === 0 || excedido}
              onClick={dividir}
            >
              <Sparkles className="w-4 h-4 mr-2" /> Dividir en secciones
            </TouchButton>
          </>
        )}

        {!loading && secciones && (
          <>
            <div className="flex items-start gap-2 bg-brand-100/60 border border-brand-100 rounded-xl p-3 shrink-0">
              <Sparkles className="w-4 h-4 text-brand-700 mt-0.5 shrink-0" />
              <p className="text-xs text-brand-900 leading-relaxed">
                La IA solo ordenó tu letra en secciones. <strong>Revisa que los tipos estén bien</strong>
                {' '}(verso, coro…). Podrás editarla luego.
              </p>
            </div>
            <p className="text-xs text-gray-400 shrink-0">
              {secciones.length} {secciones.length === 1 ? 'sección' : 'secciones'}
            </p>
            <div className="flex flex-col gap-3 flex-1 min-h-0 overflow-y-auto">
              {secciones.map((s, i) => (
                <div key={i} className="border border-gray-200 rounded-xl p-3">
                  <SeccionBadge tipo={s.tipo} />
                  <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{s.letra}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 pt-1 shrink-0">
              <TouchButton
                variant="primary"
                fullWidth
                onClick={() => { onAplicar(secciones); onClose(); }}
              >
                Usar estas secciones
              </TouchButton>
              <TouchButton variant="ghost" fullWidth onClick={() => setSecciones(null)}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Volver a pegar
              </TouchButton>
            </div>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
