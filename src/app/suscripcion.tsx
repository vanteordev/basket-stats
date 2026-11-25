import { useCallback, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Ionicons from '@expo/vector-icons/Ionicons';
import Notice from '@/components/Notice';
import PrimaryButton from '@/components/PrimaryButton';
import Screen from '@/components/Screen';
import { formatDisplayDate } from '@/lib/dates';
import { soon } from '@/lib/soon';
import { getSimulatedTrial, resetSimulatedTrial, startSimulatedTrial } from '@/lib/subscription';
import { COLORS, createStyles, RADIUS, SPACING } from '@/theme';

const INCLUDED = [
  'Partidos ilimitados con estadística en directo',
  'Cambios, +/- y quintetos',
  'Mapa de tiro',
  'Análisis post partido y de temporada',
  'Fichas PDF de jugador',
  'Todos tus equipos con una sola suscripción',
];

/**
 * Pantalla 11 — Suscripción (PROYECTO.md §3).
 * - Desde Ajustes: estado y gestión.
 * - Como paywall (`?paywall=1`): al pulsar "Nuevo partido" sin suscripción activa.
 * Sin suscripción se puede hacer TODO menos crear partidos nuevos.
 * PENDIENTE: StoreKit / Play Billing (requiere development build) y precio.
 * De momento la prueba gratuita es SIMULADA (lib/subscription.ts) para poder recorrer el flujo.
 */
export default function Suscripcion() {
  const { paywall } = useLocalSearchParams<{ paywall?: string }>();
  const isPaywall = paywall === '1';
  const store = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
  const account = Platform.OS === 'ios' ? 'Apple ID' : 'cuenta de Google';
  const db = useSQLiteContext();
  const [trial, setTrial] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      getSimulatedTrial(db).then(setTrial);
    }, [db]),
  );

  const start = async () => {
    await startSimulatedTrial(db);
    // Desde el paywall se sigue directamente a preparar el partido
    if (isPaywall) router.replace('/partido/preparar');
    else setTrial(await getSimulatedTrial(db));
  };

  const reset = async () => {
    await resetSimulatedTrial(db);
    setTrial(null);
  };

  return (
    <Screen
      footer={
        trial && !isPaywall ? undefined : (
          <>
            <PrimaryButton label="Empieza tu mes gratis" onPress={start} />
            {isPaywall && <PrimaryButton label="Ahora no" variant="secondary" onPress={() => router.back()} />}
          </>
        )
      }
    >
      <Stack.Screen options={{ title: isPaywall ? '' : 'Suscripción' }} />

      <View style={styles.hero}>
        <Ionicons name="basketball-outline" size={56} color={COLORS.primary} />
        <Text style={styles.title}>
          {isPaywall ? 'Para registrar partidos necesitas la suscripción' : 'Tu suscripción'}
        </Text>
        <Text style={styles.text}>
          Prueba gratis durante 1 mes. Después, suscripción mensual. Cancela cuando quieras desde{' '}
          {store}.
        </Text>
      </View>

      {!isPaywall && (
        <View style={styles.status}>
          <Text style={styles.statusLabel}>Estado</Text>
          <Text style={styles.statusValue}>
            {trial ? `Prueba gratuita desde ${formatDisplayDate(trial.slice(0, 10))}` : 'Sin suscripción'}
          </Text>
          <Text style={styles.statusHint}>Simulada: los pagos aún no están conectados</Text>
          {trial && (
            <Pressable onPress={reset} accessibilityRole="button">
              <Text style={styles.link}>Reiniciar simulación (pruebas)</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.priceCard}>
        <Text style={styles.price}>1 mes gratis</Text>
        <Text style={styles.priceHint}>Después, suscripción mensual (precio por definir)</Text>
      </View>

      <View style={styles.list}>
        {INCLUDED.map((item) => (
          <View key={item} style={styles.item}>
            <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
            <Text style={styles.itemText}>{item}</Text>
          </View>
        ))}
      </View>

      <Notice variant="info">
        Sin suscripción puedes seguir usando la app: crear equipos y jugadores, ver y exportar tus
        datos y repasar partidos antiguos. Solo hace falta para crear partidos nuevos.
      </Notice>

      <Notice variant="info">
        Con tu misma {account} puedes usar la suscripción en varios dispositivos. Los equipos y datos
        no se comparten entre ellos (se pasan con la copia de seguridad).
      </Notice>

      <View style={styles.links}>
        <Pressable onPress={soon('Restaurar compras')} accessibilityRole="button">
          <Text style={styles.link}>Restaurar compras</Text>
        </Pressable>
        {!isPaywall && (
          <Pressable onPress={soon('Gestionar suscripción', `Se abrirá la gestión de suscripciones de ${store}.`)} accessibilityRole="button">
            <Text style={styles.link}>Gestionar en {store}</Text>
          </Pressable>
        )}
        <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'condiciones' } })} accessibilityRole="link">
          <Text style={styles.linkMuted}>Condiciones de uso</Text>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacidad' } })} accessibilityRole="link">
          <Text style={styles.linkMuted}>Política de privacidad</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = createStyles({
  hero: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  text: {
    color: COLORS.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  status: {
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 2,
  },
  statusLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  statusValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  statusHint: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  priceCard: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  price: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '900',
  },
  priceHint: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  list: {
    gap: SPACING.sm,
  },
  item: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
  },
  itemText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.lg,
    rowGap: SPACING.sm,
  },
  link: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: SPACING.sm,
  },
  linkMuted: {
    color: COLORS.textMuted,
    fontSize: 15,
    paddingVertical: SPACING.sm,
  },
});
