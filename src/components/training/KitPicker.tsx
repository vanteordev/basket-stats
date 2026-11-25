import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import SmallButton from '@/components/SmallButton';
import { ChipGroup, Field } from '@/components/form';
import { getKit, saveKit } from '@/db/trainings';
import { BALL_OPTIONS, EQUIPMENT, FULL_KIT, kitSummary, type Equipment, type Kit } from '@/lib/training/equipment';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Material del equipo, cargado de los ajustes y guardado al cambiarlo (se recuerda por equipo) */
export function useKit(teamId: string | undefined) {
  const db = useSQLiteContext();
  const [kit, setKitState] = useState<Kit>(FULL_KIT);
  useEffect(() => {
    if (teamId) getKit(db, teamId).then(setKitState);
  }, [db, teamId]);
  const setKit = useCallback(
    (next: Kit) => {
      setKitState(next);
      if (teamId) saveKit(db, teamId, next);
    },
    [db, teamId],
  );
  return [kit, setKit] as const;
}

/**
 * "Material disponible": balones (uno por jugador, uno cada dos, pocos) y el material que tiene el
 * equipo. Plegado muestra un resumen; se abre al tocarlo.
 */
export default function KitPicker({ kit, onChange }: { kit: Kit; onChange: (k: Kit) => void }) {
  const [open, setOpen] = useState(false);
  const toggle = (e: Equipment) =>
    onChange({ ...kit, items: kit.items.includes(e) ? kit.items.filter((x) => x !== e) : [...kit.items, e] });

  return (
    <View style={styles.box}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel="Material disponible"
        accessibilityState={{ expanded: open }}
        style={styles.head}
      >
        <Ionicons name="cube-outline" size={20} color={COLORS.primary} />
        <View style={styles.flex}>
          <Text style={styles.title}>Material disponible</Text>
          <Text style={styles.summary} numberOfLines={open ? undefined : 2}>
            {kitSummary(kit)}
          </Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={COLORS.textMuted} />
      </Pressable>
      {open && (
        <View style={styles.body}>
          <Field label="Balones">
            <ChipGroup options={BALL_OPTIONS} value={kit.balls} onChange={(v) => v && onChange({ ...kit, balls: v })} />
          </Field>
          <Field label="Material" hint="Marca lo que tienes: solo se proponen ejercicios que se pueden hacer con ello">
            <View style={styles.items}>
              {EQUIPMENT.map((e) => (
                <SmallButton key={e.value} label={e.label} icon={kit.items.includes(e.value) ? 'checkmark' : undefined} onPress={() => toggle(e.value)} />
              ))}
            </View>
          </Field>
        </View>
      )}
    </View>
  );
}

const styles = createStyles({
  box: {
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    minHeight: 44,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  summary: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  body: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  items: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
});
