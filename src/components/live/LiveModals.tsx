import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Court from '@/components/Court';
import PrimaryButton from '@/components/PrimaryButton';
import { isThree } from '@/lib/stats/court';
import { validLineup } from '@/lib/stats/live';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

/** Hoja inferior común de las ventanas del directo */
function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar">
        <Pressable style={styles.sheet} onPress={() => {}}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// --- Dorsal del rival ------------------------------------------------------------

type NumberPickerProps = {
  visible: boolean;
  title: string;
  usedNumbers: string[];
  onPick: (n: string | null) => void;
  onClose: () => void;
};

/** Elegir el dorsal del rival: los ya usados a un toque, o teclear uno nuevo */
export function OpponentNumberPicker({ visible, title, usedNumbers, onPick, onClose }: NumberPickerProps) {
  const [typed, setTyped] = useState('');
  const pick = (n: string | null) => {
    setTyped('');
    onPick(n);
  };
  const press = (k: string) => setTyped((t) => (t.length >= 2 ? t : t === '0' && k !== '0' ? k : t + k));

  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      {usedNumbers.length > 0 && (
        <View style={styles.wrap}>
          {usedNumbers.map((n) => (
            <Pressable key={n} onPress={() => pick(n)} style={({ pressed }) => [styles.numberChip, pressed && styles.pressed]}>
              <Text style={styles.numberChipText}>{n}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text style={styles.typed}>{typed || '—'}</Text>
      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '00'].map((k) => (
          <Pressable
            key={k}
            onPress={() => (k === 'C' ? setTyped('') : k === '00' ? setTyped('00') : press(k))}
            style={({ pressed }) => [styles.key, pressed && styles.pressed]}
          >
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <View style={styles.flex}>
          <PrimaryButton label="Sin dorsal" variant="secondary" onPress={() => pick(null)} />
        </View>
        <View style={styles.flex}>
          <PrimaryButton label="Aceptar" onPress={() => typed && pick(typed)} disabled={!typed} />
        </View>
      </View>
    </Sheet>
  );
}

// --- Mapa de tiro: ¿desde dónde? ----------------------------------------------------

type ShotMapProps = {
  visible: boolean;
  title: string;
  /** Tipo elegido (para avisar si la posición no cuadra con 2 o 3) */
  type: 'fg2' | 'fg3' | null;
  onPick: (pos: { x: number; y: number } | null) => void;
  onClose: () => void;
};

/** Tocar en la cancha desde dónde fue el tiro (o seguir sin posición) */
export function ShotMapModal({ visible, title, type, onPick, onClose }: ShotMapProps) {
  const { width } = useWindowDimensions();
  const [marker, setMarker] = useState<{ x: number; y: number } | null>(null);
  const courtWidth = Math.min(width - SPACING.lg * 2, 520);
  const mismatch = marker && type ? isThree(marker.x, marker.y) !== (type === 'fg3') : false;

  const confirm = (pos: { x: number; y: number } | null) => {
    setMarker(null);
    onPick(pos);
  };

  return (
    <Sheet
      visible={visible}
      onClose={() => {
        setMarker(null);
        onClose();
      }}
    >
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>Toca desde dónde se lanzó.</Text>
      <View style={styles.center}>
        <Court width={courtWidth} onPick={(x, y) => setMarker({ x, y })} marker={marker} />
      </View>
      {mismatch && (
        <Text style={styles.warning}>
          Ojo: esa posición parece de {type === 'fg3' ? '2' : '3'} puntos. Puedes confirmarla igualmente.
        </Text>
      )}
      <View style={styles.row}>
        <View style={styles.flex}>
          <PrimaryButton label="Sin posición" variant="secondary" onPress={() => confirm(null)} />
        </View>
        <View style={styles.flex}>
          <PrimaryButton label="Guardar" onPress={() => marker && confirm(marker)} disabled={!marker} />
        </View>
      </View>
    </Sheet>
  );
}

// --- Cambios -------------------------------------------------------------------------

export type SubPlayer = { id: string; number: string; name: string; fouls: number };

type SubsProps = {
  visible: boolean;
  squad: SubPlayer[];
  onCourt: string[];
  onConfirm: (onCourt: string[]) => void;
  onClose: () => void;
};

/**
 * Cambios: toca un jugador de pista y otro del banquillo para cambiarlos (también se puede
 * marcar/desmarcar libremente hasta tener 5). Se guarda al confirmar.
 */
export function SubstitutionModal({ visible, squad, onCourt, onConfirm, onClose }: SubsProps) {
  const [draft, setDraft] = useState<string[] | null>(null);
  const [selectedOut, setSelectedOut] = useState<string | null>(null);
  const current = draft ?? onCourt;
  const squadIds = squad.map((p) => p.id);

  const close = () => {
    setDraft(null);
    setSelectedOut(null);
    onClose();
  };

  const tapCourt = (id: string) => setSelectedOut((s) => (s === id ? null : id));
  const tapBench = (id: string) => {
    if (selectedOut) {
      setDraft(current.map((x) => (x === selectedOut ? id : x)));
      setSelectedOut(null);
    } else if (current.length < 5) {
      setDraft([...current, id]);
    }
  };
  const removeFromCourt = (id: string) => setDraft(current.filter((x) => x !== id));

  const ok = validLineup(current, squadIds);
  const changed = current.slice().sort().join() !== onCourt.slice().sort().join();
  const p = (id: string) => squad.find((s) => s.id === id);

  return (
    <Sheet visible={visible} onClose={close}>
      <Text style={styles.title}>Cambios</Text>
      <Text style={styles.hint}>
        {selectedOut ? 'Ahora toca quién entra.' : 'Toca quién sale y después quién entra.'}
      </Text>
      <Text style={styles.label}>En pista ({current.length}/5)</Text>
      <View style={styles.wrap}>
        {current.map((id) => (
          <Pressable
            key={id}
            onPress={() => tapCourt(id)}
            onLongPress={() => removeFromCourt(id)}
            style={[styles.subChip, styles.subChipCourt, selectedOut === id && styles.subChipSelected]}
          >
            <Text style={styles.subNumber}>{p(id)?.number}</Text>
            <Text style={styles.subName} numberOfLines={1}>
              {p(id)?.name}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Banquillo</Text>
      <ScrollView style={styles.benchScroll}>
        <View style={styles.wrap}>
          {squad
            .filter((s) => !current.includes(s.id))
            .map((s) => (
              <Pressable key={s.id} onPress={() => tapBench(s.id)} style={({ pressed }) => [styles.subChip, pressed && styles.pressed]}>
                <Text style={styles.subNumber}>{s.number}</Text>
                <Text style={styles.subName} numberOfLines={1}>
                  {s.name}
                </Text>
                {s.fouls > 0 && <Text style={[styles.subFouls, s.fouls >= 5 && { color: COLORS.danger }]}>{s.fouls}F</Text>}
              </Pressable>
            ))}
        </View>
      </ScrollView>
      <Text style={styles.hint}>Mantén pulsado un jugador de pista para quitarlo sin sustituto.</Text>
      <View style={styles.row}>
        <View style={styles.flex}>
          <PrimaryButton label="Cancelar" variant="secondary" onPress={close} />
        </View>
        <View style={styles.flex}>
          <PrimaryButton
            label="Confirmar"
            disabled={!ok || !changed}
            onPress={() => {
              onConfirm(current);
              setDraft(null);
              setSelectedOut(null);
            }}
          />
        </View>
      </View>
    </Sheet>
  );
}

// --- Menú del partido ---------------------------------------------------------------

export type MenuItem = { label: string; onPress: () => void; danger?: boolean };

export function ActionSheet({ visible, title, items, onClose }: { visible: boolean; title: string; items: MenuItem[]; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      {items.map((it) => (
        <Pressable
          key={it.label}
          onPress={() => {
            onClose();
            it.onPress();
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        >
          <Text style={[styles.menuText, it.danger && { color: COLORS.danger }]}>{it.label}</Text>
        </Pressable>
      ))}
      <PrimaryButton label="Cerrar" variant="secondary" onPress={onClose} />
    </Sheet>
  );
}

const styles = createStyles({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
    maxHeight: '92%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  title: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  warning: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  center: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  flex: {
    flex: 1,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  pressed: {
    opacity: 0.6,
  },
  numberChip: {
    minWidth: 56,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberChipText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  typed: {
    color: COLORS.primary,
    fontSize: 36,
    fontWeight: '900',
    textAlign: 'center',
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    justifyContent: 'center',
  },
  key: {
    width: '30%',
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
  },
  subChip: {
    width: 96,
    minHeight: 64,
    padding: SPACING.xs,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subChipCourt: {
    borderColor: COLORS.primary,
  },
  subChipSelected: {
    backgroundColor: COLORS.primary,
  },
  subNumber: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
  },
  subName: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  subFouls: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  benchScroll: {
    maxHeight: 240,
  },
  menuItem: {
    minHeight: 52,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  menuText: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '600',
  },
});
