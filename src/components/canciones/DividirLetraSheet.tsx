import { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowLeft } from 'lucide-react';
import { DistortionWave, type DistortionWaveHandle, type PaletteLike } from 'distortion-waves';
import { useDividirLetra } from '../../hooks/useDividirLetra';
import { useToast } from '../../hooks/useToast';
import { BottomSheet } from '../layout/BottomSheet';
import { TouchButton } from '../ui/TouchButton';
import { OrbePensante } from '../ui/OrbePensante';
import { SeccionBadge } from '../secciones/SeccionBadge';
import { LARGO_MAXIMO_LETRA_IA, type SeccionGenerada } from '../../domain';

interface DividirLetraSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAplicar: (secciones: SeccionGenerada[]) => void;
  /** Avisa cuando empieza (true) y termina (false) de dividir, salga bien o mal. */
  onProcesandoChange?: (procesando: boolean) => void;
}

// Colores de la onda que revela las secciones. Acepta "colorful", "green",
// "ocean", "sunset", "mono" o un color "#RRGGBB".
const PALETA_ONDA: PaletteLike = 'ocean';

const EJEMPLO = 'Verso 1:\nPrimer renglón de la letra\nSegundo renglón\n\nCoro:\n...';

type Fase = 'pegar' | 'ordenando';

// El usuario no ve "IA" en esta hoja: solo pega su letra y la recibe ordenada.
export function DividirLetraSheet({ isOpen, onClose, onAplicar, onProcesandoChange }: DividirLetraSheetProps) {
  const { dividirLetra } = useDividirLetra();
  const { showToast } = useToast();
  const [texto, setTexto] = useState('');
  const [fase, setFase] = useState<Fase>('pegar');
  const [secciones, setSecciones] = useState<SeccionGenerada[] | null>(null);
  // La onda sale cuando `revelado` pasa a true, una vez que las secciones ya
  // están dibujadas (ocultas) y la onda tomó su foto.
  const [revelado, setRevelado] = useState(false);
  const onda = useRef<DistortionWaveHandle>(null);
  const orbe = useRef<HTMLSpanElement>(null);

  // Al cerrar la hoja se empieza de cero la próxima vez. La ref evita que una
  // respuesta que llega después de cerrar quede guardada para la próxima apertura.
  const abiertaRef = useRef(isOpen);
  useEffect(() => {
    abiertaRef.current = isOpen;
    if (!isOpen) {
      setTexto('');
      setFase('pegar');
      setSecciones(null);
      setRevelado(false);
    }
  }, [isOpen]);

  // Con las secciones ya en pantalla (detrás del orbe), la onda les toma la foto
  // y luego sale desde el orbe.
  useEffect(() => {
    if (!secciones || revelado) return;
    let vigente = true;
    (onda.current?.prepare() ?? Promise.resolve())
      .catch(() => undefined)
      .then(() => { if (vigente && abiertaRef.current) setRevelado(true); });
    return () => { vigente = false; };
  }, [secciones, revelado]);

  const largo = texto.trim().length;
  const excedido = largo > LARGO_MAXIMO_LETRA_IA;

  const dividir = async () => {
    setFase('ordenando');
    onProcesandoChange?.(true);
    const res = await dividirLetra(texto.trim());
    onProcesandoChange?.(false);
    if (!abiertaRef.current) return;
    if (!res || res.length === 0) {
      // El error del servidor ya se mostró como aviso; solo falta el caso vacío.
      if (res) showToast('No pudimos dividir la letra. Intenta de nuevo o agrégala a mano.', 'error');
      setFase('pegar');
      return;
    }
    setSecciones(res);
  };

  const volverAPegar = () => {
    setFase('pegar');
    setSecciones(null);
    setRevelado(false);
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Dividir letra en secciones" pantallaCompleta>
      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {fase === 'pegar' && (
          <>
            <p className="text-sm text-ink-muted shrink-0">
              Pega la letra completa. La dividimos en secciones sin cambiar ni agregar palabras.
            </p>
            <textarea
              className="w-full flex-1 min-h-48 border border-line-strong rounded-xl px-3 py-3 text-base leading-relaxed resize-none focus:outline-hidden focus:ring-2 focus:ring-accent"
              placeholder={EJEMPLO}
              value={texto}
              onChange={e => setTexto(e.target.value)}
              aria-label="Letra de la canción"
            />
            {excedido && (
              <p className="text-xs text-danger-ink shrink-0">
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

        {fase === 'ordenando' && (
          <>
            <DistortionWave
              ref={onda}
              type="center"
              palette={PALETA_ONDA}
              source={orbe}
              revealed={revelado}
              // La onda ocupa todo el alto libre de la hoja: el marco queda fijo y
              // las dos vistas (orbe y secciones) se superponen a ese mismo tamaño.
              className="flex-1 min-h-0 rounded-xl"
              style={{ gridTemplateRows: 'minmax(0, 1fr)' }}
              revealedContent={secciones && (
                <div className="h-full overflow-y-auto flex flex-col gap-3 bg-surface">
                  <div className="flex items-start gap-2.5 bg-accent-soft border border-accent-line rounded-xl p-3">
                    <span className="shrink-0 mt-px">
                      <OrbePensante state="breathing" size={20} label="Letra ordenada" />
                    </span>
                    <p className="text-xs text-accent-strong leading-relaxed">
                      Tu letra quedó ordenada en secciones. <strong>Revisa que los tipos estén bien</strong>
                      {' '}(verso, coro…). Podrás editarla luego.
                    </p>
                  </div>
                  <p className="text-xs text-ink-subtle">
                    {secciones.length} {secciones.length === 1 ? 'sección' : 'secciones'}
                  </p>
                  {secciones.map((s, i) => (
                    <div key={i} className="border border-line rounded-xl p-3">
                      <SeccionBadge tipo={s.tipo} />
                      <p className="mt-2 text-sm text-ink whitespace-pre-wrap leading-relaxed">{s.letra}</p>
                    </div>
                  ))}
                </div>
              )}
            >
              <div className="h-full flex flex-col items-center justify-center gap-4 bg-surface" role="status">
                <span ref={orbe} className="inline-flex">
                  <OrbePensante state="solving" size={64} label="Ordenando tu letra…" />
                </span>
                <p className="text-sm font-medium text-accent-strong">Ordenando tu letra…</p>
              </div>
            </DistortionWave>

            {revelado && secciones && (
              <div className="flex flex-col gap-2 pt-1 shrink-0">
                <TouchButton
                  variant="primary"
                  fullWidth
                  onClick={() => { onAplicar(secciones); onClose(); }}
                >
                  Usar estas secciones
                </TouchButton>
                <TouchButton variant="ghost" fullWidth onClick={volverAPegar}>
                  <ArrowLeft className="w-4 h-4 mr-2" /> Volver a pegar
                </TouchButton>
              </div>
            )}
          </>
        )}
      </div>
    </BottomSheet>
  );
}
