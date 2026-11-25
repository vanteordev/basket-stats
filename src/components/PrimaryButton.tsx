import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { APPLE_UI, COLORS, createStyles, MODERN, RADIUS, SPACING } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  /** Icono opcional delante del texto (solo si ayuda a reconocer la acción) */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  disabled?: boolean;
  /** Muestra un indicador de carga en lugar del texto (y no deja volver a pulsar) */
  loading?: boolean;
};

/**
 * Botón grande y fácil de pulsar (mínimo 50–52 px de alto), en forma de cápsula.
 * - Apple: el secundario es gris con el texto del color de acento (estilo "gray").
 * - Pista: el secundario es gris cálido con el texto en tinta.
 */
export default function PrimaryButton({ label, onPress, variant = 'primary', icon, disabled, loading }: Props) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const textColor = isPrimary ? COLORS.primaryText : isDanger ? '#FFFFFF' : APPLE_UI ? COLORS.primary : COLORS.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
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
        <View style={styles.content}>
          {icon && <Ionicons name={icon} size={20} color={textColor} />}
          <Text style={[styles.label, { color: textColor }]}>{label}</Text>
        </View>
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
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  primary: {
    backgroundColor: COLORS.primary,
  },
  secondary: MODERN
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
    fontWeight: MODERN ? '600' : '700',
    textAlign: 'center',
  },
});
