import { Pressable, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { APPLE_UI, COLORS, createStyles, MODERN, RADIUS, SPACING } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'danger';
  /** Icono opcional delante del texto */
  icon?: React.ComponentProps<typeof Ionicons>['name'];
};

/** Botón secundario pequeño (mín. 44 px de alto, tamaño táctil recomendado), en forma de cápsula. */
export default function SmallButton({ label, onPress, variant = 'default', icon }: Props) {
  const danger = variant === 'danger';
  const color = danger ? COLORS.danger : APPLE_UI ? COLORS.primary : COLORS.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, danger && !MODERN && { borderColor: COLORS.danger }, pressed && { opacity: 0.7 }]}
    >
      {icon && <Ionicons name={icon} size={17} color={color} />}
      <Text style={[styles.text, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = createStyles({
  button: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    // Apple / Pista: botón gris sin borde
    ...(MODERN ? { backgroundColor: COLORS.fill } : { borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface }),
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
  },
});
