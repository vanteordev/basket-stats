import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import { Row, Section, SwitchRow } from '@/components/SettingsList';
import { ChipGroup, Field } from '@/components/form';
import { useLock } from '@/context/Lock';
import { LOCK_AFTER_OPTIONS } from '@/lib/lock/logic';
import { authenticate, biometricSupport, saveLockOptions, type BiometricSupport } from '@/lib/lock/store';
import { SPACING } from '@/theme';

type LockAfter = (typeof LOCK_AFTER_OPTIONS)[number]['value'];

/**
 * Pantalla 9 — Bloqueo con PIN / Face ID / huella. Protege fichas con fotos y datos de menores.
 * El PIN se guarda cifrado en el llavero del móvil (lib/lock/store.ts) y la app se tapa al abrirla
 * o al volver a ella (context/Lock.tsx).
 */
export default function Bloqueo() {
  const { config, reload, lockNow } = useLock();
  const [bio, setBio] = useState<BiometricSupport | null>(null);

  useEffect(() => {
    biometricSupport().then(setBio);
  }, []);

  const biometricName =
    bio?.kind === 'face' ? 'Face ID' : bio?.kind === 'fingerprint' ? (Platform.OS === 'ios' ? 'Touch ID' : 'la huella') : 'la biometría';

  const toggle = (v: boolean) => {
    // Activar = crear el PIN; quitar = confirmar con el PIN actual
    router.push({ pathname: '/pin', params: { modo: v ? 'crear' : 'desactivar' } });
  };

  const toggleBiometrics = async (v: boolean) => {
    // Antes de activarlo, comprobar que funciona
    if (v && !(await authenticate(`Activar ${biometricName}`, false))) return;
    await saveLockOptions({ biometrics: v, afterMin: config.afterMin });
    await reload();
  };

  const setLockAfter = async (v: LockAfter) => {
    await saveLockOptions({ biometrics: config.biometrics, afterMin: Number(v) });
    await reload();
  };

  return (
    <Screen>
      <Section footer="Pide el PIN al abrir la app. Recomendado si en el móvil hay fotos y datos de jugadores menores.">
        <SwitchRow icon="lock-closed-outline" label="Bloquear la app" value={config.enabled} onValueChange={toggle} />
      </Section>

      <Section title="Opciones">
        <Row
          icon="keypad-outline"
          label="Cambiar PIN"
          onPress={() => router.push({ pathname: '/pin', params: { modo: 'cambiar' } })}
          disabled={!config.enabled}
        />
        <SwitchRow
          icon="finger-print-outline"
          label={`Usar ${biometricName}`}
          description={bio && !bio.available ? 'No está configurado en este móvil' : 'Más rápido que escribir el PIN'}
          value={config.enabled && config.biometrics}
          onValueChange={toggleBiometrics}
          disabled={!config.enabled || !bio?.available}
        />
      </Section>

      <View style={[styles.block, !config.enabled && { opacity: 0.45 }]} pointerEvents={config.enabled ? 'auto' : 'none'}>
        <Field label="Volver a pedir el PIN cuando la app lleve en segundo plano">
          <ChipGroup options={LOCK_AFTER_OPTIONS} value={String(config.afterMin) as LockAfter} onChange={(v) => v && setLockAfter(v)} />
        </Field>
      </View>

      {config.enabled && (
        <Section>
          <Row icon="lock-closed" label="Bloquear ahora" description="Para comprobar que funciona" onPress={lockNow} />
        </Section>
      )}

      <Notice variant="info">
        Si olvidas el PIN podrás entrar con el código de desbloqueo del propio móvil y crear uno nuevo. Hacer fotos o
        compartir un informe no bloquea la app.
      </Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: SPACING.sm,
  },
});
