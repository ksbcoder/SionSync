import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music2, ShieldAlert, ArrowLeft } from 'lucide-react';
import { useRoles } from '../../hooks/useRoles';
import { OrbeLoader } from '../ui/OrbeLoader';

/**
 * Protege una ruta según los permisos del usuario.
 *
 * `check` recibe lo que devuelve useRoles (isAdmin, canGestionarProgramacion,
 * etc.) y debe devolver true si el usuario puede ver la pantalla.
 *
 * Mientras se cargan los roles muestra un cargando; si no tiene permiso,
 * muestra una pantalla de "sin acceso" en vez de la pantalla real. Es una
 * segunda capa de defensa: la base de datos (RLS) ya bloquea los datos, pero
 * así evitamos que alguien llegue por URL a una pantalla que no le toca.
 */
export function RequireRole({
  check,
  children,
}: {
  check: (roles: ReturnType<typeof useRoles>) => boolean;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const roles = useRoles();

  if (roles.loading) {
    return (
      <div className="min-h-svh bg-canvas flex items-center justify-center">
        <OrbeLoader />
      </div>
    );
  }

  if (!check(roles)) {
    return (
      <div className="min-h-svh bg-canvas flex flex-col items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 justify-center mb-8">
            <Music2 className="w-8 h-8 text-accent" />
            <h1 className="text-3xl font-bold text-accent-strong">SionSync</h1>
          </div>

          <div className="bg-surface rounded-2xl border border-warning-line p-6 shadow-xs text-center">
            <div className="w-14 h-14 rounded-full bg-warning-soft flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-7 h-7 text-warning-ink" />
            </div>
            <h2 className="text-lg font-semibold text-ink mb-3">Sin acceso</h2>
            <p className="text-sm text-ink-muted leading-relaxed mb-5">
              No tienes permisos para entrar a esta sección. Si crees que deberías,
              pídele a un administrador que revise tu rol.
            </p>
            <button
              onClick={() => navigate('/')}
              className="flex items-center justify-center gap-2 mx-auto text-accent hover:text-accent-strong font-medium text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al inicio
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
