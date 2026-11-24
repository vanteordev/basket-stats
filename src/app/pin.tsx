import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import TeamBadge, { teamInitials } from '@/components/TeamBadge';
import { useCurrentTeam } from '@/context/CurrentTeam';
import { isValidPin } from '@/lib/validation';
import { soon } from '@/lib/soon';
import { COLORS, SPACING } from '@/theme';

const PIN_LENGTH = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'] as const;

/**
 * Pantalla 9 (teclado) — PIN.
 * - modo=crear: escribir el PIN y repetirlo.
 * - modo=desbloquear: lo que se verá al abrir la app con el bloqueo activado.
 * PENDIENTE: guardar/comprobar el PIN de verdad.
 */
export default function Pin() {
  const { modo } = useLocalSearchParams<{ modo?: 'crear' | 'desbloquear' }>();
  const unlocking = modo === 'desbloquear';
  const { team } = useCurrentTeam();
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const title = unlocking ? 'Introduce tu PIN' : first ? 'Repite el PIN' : 'Crea un PIN de 4 cifras';

  const complete = (value: string) => {
    if (!isValidPin(value)) return;
    if (unlocking) {
      // Vista previa: cualquier PIN "desbloquea"
      router.back();
      return;
    }
    if (!first) {
      setFirst(value);
      setPin('');
      return;
    }
    if (value !== first) {
      setError('Los PIN no coinciden. Vuelve a empezar.');
      setFirst(null);
      setPin('');
      return;
    }
    Alert.alert('PIN creado', 'En esta versión el PIN todavía no se guarda ni bloquea la app.', [
      { text: 'Vale', onPress: () => router.back() },
    ]);
  };

  const press = (key: (typeof KEYS)[number]) => {
    setError(null);
    if (key === 'del') return setPin((p) => p.slice(0, -1));
    if (key === 'bio') return soon('Desbloqueo con biometría')();
    if (pin.length >= PIN_LENGTH) return;
    const value = pin + key;
    setPin(value);
    if (value.length === PIN_LENGTH) setTimeout(() => complete(value), 120);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: unlocking ? 'Desbloquear' : 'PIN' }} />

      {unlocking && (
        <TeamBadge size={88} logoUri={team?.logo_path} color={team?.color} initials={team ? teamInitials(team.name) : null} />
      )}
      <Text style={styles.title}>{title}</Text>

      <View style={styles.dots}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>
      <Text style={styles.error}>{error ?? ' '}</Text>

      <View style={styles.keypad}>
        {KEYS.map((k) => {
          if (k === 'bio' && !unlocking) return <View key={k} style={styles.key} />;
          return (
            <Pressable
              key={k}
              onPress={() => press(k)}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? 'Borrar' : k === 'bio' ? 'Usar biometría' : k}
              style={({ pressed }) => [styles.key, styles.keyButton, pressed && { backgroundColor: COLORS.surfacePressed }]}
            >
              {k === 'del' ? (
                <Ionicons name="backspace-outline" size={28} color={COLORS.text} />
              ) : k === 'bio' ? (
                <Ionicons name="finger-print" size={30} color={COLORS.primary} />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {unlocking && (
        <Pressable onPress={soon('Recuperar acceso', 'Si olvidas el PIN podrás entrar con Face ID / huella o con el código del móvil.')}>
          <Text style={styles.link}>¿Has olvidado el PIN?</Text>
        </Pressable>
      )}
    </View>
  );
}

const KEY_SIZE = 76;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    padding: SPACING.lg,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginTop: SPACING.sm,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.text,
  },
  dotFilled: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  error: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  keypad: {
    width: KEY_SIZE * 3 + SPACING.lg * 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.lg,
    rowGap: SPACING.md,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
  },
  keyButton: {
    borderRadius: KEY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  keyText: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '600',
  },
  link: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: SPACING.md,
  },
});
