import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { deleteAllData } from '@/db/teams';
import { deleteAllImages } from '@/lib/images';
import { FREE_ATTEMPTS, formatWait, type LockConfig } from '@/lib/lock/logic';
import {
  authenticate,
  biometricSupport,
  checkPin,
  deviceHasSecurity,
  disableLock,
  getFailures,
  recordFailure,
  resetFailures,
  savePin,
  type BiometricSupport,
  type Failures,
} from '@/lib/lock/store';
import { COLORS, SPACING } from '@/theme';
import PinPad from './PinPad';

type Props = {
  config: LockConfig;
  onUnlock: () => void;
  /** Se han borrado todos los datos (PIN olvidado en un móvil sin código de desbloqueo) */
  onWiped: () => void;
};

type Mode = { step: 'unlock' } | { step: 'new' } | { step: 'repeat'; first: string };

/**
 * Pantalla de bloqueo: tapa toda la app hasta escribir el PIN (o Face ID / huella).
 * - 5 fallos seguidos → hay que esperar (30 s, 1 min, 5 min, 15 min), aunque se cierre la app.
 * - "¿Has olvidado el PIN?": se entra con el código de desbloqueo del MÓVIL y se crea un PIN nuevo.
 *   Si el móvil no tiene código, la única salida es borrar los datos (o restaurar una copia después).
 */
export default function LockScreen({ config, onUnlock, onWiped }: Props) {
  const db = useSQLiteContext();
  const { team, clear } = useCurrentTeam();
  const [mode, setMode] = useState<Mode>({ step: 'unlock' });
  const [failures, setFailures] = useState<Failures>({ count: 0, until: 0 });
  const [now, setNow] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [bio, setBio] = useState<BiometricSupport | null>(null);
  const [wipeVisible, setWipeVisible] = useState(false);

  const unlock = async () => {
    await resetFailures();
    onUnlock();
  };

  const tryBiometric = async () => {
    if (await authenticate('Desbloquear Basket Stats', false)) await unlock();
  };

  // Al aparecer: intentos fallidos guardados y, si está activado, Face ID / huella directamente
  useEffect(() => {
    let alive = true;
    getFailures().then((f) => {
      if (!alive) return;
      setFailures(f);
      setNow(Date.now());
    });
    if (config.biometrics) {
      biometricSupport().then(async (s) => {
        if (!alive) return;
        setBio(s);
        if (s.available && (await authenticate('Desbloquear Basket Stats', false)) && alive) {
          await resetFailures();
          onUnlock();
        }
      });
    }
    return () => {
      alive = false;
    };
    // Solo al aparecer la pantalla de bloqueo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cuenta atrás mientras hay que esperar
  useEffect(() => {
    if (failures.until <= Date.now()) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= failures.until) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [failures.until]);

  const waitMs = Math.max(0, failures.until - now);

  const onPin = async (pin: string) => {
    if (mode.step === 'new') {
      setMode({ step: 'repeat', first: pin });
      setError(null);
      return;
    }
    if (mode.step === 'repeat') {
      if (pin !== mode.first) {
        setMode({ step: 'new' });
        setError('Los PIN no coinciden. Vuelve a empezar.');
        return;
      }
      await savePin(db, pin);
      onUnlock();
      Alert.alert('PIN cambiado', 'A partir de ahora usa el PIN nuevo.');
      return;
    }
    if (waitMs > 0) return;
    if (await checkPin(pin)) {
      await unlock();
      return;
    }
    const f = await recordFailure(Date.now());
    setFailures(f);
    setNow(Date.now());
    const left = FREE_ATTEMPTS - f.count;
    setError(left > 0 ? `PIN incorrecto. ${left === 1 ? 'Te queda 1 intento' : `Te quedan ${left} intentos`}.` : 'PIN incorrecto.');
  };

  const forgot = async () => {
    if (await deviceHasSecurity()) {
      Alert.alert(
        '¿Has olvidado el PIN?',
        'Puedes entrar con el código de desbloqueo de este móvil (o con tu cara o huella) y crear un PIN nuevo.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Usar el código del móvil',
            onPress: async () => {
              if (await authenticate('Entrar en Basket Stats', true)) {
                await resetFailures();
                setFailures({ count: 0, until: 0 });
                setError(null);
                setMode({ step: 'new' });
              }
            },
          },
        ],
      );
    } else {
      Alert.alert(
        '¿Has olvidado el PIN?',
        'Este móvil no tiene código de desbloqueo, así que no hay otra forma de comprobar que eres tú. La única opción es borrar todos los datos de la app y empezar de cero (después puedes restaurar una copia de seguridad).',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Borrar todos los datos', style: 'destructive', onPress: () => setWipeVisible(true) },
        ],
      );
    }
  };

  const wipe = async () => {
    await deleteAllData(db);
    deleteAllImages();
    await disableLock(db);
    setWipeVisible(false);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/empezar');
    clear();
    onWiped();
  };

  const title =
    mode.step === 'new' ? 'Crea un PIN nuevo' : mode.step === 'repeat' ? 'Repite el PIN nuevo' : 'Introduce tu PIN';
  const bioKey =
    mode.step === 'unlock' && config.biometrics && bio?.available
      ? {
          icon: bio.kind === 'face' ? ('happy-outline' as const) : ('finger-print' as const),
          label: bio.kind === 'face' ? 'Usar Face ID' : 'Usar huella',
          onPress: tryBiometric,
        }
      : null;

  return (
    <>
      <PinPad
        title={title}
        error={mode.step === 'unlock' && waitMs > 0 ? `Demasiados intentos. Vuelve a probar en ${formatWait(waitMs)}.` : error}
        onComplete={onPin}
        disabled={mode.step === 'unlock' && waitMs > 0}
        biometric={bioKey}
        header={<TeamBadge size={88} logoUri={team?.logo_path} color={team?.color} initials={team ? teamInitials(team.name) : null} />}
        footer={
          mode.step === 'unlock' ? (
            <Pressable onPress={forgot} accessibilityRole="button">
              <Text style={styles.link}>¿Has olvidado el PIN?</Text>
            </Pressable>
          ) : null
        }
      />
      <ConfirmDeleteModal
        visible={wipeVisible}
        confirmText="BORRAR"
        title="¿Borrar TODOS los datos?"
        message="Se borrarán todos los equipos, jugadores, partidos y fotos de este móvil. Si tienes una copia de seguridad, podrás restaurarla después."
        confirmLabel="Borrar todo"
        onCancel={() => setWipeVisible(false)}
        onConfirm={wipe}
      />
    </>
  );
}

const styles = StyleSheet.create({
  link: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: SPACING.md,
    padding: SPACING.sm,
  },
});
