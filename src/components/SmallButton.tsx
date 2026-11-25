import { Pressable, Text } from 'react-native';
import { APPLE_UI, COLORS, createStyles, RADIUS, SPACING } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'danger';
};

/** Botón secundario pequeño (mín. 44 px de alto, tamaño táctil recomendado). PROVISIONAL. */
export default function SmallButton({ label, onPress, variant = 'default' }: Props) {
  const danger = variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        danger && !APPLE_UI && { borderColor: COLORS.danger },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.text, danger && { color: COLORS.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = createStyles({
  button: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    // Apple: botón gris sin borde con el texto del color de acento
    ...(APPLE_UI
      ? { backgroundColor: COLORS.fill }
      : { borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.surface }),
  },
  text: {
    color: APPLE_UI ? COLORS.primary : COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
});
