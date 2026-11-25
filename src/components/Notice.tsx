import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { APPLE_UI, COLORS, createStyles, MODERN, PISTA_UI, RADIUS, SPACING, tint } from '@/theme';

type Props = {
  children: React.ReactNode;
  /** info = neutro, warning = acento, danger = rojo, soon = función en preparación */
  variant?: 'info' | 'warning' | 'danger' | 'soon';
};

const VARIANTS = {
  info: { icon: 'information-circle', color: COLORS.textMuted },
  warning: { icon: 'warning', color: COLORS.primary },
  danger: { icon: 'alert-circle', color: COLORS.danger },
  soon: { icon: 'construct', color: COLORS.primary },
} as const;

/**
 * Aviso destacado dentro de una pantalla.
 * - Original: marco del color del aviso. Apple: bloque sin borde.
 * - Pista: fondo teñido muy suave del color del aviso (el neutro, gris cálido).
 */
export default function Notice({ children, variant = 'info' }: Props) {
  const v = VARIANTS[variant];
  const background = PISTA_UI ? (variant === 'info' ? COLORS.fill : tint(v.color, 0.1)) : COLORS.surface;
  return (
    <View style={[styles.box, { backgroundColor: background }, !MODERN && { borderColor: v.color }]}>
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
    borderWidth: MODERN ? 0 : 1,
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
    color: COLORS.text,
    fontSize: APPLE_UI ? 15 : 14,
    lineHeight: 20,
  },
});
