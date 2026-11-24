import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Notice from '@/components/Notice';
import Screen from '@/components/Screen';
import { Row, Section, SwitchRow } from '@/components/SettingsList';
import { ChipGroup, Field } from '@/components/form';
import { SPACING } from '@/theme';

const LOCK_AFTER = [
  { value: '0', label: 'Al salir' },
  { value: '1', label: '1 min' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
] as const;

/**
 * Pantalla 9 — Bloqueo con PIN / Face ID / huella. Protege fichas con fotos y datos de menores.
 * PENDIENTE: guardar el PIN de forma segura (expo-secure-store), biometría
 * (expo-local-authentication) y bloquear de verdad al volver a la app.
 * De momento los interruptores solo cambian en pantalla.
 */
export default function Bloqueo() {
  const [enabled, setEnabled] = useState(false);
  const [biometrics, setBiometrics] = useState(true);
  const [lockAfter, setLockAfter] = useState<(typeof LOCK_AFTER)[number]['value']>('0');

  const biometricName = Platform.OS === 'ios' ? 'Face ID / Touch ID' : 'huella o cara';

  const toggle = (v: boolean) => {
    setEnabled(v);
    // Al activarlo, lo primero es crear el PIN
    if (v) router.push({ pathname: '/pin', params: { modo: 'crear' } });
  };

  return (
    <Screen>
      <Notice variant="soon">
        Función en preparación: puedes ver cómo será, pero todavía no bloquea la app.
      </Notice>

      <Section footer="Pide el PIN al abrir la app. Recomendado si en el móvil hay fotos y datos de jugadores menores.">
        <SwitchRow icon="lock-closed-outline" label="Bloquear la app" value={enabled} onValueChange={toggle} />
      </Section>

      <Section title="Opciones">
        <Row
          icon="keypad-outline"
          label="Cambiar PIN"
          onPress={() => router.push({ pathname: '/pin', params: { modo: 'crear' } })}
          disabled={!enabled}
        />
        <SwitchRow
          icon="finger-print-outline"
          label={`Usar ${biometricName}`}
          description="Más rápido que escribir el PIN"
          value={biometrics}
          onValueChange={setBiometrics}
          disabled={!enabled}
        />
      </Section>

      <View style={[styles.block, !enabled && { opacity: 0.45 }]} pointerEvents={enabled ? 'auto' : 'none'}>
        <Field label="Bloquear cuando la app lleve en segundo plano">
          <ChipGroup options={LOCK_AFTER} value={lockAfter} onChange={(v) => v && setLockAfter(v)} />
        </Field>
      </View>

      <Section title="Vista previa">
        <Row
          icon="eye-outline"
          label="Ver la pantalla de desbloqueo"
          onPress={() => router.push({ pathname: '/pin', params: { modo: 'desbloquear' } })}
        />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: SPACING.sm,
  },
});
