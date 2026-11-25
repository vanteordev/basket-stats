/**
 * Al abrir la cámara, la galería, el menú Compartir, el selector de archivos o Face ID, el móvil
 * pone la app "en segundo plano" un momento. Eso NO debe bloquear la app (con "Al salir" pediría el
 * PIN cada vez que se hace una foto). Toda llamada que abre algo del sistema va envuelta en
 * withLockPaused().
 */

let paused = 0;

/** Margen tras cerrarse la ventana del sistema (la app vuelve a "activa" un poco después) */
const RESUME_GRACE_MS = 1500;

export function isLockPaused() {
  return paused > 0;
}

/** Solo para las pruebas: empezar sin pausas pendientes de la prueba anterior */
export function resetLockPause() {
  paused = 0;
}

export async function withLockPaused<T>(fn: () => Promise<T>): Promise<T> {
  paused++;
  try {
    return await fn();
  } finally {
    const t: unknown = setTimeout(() => {
      paused = Math.max(0, paused - 1);
    }, RESUME_GRACE_MS);
    // En las pruebas (Node) que el temporizador no impida terminar
    (t as { unref?: () => void }).unref?.();
  }
}
