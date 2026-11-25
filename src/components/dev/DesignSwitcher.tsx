import { useState } from 'react';
import { DevSettings, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Storage } from 'expo-sqlite/kv-store';
import { DEFAULT_DESIGN, DESIGN_ASPECTS, DEV_DESIGN_KEY, PRESETS, type Design } from '@/design/options';
import { COLORS, createStyles, DESIGN, RADIUS, SPACING } from '@/theme';

/**
 * SOLO DURANTE EL DESARROLLO: botón 🎨 flotante para cambiar la estética de la app entre las
 * opciones que se han ido probando (src/design/options.ts) y compararlas en el móvil.
 * Al aplicar se guarda la elección y la app se reinicia (los estilos se calculan al arrancar).
 * En la app publicada no aparece (__DEV__ es false) y se usa DEFAULT_DESIGN.
 */
export default function DesignSwitcher() {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Design>(DESIGN);

  if (!__DEV__) return null;

  const same = (a: Design, b: Design) => DESIGN_ASPECTS.every((x) => a[x.key] === b[x.key]);
  const changed = !same(choice, DESIGN);

  const apply = (design: Design) => {
    Storage.setItemSync(DEV_DESIGN_KEY, JSON.stringify(design));
    DevSettings.reload('Cambio de diseño');
  };

  return (
    <>
      <Pressable
        onPress={() => {
          setChoice(DESIGN);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Cambiar diseño (desarrollo)"
        style={[styles.fab, { bottom: insets.bottom + 84 }]}
      >
        <Ionicons name="color-palette-outline" size={20} color={COLORS.text} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.title}>Diseño (solo en desarrollo)</Text>
            <ScrollView contentContainerStyle={styles.content}>
              <View style={styles.aspect}>
                <Text style={styles.aspectLabel}>Estéticas completas</Text>
                <View style={styles.presets}>
                  {PRESETS.map((p) => {
                    const selected = same(choice, p.design);
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => setChoice(p.design)}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        style={[styles.preset, selected && styles.presetSelected]}
                      >
                        <Text style={[styles.presetText, selected && { color: COLORS.primaryText }]}>{p.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.note}>O combina cada aspecto a tu gusto:</Text>
              </View>
              {DESIGN_ASPECTS.map((aspect) => (
                <View key={aspect.key} style={styles.aspect}>
                  <Text style={styles.aspectLabel}>{aspect.label}</Text>
                  {'note' in aspect && <Text style={styles.note}>{aspect.note}</Text>}
                  {Object.entries(aspect.options).map(([id, opt]) => {
                    const selected = choice[aspect.key] === id;
                    const isDefault = DEFAULT_DESIGN[aspect.key] === id;
                    return (
                      <Pressable
                        key={id}
                        onPress={() => setChoice((c) => ({ ...c, [aspect.key]: id }))}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        style={[styles.option, selected && styles.optionSelected]}
                      >
                        <View style={[styles.radio, selected && styles.radioOn]} />
                        <Text style={styles.optionText}>
                          {opt.label}
                          {isDefault ? ' (elegido)' : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
            <Pressable
              onPress={() => apply(choice)}
              disabled={!changed}
              accessibilityRole="button"
              style={[styles.apply, !changed && { opacity: 0.4 }]}
            >
              <Text style={styles.applyText}>Aplicar (la app se reinicia)</Text>
            </Pressable>
            <Pressable onPress={() => apply(DEFAULT_DESIGN)} accessibilityRole="button" style={styles.link}>
              <Text style={styles.linkText}>Volver al diseño elegido</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = createStyles({
  fab: {
    position: 'absolute',
    left: SPACING.sm,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    opacity: 0.85,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  fabText: {
    fontSize: 20,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '80%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  content: {
    gap: SPACING.lg,
  },
  aspect: {
    gap: SPACING.sm,
  },
  aspectLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  preset: {
    minHeight: 44,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetSelected: {
    backgroundColor: COLORS.primary,
  },
  presetText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  note: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  optionSelected: {
    borderColor: COLORS.primary,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.textMuted,
  },
  radioOn: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  optionText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '600',
  },
  apply: {
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: COLORS.primaryText,
    fontSize: 17,
    fontWeight: '800',
  },
  link: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});
