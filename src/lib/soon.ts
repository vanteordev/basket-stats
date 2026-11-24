import { Alert } from 'react-native';

/**
 * Para botones que ya existen en la pantalla pero cuya función aún no está programada (fase MVP
 * de pantallas). Muestra un aviso en lugar de no hacer nada, para que se note que es intencionado.
 * Buscar `comingSoon(` para encontrar todo lo pendiente.
 */
export function comingSoon(feature: string, detail?: string) {
  Alert.alert('Próximamente', detail ?? `«${feature}» estará disponible en una próxima versión.`);
}

/** Igual que comingSoon pero devuelve la función (para usar directamente en onPress) */
export const soon = (feature: string, detail?: string) => () => comingSoon(feature, detail);
