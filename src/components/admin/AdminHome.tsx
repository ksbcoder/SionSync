import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, CalendarDays } from 'lucide-react';

const OPCIONES = [
  {
    label: 'Gestión de Usuarios',
    description: 'Roles, activación y permisos',
    icon: Users,
    ruta: '/administracion/usuarios',
    enabled: true,
  },
  {
    label: 'Tipos de Programación',
    description: 'Gestiona los tipos (Aseo, Sonido, etc.)',
    icon: CalendarDays,
    ruta: '/administracion/tipos-programacion',
    enabled: true,
  },
];

export function AdminHome() {
  const navigate = useNavigate();

  return (
    <div className="min-h-svh bg-canvas">
      <header className="sticky top-0 bg-surface border-b border-line flex items-center gap-2 px-4 py-3 z-10">
        <button onClick={() => navigate('/')} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-ink-muted hover:bg-surface-2 rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-ink">Administración</h1>
      </header>

      <main className="px-4 py-4 flex flex-col gap-3 max-w-lg mx-auto">
        {OPCIONES.map(({ label, description, icon: Icon, ruta, enabled }) => (
          <button
            key={ruta}
            onClick={() => enabled && navigate(ruta)}
            disabled={!enabled}
            className={`w-full text-left p-5 bg-surface rounded-2xl border transition-all flex items-center gap-4
              ${enabled
                ? 'border-accent-line hover:border-accent hover:shadow-xs active:scale-[0.98]'
                : 'border-line opacity-50 cursor-not-allowed'
              }`}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${enabled ? 'bg-accent-soft' : 'bg-surface-2'}`}>
              <Icon className={`w-6 h-6 ${enabled ? 'text-accent' : 'text-ink-subtle'}`} />
            </div>
            <div>
              <p className="font-semibold text-ink">{label}</p>
              <p className="text-sm text-ink-subtle mt-0.5">{description}</p>
            </div>
          </button>
        ))}
      </main>
    </div>
  );
}
