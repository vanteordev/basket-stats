import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { APPLE_UI, COLORS, createStyles, RADIUS, SPACING } from '@/theme';

type Props = {
  children: React.ReactNode;
  /** info = azul/neutro, warning = naranja, danger = rojo, soon = función en preparación */
  variant?: 'info' | 'warning' | 'danger' | 'soon';
};

const VARIANTS = {
  info: { icon: 'information-circle', color: COLORS.textMuted },
  warning: { icon: 'warning', color: COLORS.primary },
  danger: { icon: 'alert-circle', color: COLORS.danger },
  soon: { icon: 'construct', color: COLORS.primary },
} as const;

/** Aviso destacado dentro de una pantalla */
export default function Notice({ children, variant = 'info' }: Props) {
  const v = VARIANTS[variant];
  return (
    <View style={[styles.box, !APPLE_UI && { borderColor: v.color }]}>
      <Ionicons name={v.icon} size={20} color={v.color} />
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = createStyles({
  box: {
    flexDirection: 'row',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    // Apple: bloque sin borde; el icono de color basta
    borderWidth: APPLE_UI ? 0 : 1,
    backgroundColor: COLORS.surface,
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
