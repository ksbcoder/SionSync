import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music2, Settings, CalendarDays, LogOut, UserCircle, Clock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useRoles } from '../hooks/useRoles';
import { ProfileSheet } from './ProfileSheet';
import { OrbeLoader } from './ui/OrbeLoader';

export function Home() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isAdmin, isMiembroNuevo, loading: loadingRoles } = useRoles();
  const [profileOpen, setProfileOpen] = useState(false);

  const opciones = [
    {
      label: 'Canciones',
      description: 'Gestiona y presenta canciones de alabanza',
      icon: Music2,
      ruta: '/canciones',
      enabled: true,
    },
    ...(isAdmin ? [{
      label: 'Administración',
      description: 'Usuarios, roles y configuración',
      icon: Settings,
      ruta: '/administracion',
      enabled: true,
    }] : []),
    {
      label: 'Programación',
      description: 'Responsables de aseo y sonido',
      icon: CalendarDays,
      ruta: '/programacion',
      enabled: true,
    },
  ];

  return (
    <div className="min-h-svh bg-canvas flex flex-col">
      <header className="px-6 pt-12 pb-8">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <Music2 className="w-7 h-7 text-accent" />
            <h1 className="text-2xl font-bold text-accent-strong">SionSync</h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setProfileOpen(true)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-accent hover:text-accent-strong transition-colors"
              title="Mi perfil"
            >
              <UserCircle className="w-5 h-5" />
            </button>
            <button
              onClick={signOut}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-accent hover:text-accent-strong transition-colors"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
        <p className="text-ink-muted text-sm pl-10">
          Hola, {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'usuario'}
        </p>
      </header>

      <main className="flex-1 px-4 flex flex-col gap-3 max-w-lg mx-auto w-full">
        {loadingRoles ? (
          <div className="flex-1 flex items-center justify-center py-12">
            <OrbeLoader />
          </div>
        ) : isMiembroNuevo ? (
          <div className="bg-surface rounded-2xl border border-warning-line p-6 flex flex-col items-center text-center gap-3">
            <div className="w-14 h-14 rounded-full bg-warning-soft flex items-center justify-center">
              <Clock className="w-7 h-7 text-warning-ink" />
            </div>
            <h2 className="text-lg font-semibold text-ink">Cuenta pendiente de activación</h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Tu cuenta fue creada correctamente, pero aún no tiene un rol asignado.
              Pídele a un administrador que te promueva para acceder a los módulos de la aplicación.
            </p>
          </div>
        ) : opciones.map(({ label, description, icon: Icon, ruta, enabled }) => (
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

      <ProfileSheet isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
