import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, RADIUS, SPACING } from '@/theme';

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
        danger && { borderColor: COLORS.danger },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.text, danger && { color: COLORS.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
});
