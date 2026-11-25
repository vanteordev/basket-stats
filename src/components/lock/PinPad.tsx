import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { IconName } from '@/components/SettingsList';
import { PIN_LENGTH } from '@/lib/lock/logic';
import { COLORS, SPACING } from '@/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'] as const;

type Props = {
  title: string;
  /** Texto bajo los puntos: error (rojo) o aviso */
  error?: string | null;
  message?: string | null;
  /** Se llama con el PIN completo; el teclado se vacía solo */
  onComplete: (pin: string) => void;
  /** Botón de Face ID / huella (abajo a la izquierda) */
  biometric?: { icon: IconName; label: string; onPress: () => void } | null;
  /** Teclado bloqueado (p. ej. esperando tras varios fallos) */
  disabled?: boolean;
  /** Lo que va encima del título (escudo) */
  header?: ReactNode;
  /** Lo que va debajo del teclado (enlace "¿Has olvidado el PIN?") */
  footer?: ReactNode;
};

/** Teclado numérico de PIN de 4 cifras (crear, cambiar y desbloquear) */
export default function PinPad({ title, error, message, onComplete, biometric, disabled, header, footer }: Props) {
  const [pin, setPin] = useState('');

  const press = (key: (typeof KEYS)[number]) => {
    if (disabled) return;
    if (key === 'del') return setPin((p) => p.slice(0, -1));
    if (key === 'bio') return biometric?.onPress();
    if (pin.length >= PIN_LENGTH) return;
    const value = pin + key;
    setPin(value);
    if (value.length === PIN_LENGTH) {
      // Un instante para que se vea el último punto relleno
      setTimeout(() => {
        setPin('');
        onComplete(value);
      }, 120);
    }
  };

  return (
    <View style={styles.container}>
      {header}
      <Text style={styles.title}>{title}</Text>

      <View style={styles.dots} accessibilityLabel={`${pin.length} de ${PIN_LENGTH} cifras`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>
      <Text style={[styles.message, error ? styles.error : null]}>{error ?? message ?? ' '}</Text>

      <View style={[styles.keypad, disabled && { opacity: 0.4 }]}>
        {KEYS.map((k) => {
          if (k === 'bio' && !biometric) return <View key={k} style={styles.key} />;
          return (
            <Pressable
              key={k}
              onPress={() => press(k)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? 'Borrar' : k === 'bio' ? biometric!.label : k}
              style={({ pressed }) => [styles.key, styles.keyButton, pressed && { backgroundColor: COLORS.surfacePressed }]}
            >
              {k === 'del' ? (
                <Ionicons name="backspace-outline" size={28} color={COLORS.text} />
              ) : k === 'bio' ? (
                <Ionicons name={biometric!.icon} size={30} color={COLORS.primary} />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {footer}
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
  message: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    minHeight: 20,
  },
  error: {
    color: COLORS.danger,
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
});
