export interface Profile {
  id: string;
  display_name: string;
  active: boolean;
  created_at: string;
  data_consent_at: string | null;
  data_consent_version: string | null;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_id: string;
  module: string;
  created_at: string;
  roles: { name: string; description: string } | null;
}

export interface UsuarioConRol extends Profile {
  user_roles: UserRole[];
}

export type RoleName = 'admin' | 'gestor_alabanza' | 'miembro_alabanza' | 'miembro_nuevo';

export const ROLES_INFO: Record<RoleName, { label: string; description: string; color: string }> = {
  admin: { label: 'Administrador', description: 'Acceso total', color: 'bg-red-500/15 text-red-300' },
  gestor_alabanza: { label: 'Gestor de Alabanza', description: 'Administra programaciones', color: 'bg-purple-500/15 text-purple-300' },
  miembro_alabanza: { label: 'Miembro de Alabanza', description: 'Gestiona canciones', color: 'bg-amber-500/15 text-amber-300' },
  miembro_nuevo: { label: 'Miembro Nuevo', description: 'Pendiente de promoción', color: 'bg-blue-500/15 text-blue-300' },
};
