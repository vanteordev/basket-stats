import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { COLORS, SPACING } from '@/theme';

/**
 * Pantalla provisional para funciones que aún no están hechas.
 * Recibe el parámetro `titulo` para mostrar qué función es.
 * Se eliminará cuando todas las pantallas existan.
 */
export default function Proximamente() {
  const { titulo } = useLocalSearchParams<{ titulo?: string }>();

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: titulo ?? '' }} />
      <Text style={styles.icon}>🚧</Text>
      <Text style={styles.title}>{titulo ?? 'Esta pantalla'}</Text>
      <Text style={styles.text}>Próximamente. Esta pantalla aún está en construcción.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
  },
});
