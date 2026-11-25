import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import { Section, SwitchRow } from '@/components/SettingsList';
import { lostMetrics, STAT_ITEMS, type OpponentMode, type StatKey, CORE_STATS } from '@/lib/stats/catalog';
import { COLORS, createStyles, MAX_CONTENT_WIDTH, SPACING } from '@/theme';

type Props = {
  visible: boolean;
  value: StatKey[];
  opponentMode: OpponentMode;
  onChange: (keys: StatKey[]) => void;
  onClose: () => void;
};

/**
 * Estadísticas "a la carta": activar/desactivar cada estadística a registrar, con el aviso de
 * qué cálculos se pierden (funcionalidad 1).
 */
export default function StatsPicker({ visible, value, opponentMode, onChange, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const toggle = (key: StatKey, on: boolean) =>
    onChange(on ? [...new Set([...value, key])] : value.filter((k) => k !== key));

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={[styles.container, { paddingTop: insets.top + SPACING.md }]}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.inner}>
            <Text style={styles.title}>Estadísticas a registrar</Text>
            <Text style={styles.text}>Cuantas menos actives, más rápido irás en el partido.</Text>
            <Section>
              {STAT_ITEMS.map((item) => (
                <SwitchRow
                  key={item.key}
                  label={item.label}
                  description={item.description}
                  value={item.core || value.includes(item.key)}
                  disabled={item.core}
                  onValueChange={(on) => toggle(item.key, on)}
                />
              ))}
            </Section>
            <LostMetricsNotice enabled={value} opponentMode={opponentMode} />
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.md }]}>
          <View style={styles.inner}>
            <PrimaryButton label="Listo" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Aviso de lo que no se podrá calcular con esta configuración */
export function LostMetricsNotice({ enabled, opponentMode }: { enabled: StatKey[]; opponentMode: OpponentMode }) {
  const lost = lostMetrics([...enabled, ...CORE_STATS], opponentMode);
  if (lost.length === 0) return <Notice variant="info">Con esta configuración tendrás todas las estadísticas.</Notice>;
  return (
    <Notice variant="warning">
      {'No podrás ver:\n'}
      {lost.map((l) => `• ${l.label} (falta: ${l.reasons.join(', ')})`).join('\n')}
    </Notice>
  );
}

const styles = createStyles({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: SPACING.lg,
  },
  inner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: SPACING.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
