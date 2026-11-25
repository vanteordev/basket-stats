import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Modal, StyleSheet, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import LockScreen from '@/components/lock/LockScreen';
import { LOCK_DISABLED, shouldLockOnReturn, type LockConfig } from '@/lib/lock/logic';
import { isLockPaused } from '@/lib/lock/pause';
import { loadLockConfig } from '@/lib/lock/store';
import { COLORS, createStyles } from '@/theme';

type LockValue = {
  config: LockConfig;
  /** Volver a leer la configuración (tras crear/cambiar/quitar el PIN o cambiar opciones) */
  reload: () => Promise<LockConfig>;
  /** Bloquear ya (Ajustes → Bloqueo → "Bloquear ahora") */
  lockNow: () => void;
};

const LockContext = createContext<LockValue | null>(null);

/**
 * Bloqueo de la app (funcionalidad 11). Envuelve toda la navegación:
 * - al abrir la app, si hay PIN, la tapa con la pantalla de bloqueo;
 * - al volver del segundo plano, si ha pasado el tiempo elegido, la vuelve a tapar
 *   (salvo que se saliera por la cámara, Compartir… → lib/lock/pause.ts).
 * La pantalla de bloqueo va en un Modal para quedar por encima de cualquier otra ventana.
 */
export function LockProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [config, setConfig] = useState<LockConfig | null>(null);
  const [locked, setLocked] = useState(false);
  const backgroundAt = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    loadLockConfig(db).then((c) => {
      if (!alive) return;
      setConfig(c);
      setLocked(c.enabled);
    });
    return () => {
      alive = false;
    };
  }, [db]);

  useEffect(() => {
    if (!config?.enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        if (!isLockPaused()) backgroundAt.current = Date.now();
      } else if (state === 'active') {
        if (shouldLockOnReturn(backgroundAt.current, Date.now(), config.afterMin)) setLocked(true);
        backgroundAt.current = null;
      }
    });
    return () => sub.remove();
  }, [config]);

  const reload = useCallback(async () => {
    const c = await loadLockConfig(db);
    setConfig(c);
    if (!c.enabled) setLocked(false);
    return c;
  }, [db]);

  const lockNow = useCallback(() => setLocked(true), []);

  return (
    <LockContext.Provider value={{ config: config ?? LOCK_DISABLED, reload, lockNow }}>
      {children}
      {/* Mientras se comprueba si hay PIN (milisegundos), nada de la app a la vista */}
      {config === null && <View style={styles.cover} />}
      {config?.enabled && (
        <Modal visible={locked} animationType="fade" onRequestClose={() => {}} statusBarTranslucent>
          <LockScreen
            config={config}
            onUnlock={() => {
              setLocked(false);
              reload();
            }}
            onWiped={() => {
              setLocked(false);
              reload();
            }}
          />
        </Modal>
      )}
    </LockContext.Provider>
  );
}

export function useLock() {
  const ctx = useContext(LockContext);
  if (!ctx) throw new Error('useLock debe usarse dentro de <LockProvider>');
  return ctx;
}

const styles = createStyles({
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.background,
  },
});
