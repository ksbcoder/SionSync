import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Shield, ShieldCheck, ShieldX, UserCheck, UserX } from 'lucide-react';
import { usuarioRepository } from '../../infrastructure/usuario.repository';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { BottomSheet } from '../layout/BottomSheet';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { OrbeLoader } from '../ui/OrbeLoader';
import { ROLES_INFO } from '../../domain';
import type { UsuarioConRol, RoleName } from '../../domain';

function getRolActual(usuario: UsuarioConRol): RoleName {
  const roles = usuario.user_roles
    ?.map(ur => ur.roles?.name)
    .filter(Boolean) as RoleName[] ?? [];
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('gestor_alabanza')) return 'gestor_alabanza';
  if (roles.includes('miembro_alabanza')) return 'miembro_alabanza';
  return 'miembro_nuevo';
}

export function UsuarioList() {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [usuarios, setUsuarios] = useState<UsuarioConRol[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UsuarioConRol | null>(null);
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<UsuarioConRol | null>(null);

  const cargar = async () => {
    setLoading(true);
    const data = await usuarioRepository.getAll();
    setUsuarios(data);
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  // Cambiar rol y activar/desactivar reflejan el cambio en la lista al instante
  // y revierten si el servidor falla; no recargan toda la lista.
  const handleChangeRole = async (newRole: RoleName) => {
    if (!selectedUser) return;
    const userId = selectedUser.id;
    const previo = usuarios;
    const base = selectedUser.user_roles[0];
    setUsuarios(prev => prev.map(u => u.id === userId ? {
      ...u,
      user_roles: [{
        id: base?.id ?? 'temp',
        user_id: userId,
        role_id: base?.role_id ?? 'temp',
        module: 'global',
        created_at: base?.created_at ?? new Date().toISOString(),
        roles: { name: newRole, description: ROLES_INFO[newRole].description },
      }],
    } : u));
    setRoleSheetOpen(false);
    setSelectedUser(null);
    try {
      await usuarioRepository.changeRole(userId, newRole);
    } catch (e) {
      setUsuarios(previo);
      showToast(e instanceof Error ? e.message : 'No se pudo cambiar el rol', 'error');
    }
  };

  const handleToggleActive = async () => {
    if (!confirmToggle) return;
    const usuario = confirmToggle;
    const nuevoEstado = !usuario.active;
    const previo = usuarios;
    setUsuarios(prev => prev.map(u => u.id === usuario.id ? { ...u, active: nuevoEstado } : u));
    setConfirmToggle(null);
    try {
      await usuarioRepository.toggleActive(usuario.id, nuevoEstado);
    } catch (e) {
      setUsuarios(previo);
      showToast(e instanceof Error ? e.message : 'No se pudo cambiar el estado', 'error');
    }
  };

  return (
    <div className="min-h-svh bg-canvas">
      <header className="sticky top-0 bg-surface border-b border-line flex items-center gap-2 px-4 py-3 z-10">
        <button onClick={() => navigate('/administracion')} className="min-h-[44px] min-w-[44px] flex items-center justify-center text-ink-muted hover:bg-surface-2 rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-ink">Gestión de Usuarios</h1>
      </header>

      <main className="px-4 py-4 max-w-2xl mx-auto">
        {loading ? (
          <OrbeLoader text="Cargando usuarios..." />
        ) : (
          <div className="flex flex-col gap-3">
            {usuarios.map(usuario => {
              const rol = getRolActual(usuario);
              const rolInfo = ROLES_INFO[rol];
              const esMismo = usuario.id === currentUser?.id;

              return (
                <div
                  key={usuario.id}
                  className={`bg-surface rounded-xl border p-4 ${usuario.active ? 'border-line' : 'border-danger-line bg-danger-soft'}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-ink truncate">{usuario.display_name}</p>
                        {!usuario.active && (
                          <span className="text-xs bg-danger-soft text-danger-ink px-2 py-0.5 rounded-full shrink-0">Inactivo</span>
                        )}
                      </div>
                      <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full font-medium ${rolInfo.color}`}>
                        {rolInfo.label}
                      </span>
                    </div>

                    {!esMismo && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => { setSelectedUser(usuario); setRoleSheetOpen(true); }}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-ink-subtle hover:text-accent hover:bg-accent-soft-strong rounded-lg transition-colors"
                          title="Cambiar rol"
                        >
                          <Shield className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setConfirmToggle(usuario)}
                          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors ${
                            usuario.active
                              ? 'text-ink-subtle hover:text-danger-ink hover:bg-danger-soft'
                              : 'text-ink-subtle hover:text-success-ink hover:bg-success-soft'
                          }`}
                          title={usuario.active ? 'Desactivar' : 'Activar'}
                        >
                          {usuario.active ? <UserX className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                        </button>
                      </div>
                    )}

                    {esMismo && (
                      <span className="text-xs text-ink-subtle italic shrink-0">Tú</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomSheet
        isOpen={roleSheetOpen}
        onClose={() => { setRoleSheetOpen(false); setSelectedUser(null); }}
        title={`Rol de ${selectedUser?.display_name ?? ''}`}
      >
        <div className="flex flex-col gap-2">
          {(Object.entries(ROLES_INFO) as [RoleName, typeof ROLES_INFO[RoleName]][]).map(([key, info]) => {
            const isCurrentRole = selectedUser ? getRolActual(selectedUser) === key : false;
            return (
              <button
                key={key}
                onClick={() => !isCurrentRole && handleChangeRole(key)}
                disabled={isCurrentRole}
                className={`w-full text-left p-4 rounded-xl transition-colors ${
                  isCurrentRole
                    ? 'bg-accent-soft border-2 border-accent'
                    : 'hover:bg-surface-2 border border-line'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isCurrentRole ? <ShieldCheck className="w-5 h-5 text-accent" /> : <ShieldX className="w-5 h-5 text-ink-subtle" />}
                  <span className="font-medium text-ink">{info.label}</span>
                </div>
                <p className="text-xs text-ink-subtle mt-1 ml-7">{info.description}</p>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      <ConfirmSheet
        isOpen={!!confirmToggle}
        onClose={() => setConfirmToggle(null)}
        onConfirm={handleToggleActive}
        title={confirmToggle?.active ? '¿Desactivar este usuario?' : '¿Activar este usuario?'}
        description={
          confirmToggle?.active
            ? `${confirmToggle.display_name} no podrá acceder a la aplicación hasta que lo reactives.`
            : `${confirmToggle?.display_name} podrá acceder nuevamente a la aplicación.`
        }
        confirmLabel={confirmToggle?.active ? 'Desactivar' : 'Activar'}
        variant={confirmToggle?.active ? 'danger' : 'success'}
      />
    </div>
  );
}
