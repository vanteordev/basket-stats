/**
 * Datos del titular de la app. Los exige la ley para la política de privacidad (RGPD art. 13.1 a:
 * identidad y contacto del responsable) y para las condiciones (LSSI art. 10: nombre, domicilio,
 * correo y NIF). También los piden Apple y Google, y deben coincidir con el vendedor que figure en
 * la tienda.
 *
 * PENDIENTE: los rellena el usuario antes de publicar (PROYECTO.md §7). Mientras estén vacíos, los
 * textos muestran "[… pendiente]" y "Contactar" avisa de que no hay correo configurado.
 */
export const OWNER = {
  /** Nombre y apellidos (persona física) o razón social */
  name: '',
  /** NIF */
  nif: '',
  /** Domicilio (puede ser el de una oficina o un apartado que admita notificaciones) */
  address: '',
  /** Correo de contacto, soporte y privacidad */
  email: '',
};

/** Nombre comercial (provisional hasta decidir el definitivo, PROYECTO.md §13) */
export const APP_NAME = 'Basket Stats';

/** Fecha de los textos legales (se cambia al modificarlos) */
export const LEGAL_UPDATED = '25 de noviembre de 2026';

const LABELS: Record<keyof typeof OWNER, string> = {
  name: 'nombre del titular',
  nif: 'NIF',
  address: 'domicilio',
  email: 'correo de contacto',
};

/** Valor del dato o un aviso visible de que falta */
export const ownerField = (k: keyof typeof OWNER, owner = OWNER) => owner[k].trim() || `[${LABELS[k]} pendiente]`;

/** Datos que faltan por rellenar (para no publicar sin ellos) */
export const missingOwnerFields = (owner = OWNER) => (Object.keys(LABELS) as (keyof typeof OWNER)[]).filter((k) => !owner[k].trim());
