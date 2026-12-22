import { BotAvatar, type BotAvatarState } from "bot-avatars";

interface BotAsistenteProps {
  /** 'default' = tranquilo (mira a los lados); 'working' = trabajando (salta y se ríe); 'sleeping' = durmiendo. */
  state: BotAvatarState;
  size?: number;
}

/**
 * La cara del asistente de IA: un fantasma indigo con audífonos.
 * Al cambiar de estado, la librería pasa de una animación a otra con una
 * transición suave. Es decorativo (oculto para lectores de pantalla) porque
 * siempre va junto a un texto que dice qué está pasando.
 *
 * Se fija en tema oscuro, el único de la app (en `auto` seguiría el tema del
 * sistema). El indigo brand-500 se ve mejor que el 600 sobre fondo oscuro.
 */
export function BotAsistente({ state, size = 64 }: BotAsistenteProps) {
  return (
    <BotAvatar
      type="ghost"
      shading="smooth"
      color="#6366f1" // brand-500
      face="mouth"
      headphones
      theme="dark"
      state={state}
      size={size}
      aria-hidden="true"
    />
  );
}
