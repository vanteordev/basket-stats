import { ActivityIndicator, Pressable, Text } from 'react-native';
import { APPLE_UI, COLORS, createStyles, RADIUS, SPACING } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** Muestra un indicador de carga en lugar del texto (y no deja volver a pulsar) */
  loading?: boolean;
};

/**
 * Botón grande y fácil de pulsar (mínimo 52 px de alto).
 * Con "Letra y formas: Apple": cápsula de 50 pt; el secundario es gris con el texto del color de acento
 * (estilo "gray" de Apple) y la letra es Headline (17 semibold).
 */
export default function PrimaryButton({ label, onPress, variant = 'primary', disabled, loading }: Props) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const textColor = isPrimary ? COLORS.primaryText : isDanger ? '#FFFFFF' : APPLE_UI ? COLORS.primary : COLORS.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        isPrimary ? styles.primary : isDanger ? styles.danger : styles.secondary,
        pressed && { opacity: 0.8 },
        disabled && { opacity: 0.4 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = createStyles({
  base: {
    minHeight: APPLE_UI ? 50 : 52,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: COLORS.primary,
  },
  secondary: APPLE_UI
    ? { backgroundColor: COLORS.fill }
    : {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: COLORS.border,
      },
  danger: {
    backgroundColor: COLORS.danger,
  },
  label: {
    fontSize: 17,
    fontWeight: APPLE_UI ? '600' : '700',
    textAlign: 'center',
  },
});
