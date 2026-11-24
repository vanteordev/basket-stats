import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { COLORS, RADIUS, SPACING } from '@/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Bloque de filas con título (estilo ajustes de iOS/Android). PROVISIONAL. */
export function Section({
  title,
  footer,
  children,
}: {
  title?: string;
  /** Texto de ayuda debajo del bloque */
  footer?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      {title && <Text style={styles.sectionTitle}>{title}</Text>}
      <View style={styles.sectionBody}>{children}</View>
      {footer && <Text style={styles.sectionFooter}>{footer}</Text>}
    </View>
  );
}

type RowProps = {
  icon?: IconName;
  label: string;
  /** Texto secundario debajo de la etiqueta */
  description?: string;
  /** Valor a la derecha (p. ej. "Nunca", "Activado") */
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
};

/** Fila pulsable con icono, etiqueta, valor opcional y flecha */
export function Row({ icon, label, description, value, onPress, danger, disabled }: RowProps) {
  const color = danger ? COLORS.danger : COLORS.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: COLORS.surfacePressed },
        disabled && { opacity: 0.45 },
      ]}
    >
      {icon && <Ionicons name={icon} size={22} color={danger ? COLORS.danger : COLORS.primary} />}
      <View style={styles.texts}>
        <Text style={[styles.label, { color }]}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      {value && <Text style={styles.value}>{value}</Text>}
      {onPress && <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />}
    </Pressable>
  );
}

type SwitchRowProps = {
  icon?: IconName;
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
};

/** Fila con interruptor */
export function SwitchRow({ icon, label, description, value, onValueChange, disabled }: SwitchRowProps) {
  return (
    <View style={[styles.row, disabled && { opacity: 0.45 }]}>
      {icon && <Ionicons name={icon} size={22} color={COLORS.primary} />}
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        {description && <Text style={styles.description}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: COLORS.border, true: COLORS.primary }}
        thumbColor={COLORS.text}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionBody: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  sectionFooter: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 56,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  label: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  description: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  value: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
});
