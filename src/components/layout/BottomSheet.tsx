import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useIsDesktop } from '../../hooks/useMediaQuery';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** En el celular ocupa todo el alto de la pantalla (en escritorio, un alto fijo). */
  pantallaCompleta?: boolean;
}

export function BottomSheet({ isOpen, onClose, title, children, pantallaCompleta = false }: BottomSheetProps) {
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const modal = isDesktop ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`relative bg-surface border border-line rounded-2xl shadow-xl w-full max-w-lg mx-4 ${pantallaCompleta ? 'h-[85vh]' : 'max-h-[85vh]'} flex flex-col overflow-hidden`}>
        <div className="flex items-center justify-between p-4 border-b border-line shrink-0">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-ink-subtle hover:text-ink-muted rounded-lg">✕</button>
        </div>
        <div className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  ) : (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        className={`absolute bottom-0 inset-x-0 bg-surface flex flex-col animate-slide-up ${
          pantallaCompleta ? 'top-0' : 'border-t border-line rounded-t-2xl max-h-[85vh]'
        }`}
        style={pantallaCompleta ? { paddingTop: 'env(safe-area-inset-top)' } : undefined}
      >
        {!pantallaCompleta && (
          <div className="flex justify-center pt-3 pb-1 shrink-0">
            <div className="w-10 h-1 bg-line-strong rounded-full" />
          </div>
        )}
        <div className="flex items-center justify-between px-4 py-2 border-b border-line shrink-0">
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-ink-subtle hover:text-ink-muted">✕</button>
        </div>
        <div
          className="flex flex-col flex-1 min-h-0 overflow-y-auto p-4"
          style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
        >
          {children}
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
