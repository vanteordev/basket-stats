import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SPACING } from '@/theme';

/** Bloque "en construcción" para secciones que aún no están hechas. PROVISIONAL. */
export default function ComingSoon({ title, description }: { title: string; description?: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🚧</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{description ?? 'Próximamente. Esta sección aún está en construcción.'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  icon: {
    fontSize: 56,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 16,
    textAlign: 'center',
    maxWidth: 420,
  },
});
